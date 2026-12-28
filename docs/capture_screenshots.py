"""Capture the real Ibn E Zafar storefront from an already-running local instance.

Install: python -m pip install playwright
          python -m playwright install chromium
Run:     python docs/capture_screenshots.py
The default address is http://127.0.0.1:8000. Seed the demo catalog first.
No login, order placement, payment or AI request is performed.
"""
from argparse import ArgumentParser
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

parser = ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://127.0.0.1:8000")
args = parser.parse_args()
base = args.url.rstrip("/")
if urlparse(base).hostname not in {"127.0.0.1", "localhost", "::1"}:
    parser.error("Use a local development instance seeded with illustrative demo data.")
out = Path(__file__).resolve().parent / "screenshots"
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch()
    desktop = browser.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)

    def capture(page, name, ready, path=None):
        if path is not None:
            response = page.goto(base + path, wait_until="domcontentloaded")
            if response is None or not response.ok:
                raise RuntimeError(f"Page unavailable: {path}")
        ready.wait_for(timeout=20000)
        page.evaluate("document.fonts.ready")
        page.evaluate("""Promise.all(Array.from(document.images, image => {
            image.loading = "eager";
            return image.decode().catch(() => {});
        }))""")
        page.screenshot(path=str(out / (name + ".jpg")), quality=90,
                        type="jpeg", animations="disabled")
        print("Captured:", name)

    capture(desktop, "01-storefront", desktop.locator(".store-hero h1"), "/")
    capture(desktop, "02-catalog", desktop.locator('a[href^="/product/"]').first, "/products")
    product_path = desktop.locator('a[href^="/product/"]').first.get_attribute("href")
    if product_path:
        capture(desktop, "03-product-detail", desktop.get_by_role("button", name="Add to Cart", exact=True), product_path)
        desktop.get_by_role("button", name="Add to Cart", exact=True).click()
        capture(desktop, "04-shopping-cart", desktop.get_by_role("heading").first, "/cart")
    desktop.goto(base + "/", wait_until="domcontentloaded")
    assistant = desktop.get_by_role("button", name="Open shopping assistant")
    try:
        assistant.wait_for(timeout=10000)
        assistant.click()
        capture(desktop, "05-shopping-assistant", desktop.get_by_role("heading", name="How can I help you?"))
    except Exception as error:
        print("Assistant preview skipped:", error)
    mobile = browser.new_page(viewport={"width":390, "height":844}, device_scale_factor=1,
                              is_mobile=True, has_touch=True)
    capture(mobile, "06-mobile-storefront", mobile.locator(".store-hero h1"), "/")
    browser.close()
