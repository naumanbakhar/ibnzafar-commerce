# Ibn E Zafar Commerce
**Django-controlled marketplace • React storefront • Buyer and seller dashboards • Local AI assistant**

This is a professionalized version of the supplied Ibn E Zafar e-commerce source export. It preserves the original Django models, migrations, REST API, React routes, and marketplace architecture while improving the storefront, operations dashboard, configuration, and critical order/permission flows.

## Visual showcase

![Ibn E Zafar marketplace promotional illustration showing desktop and mobile concept previews](docs/images/ibnzafar-showcase.png)

*Promotional concept illustration; not a live website screenshot.*

### Storefront product photography

![Ibn E Zafar marketplace hero photography](backend/demo_assets/hero.png)

| Electronics | Fashion | Beauty |
|---|---|---|
| ![Studio wireless headphones](backend/demo_assets/headphones.png) | ![Structured handbag](backend/demo_assets/bag.png) | ![Botanical facial serum](backend/demo_assets/serum.png) |

*Original project demo imagery. These are illustrative products, not evidence of live inventory or actual sales.*

### Website screenshots

The project includes a [screenshot capture script](docs/capture_screenshots.py) for genuine desktop and mobile storefront captures. After starting the local demo store (see Quick start), open a second terminal in the project root with the same virtual environment activated:

```bash
python -m pip install playwright
python -m playwright install chromium
python docs/capture_screenshots.py
```

The script saves JPEG previews of the home page, catalog, a product detail, shopping cart, assistant interface (if enabled), and mobile home page to `docs/screenshots/`. It does not submit orders, payments, or AI requests. Screenshots have not yet been captured here because Chromium is unavailable in the current environment.

## Quick start (no hosting fees)
Requirements: Python 3.11+ and pip. Node.js 20+ is only needed when editing/rebuilding the frontend. The compiled React storefront is already included.

From the extracted `Ibnzafar-Commerce` folder:

```bash
python -m venv .venv
source .venv/bin/activate       # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
python backend/init_local_env.py
cd backend
python manage.py migrate
python manage.py seed_demo
python manage.py seed_assistant
python manage.py createsuperuser
python manage.py runserver
```

The initialization script creates a private, ignored \x60backend/.env\x60 with a fresh random Django secret if the file does not exist. It never prints or overwrites a key. If you already have an .env file, ensure its SECRET_KEY is a unique private value; replace any old local-development placeholder. In production, inject SECRET_KEY from your hosting provider’s secret settings, not the source code.

- Storefront: http://127.0.0.1:8000/
- Django control center: http://127.0.0.1:8000/admin/
- API: http://127.0.0.1:8000/api/
- API health: http://127.0.0.1:8000/api/auth/health/

Use the email and password you choose in `createsuperuser` to enter Django Admin. There are deliberately no shared admin passwords. Registration on the storefront creates buyer accounts, not staff accounts.

## Business control center

| Module | Django Admin location | What you can manage |
|---|---|---|
| Store identity | Products → Store settings | Store name, announcement, homepage title, hero image, about text, customer policies |
| Catalog | Products → Company products / Seller products | Product descriptions, photos, prices, discounts, stock, active/featured flags |
| Categories and brands | Products → Categories / Brands | Navigation visibility, hierarchy, images and SEO fields |
| Merchandising | Products → Banners / Product placements / Navbar items | Live/scheduled promotions, homepage product positions and navigation |
| Seller onboarding | Accounts → Seller applications | Review pending sellers and approve or reject requests |
| Buyers and staff | Accounts → Users / Groups | Customer records and permissions (grant staff rights carefully) |
| Orders | Orders → Orders | Customer fulfillment, status, tracking number and estimated delivery |
| Payments | Orders → Payments | Review manual transfers or cash receipts; select records and use the verification/rejection actions only after independently confirming payment |
| Audit records | Orders → Transactions / Order status histories | View transaction records and order changes |
| Customer care | Accounts → Contact messages / Newsletters | Review customer inquiries and subscriptions |
| AI assistant | Chatbot → AI assistant settings / Knowledge articles / Conversations / Support tickets | Configure local model, features, multilingual FAQ, memory, and staff replies |
| Store metrics | Admin homepage | Live order count, verified receipt totals, low stock, pending applications and inquiries |

### Buyer workflow
1. Create an account and sign in using email/password.
2. Browse, search or filter the catalog and add items to the cart.
3. Enter delivery details and choose an enabled payment method.
4. Checkout validates products, quantities, duplicate lines, stock and prices on the server.
5. View order status and tracking in My orders.

### Seller workflow
1. Sign in and select Become a seller. The application is pending until approved by staff (unless the admin disables approval).
2. In the Admin, open Seller applications and mark the record Approved.
3. The seller checks approval status, accesses their dashboard, and submits a product.
4. New or edited seller listings are held inactive for staff review. Staff activates them in Seller products. Sellers can view their own orders and deactivate listings.
5. Store staff manages fulfillment and payments.

### Payment behavior
Cash on delivery is enabled by default. Optional JazzCash and EasyPaisa fields are blank until the operator supplies their verified merchant account numbers in Store settings. These are **manual reference submission / verification workflows**, not live gateway integrations. Do not enable or verify payments without a verified account and independent evidence. Admin cancellation restores reserved stock; it does not automatically refund money. Reopening cancelled orders is blocked. Returns/refunds, courier integrations, seller payouts/commission settlement, tax and invoicing require separate implementation and policy decisions.

## Development workflow
With the Python environment active, start Django from `backend` as above. In a second terminal:
```bash
cd frontend
npm ci
npm run dev
```
Vite serves the frontend at http://localhost:5173 and proxies requests to Django. For a single-server build:
```bash
cd frontend
npm ci
npm run build
```
The build is emitted into `backend/static/spa`. Django serves the built SPA, including deep links. Tailwind is built locally rather than downloaded at runtime. Fonts use local fallbacks if Google Fonts is inaccessible.

## Database and deployment
SQLite works immediately for a local demo. PostgreSQL is supported by setting DB_NAME, DB_USER, DB_PASSWORD, DB_HOST and DB_PORT in `backend/.env` (copy the example). The original database, deployment credentials, and uploaded media were not in the supplied export. The included seed creates three illustrative listings with generated product/hero photography and never overwrites existing product names. Replace the illustrative catalog and photos with actual inventory before accepting orders.

For production: use a private, random SECRET_KEY, DEBUG=False, exact ALLOWED_HOSTS, HTTPS, configured CSRF trusted origins, a managed PostgreSQL database with backups, persistent object storage/reverse-proxy media delivery, a real merchant/payment provider, monitored web workers, logging, and error alerts. Run `python manage.py collectstatic --noinput` and e.g. `gunicorn config.wsgi:application`. WhiteNoise handles static assets, not production user media. A deployment is not included and production operation requires further load, security, payment, privacy, and fulfillment testing.

### Safely migrating an existing store
Back up your original database and media first. Review the new migrations and existing payment references before running on production data: the new uniqueness rule requires non-empty transaction references to be unique by method. Use a staging clone; do not run seed_demo into live inventory. Keep your existing environment settings private.

## Validation
```bash
cd backend
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test orders chatbot
```
The automated tests cover JWT login, catalog/settings, server-calculated order price, stock and duplicate quantities, unavailable products/methods, order privacy and immutability, profile privilege escalation, seller applications and scoped orders, admin dashboard, manual verification, listing approval and anonymous checkout. The frontend production build and database migrations were executed successfully. Full browser-device QA and live payment/courier integration are not included.

## Structure
```
backend/
  accounts/         User, seller application, support and auth
  products/         Catalog, settings, navigation, banners, placements
  orders/           Checkout, fulfillment, payments, audit history, tests
  chatbot/          Local Ollama AI, live commerce tools, memory, FAQs, support tickets
  config/           Environment settings, Django URLs, admin dashboard
  demo_assets/      Illustrative original product/hero images
  static/spa/       Compiled React frontend
  templates/admin/  Branded operations dashboard
frontend/
  src/              React pages, components, API client and state
  package-lock.json Dependency lockfile
```

The shopping assistant uses a locally installed Ollama model for general AI and contextual routing, with deterministic Django-backed commerce tools and offline fallback. See [AI-ASSISTANT.md](AI-ASSISTANT.md) for the required free-model setup, admin controls and test limitations. The original reviews app is retained as a placeholder; no verified customer reviews were fabricated. No claims of search ranking, customer count, production readiness or payment certification are made.
