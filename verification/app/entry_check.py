"""Use the entry in a real browser and compare what it shows with its data.

    python -X utf8 verification/app/entry_check.py [part ...]

Starts its own server on a free port and runs the parts below side by side, about one minute in all. The
tests use the editions of docs/app/data/entry and never ask another site: what leaves the own server is
stopped and counted as an error. Opening is tried with the copies in docs/app/data/editions, which are not
in Git; without them that part says so. The order on the picture is checked by entry.test.mjs.
"""

import json
import re
import sys
import threading
import traceback
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from gzip import decompress
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, urlparse

from playwright.sync_api import Browser, Page, TimeoutError, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "docs" / "app" / "data"
ENTRY = json.loads((DATA / "entry" / "editions.json").read_text(encoding="utf-8"))
EDITIONS = ENTRY["editions"]
PERSONS = json.loads((DATA / "entry" / "persons.json").read_text(encoding="utf-8"))
STAGE = json.loads((DATA / "entry" / "stage.json").read_text(encoding="utf-8"))["people"]
INDEX = DATA / "editions" / "index.json"
COPIES = json.loads(INDEX.read_text(encoding="utf-8"))["copies"] if INDEX.exists() else []
GOETHE = "d-nb.info/gnd/118540238"
PLAIN = "!document.body.matches('.panel, .zoomed')"
DRAWN = "#stage:not([aria-busy])"
DESKTOP = {"width": 1280, "height": 800}
PHONE = {"width": 390, "height": 844}
# Listeners on window and document that were added by the entry and are still there
WATCH = """
const live = window.entryListeners = new Set();
for (const target of [window, document]) {
  const add = target.addEventListener.bind(target), drop = target.removeEventListener.bind(target);
  target.addEventListener = (type, run, options) => {
    if (/\\/js\\/entry/.test(new Error().stack)) {
      const one = { type, run };
      live.add(one);
      options?.signal?.addEventListener('abort', () => live.delete(one));
    }
    return add(type, run, options);
  };
  target.removeEventListener = (type, run, options) => {
    for (const one of live) if (one.type === type && one.run === run) live.delete(one);
    return drop(type, run, options);
  };
}
"""
OVERLAP = """() => {
  const texts = '#names button, #search, #info h1, #info p, #title, #sum, #undated, #more p';
  const boxes = [...document.querySelectorAll(texts)].filter(node => node.offsetWidth)
    .map(node => [node.textContent.trim() || node.id, node.getBoundingClientRect()]);
  const out = [];
  boxes.forEach(([name, a], i) => {
    if (a.left < 0 || a.right > innerWidth + .5) out.push(`outside ${name}`);
    for (const [other, b] of boxes.slice(i + 1)) {
      const beside = a.left >= b.right - 1 || a.right <= b.left + 1;
      if (!beside && a.top < b.bottom - 3 && a.bottom > b.top + 3) out.push(`${name} / ${other}`);
    }
  });
  return out;
}"""
CUT = """() => [...document.querySelectorAll('.list b, .rows b')]
  .filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.textContent)"""
DROP = """xml => {
  const data = new DataTransfer();
  data.items.add(new File([xml], 'letters.xml', { type: 'text/xml' }));
  for (const type of ['dragenter', 'dragover', 'drop']) {
    const event = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data });
    document.querySelector('#stage').dispatchEvent(event);
  }
}"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_: object) -> None:
        pass


class Server(ThreadingHTTPServer):
    request_queue_size = 64


def german(number: int) -> str:
    return f"{number:,}".replace(",", ".")


def off_axis(edition: dict) -> int:
    return edition["noYear"] + edition["farYears"]


def of_edition(source: str) -> str:
    return "edition=" + quote(source, safe="")


class Reader:
    """One browser window with the entry in it. Collects what is wrong."""

    def __init__(self, browser: Browser, base: str, name: str, **options: object) -> None:
        self.browser, self.base, self.name, self.options = browser, base, name, options
        self.found: list[str] = []
        self.checks = 0
        self.page = self.window(DESKTOP)

    def window(self, size: dict, **more: object) -> Page:
        context = self.browser.new_context(viewport=size, **{**self.options, **more})
        context.add_init_script(WATCH)
        context.route(lambda url: not url.startswith(self.base), self.refuse)
        page = context.new_page()
        page.set_default_timeout(15000)
        page.on("pageerror", lambda error: self.found.append(f"script error: {error}"))
        return page

    def refuse(self, route: object) -> None:
        self.found.append(f"request to another site: {route.request.url}")
        route.abort()

    def check(self, name: str, right: bool, seen: object = "") -> None:
        self.checks += 1
        if not right:
            self.found.append(f"{name}: {seen}")

    def open(self, query: str = "", page: Page | None = None) -> None:
        page = page or self.page
        page.goto(f"{self.base}/app/?{query + '&' if query else ''}{'' if 'lang=' in query else 'lang=de'}")
        page.wait_for_selector(DRAWN, state="attached")

    def until(self, condition: str, name: str) -> None:
        try:
            self.page.wait_for_function(condition, timeout=6000)
            self.check(name, True)
        except TimeoutError:
            self.check(name, False, f"{self.page.url} {self.page.inner_text('#page')[:120]!r}")

    def state(self) -> dict:
        """What the address holds, without the language."""
        query = parse_qs(urlparse(self.page.url).query)
        return {key: value[0] for key, value in query.items() if key != "lang"}

    def text(self, selector: str = "#info") -> str:
        return re.sub(r"\s+", " ", self.page.inner_text(selector)).strip()

    def at(self, name: str, **state: str) -> None:
        self.page.wait_for_selector(DRAWN, state="attached")
        self.check(name, self.state() == state, self.page.url)


def check_start(r: Reader) -> None:
    """Totals, names, sizes, no name over another, in both languages and on three screens."""
    total, lost = sum(e["letters"] for e in EDITIONS), sum(off_axis(e) for e in EDITIONS)
    r.open()
    intro = r.text("#intro")
    r.check("title", "Veröffentlichte Briefwechsel" in intro, intro)
    r.check("total", f"{german(total)} Briefnachweise in {len(EDITIONS)} Editionen" in intro, intro)
    r.check("letters off the axis", f"davon {german(lost)} ohne eindeutiges Jahr" in intro, intro)
    years = {e["source"]: sum(e["years"]) for e in EDITIONS}
    drawn = [sum(years[s] for s in p["editions"]) for p in STAGE]
    names = r.page.eval_on_selector_all(
        "#names button",
        "b => b.map(x => [+x.dataset.i, parseFloat(getComputedStyle(x).fontSize), x.innerText])",
    )
    wanted = [22 if drawn[i] > 12000 else 17 if drawn[i] > 4000 else 14 for i, *_ in names]
    r.check("names as large as their letters are many", [size for _, size, _ in names] == wanted, names)
    largest = sorted(range(len(STAGE)), key=lambda i: -drawn[i])[: len(names)]
    r.check(
        "the names are those with most letters", {i for i, *_ in names} == set(largest) and len(names) > 20
    )
    leibniz = next((text for *_, text in names if "Leibniz" in text), "")
    r.check("Leibniz states what is missing", re.search(r"\+ [\d.]+ ohne Jahr", leibniz) is not None, leibniz)

    r.open("lang=en")
    r.check("English total", f"{total:,} letter records" in r.text("#intro"), r.text("#intro"))
    for size in (DESKTOP, {"width": 1440, "height": 900}, {"width": 1920, "height": 1080}):
        r.page.set_viewport_size(size)
        for query in (
            "lang=de",
            "lang=en",
            "years=1780-1820",
            "years=1500-1599",
            f"person={GOETHE}",
            "show=undated",
        ):
            r.open(query)
            overlaps = r.page.evaluate(OVERLAP)
            r.check(f"no overlap {query} {size['width']}", not overlaps, overlaps)
    r.page.set_viewport_size(DESKTOP)
    r.open()
    r.page.set_viewport_size({"width": 1100, "height": 700})
    r.until("document.querySelector('canvas').clientWidth === 1100", "the picture follows the window")

    phone = r.window(PHONE, has_touch=True, is_mobile=True)
    r.open(page=phone)
    r.check("phone, no overlap", not phone.evaluate(OVERLAP), phone.evaluate(OVERLAP))
    r.check(
        "phone, no sideways scrolling", phone.evaluate("document.documentElement.scrollWidth <= innerWidth")
    )
    first = phone.eval_on_selector_all(
        "#names button",
        "b => b.filter(x => x.getBoundingClientRect().bottom <= innerHeight).map(x => x.innerText)",
    )
    r.check(
        "phone, the largest names on the first screen", {"Goethe", "Haeckel", "Lavater"} <= set(first), first
    )
    phone.tap('#names button:has-text("Goethe")')
    phone.wait_for_selector(".list")
    r.check(
        "phone, no sideways scrolling in a list",
        phone.evaluate("document.documentElement.scrollWidth <= innerWidth"),
    )


def check_editions(r: Reader) -> None:
    """Every edition shows its data, and says truly whether it can be opened."""
    copied = {copy["source"] for copy in COPIES}
    r.open()
    wrong = []
    for edition in EDITIONS:
        # As following a link does, only without a click
        r.page.evaluate(
            "to => import('./js/route.js').then(route => route.go({ edition: to }))", edition["source"]
        )
        r.page.wait_for_function(
            "to => new URLSearchParams(location.search).get('edition') === to"
            f" && document.querySelector('{DRAWN}')"
            " && [...document.querySelectorAll('#info dd a')].some(a => a.getAttribute('href') === to)",
            arg=edition["source"],
        )
        seen = r.text()
        first, last = edition["first"], edition["first"] and edition["first"] + len(edition["years"]) - 1
        wanted = [
            f"{german(edition['letters'])} Briefnachweis",
            f"{german(edition['persons'])} Person",
            "ohne Jahr" if first is None else str(first) if first == last else f"{first}\N{EN DASH}{last}",
            *(german(main[1]) for main in edition["main"]),
            re.sub(r"\s+", " ", edition["provider"]).strip(),
        ]
        opens = edition["direct"] or edition["source"] in copied
        right = all(text in seen for text in wanted) and ("Briefnachweise öffnen" in seen) == opens
        if not right or ("Hier nicht zu öffnen" in seen) == opens or r.page.evaluate(CUT):
            wrong.append((edition["source"], seen[:200]))
    r.check(f"all {len(EDITIONS)} editions show their data", not wrong, wrong[:3])

    # An application shipped without copies tells the truth by itself
    page = r.window(DESKTOP)
    page.route("**/data/editions/index.json", lambda route: route.fulfill(status=404))
    refused = next(e for e in EDITIONS if not e["direct"])
    readable = next(e for e in EDITIONS if e["direct"])
    for edition, buttons in ((refused, 0), (readable, 1)):
        r.open(of_edition(edition["source"]), page)
        r.check(f"without copies {edition['title']}", page.locator(".go").count() == buttons)


def check_steps(r: Reader) -> None:
    """Search, lists, periods and panels, each undone by Escape and back, redone by forward."""
    page = r.page
    r.open()
    page.click("#q")
    page.keyboard.type("Göthe")
    page.wait_for_selector("#hit0")
    r.check("umlaut folded", "Johann Wolfgang von Goethe" in page.inner_text("#hit0"))
    page.keyboard.press("Enter")
    page.wait_for_selector(".list")
    r.at("search leads to the person", person=GOETHE)
    r.check("focus on the title", page.evaluate("document.activeElement.tagName") == "H1")
    entries = next(p for p in PERSONS["persons"] if p[0] == GOETHE)[2:]
    shown = page.locator(".list a:not(.rest)").count()
    left = sorted((n for _, n, _ in entries), reverse=True)[shown:]
    rest = f"{len(left)} weitere Editionen, {german(sum(left))} Briefnachweise"
    r.check("the list states what it leaves out", r.text(".rest") == rest, r.text(".rest"))
    page.click(".rest")
    page.wait_for_function("document.querySelectorAll('.list a').length > 20")
    r.at("whole list", person=GOETHE, all="1")
    rows = page.eval_on_selector_all(".list a", "a => a.map(x => x.innerText.replace(/\\s+/g, ' '))")
    letters = {e["source"]: e["letters"] for e in EDITIONS}
    wanted = sorted(f"{german(n)} von {german(letters[PERSONS['sources'][k]])}" for k, n, _ in entries)
    seen = sorted(match[0] for row in rows if (match := re.search(r"[\d.]+ von [\d.]+$", row)))
    r.check("the person in all editions with their share", seen == wanted, seen[:5])
    page.keyboard.press("Escape")
    page.wait_for_selector(".rest")
    r.at("Escape shortens the list", person=GOETHE)
    page.click(".list a >> nth=0")
    page.wait_for_selector(".rows")
    edition = r.state().get("edition", "")
    r.at("a row opens the edition", person=GOETHE, edition=edition)
    r.check("a stable address", edition.startswith("http"), edition)
    page.go_back()
    page.wait_for_selector(".list")
    r.at("back to the list", person=GOETHE)
    page.go_forward()
    page.wait_for_selector(".rows")
    r.at("forward to the edition", person=GOETHE, edition=edition)
    page.keyboard.press("Escape")
    page.wait_for_selector(".list")
    page.click("#close")
    r.until("!new URLSearchParams(location.search).has('person')", "the cross closes the person")
    r.at("at the start again")

    page.click("#q")
    page.keyboard.type(ENTRY["unavailable"][0]["title"][:22])
    r.until(
        "document.querySelector('#hits').innerText.includes('Datei nicht erreichbar')",
        "a file without letters is named",
    )
    page.keyboard.press("Escape")
    r.check("Escape empties the search first", page.input_value("#q") == "" and not page.is_visible("#hits"))
    page.keyboard.type("1780-1790")
    page.wait_for_selector("#hit0")
    page.keyboard.press("Enter")
    page.wait_for_selector("body.zoomed")
    r.at("a period by search", years="1780-1790")
    inside = sum(
        n for e in EDITIONS if e["first"] for i, n in enumerate(e["years"]) if 1780 <= e["first"] + i <= 1790
    )
    r.check("letters of the period", f"{german(inside)} Briefnachweise" in r.text(), r.text())
    page.keyboard.press("Escape")
    r.until("!document.body.classList.contains('zoomed')", "Escape leaves the period")
    page.mouse.click(840, 754)
    page.wait_for_selector("body.zoomed")
    r.at("a click on the axis opens a century", years="1800-1899")
    page.go_back()
    r.until("!document.body.classList.contains('zoomed')", "back leaves the century")
    page.mouse.move(700, 200)
    page.mouse.down()
    page.mouse.move(900, 220, steps=4)
    page.mouse.up()
    page.wait_for_selector("body.zoomed")
    r.check("a drawn period", re.fullmatch(r"\d{4}-\d{4}", r.state().get("years", "")) is not None, page.url)
    page.keyboard.press("Escape")

    for link, show in (("#sources", "sources"), ("#undated", "undated"), ("#file", "own")):
        r.until(PLAIN, f"start before {show}")
        page.click(link)
        page.wait_for_selector("body.panel")
        r.at(f"panel {show}", show=show)
        page.keyboard.press("Escape")
    r.until("!document.body.matches('.panel')", "Escape closes the panel")

    page.focus("#q")
    for _ in range(8):
        page.keyboard.press("Tab")
        if page.evaluate("document.activeElement.id") == "picture":
            break
    first = page.inner_text("#tip")
    page.keyboard.press("ArrowRight")
    second = page.inner_text("#tip")
    r.check(
        "the keyboard walks through the picture", bool(first and second) and first != second, (first, second)
    )
    page.keyboard.press("Enter")
    page.wait_for_selector("body.panel")
    r.check("Enter chooses", bool(r.state().keys() & {"person", "edition"}), page.url)


def check_addresses(r: Reader) -> None:
    """Copied links, unknown values, languages."""
    page = r.page
    source = STAGE[0]["editions"][0]
    for query in (
        f"person={GOETHE}",
        of_edition(source),
        "years=1780-1820",
        "show=undated&all=1",
        "show=sources",
    ):
        r.open(query)
        text, url = r.text(), page.url
        other = r.window(DESKTOP)
        other.goto(url)
        other.wait_for_selector(DRAWN, state="attached")
        r.check(
            f"copied link {query}",
            bool(text) and re.sub(r"\s+", " ", other.inner_text("#info")).strip() == text,
        )
        other.context.close()
        before = r.state()
        page.click("#ui a[lang=en]")
        page.wait_for_selector("html[lang=en]")
        r.at(f"English keeps {query}", **before)
        r.check(f"English text {query}", bool(r.text()) and r.text() != text, r.text()[:80])
        page.click("#ui a[lang=de]")
        page.wait_for_selector("html[lang=de]")
        page.wait_for_selector(DRAWN, state="attached")
        r.check(f"German again {query}", r.text() == text, r.text()[:80])
        page.keyboard.press("Escape")
        r.until(PLAIN, f"Escape leads from a link to the start {query}")
        r.at(f"plain address after {query}")
    unknown = (
        "edition=https%3A%2F%2Fexample.org%2Fnone.xml",
        "edition=5",
        "person=nobody",
        "years=1820-1780",
        "years=x",
        "show=nothing",
    )
    for query in unknown:
        r.open(query)
        r.until(f"{PLAIN} && !location.search.match(/edition|person|years|show/)", f"unknown {query}")
        r.check(f"no message for {query}", not page.is_visible("#notice") and page.is_visible("#title"))
    r.open(f"{of_edition(source)}&person=nobody")
    r.check("an unknown person beside an edition changes nothing", page.locator(".rows > *").count() > 1)
    r.open("show=sources")
    text = r.text()
    for part in (
        "correspSearch",
        "24. Dezember 2026",
        "GeoNames, CC BY 4.0",
        "Natural Earth",
        "Inter, Merriweather",
        "D3, ISC",
    ):
        r.check(f"sources name {part}", part in text, text)
    counts = [int(n) for n in re.findall(r"CC[\w \-.]*? (\d+) Edition", text)]
    r.check("licences of all editions", sum(counts) == len(EDITIONS), counts)


def check_opening(r: Reader) -> None:
    """Own file, web address, errors, and nothing left behind when the explorer opens and closes."""
    page = r.page
    source = f"{r.base}/none.xml"
    r.open("show=own")
    page.fill("#load input", source)
    page.click("#load button")
    page.wait_for_selector("#notice.alert:not([hidden])")
    r.at("an unreachable address leads back", show="own")
    r.check(
        "the address can be corrected",
        page.input_value("#load input") == source,
        page.input_value("#load input"),
    )
    page.keyboard.press("Escape")
    r.check(
        "Escape closes the message only",
        not page.is_visible("#notice") and r.state() == {"show": "own"},
        page.url,
    )
    r.open()
    page.click("#q")
    page.keyboard.type(source)
    page.wait_for_selector("#hit0")
    page.keyboard.press("Enter")
    page.wait_for_selector("#notice.alert:not([hidden])")
    r.at("an unreachable address in the search leads back")

    own = "preprocessing/build_entry.py"  # a real file, only not one with letters
    r.open("show=own")
    page.set_input_files("#drop input", str(ROOT / own))
    page.wait_for_selector("#notice.alert:not([hidden])")
    r.check("a file without letters is named", bool(page.inner_text("#notice p")))

    if not COPIES:
        print("     opening not tried, docs/app/data/editions holds no copies")
        return
    small = sorted(COPIES, key=lambda copy: copy["letters"])
    opened = "document.body.dataset.page === 'explorer' && document.querySelector('#notice').hidden"
    xml = decompress((DATA / "editions" / small[40]["file"]).read_bytes()).decode("utf-8-sig")
    r.open(of_edition(small[40]["source"]))
    # A file dropped anywhere on the page, here on the picture beside a chosen edition
    page.evaluate(DROP, xml)
    r.until(opened, "a dropped file opens")
    r.check("the file is in the address", r.state().get("source") == "file", page.url)

    r.open()
    before = page.evaluate("window.entryListeners.size")
    r.check("the entry listens on the window", before > 0)
    for copy in small[60:63]:
        page.evaluate(
            "to => import('./js/route.js').then(route => route.go({ edition: to }))", copy["source"]
        )
        page.wait_for_selector(".go")
        page.click(".go")
        r.until(opened, f"{copy['title']} opens")
        r.check("nothing listens after leaving", page.evaluate("window.entryListeners.size") == 0)
        r.check(
            "no class left behind", not page.evaluate("document.body.matches('.panel, .zoomed, .dragging')")
        )
        page.click("#home")
        page.wait_for_selector(DRAWN, state="attached")
        now = page.evaluate("window.entryListeners.size")
        r.check("as many listeners as before", now == before, (before, now))
    page.go_back()
    r.until(opened, "back opens the letters again")
    page.go_back()
    page.wait_for_selector(".go")
    r.at("back once more shows the edition", edition=small[62]["source"])


PARTS: dict[str, Callable[[Reader], None]] = {
    "start": check_start,
    "editions": check_editions,
    "steps": check_steps,
    "addresses": check_addresses,
    "opening": check_opening,
}


def run(base: str, name: str) -> list[str]:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        reader = Reader(browser, base, name, reduced_motion="reduce")
        try:
            PARTS[name](reader)
        except Exception:  # noqa: BLE001 a broken part is reported and the others still run
            reader.found.append(f"stopped at {reader.page.url}\n{traceback.format_exc(limit=-3)}")
        browser.close()
    print(f"{'BAD' if reader.found else 'ok '}  {name}, {reader.checks} checks")
    return [f"{name}: {line}" for line in reader.found]


def main() -> int:
    chosen = sys.argv[1:] or list(PARTS)
    server = Server(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT / "docs")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"
    with ThreadPoolExecutor(len(PARTS)) as pool:
        found = [line for lines in pool.map(partial(run, base), chosen) for line in lines]
    print("\n".join(found) or "everything as expected")
    return bool(found)


if __name__ == "__main__":
    sys.exit(main())
