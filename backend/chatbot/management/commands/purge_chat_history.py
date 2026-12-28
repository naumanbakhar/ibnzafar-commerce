from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from chatbot.models import AssistantSettings,Conversation
class Command(BaseCommand):
    help='Delete expired conversations and their messages/support tickets according to assistant retention settings.'
    def add_arguments(self,parser):parser.add_argument('--dry-run',action='store_true')
    def handle(self,*args,**options):
        cfg=AssistantSettings.current()
        qs=Conversation.objects.filter(updated_at__lt=timezone.now()-timedelta(days=cfg.retention_days))
        count=qs.count()
        if not options['dry_run']:qs.delete()
        self.stdout.write(self.style.SUCCESS(f'{count} expired conversations '+('would be deleted' if options['dry_run'] else 'deleted')))
