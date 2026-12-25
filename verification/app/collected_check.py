"""Use the collection in a real browser: the panel, the files it saves, own files and the storage.

    python -X utf8 verification/app/collected_check.py [part ...]

Starts its own server on a free port and runs the parts below side by side, about one minute in all. Letters
come from the archive, from CMIF files in docs/data and from a saved answer of correspSearch. What leaves the
own server is stopped and counted as an error. Old addresses, limits and tables are checked in
collected.test.mjs.
"""

import csv
import io
import json
import sys
import threading
import traceback
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from pathlib import Path

from entry_check import COPIES, DESKTOP, DRAWN, DROP, PHONE, ROOT, Quiet, Reader, Server
from playwright.sync_api import Page, sync_playwright

LETTERS = json.loads((ROOT / "docs" / "data" / "hsa-letters.json").read_text(encoding="utf-8"))["letters"]
FILES = {
    "archive": None,
    "edition": "data/atlas/humboldt-bessel.xml",
    "edition with notes": "data/schoenbach.xml",
    "correspSearch": "data/test-correspsearch.json",
}
OPEN = "document.querySelector('#collection')?.open === true"
SHUT = "document.querySelector('#collection')?.open !== true"
STORED = "localStorage.getItem('correspexplorer-collection')"
# Keeps letters of the archive as the explorer does, by their place in the holding
KEEP = """async ([from, to]) => {
  const { openSource } = await import('./js/sources.js');
  const { collection } = await import('./js/collection.js');
  const { openHolding } = await import('./js/holding.js');
  const { createModel } = await import('./js/explorer-model.js');
  const data = await openSource('schuchardt'), { keys } = createModel(openHolding(data));
  return collection.addAll(data, data.letters.map((letter, i) => [keys[i], letter]).slice(from, to));
}"""
# Writes a holding as CMIF, reads it again and names every field that differs. Coordinates come from a table,
# joined records and implausible years are conclusions of the import, and CMIF has no place for a shelfmark.
AGAIN = """async ({ file, source }) => {
  const { openSource } = await import('./js/sources.js');
  const { createCollection } = await import('./js/collection.js');
  const { contentOf } = await import('./js/save.js');
  const { importCMIF } = await import('../js/cmif-parser.js');
  const { datasetFromPages } = await import('../js/correspsearch-api.js');
  let data;
  if (source) data = await openSource(source);
  else {
    const text = await (await fetch(`../${file}`)).text();
    data = file.endsWith('.json') ? datasetFromPages([JSON.parse(text)]) : await importCMIF(text);
    data.sourceInfo = { type: 'url', source: new URL(`../${file}`, location).href };
  }
  const collection = createCollection({ storage: () => null, limit: Infinity });
  collection.addAll(data, data.letters.map((letter, i) => [String(i), letter]));
  const { letters } = await importCMIF(contentOf('xml', collection.all()));
  const concluded = new Set(['lat', 'lon', 'area', 'foundByName', 'records', 'recordsDiffer', 'sharedSignature', 'parallels',
    'dateImplausible', 'signature', 'objectPids', 'category', 'label', 'precision', 'authority']);
  const wrong = [];
  const none = value => value === null || value === undefined || value === '' || value.length === 0;
  const compare = (a, b, path) => {
    if (none(a) && none(b)) return;
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      if (Array.isArray(a) && a.length !== b.length) wrong.push([path, a.length, b.length]);
      for (const key of Object.keys(a)) if (!concluded.has(key)) compare(a[key], b[key], `${path}.${key}`);
    } else if (typeof a === 'string' ? a.trim() !== b?.trim?.() : a !== b) wrong.push([path, a, b]);
  };
  const before = JSON.parse(JSON.stringify(data.letters));
  before.forEach((letter, i) => {
    if (letter.dateImplausible) delete letter.year;
    compare(letter, letters[i], String(i));
  });
  return { read: before.length, again: letters.length, wrong: wrong.slice(0, 5), differ: wrong.length };
}"""
# Leaves no room for even one letter
FILL = """() => {
  for (let size = 5e6; size > 200;) {
    try { localStorage.setItem(`full${size}`, 'x'.repeat(size)); } catch { /* that much is no longer free */ }
    size = Math.floor(size / 2);
  }
}"""
# The controls the explorer puts beside a letter and a list, here without the explorer around them
CONTROLS = """async () => {
  const { openSource } = await import('./js/sources.js');
  const { keepControl, listControls } = await import('./js/collected.js');
  const data = await openSource('schuchardt');
  const entries = data.letters.slice(0, 4).map(letter => [letter.id, letter]);
  const box = document.createElement('div');
  box.id = 'controls';
  box.style = 'position:fixed;z-index:9;left:0;top:40px;background:#fff';
  box.append(keepControl(data, ...entries[0]), ...listControls(data, entries, ['Lacombe, Georges', '1912']));
  document.body.append(box);
}"""


def keep(page: Page, start: int, end: int) -> dict:
    return page.evaluate(KEEP, [start, end])


def shown(page: Page) -> list[str]:
    return page.eval_on_selector_all("#collected-letters li time", "all => all.map(x => x.textContent)")


def german_day(iso: str | None) -> str:
    months = ["Januar", "Februar", "März", "April", "Mai", "Juni"]
    months += ["Juli", "August", "September", "Oktober", "November", "Dezember"]
    if not iso:
        return "ohne Datum"
    year, *rest = iso.split("-")
    month = months[int(rest[0]) - 1] if rest else ""
    return f"{int(rest[1])}. {month} {year}" if len(rest) == 2 else f"{month} {year}".strip()


def check_panel(r: Reader) -> None:
    """Open, read, remove, close, on both pages and in both languages."""
    page = r.page
    r.open()
    r.check("no link without letters", not page.is_visible("#collected"))
    r.check("letters are taken", keep(page, 40, 49) == {"added": 9, "refused": 0})
    r.check(
        "the header counts", page.inner_text("#collected") == "Gesammelt 9", page.inner_text("#collected")
    )
    page.evaluate("document.querySelector('#stage').dataset.same = 'yes'")
    page.click("#collected")
    r.until(OPEN, "the link opens the panel")
    r.at("the panel is in the address", collected="1")
    r.check("focus on its title", page.evaluate("document.activeElement.id") == "collected-title")
    letters = sorted(LETTERS[40:49], key=lambda one: one["date"] or "9")
    r.check("all letters by date", shown(page) == [german_day(one["date"]) for one in letters], shown(page))
    about = page.inner_text("#collected-letters section p")
    r.check("number, licence and day", about == "9 Briefe, CC BY 4.0, Stand 28. November 2026", about)
    page.focus("#collected-letters li:nth-child(3) button")
    page.keyboard.press("Enter")
    r.until("document.querySelectorAll('#collected-letters li').length === 8", "a letter is removed")
    r.check(
        "the next one has the focus",
        page.evaluate(
            "document.activeElement === document.querySelector('#collected-letters li:nth-child(3) button')"
        ),
    )
    page.keyboard.press("Escape")
    r.until(SHUT, "Escape closes the panel")
    r.at("Escape is one step back")
    r.check("focus is back at the link", page.evaluate("document.activeElement.id") == "collected")
    r.check(
        "the page was not drawn anew", page.evaluate("document.querySelector('#stage').dataset.same") == "yes"
    )
    page.go_forward()
    r.until(OPEN, "forward opens it again")
    page.go_back()
    r.until(SHUT, "back closes it")

    r.open("show=sources&collected=1&lang=en")
    r.until(OPEN, "a link opens the panel")
    r.check("in English", page.inner_text("#collected-title") == "Collected letters")
    page.keyboard.press("Escape")
    r.until(SHUT, "Escape closes it over another panel")
    r.at("and leaves that open", show="sources")

    page.click("#collected")
    r.until(OPEN, "open over the sources")
    page.click("#collected-letters li:first-child a")
    r.until(f"document.body.dataset.page === 'explorer' && {SHUT}", "a letter opens in its holding")
    first = next(one for one in letters if one["id"] == r.state().get("letter"))
    r.check("the letter that was chosen", first["date"] == letters[0]["date"], page.url)
    page.wait_for_selector("#read")
    r.check("it is that letter", page.get_attribute("#read", "href") == first["url"])
    page.click("#collected")
    r.until(OPEN, "the panel opens over the letters")
    page.mouse.click(300, 400)
    r.until(SHUT, "a click beside it closes it")
    r.check("the letter is still open", page.is_visible("#read") and "letter" in r.state(), page.url)

    chosen = r.state()
    page.click("#sources")
    r.until("document.querySelector('#about')?.open === true", "the sources open over the letters")
    r.check("and keep the choice", r.state() == {**chosen, "show": "sources"}, page.url)
    r.check("the letter stays under them", page.locator("#read").count() == 1)
    named = page.inner_text("#about-parts")
    r.check(
        "they name holding and licence", "Hugo Schuchardt Archiv" in named and "CC BY 4.0" in named, named
    )
    page.keyboard.press("Escape")
    r.until("!document.querySelector('#about').open", "Escape closes them")
    r.check("Escape leads back to the letter", r.state() == chosen, page.url)

    page.click("#collected")
    r.until(OPEN, "open again")
    page.click("#collected-foot .clear")
    asked = page.inner_text("#collected-foot .clear")
    r.check("asks before removing all", asked == "Really remove 8 letters", asked)
    page.focus("#collected-title")
    r.check("the question is taken back", page.inner_text("#collected-foot .clear") == "Remove all")
    page.click("#collected-foot .clear")
    page.click("#collected-foot .clear")
    r.until("document.querySelector('#collected-letters .none')", "all are removed")
    r.check("nothing is left behind", page.evaluate(STORED) is None and not page.is_visible("#collected"))
    page.keyboard.press("Escape")
    r.until(SHUT, "the empty panel closes")


def check_help(r: Reader) -> None:
    """The help lies over both pages in both languages and gives them back as they were."""
    page = r.page
    for query in ("", "source=schuchardt&letter-language=fr&"):
        for language, title in (("de", "Hilfe"), ("en", "Help")):
            page.goto(f"{r.base}/app/?{query}lang={language}")
            page.wait_for_function("document.documentElement.dataset.ready")
            before = page.url
            page.click("#to-help")
            r.until("document.querySelector('#help')?.open === true", "the help opens")
            r.check("its title", page.inner_text("#help-title") == title)
            signs = page.locator("#help .signs li")
            r.check(
                "a picture for every sign",
                signs.count() == page.locator("#help .signs svg > :first-child").count() > 5,
            )
            r.check(
                "the imprint",
                page.locator("#help .links a[href='https://dhcraft.org/imprint/']").count() == 1,
            )
            page.keyboard.press("Escape")
            r.until("!document.querySelector('#help').open", "Escape closes the help")
            r.check("the page under it is as before", page.url == before, page.url)


def check_screens(r: Reader) -> None:
    """Nothing beside the window, over another text or cut, with long names as well."""
    for size, options in ((DESKTOP, {}), (PHONE, {"has_touch": True, "is_mobile": True})):
        page = r.window(size, **options)
        r.open(page=page)
        keep(page, 0, 300)
        for language in ("de", "en"):
            r.open(f"collected=1&lang={language}", page)
            page.wait_for_function(OPEN)
            name = f"{size['width']} {language}"
            r.check(
                f"no sideways scrolling {name}",
                page.evaluate(
                    "document.documentElement.scrollWidth <= innerWidth"
                    " && [...document.querySelectorAll('#collection, #collected-letters')]"
                    ".every(x => x.scrollWidth <= x.clientWidth)"
                ),
            )
            r.check(
                f"the files are in view {name}",
                page.evaluate(
                    "[...document.querySelectorAll('#collected-foot button')].every(x => {"
                    " const b = x.getBoundingClientRect();"
                    " return b.width && b.bottom <= innerHeight && b.right <= innerWidth && b.left >= 0; })"
                ),
            )
            page.eval_on_selector("#collected-letters", "x => { x.scrollTop = x.scrollHeight; }")
            page.wait_for_timeout(200)
            r.check(
                f"the last letter can be reached {name}",
                page.evaluate(
                    "document.querySelector('#collected-letters li:last-child')"
                    ".getBoundingClientRect().bottom"
                    " <= document.querySelector('#collected-foot').getBoundingClientRect().top + 1"
                ),
            )
        page.context.close()


def check_files(r: Reader) -> None:
    """What the three buttons save, and that a CMIF file reads as the letters it was made from."""
    page = r.page
    r.open()
    keep(page, 0, 12)
    page.click("#collected")
    r.until(OPEN, "the panel opens")
    ids = [one["id"] for one in LETTERS[:12]]
    for label, ending in (("CSV", "csv"), ("JSON", "json"), ("CMIF", "xml")):
        with page.expect_download() as download:
            page.click(f"#collected-foot .saving button:text-is('{label}')")
        name, text = (
            download.value.suggested_filename,
            Path(download.value.path()).read_text(encoding="utf-8-sig"),
        )
        r.check(
            f"{label} has a speaking name",
            name.startswith("correspexplorer_gesammelte-briefe_hugo-schuchardt-archiv_")
            and name.endswith(f".{ending}"),
            name,
        )
        if ending == "csv":
            found = [row["id"] for row in csv.DictReader(io.StringIO(text))]
        elif ending == "json":
            found = [one["id"] for one in json.loads(text)["letters"]]
        else:
            found = page.evaluate(
                "async xml => { const { importCMIF } = await import('../js/cmif-parser.js');"
                " return (await importCMIF(xml)).letters.map(x => x.id); }",
                text,
            )
        r.check(f"{label} holds the letters", found == ids, found[:3])
        r.check(
            f"{label} states licence and day",
            "creativecommons.org/licenses/by/4.0/" in text and "2026-11-28" in text,
        )

    small = sorted(COPIES, key=lambda copy: copy["letters"])[100:220:10]
    if not small:
        print("     editions not tried, docs/app/data/editions holds no copies")
    kinds = [(kind, {"file": file, "source": None if file else "schuchardt"}) for kind, file in FILES.items()]
    for kind, what in kinds + [(copy["title"], {"file": None, "source": copy["source"]}) for copy in small]:
        seen = page.evaluate(AGAIN, what)
        r.check(
            f"CMIF of {kind} reads the same again",
            seen["read"] == seen["again"] > 0 and not seen["differ"],
            seen,
        )


def check_own(r: Reader) -> None:
    """Letters of an own file are kept while the page is open, and nowhere else."""
    page = r.page
    xml = (ROOT / "docs" / "data" / "schoenbach.xml").read_text(encoding="utf-8")
    keep_own = """async () => {
      const { openFiles } = await import('./js/sources.js');
      const { collection } = await import('./js/collection.js');
      const { openHolding } = await import('./js/holding.js');
      const { createModel } = await import('./js/explorer-model.js');
      const data = await openFiles([window.dropped]);
      const { keys } = createModel(openHolding(data));
      return collection.addAll(data, data.letters.map((letter, i) => [keys[i], letter]));
    }"""
    r.open()
    page.evaluate(
        "document.addEventListener('drop', event => { window.dropped = event.dataTransfer.files[0]; }, true)"
    )
    page.evaluate(DROP, xml)
    r.until(
        "document.body.dataset.page === 'explorer' && document.querySelector('#notice').hidden",
        "the file opens",
    )
    r.check("its letters are kept", page.evaluate(keep_own) == {"added": 5, "refused": 0})
    r.check(
        "and not stored",
        page.evaluate(STORED) is None and "Saar" not in page.evaluate("JSON.stringify(localStorage)"),
    )
    page.click("#collected")
    r.until(OPEN, "the panel opens")
    about = page.inner_text("#collected-letters section p")
    r.check(
        "it says how long they stay",
        about == "5 Briefe, eigene Datei, nur bis zum Schließen der Seite",
        about,
    )
    page.click("#collected-letters li:nth-child(2) a")
    r.until(f"{SHUT} && document.querySelector('#read')", "a letter of the file opens")
    keep(page, 0, 1)
    r.check(
        "only the letter of the archive is stored",
        page.evaluate(f"JSON.parse({STORED}).holdings.length") == 1,
    )
    page.click("#home")
    page.wait_for_selector(DRAWN, state="attached")
    page.evaluate(DROP, (ROOT / "docs/data/atlas/humboldt-gauss.xml").read_text(encoding="utf-8"))
    r.until(
        "document.body.dataset.page === 'explorer' && document.querySelector('#notice').hidden",
        "another file opens",
    )
    page.click("#collected")
    r.until(OPEN, "the panel opens again")
    links = page.eval_on_selector_all(
        "#collected-letters section", "all => all.map(x => x.querySelectorAll('li a').length)"
    )
    r.check("no link into a file that is no longer open", links == [0, 1], links)
    page.reload()
    page.wait_for_selector("html[data-ready]")
    r.check("after a new visit the archive remains", page.inner_text("#collected") == "Gesammelt 1")


def check_storage(r: Reader) -> None:
    """Two windows, a full and a damaged storage, and the controls beside a letter and a list."""
    page = r.page
    r.open()
    other = page.context.new_page()
    r.open("collected=1", other)
    keep(page, 0, 3)
    other.wait_for_function("document.querySelectorAll('#collected-letters li').length === 3")
    other.click("#collected-letters li:first-child button")
    r.until(
        "document.querySelector('#collected').textContent === 'Gesammelt 2'", "both windows hold the same"
    )
    other.close()

    r.open()
    page.evaluate(CONTROLS)

    def words() -> list[str]:
        return page.eval_on_selector_all("#controls button", "all => all.map(x => x.textContent)")

    page.evaluate("import('./js/collection.js').then(m => m.collection.clear())")
    r.check("controls before", words() == ["Sammeln", "Alle sammeln", "CSV", "JSON", "CMIF"], words())
    page.click("#controls .keep >> nth=0")
    r.check(
        "one letter kept",
        words()[0] == "Gesammelt" and page.inner_text("#collected") == "Gesammelt 1",
        words(),
    )
    page.click("#controls .keep >> nth=1")
    r.check(
        "the whole list kept",
        words()[1] == "Alle gesammelt" and page.is_disabled("#controls .keep >> nth=1"),
        words(),
    )
    page.click("#controls .keep >> nth=0")
    r.check("one given back", words()[:2] == ["Sammeln", "Alle sammeln"], words())
    with page.expect_download() as download:
        page.click("#controls button:text-is('CSV')")
    name = download.value.suggested_filename
    r.check("the file is named by the choice", "_hugo-schuchardt-archiv_lacombe-georges_1912_" in name, name)
    rows = list(csv.DictReader(io.StringIO(Path(download.value.path()).read_text(encoding="utf-8-sig"))))
    r.check(
        "the choice is in every row",
        [row["choice"] for row in rows] == ["Lacombe, Georges; 1912"] * 4,
        rows[:1],
    )

    page.evaluate("import('./js/collection.js').then(m => m.collection.clear())")
    page.evaluate(FILL)
    r.check("a full storage refuses nothing", keep(page, 0, 40) == {"added": 40, "refused": 0})
    page.click("#collected")
    r.until(OPEN, "the panel opens")
    about = page.inner_text("#collected-letters section p")
    r.check("it says that they are not stored", about.endswith("nur bis zum Schließen der Seite"), about)
    page.evaluate("localStorage.clear()")
    page.evaluate("localStorage.setItem('correspexplorer-collection', '{\"version\":1,\"holdings\":[{')")
    r.open()
    r.check("a damaged storage is an empty collection", not page.is_visible("#collected"))


PARTS: dict[str, Callable[[Reader], None]] = {
    "panel": check_panel,
    "help": check_help,
    "screens": check_screens,
    "files": check_files,
    "own": check_own,
    "storage": check_storage,
}


def run(base: str, name: str) -> list[str]:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        reader = Reader(browser, base, name, reduced_motion="reduce")
        try:
            PARTS[name](reader)
        except Exception:  # noqa: BLE001 - a broken part is reported and the others still run
            reader.found.append(f"stopped at {reader.page.url}\n{traceback.format_exc(limit=-3)}")
        browser.close()
    print(f"{'BAD' if reader.found else 'ok '}  {name}, {reader.checks} checks")
    return [f"{name}: {line}" for line in reader.found]


def main() -> int:
    server = Server(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT / "docs")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"
    with ThreadPoolExecutor(len(PARTS)) as pool:
        found = [
            line for lines in pool.map(partial(run, base), sys.argv[1:] or list(PARTS)) for line in lines
        ]
    print("\n".join(found) or "everything as expected")
    return bool(found)


if __name__ == "__main__":
    sys.exit(main())
