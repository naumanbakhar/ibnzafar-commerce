# Ibn E Zafar — hosting and Google Search Console

## Deployment readiness

The root Dockerfile builds the React frontend from its lockfile and packages Django and Gunicorn. The startup script applies migrations to a persistent PostgreSQL database, collects static assets, and starts Django. No demo data is automatically seeded and no keys are stored in GitHub.

### Free hosted preview (Render)

1. Sign in to the intended Render workspace and connect the GitHub repository `naumanbakhar/ibnzafar-commerce`. Review the root `render.yaml` Blueprint before applying. It declares a **free** Docker web service only; it does not create a database or other billable resource.
2. Obtain an existing or suitable managed PostgreSQL database with TLS and confirm its price and retention. Set `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST` in Render's private environment settings. Generate a unique random secret of at least 50 characters and set `SECRET_KEY` there. Never commit these values into GitHub or send them in a message.
3. Use the assigned HTTPS hostname; the startup script uses Render's external hostname unless you configure `ALLOWED_HOSTS` yourself. For a verified custom domain, set the explicit domain and redirect other hosts to it through the platform. Trust forwarded HTTPS headers only on the correctly configured trusted hosting proxy.
4. Wait for a successful deployment, then check `/`, `/api/auth/health/`, `/robots.txt`, `/sitemap.xml`, product and category routes, mobile layout, authentication and checkout in preview. Review deployment logs without displaying secrets.
5. Keep `SEO_INDEXING_ENABLED=False` on previews and staging. The free service is a temporary preview: Render's free compute can sleep, its local filesystem is ephemeral, and its free PostgreSQL database has an expiration. Do not use local SQLite or temporary file uploads as durable production commerce storage.

### Production readiness gate

Before changing indexing to True, configure durable PostgreSQL and media/object storage, restore or enter actual product inventory and images, test shipping/returns/payment workflows, confirm user permissions, and verify that the public hostname serves HTTPS. Set actual store policies and contact information. The current Django production app does not have a configured durable media-serving integration. Do not accept orders until these checks pass.

A free preview is not an always-on production hosting guarantee. Review [Render free-tier restrictions](https://render.com/docs/free) and only approve costs explicitly. No paid service is necessary to test the application.

## Google Search Console

1. Sign into [Google Search Console](https://search.google.com/search-console/) with the intended Google account.
2. Add a URL-prefix property for the **actual** deployed HTTPS URL. Do not use the GitHub repository URL as the storefront property.
3. Choose HTML tag ownership verification. Copy only the public value from `content="..."` and set `GOOGLE_SITE_VERIFICATION` in the hosting environment. Redeploy or restart as required. The Django homepage includes this value in the initial HTML, independently of React; it must match the verification wizard exactly.
4. Inspect the public homepage source, then click Verify in Search Console. Keep the token in place. For a custom Domain property, use Google's DNS TXT method instead.
5. Once production readiness is met and indexing is enabled, open Sitemaps, submit `sitemap.xml`, inspect the homepage and representative real products, and request indexing where appropriate.
6. Track impressions, clicks, index coverage and actual search queries. Review duplicate URLs, unavailable products, crawl errors, real product structured data and page speed.

Google controls crawling, indexing and ranking. Verification and sitemap submission do not guarantee inclusion or a particular position.

Official resources: [Verify ownership](https://support.google.com/webmasters/answer/9008080), [Sitemaps](https://support.google.com/webmasters/answer/7451001), [Search Console](https://search.google.com/search-console/), [Render deployment docs](https://render.com/docs/deploys).
