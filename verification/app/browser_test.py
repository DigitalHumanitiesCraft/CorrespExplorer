"""Use the new interface in a real browser and compare what it shows with counts from the prepared letters.

    python verification/app/browser_test.py [name ...]

The expected numbers come from docs/data/hsa-letters.json, which this script reads itself.
That this file agrees with the CMIF source is checked by verification/evaluation/holding_figures.py. The
letters shown are compared one by one, not only by their number.
"""

from __future__ import annotations

import json
import re
import sys
import threading
import traceback
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from itertools import pairwise
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
LETTERS = json.loads((ROOT / "docs/data/hsa-letters.json").read_text(encoding="utf-8"))[
    "letters"
]
IDS = [letter["id"] for letter in LETTERS]
READY = "document.documentElement.dataset.ready"
CENTRE = "Schuchardt, Hugo"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_: object) -> None:
        pass


def names(letter: dict) -> set[str]:
    return {(letter[side] or {}).get("name") for side in ("sender", "recipient")}


def topics(letter: dict) -> set[str]:
    return {s["label"] for s in (letter.get("mentions") or {}).get("subjects") or []}


def expected(
    person: str = "", topic: str = "", first: int = 0, last: int = 0
) -> set[str]:
    return {
        letter["id"]
        for letter in LETTERS
        if (not person or person in names(letter))
        and (not topic or topic in topics(letter))
        and (not first or (letter["date"] and first <= int(letter["date"][:4]) <= last))
    }


def shown(page: Page) -> set[str]:
    """The letters in the list, with every further part of it opened."""
    more = page.locator(".list li:last-child button.link")
    while more.count():
        more.click()
    numbers = page.eval_on_selector_all(
        "[data-letter]", "all => all.map(b => b.dataset.letter)"
    )
    return {IDS[int(n)] for n in numbers}


def heading(page: Page) -> str:
    return page.inner_text("h1").replace("×", "").strip()


def year_x(page: Page, year: int) -> float:
    box = page.locator("#band").bounding_box()
    return box["x"] + (year - 1859 + 0.5) / 69 * box["width"]


def row_y(page: Page, name: str) -> float:
    box = page.locator(f".row .name:text-is('{name}')").bounding_box()
    return box["y"] + 26


def settle(page: Page) -> None:
    page.wait_for_timeout(650)


def path_with_mouse(page: Page) -> None:
    page.click("text=Lacombe, Georges")
    settle(page)
    assert shown(page) == expected("Lacombe, Georges")
    page.locator("[data-letter]").nth(5).click()
    settle(page)
    number = IDS.index(re.search(r"letter=([^&]+)", page.url)[1].replace("%3A", ":"))
    link = page.locator(".read")
    assert link.get_attribute("href") == LETTERS[number]["url"], link.get_attribute(
        "href"
    )
    assert link.get_attribute("rel") == "noopener"
    page.click("#letter-back")
    settle(page)
    assert "524" in heading(page)


def path_with_keyboard(page: Page) -> None:
    for _ in range(30):
        page.keyboard.press("Tab")
        if page.evaluate("document.activeElement.classList.contains('name')"):
            break
    assert page.evaluate("document.activeElement.textContent") == "Lacombe, Georges"
    page.keyboard.press("ArrowDown")
    page.keyboard.press("ArrowDown")
    assert page.evaluate("document.activeElement.textContent") == "Spitzer, Leo"
    page.keyboard.press("ArrowRight")
    spoken = page.inner_text("#live")
    year = int(re.search(r"\d{4}", spoken)[0])
    page.keyboard.press("Enter")
    settle(page)
    assert shown(page) == expected("Spitzer, Leo", first=year, last=year), spoken
    page.locator("[data-letter]").first.focus()
    page.keyboard.press("Enter")
    settle(page)
    assert page.evaluate("document.activeElement !== document.body"), (
        "focus is lost in the letter"
    )
    assert page.locator(".read").count() == 1
    page.keyboard.press("Escape")
    settle(page)
    assert page.evaluate("document.activeElement.dataset.letter"), (
        "focus does not return to the list"
    )
    page.keyboard.press("Escape")
    settle(page)
    assert "11" in heading(page) and "576" in heading(page)


def many_rows_with_keyboard(page: Page) -> None:
    page.locator(".row .name").first.focus()
    for _ in range(12):
        page.keyboard.press("PageDown")
    name = page.evaluate("document.activeElement.textContent")
    box = page.evaluate("document.activeElement.getBoundingClientRect().toJSON()")
    area = page.locator("#rows").bounding_box()
    assert area["y"] - 2 <= box["y"] and box["bottom"] <= area["y"] + area["height"], (
        name
    )
    page.keyboard.press("Enter")
    settle(page)
    assert shown(page) == expected(name), name


def topic_in_a_year(page: Page) -> None:
    page.fill("#search-input", "Portugiesisch")
    page.locator(".option", has_text=re.compile("Thema|Topic")).first.click()
    settle(page)
    assert shown(page) == expected(topic="Portugiesisch")
    page.mouse.click(year_x(page, 1887), row_y(page, "Cornu, Julius"))
    settle(page)
    want = expected("Cornu, Julius", "Portugiesisch", 1887, 1887)
    assert len(want) > 1 and shown(page) == want, (heading(page), len(want))
    page.go_back()
    settle(page)
    # A year in which the two wrote about other things leads to all their letters on the topic
    assert not expected("Cornu, Julius", "Portugiesisch", 1912, 1912)
    page.mouse.click(year_x(page, 1912), row_y(page, "Cornu, Julius"))
    settle(page)
    assert shown(page) == expected("Cornu, Julius", "Portugiesisch")


def click_and_drag_in_a_row(page: Page) -> None:
    y = row_y(page, "Urquijo Ybarra, Julio de")
    page.mouse.move(year_x(page, 1910), y)
    page.mouse.down()
    page.mouse.move(year_x(page, 1912), y, steps=4)
    page.mouse.up()
    settle(page)
    assert shown(page) == expected("Urquijo Ybarra, Julio de", first=1910, last=1912)


def drag_in_the_band(page: Page) -> None:
    box = page.locator("#band").bounding_box()
    y = box["y"] + 40
    page.mouse.move(year_x(page, 1914), y)
    page.mouse.down()
    page.mouse.move(year_x(page, 1918), y, steps=4)
    page.mouse.up()
    settle(page)
    assert shown(page) == expected(first=1914, last=1918)
    assert (page.input_value("#from-year"), page.input_value("#to-year")) == (
        "1914",
        "1918",
    )


def years_by_typing(page: Page) -> None:
    page.fill("#from-year", "1890")
    page.locator("#from-year").press("Enter")
    settle(page)
    page.fill("#to-year", "1891")
    page.locator("#to-year").press("Enter")
    settle(page)
    assert shown(page) == expected(first=1890, last=1891)


def an_empty_year_chooses_the_exchange(page: Page) -> None:
    page.mouse.click(year_x(page, 1870), row_y(page, "Lacombe, Georges"))
    settle(page)
    assert shown(page) == expected("Lacombe, Georges")


def one_step_back(page: Page) -> None:
    page.evaluate("document.getElementById('rows').scrollTop = 900")
    page.wait_for_timeout(100)
    first = page.url
    page.locator(".row .name").nth(3).click()
    settle(page)
    assert page.url != first
    page.go_back()
    settle(page)
    assert "576" in heading(page)
    assert page.evaluate("document.getElementById('rows').scrollTop") == 900


def parts_can_be_removed(page: Page) -> None:
    page.click("text=Lacombe, Georges")
    settle(page)
    page.locator("#ticks button", has_text="1910").click()
    settle(page)
    assert shown(page) == expected("Lacombe, Georges", first=1910, last=1919)
    page.locator("h1 .remove").first.click()
    settle(page)
    assert shown(page) == expected(first=1910, last=1919)


def further_persons(page: Page) -> None:
    page.click("text=Lacombe, Georges")
    settle(page)
    page.locator(".row .add").first.click()
    settle(page)
    want = expected("Lacombe, Georges") | expected("Urquijo Ybarra, Julio de")
    assert shown(page) == want
    assert page.locator(".row.pinned").count() == 2


def language_keeps_the_choice(page: Page) -> None:
    page.click("text=Lacombe, Georges")
    settle(page)
    before = shown(page)
    query = re.sub(r"lang=\w+", "", page.url)
    other = page.locator("#languages [aria-pressed=false]")
    code = other.get_attribute("lang")
    other.click()
    settle(page)
    assert page.get_attribute("html", "lang") == code
    assert shown(page) == before
    assert re.sub(r"lang=\w+", "", page.url) == query
    assert f"lang={code}" in page.url
    words = {"de": "Briefe zwischen", "en": "letters between"}[code]
    assert words in heading(page) and words in page.title()


def everything_has_a_name(page: Page) -> None:
    for query in ("", "?person=34446283", "?letter=o:hsa.letter.654"):
        page.goto(page.url.split("?")[0] + query)
        page.wait_for_function(READY)
        nameless = page.evaluate("""() => [...document.querySelectorAll('button, a, input, select, [role]')]
            .filter(e => e.offsetParent && !(e.getAttribute('aria-label') || e.textContent.trim()
                || e.labels?.length || e.getAttribute('role') === 'presentation'))
            .map(e => e.outerHTML.slice(0, 120))""")
        assert not nameless, nameless
        small = page.evaluate("""() => [...document.querySelectorAll('*')].filter(e => e.offsetParent
            && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
            && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.outerHTML.slice(0, 120))""")
        assert not small, small


CONTRAST = """() => {
    const lin = v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const rgba = text => (text.match(/[\\d.]+/g) || []).map(Number);
    const ground = e => { for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > 0.99) return c; } return [255, 255, 255]; };
    const low = [];
    for (const e of document.querySelectorAll('*')) {
        if (!e.offsetParent || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        const [a, b] = [lum(rgba(getComputedStyle(e).color)), lum(ground(e))];
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        if (ratio < 4.5) low.push([ratio.toFixed(2), e.className, e.textContent.slice(0, 40)]);
    }
    return low;
}"""


def text_has_contrast(page: Page) -> None:
    for query in ("", "?person=34446283", "?letter=o:hsa.letter.654"):
        page.goto(page.url.split("?")[0] + query)
        page.wait_for_function(READY)
        low = page.evaluate(CONTRAST)
        assert not low, low


TEXT_HEIGHT = """node => {
    const text = document.createRange();
    text.selectNodeContents(node);
    return text.getBoundingClientRect().height;
}"""


def fits_every_window(page: Page) -> None:
    base = page.url.split("?")[0]
    # 640 x 400 is a window of 1280 x 800 at 200 percent zoom
    sizes = (
        (1280, 720),
        (1366, 768),
        (1440, 900),
        (1920, 1080),
        (640, 400),
        (390, 844),
        (360, 740),
    )
    for width, height in sizes:
        page.set_viewport_size({"width": width, "height": height})
        for query in ("", "?person=34446283", "?letter=o:hsa.letter.654"):
            page.goto(base + query)
            page.wait_for_function(READY)
            page.wait_for_timeout(100)
            wide = page.evaluate("document.documentElement.scrollWidth")
            assert wide <= width, (width, query, wide)
            if width > 760 and not query:
                label = page.locator("#strip-label")
                # Two lines have room above the strip, a third would run into it
                assert label.evaluate(TEXT_HEIGHT) <= 34, label.inner_text()
            if width > 760:
                rows = page.evaluate("document.querySelectorAll('.row .name').length")
                assert rows >= 3, (width, height, query, rows)
                assert (
                    page.evaluate("document.documentElement.scrollHeight") <= height
                ), (width, height)
            else:
                ticks = page.eval_on_selector_all(
                    ".ticks > *", "all => all.map(t => t.getBoundingClientRect()).map(b => [b.left, b.right])"
                )  # fmt: skip
                assert all(a[1] <= b[0] + 1 for a, b in pairwise(ticks)), (width, ticks)  # fmt: skip
            if width <= 760 and "letter" not in query:
                # On a phone the years use the whole width, and a name stands above its marks
                assert page.evaluate("band.getBoundingClientRect().right") > width - 20
                assert (
                    page.locator(".row .name").first.bounding_box()["height"] <= 26
                ), (width, query)


def nothing_from_elsewhere(page: Page) -> None:
    hosts = set()
    page.on("request", lambda request: hosts.add(request.url.split("/")[2]))
    page.reload()
    page.wait_for_function(READY)
    page.click("text=Lacombe, Georges")
    settle(page)
    assert hosts == {page.url.split("/")[2]}, hosts


def undated_letters(page: Page) -> None:
    page.locator(".row .undated").first.click()
    settle(page)
    want = {
        i for i in expected("Lacombe, Georges") if not LETTERS[IDS.index(i)]["date"]
    }
    assert shown(page) == want and len(want) == 9
    page.locator("[data-letter]").first.click()
    settle(page)
    assert page.locator(".read").count() == 1


def search(page: Page, text: str) -> None:
    page.fill("#search-input", text)
    page.keyboard.press("Enter")
    settle(page)


def one_side_and_shares(page: Page) -> None:
    """Letters of one side only are named as such, and a topic stands beside the letters that have topics."""
    search(page, "Pogatscher")
    note = page.inner_text("#note")
    name = "Schuchardt"
    assert any(s in note for s in (f"nur Briefe an {name}", f"Only letters to {name}"))
    page.keyboard.press("Escape")
    settle(page)
    search(page, "Lacombe")
    assert "nur Briefe" not in page.inner_text("#note")
    assert "Only letters" not in page.inner_text("#note")
    page.keyboard.press("Escape")
    settle(page)
    page.goto(page.url.split("?")[0] + PORTUGUESE)
    page.wait_for_function(READY)
    eighties = [
        letter
        for letter in LETTERS
        if letter["date"] and "1880" <= letter["date"][:4] <= "1889" and topics(letter)
    ]
    some = [letter for letter in eighties if "Portugiesisch" in topics(letter)]
    text = page.locator(".ticks button", has_text="1880").inner_text()
    assert re.findall(r"\d+", re.sub(r"(?<=\d)[.,](?=\d)", "", text)) == [
        "1880", str(len(some)), str(len(eighties))
    ], text  # fmt: skip


PORTUGUESE = "?topic=http%3A%2F%2Flexvo.org%2Fid%2Fiso639-3%2Fpor"

TESTS = [
    path_with_mouse, path_with_keyboard, many_rows_with_keyboard, topic_in_a_year, click_and_drag_in_a_row,
    drag_in_the_band, years_by_typing, an_empty_year_chooses_the_exchange, one_step_back, parts_can_be_removed,
    further_persons, language_keeps_the_choice, everything_has_a_name, text_has_contrast, fits_every_window,
    nothing_from_elsewhere, undated_letters, one_side_and_shares,
]  # fmt: skip


def first_language(browser: object, address: str) -> list[str]:
    failed = []
    for locale, code in (("de-AT", "de"), ("en-US", "en"), ("fr-FR", "en")):
        page = browser.new_context(locale=locale).new_page()
        page.goto(address)
        page.wait_for_function(READY)
        if page.get_attribute("html", "lang") != code:
            failed.append(f"first language for {locale}")
        page.close()
    return failed


LOCALES = ["de-AT", "en-GB"]


def main() -> None:
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(Quiet, directory=ROOT / "docs")
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    address = f"http://127.0.0.1:{server.server_port}/app/"
    # Languages and names of tests can be given, so that parts can run side by side
    locales = [a for a in sys.argv[1:] if a in LOCALES] or LOCALES
    names = [a for a in sys.argv[1:] if a not in LOCALES]
    chosen = [test for test in TESTS if not names or test.__name__ in names]
    failed = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        failed += first_language(browser, address)
        for locale in locales:
            for test in chosen:
                context = browser.new_context(
                    viewport={"width": 1280, "height": 800}, locale=locale
                )
                page = context.new_page()
                errors: list[str] = []
                page.on(
                    "pageerror", lambda error, errors=errors: errors.append(str(error))
                )
                page.on("console", lambda m, errors=errors: errors.append(m.text) if m.type == "error" else None)  # fmt: skip
                try:
                    page.goto(address)
                    page.wait_for_function(READY)
                    test(page)
                    assert not errors, errors
                    print("ok  ", locale, test.__name__)
                except Exception:  # noqa: BLE001 - every kind of failure is reported and counted
                    failed.append(f"{locale} {test.__name__}")
                    print("FAIL", locale, test.__name__)
                    traceback.print_exc(limit=-1)
                context.close()
        browser.close()
    print(f"{len(failed)} failed", *failed, sep="\n  ")
    sys.exit(bool(failed))


if __name__ == "__main__":
    main()
