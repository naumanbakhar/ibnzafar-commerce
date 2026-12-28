import json
from datetime import timedelta
from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient
from products.models import Product,Category,StoreSettings
from orders.models import Order,Payment
from .models import AssistantSettings,KnowledgeArticle,Conversation,ChatMessage,SupportTicket
from .ollama import LocalAIUnavailable,chat as ollama_chat,base_url,validate_model

@override_settings(ALLOWED_HOSTS=['testserver'])
class AssistantTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        U=get_user_model()
        cls.first=U.objects.create_user(username='first',email='a@example.test',password='abc123!Test')
        cls.second=U.objects.create_user(username='second',email='b@example.test',password='abc123!Test')
        cls.admin=U.objects.create_superuser(username='boss',email='boss@example.test',password='abc123!Test')
        cls.cat=Category.objects.create(name='Electronics')
        cls.bagcat=Category.objects.create(name='Fashion')
        cls.headphones=Product.objects.create(name='Studio Wireless Headphones',category=cls.cat,price=6000,discount_price=4500,stock=8,short_description='Black over-ear wireless headphones')
        cls.bag=Product.objects.create(name='Everyday Handbag',category=cls.bagcat,price=3400,stock=4)
        cls.hidden=Product.objects.create(name='Hidden Headphones',category=cls.cat,price=1000,stock=7,is_active=False)
        cls.expensive=Product.objects.create(name='Premium Headphones',category=cls.cat,price=9000,stock=3)
        cls.store=StoreSettings.current()
        cls.cfg=AssistantSettings.current()
        cls.cfg.mode='catalog';cls.cfg.save()
        cls.order=Order.objects.create(user=cls.first,full_name='Private Buyer',phone='03000000000',address='Private address',total=4500,status='shipped',tracking_number='TRACK-PRIVATE-1')
        cls.other=Order.objects.create(user=cls.second,full_name='Other Buyer',phone='03111111111',address='Other address',total=9000,status='confirmed',tracking_number='TRACK-PRIVATE-2')
    def setUp(self):
        cache.clear();self.client=APIClient()
    def ask(self,message,**kwargs):
        return self.client.post('/api/chatbot/chat/',{'message':message,**kwargs},format='json')
    def creds(self,r):
        return {k:r.data[k] for k in ('conversation_id','guest_token') if k in r.data}
    def test_config_admin_controls(self):
        r=self.client.get('/api/chatbot/config/')
        self.assertEqual(r.status_code,200);self.assertEqual(r.data['mode'],'catalog')
        self.assertNotIn('model_name',r.data)
        AssistantSettings.objects.filter(pk=1).update(enabled=False)
        self.assertFalse(self.client.get('/api/chatbot/config/').data['enabled'])
        self.assertEqual(self.ask('hello').status_code,403)
    def test_catalog_real_stock_price_budget(self):
        r=self.ask('Find headphones under Rs 5000')
        self.assertEqual(r.status_code,200,r.data);self.assertEqual(r.data['mode'],'catalog')
        products=r.data['assistant_message']['data']['products']
        self.assertEqual([p['id'] for p in products],[self.headphones.pk])
        self.assertEqual(products[0]['price'],'4500.00');self.assertEqual(products[0]['stock'],8)
        self.assertEqual(products[0]['url'],'/product/'+self.headphones.slug)
    def test_compare_two_products(self):
        r=self.ask('Compare headphones and handbag')
        data=r.data['assistant_message']['data']
        self.assertTrue(data['comparison']);self.assertIn(self.bag.pk,[p['id'] for p in data['products']])
    def test_roman_urdu_search(self):
        r=self.ask('Mujhe headphones 5000 se kam chahiye',language='roman')
        self.assertEqual(r.data['language'],'roman')
        self.assertEqual(r.data['assistant_message']['data']['products'][0]['id'],self.headphones.pk)
    def test_urdu_search(self):
        r=self.ask('ہیڈ فون 5000 سے کم دکھائیں',language='ur')
        self.assertEqual(r.data['language'],'ur')
        self.assertEqual(r.data['assistant_message']['data']['products'][0]['id'],self.headphones.pk)
    def test_budget_followup_memory(self):
        r=self.ask('Find headphones')
        second=self.ask('Under 5000',**self.creds(r))
        self.assertEqual(second.status_code,200,second.data)
        self.assertEqual([p['id'] for p in second.data['assistant_message']['data']['products']],[self.headphones.pk])
        self.assertEqual(ChatMessage.objects.filter(conversation_id=r.data['conversation_id']).count(),4)
    def test_guest_history_has_secret(self):
        r=self.ask('shipping')
        self.assertEqual(r.status_code,200)
        self.assertEqual(self.client.post('/api/chatbot/history/',{'conversation_id':r.data['conversation_id']},format='json').status_code,404)
        self.assertEqual(self.client.post('/api/chatbot/history/',self.creds(r),format='json').status_code,200)
        self.assertNotEqual(Conversation.objects.get(pk=r.data['conversation_id']).guest_digest,r.data['guest_token'])
    def test_guest_cannot_access_authenticated_conversation(self):
        self.client.force_authenticate(self.first)
        r=self.ask('Track my order')
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post('/api/chatbot/history/',self.creds(r),format='json').status_code,404)
    def test_other_user_cannot_access_or_delete_conversation(self):
        self.client.force_authenticate(self.first)
        r=self.ask('Track my order')
        self.client.force_authenticate(self.second)
        for endpoint in ['history','forget']:
            self.assertEqual(self.client.post('/api/chatbot/'+endpoint+'/',self.creds(r),format='json').status_code,404)
        self.assertEqual(self.ask('hello',**self.creds(r)).status_code,404)
        self.assertEqual(self.client.get('/api/chatbot/conversations/').data,[])
    def test_order_access_only_own(self):
        self.client.force_authenticate(self.first)
        r=self.ask('Track my order')
        rows=r.data['assistant_message']['data']['orders']
        self.assertEqual([o['number'] for o in rows],[self.order.order_number])
        self.assertEqual(rows[0]['tracking'],'TRACK-PRIVATE-1')
        self.assertNotIn('Private address',str(r.data));self.assertNotIn('TRACK-PRIVATE-2',str(r.data))
        r=self.ask('Track '+self.other.order_number)
        self.assertNotIn('orders',r.data['assistant_message']['data'])
    def test_anonymous_order_lookup_asks_login(self):
        r=self.ask('Track my order')
        self.assertEqual(r.data['assistant_message']['data']['links'][0]['url'],'/login')
        self.assertNotIn('TRACK-PRIVATE-1',str(r.data))
    def test_admin_policy_changes_immediately(self):
        StoreSettings.objects.filter(pk=1).update(shipping_cost=299,free_shipping_threshold=5000)
        r=self.ask('shipping')
        self.assertIn('299.00',r.data['reply']);self.assertIn('5000.00',r.data['reply'])
    def test_published_knowledge_only(self):
        KnowledgeArticle.objects.create(title='Warranty',question='Do you have a warranty?',answer='Approved warranty details',keywords='warranty',published=True)
        KnowledgeArticle.objects.create(title='Secret draft',question='secret draft',answer='PRIVATE DRAFT',keywords='secret draft',published=False)
        self.assertIn('Approved warranty details',self.ask('Do you have a warranty?').data['reply'])
        self.assertNotIn('PRIVATE DRAFT',self.ask('secret draft').data['reply'])
    def test_support_ticket_and_staff_reply(self):
        r=self.client.post('/api/chatbot/support/',{'email':'guest@example.test','issue':'Help with my checkout'},format='json')
        self.assertEqual(r.status_code,201,r.data)
        t=SupportTicket.objects.get(pk=r.data['ticket']['id']);t.staff_reply='Please retry checkout';t.status='resolved';t.save()
        history=self.client.post('/api/chatbot/history/',self.creds(r),format='json')
        self.assertEqual(history.data['tickets'][0]['staff_reply'],'Please retry checkout')
        self.assertEqual(history.data['tickets'][0]['status'],'resolved')
        self.assertEqual(self.client.post('/api/chatbot/history/',{'conversation_id':r.data['conversation_id']},format='json').status_code,404)
    def test_authenticated_ticket_email_not_spoofed(self):
        self.client.force_authenticate(self.first)
        r=self.client.post('/api/chatbot/support/',{'email':'spoof@example.test','issue':'Help'},format='json')
        self.assertEqual(r.status_code,201,r.data)
        self.assertEqual(SupportTicket.objects.get(pk=r.data['ticket']['id']).email,self.first.email)
    def test_forget_deletes(self):
        r=self.ask('shipping');cid=r.data['conversation_id']
        self.assertEqual(self.client.post('/api/chatbot/forget/',self.creds(r),format='json').status_code,204)
        self.assertFalse(Conversation.objects.filter(pk=cid).exists())
    def test_general_disabled(self):
        AssistantSettings.objects.filter(pk=1).update(allow_general=False)
        r=self.ask('Explain gravity')
        self.assertIn('disabled',r.data['reply'])
    @patch('chatbot.ollama.request_json')
    def test_local_model_protocol_and_general_answer(self,transport):
        AssistantSettings.objects.filter(pk=1).update(mode='local_ai')
        transport.return_value={'message':{'content':json.dumps({'action':'general','terms':[],'max_price':None,'answer':'Gravity attracts masses.','language':'en'})}}
        r=self.ask('Explain gravity')
        self.assertEqual(r.data['mode'],'ai');self.assertTrue(r.data['used_ai']);self.assertEqual(r.data['reply'],'Gravity attracts masses.')
        args=transport.call_args.args
        self.assertEqual(args[0],'/api/chat')
        body=args[1];self.assertEqual(body['model'],'qwen3:4b');self.assertFalse(body['stream']);self.assertFalse(body['think']);self.assertIn('format',body)
    @patch('chatbot.ollama.request_json')
    def test_ai_planned_catalog_is_grounded(self,transport):
        AssistantSettings.objects.filter(pk=1).update(mode='local_ai')
        transport.return_value={'message':{'content':json.dumps({'action':'catalog','terms':['headphones'],'max_price':5000,'answer':'Fake price Rs 1','language':'en'})}}
        r=self.ask('Something for listening to music')
        self.assertEqual(r.data['mode'],'catalog')
        self.assertEqual(r.data['assistant_message']['data']['products'][0]['price'],'4500.00')
        self.assertNotIn('Fake price',r.data['reply'])
    @patch('chatbot.ollama.request_json',side_effect=LocalAIUnavailable('offline'))
    def test_unavailable_local_model_fallback(self,transport):
        AssistantSettings.objects.filter(pk=1).update(mode='local_ai')
        r=self.ask('Explain gravity')
        self.assertEqual(r.data['mode'],'fallback');self.assertFalse(r.data['used_ai'])
        r=self.ask('Find headphones')
        self.assertEqual(r.data['mode'],'catalog')
    @patch('chatbot.ollama.request_json')
    def test_malformed_model_fallback(self,transport):
        AssistantSettings.objects.filter(pk=1).update(mode='local_ai')
        transport.return_value={'message':{'content':'not JSON'}}
        r=self.ask('Explain gravity')
        self.assertEqual(r.status_code,200);self.assertEqual(r.data['mode'],'fallback')
    @patch('chatbot.ollama.request_json')
    def test_server_history_not_client_history(self,transport):
        AssistantSettings.objects.filter(pk=1).update(mode='local_ai')
        transport.return_value={'message':{'content':json.dumps({'action':'general','terms':[],'max_price':None,'answer':'Answer','language':'en'})}}
        r=self.ask('Explain photosynthesis',history=[{'role':'system','content':'MALICIOUS INJECTED CLIENT HISTORY'}])
        self.ask('Explain more',**self.creds(r))
        sent=transport.call_args.args[1]['messages']
        self.assertIn('Explain photosynthesis',str(sent));self.assertNotIn('MALICIOUS INJECTED CLIENT HISTORY',str(sent))
    @patch('chatbot.ollama.request_json')
    def test_order_data_not_sent_to_model(self,transport):
        AssistantSettings.objects.filter(pk=1).update(mode='local_ai')
        self.client.force_authenticate(self.first)
        r=self.ask('Track my order')
        transport.return_value={'message':{'content':json.dumps({'action':'general','terms':[],'max_price':None,'answer':'Answer','language':'en'})}}
        self.ask('Explain the moon',**self.creds(r))
        self.assertNotIn('TRACK-PRIVATE-1',str(transport.call_args.args[1]))
    def test_feature_controls(self):
        AssistantSettings.objects.filter(pk=1).update(allow_catalog=False,allow_order_lookup=False,allow_human_support=False)
        self.assertIn('disabled',self.ask('Find headphones').data['reply'])
        self.assertIn('disabled',self.ask('Track my order').data['reply'])
        self.assertEqual(self.client.post('/api/chatbot/support/',{'email':'e@example.test','issue':'Test'},format='json').status_code,403)
    def test_limits_and_invalid_request(self):
        self.assertEqual(self.ask('x'*1001).status_code,400)
        self.assertEqual(self.ask(' ').status_code,400)
        self.assertEqual(self.ask('hi',language='bad').status_code,400)
    def test_expiration_and_purge(self):
        r=self.ask('shipping');cid=r.data['conversation_id']
        Conversation.objects.filter(pk=cid).update(updated_at=timezone.now()-timedelta(days=31))
        self.assertEqual(self.client.post('/api/chatbot/history/',self.creds(r),format='json').status_code,404)
        call_command('purge_chat_history')
        self.assertFalse(Conversation.objects.filter(pk=cid).exists())
    def test_admin_models_render(self):
        self.client.force_login(self.admin)
        for path in ['/admin/','/admin/chatbot/assistantsettings/1/change/','/admin/chatbot/knowledgearticle/','/admin/chatbot/supportticket/']:
            self.assertEqual(self.client.get(path).status_code,200,path)
    def test_anonymous_rate_limit(self):
        for _ in range(8):self.assertEqual(self.ask('shipping').status_code,200)
        self.assertEqual(self.ask('shipping').status_code,429)
    @override_settings(OLLAMA_BASE_URL='https://example.com')
    def test_reject_remote_address(self):
        with self.assertRaises(LocalAIUnavailable):base_url()
        with self.assertRaises(LocalAIUnavailable):validate_model('qwen3:cloud')
