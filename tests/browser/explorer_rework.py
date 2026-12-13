# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Check the HSA place route and browser history without external requests."""

import json
from collections import Counter
from pathlib import Path
from sys import argv
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import Page, expect, sync_playwright
from smoke import DOCS, HSA, _loaded, _serve


def visible_detail(page: Page) -> None:
    """Check actual bounds after history restoration, including the fixed chrome."""
    page.evaluate(
        "() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))"
    )
    bounds = page.evaluate("""() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const top = rect('.public-head').bottom;
        const bottom = Math.min(innerHeight, rect('#letters-drawer').top);
        return ['#place-detail-title','#place-detail-count','#place-filter-btn'].map(selector => {
            const box = rect(selector);
            const hit = document.elementFromPoint(box.x + box.width/2, box.y + box.height/2);
            return [selector, top, box.top, box.bottom, bottom, Boolean(hit?.closest(selector))];
        });
    }""")
    for _, top, start, end, bottom, hit in bounds:
        assert top <= start < end <= bottom and hit, bounds


def check(page: Page, base: str, output: Path, width: int) -> None:
    """Compare the detail and its letters with the local edition."""
    letters = json.loads((DOCS / "data/hsa-letters.json").read_bytes())["letters"]
    graz = "2778067"
    count = sum(
        item.get("year") == 1913
        and (item.get("place_sent") or {}).get("geonames_id") == graz
        for item in letters
    )
    assert count
    url = f"{base}explore.html?view=places&{HSA}&year=1913"
    page.goto(f"{base}explore.html?view=places&{HSA}&placeDetail={graz}")
    _loaded(page)
    total = sum(
        (item.get("place_sent") or {}).get("geonames_id") == graz for item in letters
    )
    expect(page.locator("#place-detail-count")).to_contain_text(
        f"{total:,}".replace(",", ".")
    )
    visible_detail(page)
    if width == 360:
        page.goto(f"{base}explore.html?view=places&{HSA}")
        _loaded(page)
        page.locator(f'[data-place-id="{graz}"]').tap()
        visible_detail(page)
        page.locator("#place-filter-btn").tap()
        expect(page.locator("#letters-view")).to_be_visible()
        page.go_back()
        expect(page.locator("#place-detail-title")).to_be_focused()
        visible_detail(page)
        page.screenshot(path=output / "graz-return-360.png")
    page.goto(f"{url}&placeDetail={graz}")
    _loaded(page)
    title = page.locator("#place-detail-title")
    expect(title).to_have_text("Graz")
    visible_detail(page)
    expect(page.locator("#place-detail-count")).to_contain_text(f"{count} von")
    page.screenshot(path=output / f"graz-{width}.png")
    if width == 390:
        page.locator("#place-filter-btn").click()
    else:
        page.locator("#place-filter-btn").press("Enter")
    expect(page.locator("#letters-view")).to_be_visible()
    query = parse_qs(urlparse(page.url).query)
    assert query["place"] == [graz] and query["year"] == ["1913"]
    assert "placeDetail" not in query
    expect(page.locator("#letters-drawer-count")).to_contain_text(f"{count} von")
    if width == 360:
        page.locator('[data-calendar-key="partial"]').tap(timeout=4000)
        letter = page.locator(
            '#lc-evidence-list [data-id="o:hsa.letter.2835"] .letter-toggle'
        )
        letter.tap(timeout=4000)
        expect(page.locator("#letter-modal")).to_be_visible()
    page.go_back()
    expect(page.locator("#letter-modal")).to_be_hidden()
    expect(title).to_be_visible()
    expect(title).to_be_focused()
    visible_detail(page)
    assert "place" not in parse_qs(urlparse(page.url).query)
    page.go_forward()
    expect(page.locator("#letters-view")).to_be_visible()
    page.goto(url)
    _loaded(page)
    card = page.locator(f'[data-place-id="{graz}"]')
    if width < 500:
        card.press("Enter")
    else:
        card.click()
    expect(title).to_be_visible()
    assert parse_qs(urlparse(page.url).query)["placeDetail"] == [graz]
    page.reload()
    _loaded(page)
    expect(title).to_be_visible()
    page.go_back()
    expect(title).to_be_hidden()
    page.goto(f"{url}&placeDetail=constructor")
    _loaded(page)
    expect(title).to_be_hidden()
    assert "placeDetail" not in parse_qs(urlparse(page.url).query)
    print(width, "Graz 1913", count, "letters, history and invalid key passed")


def open_overview(page: Page) -> None:
    """Use the visible view switch, including the compact Atlas picker."""
    if page.locator("#atlas-overview").is_visible():
        page.locator("#atlas-overview").press("Enter")
    else:
        page.locator("#atlas-view-select").select_option("overview")
    page.wait_for_url("**/explore.html?*")
    _loaded(page)
    expect(page.locator("#overview-view")).to_be_visible()


def workspace(page: Page, base: str, output: Path, width: int) -> None:
    """Check public records, local provenance and isolation between tabs."""
    page.set_default_timeout(8000)
    page.goto(base + "index.html")
    raw = json.loads((DOCS / "data/hsa-letters.json").read_bytes())["letters"]
    years = Counter(r["year"] for r in raw if r.get("year"))
    head = page.locator(".research-entry")
    expect(head.locator("[data-year]")).to_have_count(len(years))
    marks = head.locator("[data-year]").evaluate_all(
        "list => list.map(el => [+el.dataset.year,+el.dataset.count, parseFloat(getComputedStyle(el,'::before').height)])"
    )
    assert all(years[year] == count for year, count, _ in marks)
    assert max(marks, key=lambda mark: mark[2])[0] == years.most_common(1)[0][0]
    assert len({height for _, _, height in marks}) > 5
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.screenshot(path=output / f"home-{width}.png")
    page.goto(base + "atlas.html?dataset=hsa&view=time&from=1913&to=1913")
    expect(page.locator("#summary-count")).to_have_attribute(
        "data-count", str(years[1913])
    )
    open_overview(page)
    expect(page.locator("#letters-drawer-count")).to_contain_text(f"{years[1913]} von")
    assert parse_qs(urlparse(page.url).query)["yearMin"] == ["1913"]
    page.locator('[data-open="network"]').click()
    page.locator("#network-search").fill("Lacombe")
    person = page.locator(".ego-row__name").filter(has_text="Lacombe, Georges").first
    person.click()
    target = page.locator(".ego-row--centre .ego-row__count")
    count = sum(
        item.get("year") == 1913
        and any(
            (item.get(role) or {}).get("name") == "Lacombe, Georges"
            for role in ("sender", "recipient")
        )
        for item in raw
    )
    assert count > 0
    expect(target).to_contain_text(str(count))
    for group in ("time", "overview", "persons"):
        nav = page.locator(f'.view-group-btn[data-group="{group}"]')
        assert "person=" in nav.get_attribute("href")
        nav.press("Enter")
        expect(page.locator("#letters-drawer-count")).to_contain_text(f"{count} von")
    page.reload()
    _loaded(page)
    expect(target).to_contain_text(str(count))
    page.goto(base + "atlas.html")
    page.locator("#cmif").set_input_files(DOCS / "data/schoenbach.xml")
    expect(page.locator("#summary-count")).to_have_attribute("data-count", "5")
    open_overview(page)
    local = page.url
    assert "selection=" in local and "schoenbach" not in local
    expect(page.locator("#letters-drawer-count")).to_contain_text("5 Briefe")
    page.locator('[data-group="persons"]').click()
    page.locator('.view-btn[data-view="network"]').click()
    page.locator(".ego-row__name").first.click()
    assert set(parse_qs(urlparse(page.url).query)) <= {"view", "variant", "selection"}
    page.reload()
    _loaded(page)
    expect(page.locator("#network-view")).to_be_visible()
    browser = page.context.browser
    assert browser is not None
    other = browser.new_page()
    other.route("https://**", lambda route: route.abort())
    other.goto(local)
    expect(other.locator("#load-error")).to_be_visible()
    other.close()
    print(
        width,
        "public year and person",
        count,
        "local import, isolated selection passed",
    )


def main() -> None:
    """Keep local screenshots outside the web root."""
    output = Path(argv[1])
    output.mkdir(parents=True, exist_ok=True)
    server, base = _serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="chrome")
            errors = []
            for width, height in ((360, 740), (1366, 900), (390, 844), (320, 720)):
                page = browser.new_page(
                    viewport={"width": width, "height": height},
                    has_touch=width < 500,
                    is_mobile=width < 500,
                )
                page.route("https://**", lambda route: route.abort())
                page.on("pageerror", lambda error: errors.append(str(error)))
                check(page, base, output, width)
                if width in (360, 1366):
                    workspace(page, base, output, width)
                page.close()
            browser.close()
            assert not errors, errors
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
