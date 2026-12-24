# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Compare the two HSA correspondence lanes with the sender and recipient roles in CMIF."""

import argparse
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlencode

from playwright.sync_api import Locator, Page, expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HUB = "https://viaf.org/viaf/261931943"
PARTNERS = ("https://viaf.org/viaf/34446283", "https://viaf.org/viaf/18030027")


Reference = list[dict[int | None, dict[str, str]]]


def expected() -> Reference:
    rows: Reference = [{}, {}]
    for entry in ET.parse(ROOT / "data/hsa/CMIF.xml").iterfind(".//{*}correspDesc"):
        sent = entry.findall("{*}correspAction[@type='sent']")
        received = entry.findall("{*}correspAction[@type='received']")
        senders = {
            p.get("ref") for action in sent for p in action.findall("{*}persName")
        }
        recipients = {
            p.get("ref") for action in received for p in action.findall("{*}persName")
        }
        for index, partner in enumerate(PARTNERS):
            outgoing = HUB in senders and partner in recipients
            incoming = partner in senders and HUB in recipients
            if outgoing or incoming:
                date = next(
                    (date for action in sent for date in action.findall("{*}date")),
                    None,
                )
                # The HSA entries in these two pairs use @when or omit the date.
                when = date.get("when", "") if date is not None else ""
                assert date is None or when
                year = int(when[:4]) if when else None
                direction = (
                    "both" if outgoing and incoming else "out" if outgoing else "in"
                )
                rows[index].setdefault(year, {})[entry.attrib["ref"]] = direction
    return rows


def direction_counts(bucket: dict[str, str]) -> tuple[int, int]:
    roles = list(bucket.values())
    assert "both" not in roles, (
        "The HSA reference comparison has acquired a dual-role record"
    )
    return roles.count("out"), roles.count("in")


def source_id(url: str) -> str:
    return url.rsplit("/", 1)[-1]


def expect_hsa_evidence(detail: Locator, original: str) -> None:
    expected_dates = {
        "o:hsa.letter.654": "13.6.1913",
        "o:hsa.letter.975": "Apr 1911 Nur der Monat ist angegeben.",
        "o:hsa.letter.646": "unbekannt",
    }
    date = detail.locator('[data-evidence-field="date"]')
    expect(date).to_have_text(expected_dates[original])
    detail.locator(".letter-evidence details > summary").press("Enter")
    expect(detail.locator('[data-evidence-field="edition"]')).to_contain_text(
        "Hugo Schuchardt Archiv"
    )
    editions = detail.get_by_role("link", name="Brief in der Edition öffnen")
    expect(editions).to_be_visible()
    expect(editions).to_have_attribute("href", f"https://gams.uni-graz.at/{original}")
    expect(detail.get_by_role("link", name="Metadatenquelle öffnen")).to_have_attribute(
        "href", "https://gams.uni-graz.at/context:hsa/CMIF"
    )


def check_year_selection(
    page: Page, url: str, reference: Reference, *, touch: bool
) -> None:
    page.goto(f"{url}?year=1913")
    field = page.locator("#compare-year")
    page.locator(".plot").first.wait_for()
    open_records = page.locator(".plot .year-records")
    for year in (1913, 1912):
        if year == 1912:
            field.fill(str(year))
            field.press("Enter")
        assert field.input_value() == str(year)
        assert (
            page.locator(f'.bin[data-year="{year}"][aria-current="true"]').count() == 2
        )
        for index, years in enumerate(reference):
            bucket = years[year]
            outgoing, incoming = direction_counts(bucket)
            directions = page.locator(".year-directions").nth(index).inner_text()
            assert directions == f"{outgoing} von Schuchardt, {incoming} an Schuchardt"
            button = open_records.nth(index)
            if touch:
                size = button.bounding_box()
                assert size and min(size["width"], size["height"]) >= 44
                button.tap()
            else:
                button.focus()
                button.press("Enter")
            records = page.locator("#results .record")
            expect(records).to_have_count(len(bucket))
            assert set(
                records.evaluate_all("rows => rows.map(row => row.dataset.letter)")
            ) == {source_id(url) for url in bucket}
            heading = page.locator("#results h2").inner_text()
            assert str(year) in heading and ("Lacombe", "Urquijo")[index] in heading
            if year == 1913 and index == 1:
                detail = records.locator("summary").and_(
                    page.locator('[data-letter="o:hsa.letter.654"] > details > summary')
                )
                detail.press("Enter")
                expect_hsa_evidence(
                    page.locator('[data-letter="o:hsa.letter.654"]'), "o:hsa.letter.654"
                )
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
    field.fill("1911")
    field.press("Enter")
    open_records.nth(1).press("Enter")
    for original in ("o:hsa.letter.975", "o:hsa.letter.646"):
        if original.endswith(".646"):
            page.locator(".plot .undated").nth(1).press("Enter")
        detail = page.locator(f'[data-letter="{original}"]')
        detail.locator(":scope > details > summary").press("Enter")
        expect_hsa_evidence(detail, original)


def atlas_pair(first: str, second: str) -> str:
    keys = sorted(
        json.dumps(["authority", "viaf", source_id(url)], separators=(",", ":"))
        for url in (first, second)
    )
    return json.dumps(keys, separators=(",", ":"))


def classic_records(page: Page, count: int) -> Locator:
    drawer = page.locator("#letters-drawer-list")
    pending = drawer.locator(".lv-pending")
    while remaining := pending.count():
        drawer.evaluate(
            "container => container.querySelector('.lv-pending')?.scrollIntoView({block: 'center'})"
        )
        page.wait_for_function(
            "before => document.querySelectorAll('#letters-drawer-list .lv-pending').length < before",
            arg=remaining,
        )
    records = drawer.locator(".letter-card")
    expect(records).to_have_count(count)
    return records


def check_workspace(
    page: Page, base: str, reference: Reference, *, atlas: bool
) -> None:
    if atlas:
        url = (
            base.rstrip("/")
            + "/atlas.html?"
            + urlencode(
                {
                    "dataset": "hsa",
                    "view": "exchanges",
                    "pair": atlas_pair(HUB, PARTNERS[0]),
                    "comparePair": atlas_pair(HUB, PARTNERS[1]),
                    "exchangeYear": 1913,
                }
            )
        )
        year_field = page.locator("#atlas-exchange-year")
        dialog = page.locator("#atlas-evidence")
    else:
        url = (
            base.rstrip("/")
            + "/explore.html?"
            + urlencode(
                {
                    "json": "data/hsa-letters.json",
                    "view": "comparison",
                    "compareA": source_id(PARTNERS[0]),
                    "compareB": source_id(PARTNERS[1]),
                    "compareYear": 1913,
                }
            )
        )
        year_field = page.locator("#comparison-exchanges figcaption select")
        dialog = page.locator("#letter-modal")

    page.goto(url)
    expect(year_field).to_have_value("1913")
    for year in (1913, 1911, 1912, None):
        if year in (1911, 1912):
            if atlas:
                year_field.fill(str(year))
                year_field.press("Enter")
            else:
                year_field.select_option(str(year))
        for index, years in enumerate(reference):
            bucket = years[year]
            if atlas:
                lane = page.locator(".atlas-exchanges__pair").nth(index)
                key = str(year) if year is not None else ""
                open_records = lane.locator(f'button[data-year="{key}"]')
                directions = lane.locator(".atlas-exchanges__directions")
            else:
                group = (
                    ".exchange-years__outside"
                    if year is None
                    else ".exchange-years__actions"
                )
                open_records = page.locator(group).get_by_role("button").nth(index)
                directions = open_records.locator(".exchange-years__direction")
            if year is not None:
                assert list(
                    map(int, re.findall(r"\d+", directions.inner_text()))
                ) == list(direction_counts(bucket))
            open_records.press("Enter")
            if atlas:
                expect(dialog).to_be_visible()
                more = dialog.get_by_role("button", name="Weitere Briefe anzeigen")
                while more.is_visible():
                    more.press("Enter")
                records = dialog.locator("tbody button")
                identity = "data-record"
            else:
                records = classic_records(page, len(bucket))
                identity = "data-id"
            expect(records).to_have_count(len(bucket))
            assert set(
                records.evaluate_all(
                    "(rows, attr) => rows.map(r => r.getAttribute(attr))", identity
                )
            ) == {source_id(url) for url in bucket}

            # A dated and undated Urquijo record lead to the same original in all views.
            original = {
                1913: "o:hsa.letter.654",
                1911: "o:hsa.letter.975",
                None: "o:hsa.letter.646",
            }.get(year)
            if index == 1 and original:
                record = records.and_(page.locator(f'[{identity}="{original}"]'))
                opener = record if atlas else record.locator(".letter-toggle")
                opener.press("Enter")
                expect_hsa_evidence(dialog, original)
                if not atlas:
                    dialog.get_by_role("button", name="Schließen").press("Enter")
            (
                dialog.get_by_role("button", name="Schließen")
                if atlas
                else page.locator("#letters-drawer-evidence-back")
            ).press("Enter")
    page.reload()
    expect(year_field).to_have_value("1912")
    print(
        ("Atlas" if atlas else "Classic"),
        "1912, 1913 and unassigned-year evidence verified",
    )


def check_import_provenance(page: Page, base: str) -> None:
    docs = ROOT / "docs"
    page.goto(base.rstrip("/") + "/explore.html?json=data/hsa-letters.json&view=overview")
    page.locator("#file-input").set_input_files(
        [docs / "data/atlas/humboldt-bessel.xml", docs / "data/schoenbach.xml"]
    )
    page.locator("#config-skip-btn").click()
    page.wait_for_url("**/explore.html*")
    expect(page.locator("#loading")).to_be_hidden()
    detail = page.locator("#letter-modal")
    for record in ("74", "schoenbach005.html"):
        page.evaluate(
            """async id => {
                const { showLetterDetail } = await import('./js/views/letters-view.js');
                showLetterDetail(id);
            }""",
            record,
        )
        expect(detail).to_be_visible()
        date = detail.locator('[data-evidence-field="date"]')
        detail.locator(".letter-evidence details > summary").press("Enter")
        source = detail.get_by_role("link", name="Metadatenquelle öffnen")
        licence = detail.get_by_role("link", name="Lizenz der Metadaten")
        if record == "74":
            expect(date).to_contain_text("6.11.1840 – 7.11.1840")
            expect(date).to_contain_text("Von der Edition als unsicher markiert.")
            expect(
                detail.locator('[data-evidence-status="no-edition"]')
            ).to_be_visible()
            expect(detail.locator('[data-evidence-link="edition"]')).to_have_count(0)
            expect(source).to_have_attribute(
                "href", "https://correspsearch.net/storage/avhumboldt/Bessel.xml"
            )
            expect(licence).to_have_attribute(
                "href", "https://creativecommons.org/licenses/by/4.0/"
            )
        else:
            expect(
                detail.locator('[data-evidence-field="destination"]')
            ).to_contain_text("Graz")
            expect(detail.locator('[data-evidence-link="edition"]')).to_have_attribute(
                "href", "https://schoenbach.acdh.oeaw.ac.at/schoenbach005.html"
            )
            expect(source).to_have_attribute(
                "href",
                "https://raw.githubusercontent.com/acdh-oeaw/schoenbach/main/cmif_schoenbach.xml",
            )
            expect(licence).to_have_attribute(
                "href", "https://creativecommons.org/publicdomain/zero/1.0/"
            )
        detail.get_by_role("button", name="Schließen").press("Enter")


def check(base: str) -> None:
    reference = expected()
    rows = [set().union(*years.values()) for years in reference]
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
                    urls.push(...Array.from(document.querySelectorAll('#results .record [data-evidence-link=edition]'), a => a.href));
                }
                return urls;
            }""")
            assert len(reached) == len(wanted) and set(reached) == wanted
            print(index, len(reached), "XML source links verified")
        page.get_by_role(
            "button", name="Julio de Urquijo Ybarra, 1913:", exact=False
        ).click()
        detail = page.locator('[data-letter="o:hsa.letter.654"]')
        detail.locator(":scope > details > summary").click()
        expect_hsa_evidence(detail, "o:hsa.letter.654")
        assert "o:hsa.letter.654" not in {url.rsplit("/", 1)[-1] for url in rows[0]}
        page.locator("#filter-title").click()
        page.select_option("#place", label="Saint-Jean-de-Luz")
        assert detail.count() == 1
        page.set_viewport_size({"width": 390, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        url = base.rstrip("/") + "/briefwechsel.html"
        check_year_selection(page, url, reference, touch=False)
        mobile = browser.new_page(
            viewport={"width": 390, "height": 844}, has_touch=True
        )
        check_year_selection(mobile, url, reference, touch=True)
        check_workspace(page, base, reference, atlas=False)
        check_workspace(page, base, reference, atlas=True)
        check_import_provenance(page, base)
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", nargs="?", default="http://localhost:8137")
    check(parser.parse_args().base)
