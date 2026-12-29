from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect

# Exercise the exact file in the downloadable ZIP, with all networking disabled.
with ZipFile("Sales-Forecasting-Studio.zip") as z:
    assert z.testzip() is None
    page_file = Path(z.extract("Sales-Forecasting-Studio.html", "extracted")).resolve()
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    for width in [360, 1280]:
        page = browser.new_page(offline=True, viewport={"width":width,"height":900})
        page.on("pageerror", lambda e: print("Page error:", e))
        page.on("console", lambda msg: print(msg.text[:400]) if msg.type=="error" else None)
        page.goto(page_file.as_uri())
        expect(page.locator("#studio-loading")).to_be_hidden(timeout=15000)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        expect(page.locator("#chance")).to_have_text("60.9%")
        bars=page.locator(".bars")
        bars.hover()
        guide=page.locator("#guide")
        expect(guide).to_be_visible()
        preview=guide.get_attribute("data-value")
        expect(page.locator("[name=target]")).to_have_value("110000")
        bars.click()
        expect(page.locator("#marker span")).to_have_text(preview)
        page.locator("#revert").click()
        expect(page.locator("#chance")).to_have_text("60.9%")
        page.locator(".bar").nth(2).press("Enter")
        expect(page.locator("#marker span")).to_have_text("$16,161")
        page.locator("#undo").click()
        expect(page.locator("#chance")).to_have_text("60.9%")
        page.locator("#stress").click()
        expect(page.locator("#chance")).to_have_text("16.0%")
        page.locator("#undo").click()
        expect(page.locator("#chance")).to_have_text("60.9%")
        page.locator("#find").fill("Forma")
        expect(page.locator(".deal:visible")).to_have_count(1)
        expect(page.locator("#chance")).to_have_text("60.9%")
        page.locator("#bring").click()
        page.locator("input[type=file]").set_input_files({"name":"crm.csv","mimeType":"text/csv","buffer":b"Deal,Amount,Odds,Include\nApple,22000,100,False\nPear,10000,50,Yes\n"})
        page.get_by_text("Replace pipeline",exact=True).click()
        expect(page.locator("#mean")).to_have_text("$5,000")
        expect(page.locator("#included")).to_contain_text("$22,000 excluded")
        page.reload()
        expect(page.locator("#mean")).to_have_text("$5,000")
        page.close()
    browser.close()
