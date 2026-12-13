"""Run with Python, Playwright and Chromium after building dist."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"))
    for width in (390, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("https://**/*", lambda route: route.abort())
        page.add_init_script("""
          window.spoken = [];
          Object.defineProperty(window, 'speechSynthesis', {value: {
            getVoices: () => [], cancel() {}, speak: u => spoken.push(u)
          }});
        """)
        page.route("https://site.test/**", lambda route: route.fulfill(
            path=Path("dist") / route.request.url.split("/", 3)[3]))
        page.goto("https://site.test/index.html")
        page.evaluate("document.images && Array.from(document.images, i => i.loading = 'eager')")
        page.wait_for_function("Array.from(document.images).every(i => i.complete)")
        broken = page.evaluate("Array.from(document.images).filter(i => i.getAttribute('src') && !i.naturalWidth).map(i => i.src.slice(0,80))")
        assert not broken, broken
        for lang in ("ro", "en", "de", "fr", "it", "es"):
            page.evaluate("lang => applyLanguage(lang)", lang)
            assert page.locator(".is-speaking").count() == 0
            buttons = page.locator(".ai-read-btn")
            assert buttons.count() == 12
            for button in buttons.all():
                page.evaluate("spoken.length = 0")
                button.evaluate("b => b.click()")
                assert page.evaluate("spoken.length === 1 && !!spoken[0].text.trim()")
                assert page.evaluate("spoken[0].lang.split('-')[0]") == lang
                assert page.locator(".is-speaking").count() == 1
        page.keyboard.press("Escape")
        page.evaluate("spoken[0].onend()")
        page.wait_for_timeout(100)
        assert page.evaluate("spoken.length") == 1
        assert page.locator(".is-speaking").count() == 0
        assert not errors, errors
        page.close()
    browser.close()
