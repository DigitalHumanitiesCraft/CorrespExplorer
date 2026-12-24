# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Exercise the two time alternatives on HSA. Run with uv run and a screenshot folder.

This standalone browser check reuses the local smoke server. Compute targets from
the source file independently of the website's indexing and grouping code.
"""

import json
import sys
from collections import Counter
from datetime import date
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import Page, expect, sync_playwright
from smoke import DOCS, HSA, _loaded, _serve


def check(page: Page, base: str, output: Path, width: int) -> None:
    letters = json.loads((DOCS / "data/hsa-letters.json").read_bytes())["letters"]
    dates = Counter(
        row["date"]
        for row in letters
        if row.get("datePrecision") == "day" and not row.get("dateImplausible")
    )
    peak = max(dates, key=dates.get)
    year = peak[:4]
    expected = {key: n for key, n in dates.items() if key.startswith(year)}
    url = f"{base}explore.html?{HSA}&view="
    page.goto(url + "activity")
    _loaded(page)
    host = page.locator("#calendar-history")
    expect(host.locator("#activity-year-select")).to_have_value(year)
    assert host.evaluate("el => el.scrollWidth <= el.clientWidth")
    actual = host.locator("rect[data-date]").evaluate_all(
        "nodes => nodes.map(n => [n.dataset.date, Number(n.dataset.count)])"
    )
    assert dict(actual) == expected and len(actual) == len(expected)
    # The row of weeks under the days has rectangles of its own
    assert (
        host.locator("rect:not(.ch-week rect)").count()
        == date(int(year), 12, 31).timetuple().tm_yday
    )
    weeks = sum(int(text) for text in host.locator(".ch-week text").all_text_contents())
    assert weeks >= sum(expected.values()), "a week at a quarter's edge stands twice"
    weekdays = Counter()
    for iso, n in expected.items():
        weekdays[date.fromisoformat(iso).weekday()] += n
    for i, n in weekdays.items():
        expect(host.locator(f'[data-hit="weekday-{i}"]')).to_contain_text(str(n))
    page.screenshot(path=output / f"activity-{width}.png")
    first = host.locator("rect[data-date]").first
    first.focus()
    first.press("ArrowRight")
    expect(host.locator("rect[data-date]").nth(1)).to_be_focused()
    cell = host.locator(f'rect[data-date="{peak}"]')
    if width == 360:
        cell.tap()
    else:
        cell.press("Enter")
    expect(host.locator(".ch-results .ch-entry")).to_have_count(dates[peak])
    assert parse_qs(urlparse(page.url).query)["calendarDay"] == [peak]
    host.locator(".ch-results .ch-entry").first.click()
    expect(page.locator("#letter-modal")).to_be_visible()
    page.keyboard.press("Escape")
    page.reload()
    _loaded(page)
    expect(host.locator(".ch-results .ch-entry")).to_have_count(dates[peak])
    host.locator("[data-close]").click()
    expect(host.locator(".ch-results")).to_be_hidden()
    host.locator("#activity-year-select").select_option("1913")
    host.locator('[data-hit="partial"]').click()
    expect(host.locator(".ch-results")).to_contain_text("Vossler")
    host.locator("[data-close]").click()
    host.locator('[data-hit="weekday-0"]').click()
    expect(host.locator(".ch-results h3")).to_contain_text("Montag")
    page.go_back()
    expect(host.locator(".ch-results")).to_be_hidden()
    host.locator("#activity-year-select").select_option("all")
    expect(host.locator(".ch-grids")).to_have_count(4)
    host.locator(".ch-calendar > button").click()
    expect(host.locator(".ch-grids")).to_have_count(8)

    # The chronicle is a display of the letters, reached here by its former address
    page.goto(url + "chronik&year=1859")
    _loaded(page)
    chronicle = page.locator("#letters-chronicle")
    expect(page.locator("#letters-view .letter-calendar")).to_be_hidden()
    earliest = min(
        (row for row in letters if row.get("year") == 1859), key=lambda row: row["date"]
    )
    for layout in ("cards", "compact", "timeline"):
        page.locator("#chronicle-layout").select_option(layout)
        rows = chronicle.locator(f'.ch-list[data-layout="{layout}"] .ch-entry')
        expect(rows.first).to_contain_text(earliest["sender"]["name"])
        assert chronicle.evaluate("el => el.scrollWidth <= el.clientWidth")
        page.screenshot(path=output / f"chronik-{layout}-{width}.png")
        rows.first.press("Enter")
        expect(page.locator("#letter-modal-title")).to_contain_text(
            earliest["sender"]["name"]
        )
        page.keyboard.press("Escape")
    page.go_back()
    expect(chronicle.locator('.ch-list[data-layout="compact"]')).to_be_visible()
    page.go_forward()
    expect(chronicle.locator('.ch-list[data-layout="timeline"]')).to_be_visible()
    page.locator("#chronicle-enrich").press("Enter")
    expect(page.locator("#enrichment-modal")).to_be_visible()
    page.keyboard.press("Escape")
    page.goto(url + "chronik")
    _loaded(page)
    expect(chronicle.locator(".ch-entry")).to_have_count(50)
    chronicle.locator(":scope > button").click()
    expect(chronicle.locator(".ch-entry")).to_have_count(100)
    # The search of the letter list narrows the chronicle, the switch leads back to the list
    page.locator("#letter-search").fill("Spitzer")
    expect(chronicle.locator(".ch-entry").first).to_contain_text("Spitzer")
    page.locator("#letters-display").get_by_text("Liste", exact=True).click()
    expect(chronicle).to_be_hidden()
    expect(page.locator("#letters-list")).to_contain_text("Spitzer")
    print(
        width,
        peak,
        dates[peak],
        sum(expected.values()),
        earliest["id"],
        "passed",
        flush=True,
    )


def main() -> None:
    output = Path(sys.argv[1])
    output.mkdir(parents=True, exist_ok=True)
    server, base = _serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="chrome")
            failures = []
            for width, height in ((1366, 900), (360, 740), (320, 720), (390, 844)):
                page = browser.new_page(
                    viewport={"width": width, "height": height},
                    has_touch=width < 500,
                    is_mobile=width < 500,
                )
                page.set_default_timeout(6000)
                page.route("https://**", lambda route: route.abort())
                page.on("pageerror", lambda error: failures.append(str(error)))
                page.on(
                    "request",
                    lambda req: (
                        failures.append(req.url) if "wikidata.org" in req.url else None
                    ),
                )
                check(page, base, output, width)
                page.close()
            browser.close()
            assert not failures, failures
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
