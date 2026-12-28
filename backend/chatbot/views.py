import hashlib
import secrets
import uuid
from datetime import timedelta
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError, NotFound, PermissionDenied
from rest_framework.throttling import UserRateThrottle, AnonRateThrottle
from products.models import StoreSettings
from .models import AssistantSettings, Conversation, ChatMessage, SupportTicket
from .service import answer

class ChatAnonThrottle(AnonRateThrottle):
    rate='8/min'
    scope='chat_anon'
class ChatUserThrottle(UserRateThrottle):
    rate='15/min'
    scope='chat_user'

def setup():
    return AssistantSettings.current(),StoreSettings.current()

def enabled():
    cfg,store=setup()
    if not cfg.enabled or not store.support_enabled:
        raise PermissionDenied('Shopping assistant is disabled.')
    return cfg,store

def payload(request):
    if not hasattr(request.data,'get'):
        raise ValidationError('JSON object required.')
    return request.data

def text_field(data,key,max_length,required=False):
    value=data.get(key,'')
    if not isinstance(value,str) or len(value)>max_length or (required and not value.strip()):
        raise ValidationError({key:f'Enter text up to {max_length} characters.'})
    return value.strip()

def resolve(request,cfg,create=False):
    data=payload(request)
    raw=data.get('conversation_id')
    if not raw:
        if not create:
            raise NotFound('Conversation not found.')
        guest='' if request.user.is_authenticated else secrets.token_urlsafe(32)
        digest=hashlib.sha256(guest.encode()).hexdigest() if guest else ''
        c=Conversation.objects.create(user=request.user if request.user.is_authenticated else None,guest_digest=digest)
        return c,guest
    try:
        parsed=uuid.UUID(str(raw))
    except (ValueError,TypeError,AttributeError):
        raise NotFound('Conversation not found.')
    c=Conversation.objects.filter(id=parsed,updated_at__gte=timezone.now()-timedelta(days=cfg.retention_days)).first()
    if not c:
        raise NotFound('Conversation not found.')
    if request.user.is_authenticated:
        if c.user_id!=request.user.pk:
            raise NotFound('Conversation not found.')
    else:
        guest=data.get('guest_token','')
        if c.user_id is not None or not isinstance(guest,str) or len(guest)>100 or not c.guest_digest or not secrets.compare_digest(c.guest_digest,hashlib.sha256(guest.encode()).hexdigest()):
            raise NotFound('Conversation not found.')
    return c,''

def ticket_dict(t):
    return {'id':str(t.pk),'issue':t.issue,'status':t.status,'status_label':t.get_status_display(),'staff_reply':t.staff_reply,'updated_at':t.updated_at.isoformat()}

def message_dict(m):
    return {'id':m.pk,'role':m.role,'content':m.content,'mode':m.mode,'data':m.data,'created_at':m.created_at.isoformat()}

@api_view(['GET'])
@permission_classes([AllowAny])
def config(request):
    cfg,store=setup()
    return Response({'enabled':cfg.enabled and store.support_enabled,'name':cfg.name,'mode':cfg.mode,
        'greetings':{'en':cfg.greeting,'ur':cfg.greeting_urdu,'roman':cfg.greeting_roman},'quick_prompts':[p.strip()[:120] for p in cfg.quick_prompts.splitlines() if p.strip()][:6],
        'allow_general':cfg.allow_general,'allow_catalog':cfg.allow_catalog,'allow_order_lookup':cfg.allow_order_lookup,'allow_human_support':cfg.allow_human_support,
        'retention_days':cfg.retention_days,'timeout_seconds':cfg.timeout_seconds})

@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([ChatAnonThrottle,ChatUserThrottle])
def chat(request):
    cfg,store=enabled()
    data=payload(request)
    text=text_field(data,'message',1000,True)
    language=data.get('language','auto')
    if language not in ('auto','en','ur','roman'):raise ValidationError({'language':'Invalid language.'})
    conversation,token=resolve(request,cfg,create=True)
    # Only trusted server-side message history is used (client history ignored).
    content,details,mode,lang,used_ai=answer(conversation,request.user,text,cfg,store,language)
    with transaction.atomic():
        ChatMessage.objects.create(conversation=conversation,role='user',content=text,mode=mode)
        msg=ChatMessage.objects.create(conversation=conversation,role='assistant',content=content,mode=mode,data={**details,'used_ai':used_ai,'language':lang})
        conversation.language=language
        conversation.save(update_fields=['language','updated_at'])
    response={'reply':content,'message':content,'response':content,'text':content,'conversation_id':str(conversation.pk),
        'assistant_message':message_dict(msg),'mode':mode,'used_ai':used_ai,'language':lang}
    if token:response['guest_token']=token
    return Response(response)

@api_view(['POST'])
@permission_classes([AllowAny])
def history(request):
    cfg,_=enabled()
    c,_=resolve(request,cfg)
    messages=list(c.messages.order_by('-created_at','-pk')[:100])
    return Response({'conversation_id':str(c.pk),'language':c.language,'messages':[message_dict(m) for m in reversed(messages)],
        'tickets':[ticket_dict(t) for t in c.tickets.all()[:20]]})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def conversations(request):
    cfg,_=enabled()
    from django.db.models import Subquery,OuterRef
    rows=Conversation.objects.filter(user=request.user,updated_at__gte=timezone.now()-timedelta(days=cfg.retention_days)).annotate(
        title=Subquery(ChatMessage.objects.filter(conversation=OuterRef('pk'),role='user').order_by('created_at','pk').values('content')[:1]))[:20]
    return Response([{'id':str(c.pk),'title':(c.title or 'Support conversation')[:100],'updated_at':c.updated_at.isoformat()} for c in rows])

@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([ChatAnonThrottle,ChatUserThrottle])
def support(request):
    cfg,_=enabled()
    if not cfg.allow_human_support:
        raise PermissionDenied('Human support tickets are disabled.')
    data=payload(request)
    issue=text_field(data,'issue',2000,True)
    email=request.user.email if request.user.is_authenticated else text_field(data,'email',254,True)
    try: validate_email(email)
    except DjangoValidationError: raise ValidationError({'email':'Enter a valid email.'})
    c,token=resolve(request,cfg,create=True)
    ticket=SupportTicket.objects.create(conversation=c,email=email,issue=issue)
    c.save(update_fields=['updated_at'])
    result={'conversation_id':str(c.pk),'ticket':ticket_dict(ticket)}
    if token:result['guest_token']=token
    return Response(result,status=201)

@api_view(['POST'])
@permission_classes([AllowAny])
def forget(request):
    cfg=AssistantSettings.current()
    c,_=resolve(request,cfg)
    c.delete()
    return Response(status=204)
