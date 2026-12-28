from django.core.management.base import BaseCommand
from django.utils.text import slugify
from products.models import Category, Product


class Command(BaseCommand):
    help = 'Deep diagnostic + auto-fix products/categories'

    def handle(self, *args, **kwargs):
        self.stdout.write('\n' + '=' * 60)
        self.stdout.write('🔍 DEEP DIAGNOSTIC')
        self.stdout.write('=' * 60 + '\n')

        # ---------- CATEGORIES ----------
        self.stdout.write('📂 CATEGORIES:\n')
        for cat in Category.objects.all().order_by('name'):
            product_count = cat.products.count()
            active_count = cat.products.filter(is_active=True).count()
            self.stdout.write(
                f'  • ID={cat.id} | "{cat.name}" | slug="{cat.slug}" | '
                f'active={cat.is_active} | parent={cat.parent_id} | '
                f'products={product_count} (active={active_count})'
            )

        # ---------- PRODUCTS ----------
        self.stdout.write('\n📦 PRODUCTS:\n')
        for p in Product.objects.all().order_by('-created_at'):
            cat_name = p.category.name if p.category else '❌ NO CATEGORY'
            cat_slug = p.category.slug if p.category else '—'
            cat_active = p.category.is_active if p.category else False
            self.stdout.write(
                f'  • "{p.name}" | active={p.is_active} | '
                f'category="{cat_name}" (slug={cat_slug}, active={cat_active}) | '
                f'stock={p.stock}'
            )

        # ---------- AUTO-FIX ----------
        self.stdout.write('\n' + '=' * 60)
        self.stdout.write('🔧 AUTO-FIXING...')
        self.stdout.write('=' * 60 + '\n')

        fixed = 0

        # Fix 1: All categories get clean slug
        for cat in Category.objects.all():
            clean_slug = slugify(cat.name)
            if not cat.slug or cat.slug != clean_slug or ' ' in cat.slug or cat.slug != cat.slug.lower():
                old = cat.slug
                cat.slug = clean_slug
                cat.save()
                self.stdout.write(self.style.WARNING(f'  🔧 Fixed slug: "{old}" → "{clean_slug}"'))
                fixed += 1
            if not cat.is_active:
                cat.is_active = True
                cat.save()
                self.stdout.write(self.style.WARNING(f'  🔧 Activated category: "{cat.name}"'))
                fixed += 1

        # Fix 2: All products get activated
        for p in Product.objects.all():
            if not p.is_active:
                p.is_active = True
                p.save()
                self.stdout.write(self.style.WARNING(f'  🔧 Activated product: "{p.name}"'))
                fixed += 1

        # Fix 3: Orphan products (no category) get first category
        first_cat = Category.objects.filter(is_active=True).first()
        if first_cat:
            for p in Product.objects.filter(category__isnull=True):
                p.category = first_cat
                p.save()
                self.stdout.write(self.style.WARNING(f'  🔧 Assigned "{p.name}" to "{first_cat.name}"'))
                fixed += 1

        # ---------- FINAL REPORT ----------
        self.stdout.write('\n' + '=' * 60)
        self.stdout.write('📊 FINAL REPORT')
        self.stdout.write('=' * 60 + '\n')

        for cat in Category.objects.filter(is_active=True, parent__isnull=True).order_by('name'):
            count = cat.products.filter(is_active=True).count()
            status = '✅' if count > 0 else '⚠️ '
            self.stdout.write(f'  {status} {cat.name:15s} → {count:3d} products | /category/{cat.slug}')

        total_active = Product.objects.filter(is_active=True).count()
        total = Product.objects.count()
        self.stdout.write(f'\n  Total: {total_active}/{total} active products across {Category.objects.filter(is_active=True).count()} categories')

        self.stdout.write('\n' + self.style.SUCCESS(f'✅ Fixed {fixed} issues') + '\n')
