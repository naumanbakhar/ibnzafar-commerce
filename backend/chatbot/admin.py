from django.contrib import admin, messages
from django.urls import path, reverse
from django.shortcuts import redirect
from django.utils.html import format_html
from django.views.decorators.http import require_POST
from django.core.exceptions import PermissionDenied
from .models import AssistantSettings, KnowledgeArticle, Conversation, ChatMessage, SupportTicket
from .ollama import model_status

@admin.register(AssistantSettings)
class AssistantSettingsAdmin(admin.ModelAdmin):
    list_display=('name','enabled','mode','model_name','updated_at')
    readonly_fields=('model_health','updated_at')
    change_form_template='admin/chatbot/assistantsettings/change_form.html'
    fieldsets=(
        ('Availability',{'fields':('enabled','name','mode','model_name','model_health')}),
        ('Permissions and features',{'fields':('allow_general','allow_catalog','allow_order_lookup','allow_human_support')}),
        ('Conversation experience',{'fields':('greeting','greeting_urdu','greeting_roman','quick_prompts','additional_instructions')}),
        ('Local model and privacy',{'fields':('memory_turns','result_limit','timeout_seconds','max_tokens','retention_days','updated_at')}),
    )
    def has_add_permission(self,request):
        return not AssistantSettings.objects.exists() and super().has_add_permission(request)
    def has_delete_permission(self,request,obj=None):
        return False
    def model_health(self,obj):
        return 'Use “Check local model” below. No cloud fallback is used.'
    def get_urls(self):
        return [path('check-model/',self.admin_site.admin_view(require_POST(self.check_model)),name='chatbot_check_model')]+super().get_urls()
    def check_model(self,request):
        if not self.has_change_permission(request):raise PermissionDenied
        cfg=AssistantSettings.current()
        info=model_status(cfg.model_name)
        if info['connected'] and info['installed']:
            self.message_user(request,f'Ollama is reachable and {cfg.model_name} is installed.',messages.SUCCESS)
        elif info['connected']:
            self.message_user(request,'Ollama is reachable, but the selected model is not installed. Pull it on the server.',messages.WARNING)
        else:
            self.message_user(request,'Cannot reach local Ollama. Start the server and verify the configured private address.',messages.ERROR)
        return redirect(reverse('admin:chatbot_assistantsettings_change',args=[1]))

@admin.register(KnowledgeArticle)
class KnowledgeArticleAdmin(admin.ModelAdmin):
    list_display=('title','language','published','priority','updated_at')
    list_filter=('published','language')
    list_editable=('published','priority')
    search_fields=('title','question','answer','keywords')

class MessageInline(admin.TabularInline):
    model=ChatMessage
    fields=('role','mode','content','created_at')
    readonly_fields=fields
    extra=0
    can_delete=False
    def has_add_permission(self,request,obj=None):return False

@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display=('id','user','language','message_count','updated_at')
    list_filter=('language','created_at')
    search_fields=('id','user__username','user__email')
    readonly_fields=('id','user','language','created_at','updated_at')
    fields=readonly_fields
    inlines=[MessageInline]
    def has_add_permission(self,request):return False
    def message_count(self,obj):return obj.messages.count()

@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    list_display=('conversation','role','mode','preview','created_at')
    search_fields=('content','conversation__user__email')
    list_filter=('role','mode','created_at')
    readonly_fields=('conversation','role','mode','content','data','created_at')
    def preview(self,obj):return obj.content[:80]
    def has_add_permission(self,request):return False

@admin.register(SupportTicket)
class SupportTicketAdmin(admin.ModelAdmin):
    list_display=('id','email','status','updated_at','conversation_link')
    list_filter=('status','created_at')
    search_fields=('id','email','issue')
    readonly_fields=('id','email','issue','conversation','created_at','updated_at')
    fields=('id','email','conversation','issue','status','staff_reply','created_at','updated_at')
    def has_add_permission(self,request):return False
    def conversation_link(self,obj):
        return format_html('<a href="{}">View chat</a>',reverse('admin:chatbot_conversation_change',args=[obj.conversation_id]))
