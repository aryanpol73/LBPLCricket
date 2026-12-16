"""Browser regression check: python3 tests/settings_navigation.py (dev server running)."""
import asyncio
from playwright.async_api import async_playwright, expect

ORIGIN = "http://localhost:8080"

async def check(browser, mode):
    context = await browser.new_context(viewport={"width": 390, "height": 844})
    # Season 3 menu, without the Season 4 welcome screen
    await context.add_init_script("""
        localStorage.setItem('lbpl_season_year', '2026');
        localStorage.setItem('lbpl_last_active_at', String(Date.now()));
    """)
    if mode != "browser":
        await context.add_init_script("""mode => {
            const original = window.matchMedia.bind(window);
            window.matchMedia = query => {
                const result = original(query);
                if (query.startsWith('(display-mode:')) {
                    Object.defineProperty(result, 'matches', {
                        value: query === `(display-mode: ${mode})`
                    });
                }
                return result;
            };
            if (mode === 'ios') Object.defineProperty(navigator, 'standalone', {value: true});
        }""".replace("mode => {", f"(() => {{ const mode = '{mode}';", 1) + ")();")
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        await page.goto(ORIGIN, wait_until="domcontentloaded")
        await page.get_by_role("button", name="More", exact=True).click()
        await expect(page.get_by_role("button", name="Points Table", exact=True)).to_be_visible()
        settings = page.get_by_role("button", name="Settings", exact=True)
        if mode == "browser":
            await expect(settings).to_have_count(0)
            await page.get_by_role("button", name="Points Table", exact=True).click()
            await expect(page).to_have_url(ORIGIN + "/points-table")
            await page.goto(ORIGIN + "/settings", wait_until="domcontentloaded")
            await expect(page).to_have_url(ORIGIN + "/")
        else:
            await settings.click()
            await expect(page.get_by_role("heading", name="Settings", exact=True)).to_be_visible()
            await expect(page).to_have_url(ORIGIN + "/settings")
            await page.get_by_role("button", name="About LBPL League information", exact=True).click()
            await expect(page.get_by_role("heading", name="About LBPL", exact=True)).to_be_visible()
            await expect(page).to_have_url(ORIGIN + "/settings/about")
        assert not errors, errors
        print(f"PASS: {mode} menu and Settings access")
    except Exception:
        print("FAILED:", mode, page.url)
        print(await page.locator("body").aria_snapshot())
        raise
    finally:
        await context.close()

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        for mode in ["browser", "standalone", "fullscreen", "ios"]:
            await check(browser, mode)
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())