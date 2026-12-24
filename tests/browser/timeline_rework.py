# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Verify the published timeline route against the local HSA export, offline."""

import json
import tempfile
from collections import Counter
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import Page, expect, sync_playwright
from smoke import DOCS, Smoke, _loaded, _serve

ROUTE = "explore.html?view=timeline&json=data%2Fhsa-letters.json"
OUTPUT = Path(tempfile.gettempdir()) / "corresp-timeline-1312"


def check(page: Page, base: str, width: int, letters: list[dict]) -> None:
    """Compare disjoint time bins, then choose a year and verify its original letter."""
    years = Counter(letter["year"] for letter in letters)
    undated = years.pop(None)
    peak, high = years.most_common(1)[0]
    page.goto(base + ROUTE)
    _loaded(page)
    expect(page.locator(".tv-peak")).to_have_text(f"{peak} ({high})")
    expect(page.locator("#timeline-undated-bin .tv-bin__count")).to_have_text(
        str(undated)
    )
    expect(page.locator("#tv-year")).to_have_value("")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.locator("#timeline-view").evaluate(
        "el => el.scrollWidth <= el.clientWidth"
    )
    rows = page.locator("#timeline-table tbody tr").evaluate_all(
        "rows => rows.map(row => [...row.cells].slice(0,2).map(c => c.textContent))"
    )
    assert {int(y): int(n) for y, n in rows if y.isnumeric()} == dict(years)
    source = next(item for item in letters if item["id"] == "o:hsa.letter.2835")
    centre = source["sender"]["id"]
    label = page.locator("#tv-unit").inner_text()
    assert label.startswith("Schreibrichtung je ")
    annual = label.endswith("Jahr")
    assert annual or label.endswith("Quartal"), label
    counts = Counter()
    for letter in letters:
        if not letter["year"]:
            continue
        if not annual and letter["datePrecision"] == "year":
            counts["excluded"] += 1
        elif (letter.get("sender") or {}).get("id") == centre:
            counts["out"] += 1
        else:
            assert (letter.get("recipient") or {}).get("id") == centre
            counts["in"] += 1
    assert sum(counts.values()) + undated == len(letters)
    observed = [
        int(value.split()[0].replace(".", ""))
        for value in page.locator(".tv-side").all_text_contents()
    ]
    assert observed == [counts["out"], counts["in"]], (observed, counts)
    sign = page.locator("#tv-unplaced")
    note = page.locator("#tv-unplaced-note")
    if counts["excluded"]:
        expect(note).to_be_hidden()
        sign.focus()
        page.keyboard.press("Enter")
        expect(note).to_be_visible()
        expect(note).to_contain_text(str(counts["excluded"]))
        page.keyboard.press("Escape")
        expect(note).to_be_hidden()
        expect(sign).to_be_focused()
    else:
        expect(sign).to_be_hidden()
    assert page.locator(".tv-guide").count() >= 2
    for part in page.locator(".tv-side").all():
        assert part.evaluate("el => el.scrollWidth <= el.clientWidth")
    assert page.locator("#tv-figure").evaluate("""el => {
        const profile = document.querySelector('#timeline-chart').getBoundingClientRect();
        const detail = el.getBoundingClientRect();
        return Math.abs(profile.left-detail.left) < 2 && Math.abs(profile.right-detail.right) < 2;
    }""")
    page.screenshot(path=OUTPUT / f"timeline-{width}.png")
    page.locator("#tv-year").select_option(str(source["year"]))
    expect(page.locator("#tv-unit")).to_have_text("Einzelne Briefe")
    expect(page.locator("#tv-marks button")).to_have_count(years[source["year"]])
    # Single letters are all drawn; how the open rings are dated stands below the figure
    expect(sign).to_be_hidden()
    note = page.locator("#tv-detail-note")
    for precision, unit in (("month", "Monat"), ("year", "Jahr")):
        n = sum(
            item["year"] == source["year"] and item["datePrecision"] == precision
            for item in letters
        )
        expect(note).to_contain_text(f"{n} nur {unit}")
    if width == 360:
        page.locator("#tv-marks button").first.press("End")
        expect(page.locator("#tv-marks button").last).to_be_focused()
        assert page.evaluate("""() => {
            const box = selector => document.querySelector(selector).getBoundingClientRect();
            const point = box('.tv-mark:focus');
            return point.bottom + 8 < box('#letters-drawer').top
                && point.top - 8 > box('.public-head').bottom;
        }""")
        page.screenshot(path=OUTPUT / f"end-{width}.png")
    query = parse_qs(urlsplit(page.url).query)
    assert query["yearMin"] == query["yearMax"] == [str(source["year"])]
    page.reload()
    _loaded(page)
    expect(page.locator("#tv-year")).to_have_value(str(source["year"]))
    page.locator("#tv-year").select_option("")
    expect(page.locator("#tv-unit")).to_have_text(label)
    print(width, label, dict(counts), "undated", undated, flush=True)


def main() -> None:
    """Run both the direct route and the year-only letter from the existing suite."""
    letters = json.loads((DOCS / "data/hsa-letters.json").read_bytes())["letters"]
    assert len({letter["id"] for letter in letters}) == len(letters)
    OUTPUT.mkdir(exist_ok=True)
    server, base = _serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="chrome")
            errors = []
            for width, height in (
                (1366, 900),
                (1280, 800),
                (390, 844),
                (360, 740),
                (320, 680),
            ):
                page = browser.new_page(
                    viewport={"width": width, "height": height},
                    has_touch=width < 500,
                    is_mobile=width < 500,
                )
                page.route("https://**", lambda route: route.abort())
                page.on("pageerror", lambda error: errors.append(str(error)))
                check(page, base, width, letters)
                page.close()
            assert not errors, errors
            smoke = Smoke(browser, base, 30)
            smoke.timeline_letter_evidence()
            smoke.drawer_keeps_the_view()
            smoke.off_axis_replaces_year()
            browser.close()
            print("Letter, drawer and off-axis paths passed", OUTPUT)
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
