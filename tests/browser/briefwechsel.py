# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Compare the two HSA correspondence lanes with the sender and recipient roles in CMIF."""

import argparse
from pathlib import Path
import xml.etree.ElementTree as ET

from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HUB = "https://viaf.org/viaf/261931943"
PARTNERS = ("https://viaf.org/viaf/34446283", "https://viaf.org/viaf/18030027")


def expected():
    rows = [set(), set()]
    for entry in ET.parse(ROOT / "data/hsa/CMIF.xml").iterfind(".//{*}correspDesc"):
        roles = {
            role: {p.get("ref") for action in entry.findall(f"{{*}}correspAction[@type='{role}']")
                   for p in action.findall("{*}persName")}
            for role in ("sent", "received")
        }
        for index, partner in enumerate(PARTNERS):
            if ((HUB in roles["sent"] and partner in roles["received"])
                    or (partner in roles["sent"] and HUB in roles["received"])):
                rows[index].add(entry.attrib["ref"])
    return rows


def check_year_selection(page: Page, url: str, *, touch: bool) -> None:
    page.goto(f"{url}?year=1913")
    field = page.locator("#compare-year")
    page.locator(".plot").first.wait_for()
    open_records = page.locator(".plot .year-records")
    for year, counts in ((1913, (46, 45)), (1912, (95, 78))):
        if year == 1912:
            field.fill(str(year))
            field.press("Enter")
        assert field.input_value() == str(year)
        assert page.locator(f'.bin[data-year="{year}"][aria-current="true"]').count() == 2
        outgoing, incoming = ((18, 21), (28, 24)) if year == 1913 else ((45, 43), (50, 35))
        for index, total in enumerate(counts):
            directions = page.locator(".year-directions").nth(index).inner_text()
            assert directions == f"{outgoing[index]} von Schuchardt, {incoming[index]} an Schuchardt"
            button = open_records.nth(index)
            if touch:
                size = button.bounding_box()
                assert size and min(size["width"], size["height"]) >= 44
                button.tap()
            else:
                button.focus()
                button.press("Enter")
            assert page.locator("#results .record").count() == total
            heading = page.locator("#results h2").inner_text()
            assert str(year) in heading and ("Lacombe", "Urquijo")[index] in heading
            if year == 1913 and index == 1:
                source = page.locator('[data-letter="o:hsa.letter.654"] a')
                assert source.is_visible()
                assert source.get_attribute("href") == "https://gams.uni-graz.at/o:hsa.letter.654"
            page.locator(".back-to-plot").press("Enter")
            assert button.evaluate("button => button === document.activeElement")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.reload()
    page.locator(".plot").first.wait_for()
    assert field.input_value() == "1912"
    page.goto(f"{url}?year=unbekannt")
    page.locator(".plot").first.wait_for()
    assert field.input_value() == "1913"
    assert page.locator('.bin[aria-current="true"]').count() == 2



def check(base: str) -> None:
    rows = expected()
    with sync_playwright() as runner:
        browser = runner.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1280, "height": 830})
        page.goto(base.rstrip("/") + "/briefwechsel.html")
        page.locator(".plot").first.wait_for()
        for index, wanted in enumerate(rows):
            plot = page.locator(".plot").nth(index)
            reached = plot.evaluate("""section => {
                const urls = [];
                for (const b of section.querySelectorAll('.undated:enabled, .bin:enabled')) {
                    b.click();
                    urls.push(...Array.from(document.querySelectorAll('#results .record a'), a => a.href));
                }
                return urls;
            }""")
            assert len(reached) == len(wanted) and set(reached) == wanted
            print(index, len(reached), "XML source links verified")
        page.get_by_role("button", name="Julio de Urquijo Ybarra, 1913:", exact=False).click()
        detail = page.locator('[data-letter="o:hsa.letter.654"]')
        detail.locator("summary").click()
        assert detail.get_by_role("link").get_attribute("href") in rows[1]
        assert "o:hsa.letter.654" not in {url.rsplit("/", 1)[-1] for url in rows[0]}
        page.locator("#filter-title").click()
        page.select_option("#place", label="Saint-Jean-de-Luz")
        assert detail.count() == 1
        page.set_viewport_size({"width": 390, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        url = base.rstrip("/") + "/briefwechsel.html"
        check_year_selection(page, url, touch=False)
        mobile = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
        check_year_selection(mobile, url, touch=True)
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", nargs="?", default="http://localhost:8137")
    check(parser.parse_args().base)
