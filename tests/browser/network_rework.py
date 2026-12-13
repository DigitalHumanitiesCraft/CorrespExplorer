# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Exercise shared HSA network links and compare the directory with the local export.

Run uv run tests/browser/network_rework.py. Screenshots stay in the local temp folder.
"""

import json
import re
import tempfile
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import Locator, Page, expect, sync_playwright
from smoke import DOCS, Smoke, _loaded, _serve

ROUTE = "explore.html?json=data/hsa-letters.json&view=network"
OUTPUT = Path(tempfile.gettempdir()) / "corresp-network"
CENTRE = "261931943"
PARTNER = "18030027"


def visible(target: Locator) -> None:
    """Include the fixed header and drawer, even after a redraw."""
    expect(target).to_be_visible()
    bounds = target.evaluate("""async el => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const box = el.getBoundingClientRect();
        const point = document.elementFromPoint(box.x + box.width/2, box.y + box.height/2);
        return [document.querySelector('.public-head').getBoundingClientRect().bottom,
            box.top, box.bottom, document.querySelector('#letters-drawer').getBoundingClientRect().top,
            el.contains(point)];
    }""")
    top, start, end, bottom, hit = bounds
    assert top <= start < end <= bottom + 1 and hit, bounds


def check(page: Page, base: str, width: int, exchanges: set[str]) -> None:
    """Check the circle, names, exchanges and history by touch or keyboard."""
    page.goto(base + ROUTE)
    _loaded(page)
    search = page.locator("#network-search")
    visible(search)
    assert page.locator("#network-view").evaluate(
        "el => el.scrollWidth <= el.clientWidth"
    )
    expect(page.locator(".ego-centre-key")).to_contain_text("Schuchardt")
    levels = page.locator("#network-levels")
    variants = levels.locator('[role="radio"]')
    expect(variants).to_have_count(3)
    expect(levels.locator("a")).to_have_count(3)
    expect(page.locator('a.view-group-btn[data-group="time"]')).to_have_count(1)
    for variant in variants.all():
        visible(variant)
    page.screenshot(path=OUTPUT / f"network-{width}.png")
    if width < 500:
        search.tap()
    name = page.locator(f'.ego-row[data-id="{PARTNER}"] [data-action="centre"]')
    search.fill("Urquijo")
    expect(page.locator(f'.ego-node[data-id="{PARTNER}"]')).to_have_class(
        re.compile(r"\bis-match\b")
    )
    visible(name)
    expect(page.locator("#network-search-status")).to_have_text("2 Treffer")
    page.screenshot(path=OUTPUT / f"search-{width}.png")
    if width < 500:
        name.tap()
    else:
        search.press("ArrowDown")
        expect(name).to_be_focused()
        name.press("Enter")
    selected = page.locator(
        f'.ego-row--centre[data-id="{PARTNER}"] [data-action="letters"]'
    )
    expect(selected).to_be_focused()
    expect(selected).to_contain_text(str(len(exchanges)))
    visible(selected)
    for link in levels.locator("a").all() + page.locator("a.view-group-btn").all():
        params = parse_qs(urlsplit(link.get_attribute("href")).query)
        assert params["person"] == [PARTNER], params
    if width < 500:
        selected.tap()
    else:
        selected.press("Enter")
    first = page.locator("#letters-drawer-list .letter-toggle").first
    expect(first).to_be_visible()
    if width < 500:
        first.tap()
    else:
        first.press("Enter")
    expect(page.locator("#letter-modal")).to_be_visible()
    source = page.locator(
        '#letter-modal a[href*="gams.uni-graz.at/o:hsa.letter."]'
    ).first
    assert source.get_attribute("href") in exchanges
    page.go_back()
    expect(page.locator("#letter-modal")).to_be_hidden()
    expect(page.locator("#letters-drawer-panel")).to_be_hidden()
    expect(selected).to_be_focused()
    visible(selected)
    page.go_back()
    expect(page.locator(".ego-centre-key")).to_contain_text("Schuchardt")
    assert "person" not in parse_qs(urlsplit(page.url).query)
    for link in levels.locator("a").all() + page.locator("a.view-group-btn").all():
        assert "person" not in parse_qs(urlsplit(link.get_attribute("href")).query)
    page.goto(base + ROUTE)
    _loaded(page)
    if width < 500:
        variants.nth(1).tap()
    else:
        variants.first.press("ArrowRight")
    expect(variants.nth(1)).to_have_attribute("aria-checked", "true")
    expect(variants.nth(1)).to_be_focused()
    visible(variants.nth(1))
    expect(page.locator(".ego-svg.ego--mentions")).to_be_visible()
    page.screenshot(path=OUTPUT / f"mentions-{width}.png")
    variants.nth(1).press("ArrowRight")
    expect(page.locator("#network-type")).to_be_visible()
    expect(variants.last).to_be_focused()
    visible(variants.last)
    print(
        width,
        len(exchanges),
        "letters, search, focus, history, levels passed",
        flush=True,
    )


def main() -> None:
    letters = json.loads((DOCS / "data/hsa-letters.json").read_bytes())["letters"]
    exchanges = {
        letter["url"]
        for letter in letters
        if {(letter.get(key) or {}).get("id") for key in ("sender", "recipient")}
        == {CENTRE, PARTNER}
    }
    assert exchanges
    OUTPUT.mkdir(exist_ok=True)
    server, base = _serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="chrome")
            errors = []
            for w, h in ((360, 740), (1280, 800), (390, 844), (320, 720)):
                page = browser.new_page(
                    viewport={"width": w, "height": h},
                    is_mobile=w < 500,
                    has_touch=w < 500,
                )
                page.set_default_timeout(6000)
                page.route("https://**", lambda route: route.abort())
                page.on("pageerror", lambda error: errors.append(str(error)))
                check(page, base, w, exchanges)
                page.close()
            assert not errors, errors
            smoke = Smoke(browser, base, 30)
            smoke.zoom_ego_network()
            smoke.shared_view_variants()
            smoke.reduced_motion_network()
            print("Zoom, shared variants and reduced motion passed")
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
