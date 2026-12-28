import uuid
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator, RegexValidator
from django.db import models

class AssistantSettings(models.Model):
    enabled = models.BooleanField(default=True)
    name = models.CharField(max_length=60, default='Ibn E Zafar Assistant')
    mode = models.CharField(max_length=16, choices=[('local_ai','Local AI (Ollama)'),('catalog','Catalog only')], default='local_ai')
    model_name = models.CharField(max_length=90, default='qwen3:4b', validators=[RegexValidator(r'^[a-zA-Z0-9][a-zA-Z0-9._/-]*(?::[a-zA-Z0-9._-]+)?$', 'Use a local Ollama model tag.' )], help_text='Must already be installed in your local Ollama server. Cloud model tags are not permitted.')
    allow_general = models.BooleanField(default=True, help_text='Allow general knowledge questions (requires a running local model).')
    allow_catalog = models.BooleanField(default=True)
    allow_order_lookup = models.BooleanField(default=True, help_text='Customers may access only their own orders.')
    allow_human_support = models.BooleanField(default=True)
    greeting = models.CharField(max_length=500, default='Assalam-o-Alaikum! I can help you find products, compare prices, track your orders, or answer general questions.')
    greeting_urdu = models.CharField(max_length=500, default='السلام علیکم! میں مصنوعات تلاش کرنے، قیمتوں کا موازنہ کرنے اور آرڈر کی معلومات میں مدد کر سکتا ہوں۔')
    greeting_roman = models.CharField(max_length=500, default='Assalam-o-Alaikum! Main products dhoondne, prices compare karne aur orders track karne mein madad kar sakta hoon.')
    additional_instructions = models.TextField(blank=True, max_length=2000, help_text='Optional style and business context. Cannot enable access to private records or override server-side controls.')
    quick_prompts = models.TextField(default='Find a product\nCompare products\nTrack my order\nTalk to support', help_text='One suggestion per line (up to six).')
    memory_turns = models.PositiveSmallIntegerField(default=6, validators=[MinValueValidator(1), MaxValueValidator(12)])
    result_limit = models.PositiveSmallIntegerField(default=5, validators=[MinValueValidator(1), MaxValueValidator(8)])
    timeout_seconds = models.PositiveSmallIntegerField(default=45, validators=[MinValueValidator(5), MaxValueValidator(90)])
    max_tokens = models.PositiveSmallIntegerField(default=400, validators=[MinValueValidator(100), MaxValueValidator(800)])
    retention_days = models.PositiveSmallIntegerField(default=30, validators=[MinValueValidator(1), MaxValueValidator(365)], help_text='Run the purge_chat_history management command regularly to enforce this policy.')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'AI assistant settings'
        verbose_name_plural = 'AI assistant settings'

    def clean(self):
        from django.core.exceptions import ValidationError
        if 'cloud' in self.model_name.lower():
            raise ValidationError({'model_name': 'Choose a locally installed model, not a cloud model.'})

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def current(cls):
        return cls.objects.get_or_create(pk=1)[0]

    def __str__(self):
        return 'Shopping assistant configuration'

class KnowledgeArticle(models.Model):
    title = models.CharField(max_length=150)
    question = models.CharField(max_length=250)
    answer = models.TextField(max_length=4000)
    keywords = models.CharField(max_length=500, blank=True, help_text='Separate relevant terms or phrases with commas.')
    language = models.CharField(max_length=10, choices=[('en','English'),('ur','Urdu'),('roman','Roman Urdu'),('all','All languages')], default='all')
    published = models.BooleanField(default=False)
    priority = models.PositiveSmallIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        ordering = ['-priority','-updated_at']
    def __str__(self):
        return self.title

class Conversation(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True, related_name='assistant_conversations')
    guest_digest = models.CharField(max_length=64, blank=True, editable=False)
    language = models.CharField(max_length=10, default='auto')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        ordering = ['-updated_at']
    def __str__(self):
        return f'{str(self.id)[:8]} · {self.user or "Guest"}'

class ChatMessage(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    role = models.CharField(max_length=12, choices=[('user','Customer'),('assistant','Assistant')])
    content = models.TextField(max_length=6000)
    mode = models.CharField(max_length=25, default='customer')
    data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ['created_at','pk']
    def __str__(self):
        return f'{self.role}: {self.content[:60]}'

class SupportTicket(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='tickets')
    email = models.EmailField()
    issue = models.TextField(max_length=2000)
    status = models.CharField(max_length=15, choices=[('open','Open'),('in_progress','In progress'),('resolved','Resolved')], default='open')
    staff_reply = models.TextField(blank=True, max_length=4000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        ordering = ['-updated_at']
    def save(self,*args,**kwargs):
        super().save(*args,**kwargs)
        from django.utils import timezone
        Conversation.objects.filter(pk=self.conversation_id).update(updated_at=timezone.now())
    def __str__(self):
        return f'{str(self.pk)[:8]} · {self.get_status_display()}'
