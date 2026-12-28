from django.core.management.base import BaseCommand
from chatbot.models import AssistantSettings, KnowledgeArticle
class Command(BaseCommand):
    help='Create the default assistant configuration and a small reviewed multilingual FAQ without overwriting edits.'
    def handle(self,*args,**options):
        AssistantSettings.current()
        articles=[
            ('Create an account','How do I create an account?','Open Register, enter your details, and sign in using your email and password. Never share your password in chat.','register,sign up,create account','en'),
            ('Become a seller','How can I become a seller?','Sign in and select Become a seller. Submit your application. If approval is required, an administrator must approve it before you can publish products.','become seller,seller application,become a seller','en'),
            ('Product approval','Why is my seller listing not visible?','New or edited seller listings may be held for review. Store staff can activate approved products through the admin panel.','listing approval,product approval,seller listing','en'),
            ('اکاؤنٹ بنائیں','اکاؤنٹ کیسے بنائیں؟','رجسٹر کا صفحہ کھولیں، اپنی معلومات درج کریں اور ای میل اور پاس ورڈ سے لاگ ان کریں۔ اپنا پاس ورڈ چیٹ میں کبھی نہ بھیجیں۔','اکاؤنٹ,رجسٹر,سائن اپ','ur'),
            ('Account banana','Account kaise banaun?','Register page kholein, apni details enter karein aur email aur password se sign in karein. Apna password chat mein kabhi na bhejein.','account kaise,register karna,account banana','roman'),
            ('Seller banna','Seller kaise banun?','Sign in karein aur Become a seller select karein. Application submit karein. Agar approval zaroori hai to admin review karega.','seller banna,seller kaise,seller application','roman'),
        ]
        for title,question,answer,keywords,language in articles:
            KnowledgeArticle.objects.get_or_create(title=title,language=language,defaults={'question':question,'answer':answer,'keywords':keywords,'published':True})
        self.stdout.write(self.style.SUCCESS('Assistant configuration and starter knowledge articles ready.'))
