"""Use the explorer in a real browser and compare what it shows with counts of the CMIF files.

    python -X utf8 verification/app/explorer_check.py [--files <folder>] [part ...]
    python -X utf8 verification/app/explorer_check.py --mutations

Starts its own server on a free port and runs the parts side by side. All together take over two minutes, so
name some of them where a command may not run that long. The files of the holdings are those fetch_cmif_directory.py wrote, with their manifest.json. They answer the
addresses of the editions, so nothing is asked of another site, and any other request is an error. The
expected numbers are counted here from the XML, without any code of the application. The archive is
compared with docs/data/hsa-letters.json letter by letter. --mutations changes one line of the
application at a time and expects its part to notice.
"""

import argparse
import json
import re
import sys
import threading
import traceback
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from itertools import pairwise
from pathlib import Path
from urllib.parse import parse_qs, quote, urlparse

from playwright.sync_api import Browser, Page, TimeoutError, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DESKTOP = {"width": 1280, "height": 800}
PHONE = {"width": 390, "height": 844}
ARCHIVE = "schuchardt"
WEB = "https://raw.githubusercontent.com"
# One holding for every kind the page has to cope with
KINDS = {
    "central person, 22,000 letters": "https://haeckel-briefwechsel-projekt.uni-jena.de/downloads/cmif.xml",
    "no central person, many letters": "https://thbw.hadw-bw.de/cmif.xml",
    "letters between others, late years": "https://weber-gesamtausgabe.de/cmif_v2.xml",
    "long names, hardly any places": "https://emunch.no/CMIF_Output_Default.xml",
    "no coordinates": "Frank Wedekinds Korrespondenz digital",
    "languages, many places beyond Europe": "Buber-Korrespondenzen Digital – Briefe ohne Modulzuordnung",
    "two persons, a long pause": "https://tueditions.ulb.tu-darmstadt.de/g/pa000018-0019",
    "two persons": "Briefwechsel Sauer-Seuffert, Digitale Edition",
    "only from the central person": "Briefe von Johann Wolfgang Goethe (1764-1832)",
    "only to the central person, places beyond Europe": "Internationale Geschäftskorrespondenz von L. Kniffler",
    "no central person, few letters": f"{WEB}/FloChiff/DAHNProject/master/Correspondence/Berlin_Intellectuals/cmif_bi.xml",
    "no central person, unnamed groups": "Soldatenbriefe des 18. und 19. Jahrhunderts",
    "no central person, 14 letters": "https://zenodo.org/record/4664447/files/briefe-mainzer-republik.xml",
    "organisations, no place": "Wilhelm Wieprecht Korrespondenz",
    "no year": "Dolomieu 1792",
    "two persons, no map, one year": "Maus Isaak 1786",
    "two persons, 3 letters": "https://correspsearch.net/storage/keun-tucholsky.xml",
    "both kinds of remaining letters, little room": "https://correspsearch.net/storage/avhumboldt/USA.xml",
    "one letter": f"{WEB}/arthur-schnitzler/schnitzler-cmif/main/1954_Schnitzler-an-Friedell.xml",
}
KINDS |= {
    "letters in several languages": "Correspondence Metadata for Joseph von Hammer-Purgstall: Correspondence",
    "mostly French and Latin": "https://tueditions.ulb.tu-darmstadt.de/g/pa000018-0049",
    "codes of three letters": "Die sozinianischen Briefwechsel",
}
LANGUAGE_FILES = (
    "languages, many places beyond Europe",
    "letters in several languages",
    "mostly French and Latin",
    "codes of three letters",
)
# Every place with a colour that stands on the map, and its largest circle, without a name there
UNNAMED_CIRCLES = """() => {
  const { m, circles, shown } = window.explorerMap;
  const named = new Set([...document.querySelectorAll('#map-labels > div')].map(b => b.__data__.p));
  const coloured = m.byPlace ? m.place.top.map(entry => m.placeAt.get(entry.key)) : [];
  const out = [];
  for (const p of coloured) {
    const circle = circles.find(c => shown[p] && c.members.includes(p));
    if (circle && !circle.members.some(q => named.has(q))) out.push(m.places[p].name);
  }
  const [largest] = circles.filter(c => c.hit && !c.globe).sort((a, b) => b.hit - a.hit);
  if (largest && !largest.members.some(q => named.has(q))) out.push(`largest ${m.places[largest.main].name}`);
  return out;
}"""
# Listeners on window and document that were added by the explorer and are still there
WATCH = """
const live = window.explorerListeners = new Set();
for (const target of [window, document]) {
  const add = target.addEventListener.bind(target);
  target.addEventListener = (type, run, options) => {
    if (/\\/js\\/explorer/.test(new Error().stack)) {
      const one = { type };
      live.add(one);
      options?.signal?.addEventListener('abort', () => live.delete(one));
    }
    return add(type, run, options);
  };
}
"""
NUMBERS = """() => [...document.querySelectorAll('#page a.n')].filter(a => a.offsetParent && !a.closest('#letter, #extent, #letters-sort, #pause, #lacking'))
  .map(a => ({ text: a.innerText.replace(/\\s+/g, ' '), href: a.href, on: a.closest('.on') !== null }))"""
# Values in lists, keys and rows have no line at rest, a link that stands alone has one
WRONG_LINES = """() => {
  const has = e => { const s = getComputedStyle(e); return s.textDecorationLine === 'underline' && !/, 0\\)$/.test(s.textDecorationColor); };
  const all = (selector, wanted) => [...document.querySelectorAll(selector)].filter(e => e.checkVisibility() && !e.matches(':hover, :focus-visible') && !e.closest('.keys:hover, .names > div:hover') && has(e) !== wanted).map(e => `${wanted ? 'none' : 'line'} ${e.textContent}`);
  return [...all('.names a, .names button, .key a, .side a, #extent > .n:first-child', false), ...all('#extent .more, #extent b + .n, #outside a, #ends a, #unmapped a, .rows-head .grow, #letters-head .grow', true)];
}"""
# Under the pointer a row and the key show what in them leads on
LINES_UNDER = """() => [...document.querySelectorAll('.names a.n, .keys a.n')]
  .filter(e => !/, 0\\)$/.test(getComputedStyle(e).textDecorationColor)).map(e => e.textContent)"""
# What changes on a value under the pointer
UNDER = "e => { const s = getComputedStyle(e); return [s.textDecorationColor, s.backgroundColor].join(' '); }"
CUT = """() => {
  const seen = [...document.querySelectorAll('#page a, #page button, #page .zero, #strip span, #head *, #foot *')]
    .filter(e => e.checkVisibility() && !e.closest('.names, #letters-list, #letter, #map-labels'));
  return seen.filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1); })
    .map(e => e.id || e.textContent.slice(0, 40));
}"""
OVERLAP = """() => {
  const texts = '#extent a, #extent b, #extent span, #unmapped a, #unmapped > span, #letters-count, #chosen button, #strip .line > span:first-child, .keys a, .side a, .side .zero, #ends a, #outside a, .rows-head > *, #letters-head > .grow, #letters-sort a, #map-word';
  const boxes = [...document.querySelectorAll(texts)].filter(e => e.checkVisibility() && e.textContent.trim()).map(e => [e.textContent.trim(), e.getBoundingClientRect(), e]);
  const out = [];
  boxes.forEach(([name, a, one], i) => { for (const [other, b, two] of boxes.slice(i + 1)) {
    if (one.contains(two) || two.contains(one)) continue;
    if (a.left < b.right - 2 && a.right > b.left + 2 && a.top < b.bottom - 5 && a.bottom > b.top + 5) out.push(`${name} / ${other}`);
  } });
  return out;
}"""


# What stands where a name is missing, in the files used here
UNNAMED = re.compile(r"^\W*$|^\W*(unbekannt|unknown|ukjent|anonym(us|a|ous)?|N\.? ?N\.?)\W*$", re.IGNORECASE)


NO_PLACE = re.compile(r"^\[?(unbekannt|unknown|ohne ort|(o\.\s*o|s\.\s*l)\.|\?)\]?$", re.IGNORECASE)


def local(node: ET.Element) -> str:
    return node.tag.rsplit("}", 1)[-1] if isinstance(node.tag, str) else ""


def text(node: ET.Element) -> str:
    return " ".join("".join(node.itertext()).split())


def words_of(node: ET.Element) -> set[str]:
    """Everything the address may call a person or place: name, number of the register, local number."""
    ref = (node.get("ref") or "").strip()
    # A few addresses of a register repeat the name behind the number, "viaf/59096754/#Madison,_James"
    number = re.split(r"[/=]", ref.split("#")[0].rstrip("/"))[-1]
    return {
        text(node),
        ref,
        number,
        re.split(r"[/#=]", ref.rstrip("/"))[-1],
        (node.get("corresp") or "").strip(),
    } - {""}


def year_of(date: ET.Element | None) -> int | None:
    """The year a date lies in wholly. A bound on one side only is none, nor is a
    period that ends before it begins. A period without an end counts by its first year, as the import does."""
    if date is None:
        return None
    first, last = (date.get(a) or date.get("when") or "" for a in ("from", "to"))
    last = last or first
    if date.get("notBefore") and date.get("notAfter"):
        first, last = date.get("notBefore"), date.get("notAfter")
    return (
        int(first[:4])
        if re.match(r"\d{4}", first) and re.match(r"\d{4}", last) and first[:4] == last[:4]
        else None
    )


CODES = {"deu": "de", "ger": "de", "fra": "fr", "fre": "fr", "lat": "la", "ita": "it", "eng": "en"}


def language_of(target: str) -> str | None:
    """The first language a target names. "la, de" names two, "en|de" and "de/fr" leave open which it is."""
    code = target.strip().split("/bcp47/")[-1] if "//" in target else target.strip()
    if not code or re.search(r"\w\s*[|/]\s*\w", code):
        return None
    first = re.split(r"[\s,;]+", code)[0].split("-")[0].lower()
    return CODES.get(first, first)


class Letters:
    """The letters of a CMIF file as this script reads them."""

    def __init__(self, path: Path) -> None:
        self.all: list[dict] = []
        for desc in (n for n in ET.parse(path).iter() if local(n) == "correspDesc"):
            letter = {
                "sent": [],
                "received": [],
                "year": None,
                "day": False,
                "place": set(),
                "language": None,
            }
            dated = placed = False
            for action in desc:
                kind = action.get("type")
                if local(action) != "correspAction" or kind not in ("sent", "received"):
                    continue
                for child in action.iter():
                    if local(child) in ("persName", "orgName") and not UNNAMED.search(text(child)):
                        letter[kind].append(words_of(child))
                    elif kind == "sent" and local(child) == "date" and not dated:
                        dated, letter["year"], letter["day"] = True, year_of(child), bool(child.get("when"))
                    elif kind == "sent" and local(child) == "placeName" and not placed:
                        placed, letter["place"] = True, words_of(child)
            for ref in desc.iter():
                if (
                    local(ref) == "ref"
                    and "hasLanguage" in (ref.get("type") or "")
                    and not letter["language"]
                ):
                    letter["language"] = language_of(ref.get("target") or "")
            self.all.append(letter)
        self.drop_far_years()

    def drop_far_years(self) -> None:
        """Fewer than a twentieth of the letters, 40 years or more from all others, are slips of the source.
        A period says itself how long it is."""
        single = sorted(letter["year"] for letter in self.all if letter["year"] and letter["day"])
        gaps = [(b - a, a, b) for a, b in pairwise(single) if b - a >= 40]
        if not gaps:
            return
        _, low, high = max(gaps)
        tail = min(([y for y in single if y >= high], [y for y in single if y <= low]), key=len)
        if len(tail) * 20 < len(single):
            for letter in self.all:
                if letter["day"] and letter["year"] in tail:
                    letter["year"] = None

    def count(self, **wanted: object) -> int:
        def fits(letter: dict) -> bool:
            sent, received = (set().union(*letter[side]) for side in ("sent", "received"))
            # The side is that of the central person, or without one of the person asked for
            about = wanted.get("about")
            side = (
                None
                if about is None
                else "from"
                if about in sent
                else "to"
                if about in received
                else "between"
                if sent and received
                else "open"
            )
            return all(
                (
                    "person" not in wanted or wanted["person"] in sent | received,
                    "side" not in wanted or side == wanted["side"],
                    "year" not in wanted or letter["year"] == int(wanted["year"]),
                    "place" not in wanted or bool(wanted["place"] & letter["place"]),
                    "language" not in wanted or letter["language"] == wanted["language"],
                )
            )

        return sum(map(fits, self.all))


class Server(ThreadingHTTPServer):
    request_queue_size = 64


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_: object) -> None:
        pass


def newest_files() -> Path | None:
    folders = sorted((Path.home() / "Backups" / "correspsearch-cmif").glob("*/manifest.json"))
    return folders[-1].parent if folders else None


class Reader:
    """One browser window with the explorer in it. Collects what is wrong."""

    def __init__(
        self, browser: Browser, base: str, files: dict[str, Path], change: tuple | None = None
    ) -> None:
        self.browser, self.base, self.files, self.change = browser, base, files, change
        self.found: list[str] = []
        self.checks = 0
        self.page = self.window(DESKTOP)

    def window(self, size: dict) -> Page:
        context = self.browser.new_context(viewport=size, reduced_motion="reduce", locale="de-DE")
        context.add_init_script(WATCH)
        context.route("**/*", self.answer)
        page = context.new_page()
        page.set_default_timeout(15000)
        page.on("pageerror", lambda error: self.found.append(f"script error at {page.url}: {error.stack}"))
        return page

    def answer(self, route: object) -> None:
        url = route.request.url
        if url.startswith(self.base):
            name = url.rsplit("/", 1)[-1]
            changes = [change for change in (EXPOSE, self.change) if change and change[0] == name]
            if changes:
                kind = name.rsplit(".", 1)[-1]
                code = (ROOT / "docs/app" / kind / name).read_text(encoding="utf-8")
                for _, old, new in changes:
                    assert code.count(old) == 1, f"the place to change is gone: {old}"
                    code = code.replace(old, new)
                route.fulfill(body=code, content_type=f"text/{'css' if kind == 'css' else 'javascript'}")
            else:
                route.continue_()
        elif url in self.files:
            headers = {"Access-Control-Allow-Origin": "*"}
            route.fulfill(body=self.files[url].read_bytes(), content_type="application/xml", headers=headers)
        else:
            self.found.append(f"request to another site: {url}")
            route.abort()

    def check(self, name: str, right: bool, seen: object = "") -> None:
        self.checks += 1
        if not right:
            self.found.append(f"{name}: {seen}")

    def equal(self, name: str, seen: object, wanted: object) -> None:
        self.check(name, seen == wanted, f"{seen!r} instead of {wanted!r}")

    def open(self, source: str, query: str = "", page: Page | None = None) -> None:
        page = page or self.page
        page.goto(f"{self.base}/app/?source={quote(source, safe='')}{'&' + query if query else ''}&lang=de")
        page.wait_for_function(
            "document.documentElement.dataset.ready && document.body.dataset.page === 'explorer'",
            timeout=40000,
        )
        page.wait_for_selector("#map[data-land], .mapless #map", state="attached")

    def state(self) -> dict:
        query = parse_qs(urlparse(self.page.url).query)
        return {key: value for key, value in query.items() if key not in ("lang", "source")}

    def until(self, condition: str, name: str) -> None:
        try:
            self.page.wait_for_function(condition, timeout=5000)
            self.check(name, True)
        except TimeoutError:
            self.check(name, False, self.page.url)

    def number(self, selector: str = "") -> int:
        """The leading number, above the map or in an enlarged part in its head."""
        selector = selector or ("#extent" if self.page.is_visible("#extent") else "#letters-count")
        words = self.page.text_content(selector) or ""
        found = re.search(r"\d[\d.]*", words)
        return int(found[0].replace(".", "")) if found else 0 if words == "Keine Briefe" else -1

    def shown(self) -> int:
        """How many letters are chosen, or all of them where nothing is chosen."""
        return self.number()

    def outside(self, query: str) -> int:
        """The number a link below the figure names for letters the figure cannot show."""
        link = self.page.locator(f"#outside a[href*='{query}']")
        return int(re.match(r"[\d.]+", link.inner_text())[0].replace(".", "")) if link.count() else 0

    def go(self, address: str) -> None:
        """Follow a link as a click does, without drawing the whole page anew."""
        self.page.evaluate(
            "to => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }", address
        )

    def listed(self) -> list[str]:
        """The addresses of all letters in the list, read by scrolling through it."""
        return self.page.evaluate("""async () => {
          const box = document.getElementById('letters-scroll'), found = new Map();
          for (let y = 0; ; y += box.clientHeight) {
            box.scrollTop = y;
            box.dispatchEvent(new Event('scroll'));
            for (const li of document.querySelectorAll('#letters-list li')) found.set(li.style.top, new URL(li.firstChild.href).searchParams.get('letter'));
            if (y + box.clientHeight >= box.scrollHeight) break;
          }
          return [...found.values()];
        }""")


def check_links(r: Reader, name: str) -> None:
    """Every number on the page is a link to exactly so many letters."""
    before = r.page.url
    links = [link for link in r.page.evaluate(NUMBERS) if not link["on"]]
    for link in links:
        # The number stands first or last, "9 vor 1795" and "Übrige 5", or in words, "erwähnt in 3 Briefen"
        found = re.search(r"^\d[\d.]*|\d[\d.]*$|\d[\d.]*(?= Brief)", link["text"])
        r.go(link["href"])
        r.equal(f"{name}, {link['text']}", r.shown(), int(found[0].replace(".", "")))
    r.go(before)
    r.check(f"{name} has numbers", bool(links))


def check_list_word(r: Reader, name: str, total: int) -> None:
    """The word beside the number of all letters leads to all of them, and beside a choice their number leads back."""
    page, word = r.page, r.page.locator("#extent .more:not([data-grow])")
    if page.locator("#chosen button").count() and "list" not in r.state() and not word.count():
        number = page.locator("#extent .n")
        r.equal(
            f"{name}, beside the number of the choice", int(re.sub(r"\D", "", number.inner_text())), total
        )
        number.click()
        r.equal(f"{name}, back to all letters", (r.state(), r.shown()), ({}, total))
        return
    if not word.count():
        there = page.is_visible("#letters-list a") and page.locator("#chosen button").count() == 0
        r.check(f"{name}, without the word the list is there", there or "list" in r.state(), page.url)
        return
    r.equal(f"{name}, the word for the list", word.inner_text(), "Liste")
    r.equal(
        f"{name}, word and number lead to the same",
        word.get_attribute("href"),
        page.get_attribute("#extent .n", "href"),
    )
    word.click()
    r.check(f"{name}, the list is shown", page.is_visible("#letters-list a"), page.url)
    r.equal(f"{name}, the list holds all letters", r.shown(), total)
    r.check(f"{name}, no choice is left", set(r.state()) <= {"list"}, page.url)


def check_order(r: Reader, name: str) -> None:
    """Rows, key and bar follow the numbers that stand there, and each part says what it belongs to."""
    page = r.page

    def numbers(texts: list[str]) -> list[int]:
        return [int(found[0].replace(".", "")) for text in texts if (found := re.search(r"[\d.]+$", text))]

    rows = page.evaluate("""() => [...document.querySelectorAll('.names > div')].filter(row => !row.closest('[inert]') && !row.matches('.on'))
      .map(row => [...row.querySelectorAll('a:not(.name), .zero')].map(e => e.textContent))""")
    odd = [text for row in rows for text in row if not re.fullmatch(r"[\d.]+|keine", text)]
    r.equal(f"{name}, a row holds numbers of its two sides only", odd, [])
    # Beside a list of letters a row has one number, behind the name
    names = page.evaluate("""() => [...document.querySelectorAll('.names > div:not(.on) .name')]
      .filter(e => !e.closest('[inert]')).map(e => e.textContent)""")
    sums = [sum(numbers(row or [name])) for row, name in zip(rows, names, strict=True)]
    r.equal(f"{name}, rows by their numbers", sums, sorted(sums, reverse=True))
    keys = page.evaluate(
        """() => [...document.querySelectorAll('.keys a')].map(a => [a.textContent, a.href])"""
    )
    own = numbers([text for text, address in keys if not re.search(r"=_(rest|none)", address)])
    r.equal(f"{name}, the key by its numbers", own, sorted(own, reverse=True))
    r.check(
        f"{name}, what is left stands last", all(re.search(r"=_(rest|none)", a) for _, a in keys[len(own) :])
    )
    bar = page.evaluate(
        "() => [...document.querySelectorAll('#strip .bar i')].map(i => Number(i.style.flexGrow))"
    )
    r.equal(f"{name}, the bar has the parts of the key", bar, numbers([text for text, _ in keys]))
    below = page.evaluate("""() => { const [keys, words] = ['.keys', '.words'].map(s => document.querySelector(`#strip ${s}`)?.getBoundingClientRect());
      return !keys || !words || words.top >= keys.bottom; }""")
    r.check(f"{name}, the languages follow the key of the places", below)


def check_missing_line(r: Reader, name: str, total: int, undated: int) -> None:
    """The undivided page names the largest gaps with the numbers of the panel, and what no letter has."""
    page = r.page
    parts = page.locator("#lacking span").all_inner_texts()
    if page.evaluate("['mapless', 'yearless'].every(word => document.body.classList.contains(word))"):
        # Without a map and years the letters themselves stand there and say what they lack
        r.check(f"{name}, the letters stand there", page.locator("[data-letter]").count() == total, parts)
        return
    said = next((part for part in parts if part.startswith("Fehlende Angaben: ")), "")
    absent = next((part for part in parts if part.startswith("Nicht verzeichnet: ")), "")
    r.check(
        f"{name}, two lines for what is missing",
        len(parts) == bool(said) + bool(absent) and "NaN" not in said,
        parts,
    )
    named = {word: value for value, word in re.findall(r"([\d.]+) (ohne [^,]+)", said)}
    start = page.url
    r.go(f"{start}&show=sources")
    page.wait_for_selector("#about-parts dl")
    panel = page.evaluate(GAPS)
    r.go(start)
    r.until("!document.querySelector('#about').open", f"{name}, the panel is closed")
    counted = {
        word: int(text.split()[0].replace(".", ""))
        for word, text in panel.items()
        if text != "alle Briefe" and word != "ohne Normdaten"
    }
    dated = [word for word in counted if word.endswith("Jahr")]
    r.equal(f"{name}, without a year", sum(counted[word] for word in dated), undated)
    rest = sorted((word for word in counted if word not in dated), key=lambda word: -counted[word])
    largest = [word for word in dated + rest if word != "ohne Erwähnungen"][: max(1, len(named))]
    r.equal(
        f"{name}, the largest gaps with their numbers",
        {word: int(value.replace(".", "")) for word, value in named.items()},
        {word: counted[word] for word in largest},
    )
    r.check(f"{name}, at most three gaps", len(named) <= 3, said)
    r.equal(f"{name}, the line says that there is more", "weitere Lücken" in said, len(named) < len(counted))
    everyone = [word for word, text in panel.items() if text == "alle Briefe"]
    r.equal(
        f"{name}, what no letter has",
        len([word for word in absent.split(", ") if word and not re.search("Briefe (von|an) ", word)]),
        len(everyone) if absent else 0,
    )


def check_kind(r: Reader, names: list[str]) -> None:
    for name in names:
        source = r.source(name)
        letters = Letters(r.files[source])
        r.open(source)
        page = r.page
        total = len(letters.all)
        everybody = Counter(
            word for letter in letters.all for words in letter["sent"] + letter["received"] for word in words
        )
        # By the number of the register, as one name can stand beside several numbers
        numbered = Counter({word: n for word, n in everybody.items() if word.startswith("http")})
        central = everybody.most_common(1)[0][0]
        if numbered and numbered.most_common(1)[0][1] * 10 > everybody[central] * 9:
            central = numbered.most_common(1)[0][0]
        r.equal(f"{name}, all letters", r.number("#extent"), total)
        # Colours stand for something only where at least half of the letters have it
        placed = sum(
            bool(letter["place"]) and not any(NO_PLACE.search(word) for word in letter["place"])
            for letter in letters.all
        )
        spoken = sum(bool(letter["language"]) for letter in letters.all)
        r.equal(
            f"{name}, colours", page.locator("#strip .bar").count(), int(max(placed, spoken) * 2 >= total)
        )
        title = page.evaluate("""() => { const h = document.querySelector('h1'), s = document.getElementById('search').offsetWidth;
          return [h.scrollWidth > h.clientWidth && s > 201, h.title === h.textContent, s >= 200]; }""")
        r.equal(f"{name}, the title has the room of the search field", title, [False, True, True])
        for what, script in (("cut off", CUT), ("over another", OVERLAP)):
            r.equal(f"{name}, {what}", page.evaluate(script), [])
        years = Counter(letter["year"] for letter in letters.all)
        undated = years.pop(None, 0)
        check_missing_line(r, name, total, undated if years else 0)
        outside = page.locator("#unmapped > a:not(#lacking)").all_inner_texts()
        far = sum(int(text.split()[0].replace(".", "")) for text in outside if "außerhalb" in text)
        r.check(f"{name}, the map leaves out few letters", far * 10 < total, (far, total))
        sides = {side: letters.count(side=side, about=central) for side in ("from", "to", "between", "open")}
        r.equal(f"{name}, the sides hold all letters", sum(sides.values()), total)
        if years and "no central person" not in name:
            r.go(f"{page.url}&view=persons")
            for side in ("between", "open"):
                r.equal(f"{name}, {side}, below the figure", r.outside(f"direction={side}"), sides[side])
            page.go_back()
            r.until("document.querySelector('#extent').checkVisibility()", f"{name}, the undivided page")
        if not years:
            r.check(f"{name} has no time axis", not page.is_visible("#time"))
            r.check(f"{name} says no year", not page.is_visible("#extent span"))
        check_order(r, name)
        check_links(r, name)
        start = page.url
        r.equal(f"{name}, lines below links", page.evaluate(WRONG_LINES), [])
        check_list_word(r, name, total)
        beside = f"start={years.most_common(1)[0][0]}" if years else f"person={quote(central, safe='')}"
        r.go(f"{start}&{beside}")
        if page.locator("#chosen button").count():
            r.equal(f"{name}, beside a choice, over another", page.evaluate(OVERLAP), [])
            check_order(r, f"{name}, beside a choice")
            check_list_word(r, f"{name}, beside a choice", total)
        r.go(start)
        # A click on a person, with nothing else chosen, shows their exchange everywhere
        row = page.locator("#persons .names > div").first
        if row.count() and page.is_visible("#persons"):
            row.locator(".name").click()
            r.until("document.querySelector('#chosen button') !== null", f"{name}, a chosen person")
            key = r.state().get("person", [""])[0]
            r.equal(f"{name}, letters of {key}", r.shown(), letters.count(person=key))
            r.go(start)
        # Persons, places and languages of the page, counted in the file
        rows = page.evaluate(
            """() => [...document.querySelectorAll('.names > div')].flatMap(row => [...row.querySelectorAll('a')].map(a => [a.href, '']))"""
        )
        keys = page.evaluate(
            "() => [...document.querySelectorAll('.keys a, .words a')].map(a => [a.href, a.title])"
        )
        for address, title in rows + keys:
            query = {k: v[0] for k, v in parse_qs(urlparse(address).query).items()}
            wanted = {}
            if "person" in query:
                wanted["person"] = query["person"]
            if "letter-language" in query:
                wanted["language"] = query["letter-language"]
            if "place" in query:
                wanted["place"] = {query["place"]}
            if (
                "_"
                in {
                    str(min(value, key=len) if isinstance(value, set) else value)[0]
                    for value in wanted.values()
                }
                or not wanted
            ):
                continue
            if "direction" in query:
                # "from" and "to" are said of the central person, without one of the person of the row
                wanted["side"] = query["direction"]
                wanted["about"] = query["person"] if "no central person" in name else central
            r.go(address)
            if "place" in wanted and query["place"].isdigit():
                # Two numbers for one town are one place. How near they must lie is tested in domain.test.mjs
                numbers = {
                    word for letter in letters.all if title in letter["place"] for word in letter["place"]
                }
                least, most = letters.count(**wanted), letters.count(place=numbers | {title})
                r.check(f"{name}, {title}", least <= r.shown() <= most, (least, r.shown(), most))
                continue
            r.equal(f"{name}, {wanted}", r.shown(), letters.count(**wanted))
        for year, count in years.most_common(3) if years else []:
            r.go(f"{start}&start={year}")
            r.equal(f"{name}, {year}", r.shown(), count)
        # The whole list holds every letter once
        r.go(f"{start}&list=1")
        if total < 3000 and page.is_visible("#letters-scroll"):
            listed = r.listed()
            r.equal(f"{name}, letters in the list", (len(listed), len(set(listed))), (total, total))
        for view in ("persons", "map", "places", "languages", "letters"):
            r.go(f"{start}&view={view}")
            if "large" not in (page.get_attribute("body", "class") or ""):
                continue
            for what, script in (("cut off", CUT), ("over another", OVERLAP)):
                r.equal(f"{name}, {view}, {what}", page.evaluate(script), [])
            check_links(r, f"{name}, {view}")


def archive() -> list[dict]:
    return json.loads((ROOT / "docs/data/hsa-letters.json").read_text(encoding="utf-8"))["letters"]


def check_archive_lists(r: Reader) -> None:
    """The lists of the archive hold exactly the letters of the source, one by one."""
    letters, page = archive(), r.page

    def name(letter: dict, side: str) -> str:
        return (letter[side] or {}).get("name") or ""

    def years(letter: dict, first: int, last: int) -> bool:
        return bool(letter["date"]) and first <= int(letter["date"][:4]) <= last

    def topic(letter: dict) -> set[str]:
        return {s["label"] for s in (letter.get("mentions") or {}).get("subjects") or []}

    lacombe = "Lacombe, Georges"
    key = next(letter["sender"]["id"] for letter in letters if name(letter, "sender") == lacombe)
    cases = {
        f"person={key}": lambda x: lacombe in (name(x, "sender"), name(x, "recipient")),
        f"person={key}&direction=to": lambda x: name(x, "sender") == lacombe,
        f"person={key}&start=1910&end=1912": lambda x: (
            lacombe in (name(x, "sender"), name(x, "recipient")) and years(x, 1910, 1912)
        ),
        "start=1912": lambda x: years(x, 1912, 1912),
        "undated=1": lambda x: not x["date"],
        "letter-language=fr&direction=from": lambda x: (
            (x.get("language") or {}).get("code") == "fr" and name(x, "sender") == "Schuchardt, Hugo"
        ),
    }
    for query, test in cases.items():
        r.open(ARCHIVE, query)
        r.equal(f"archive, {query}", sorted(r.listed()), sorted(x["id"] for x in letters if test(x)))
    r.open(ARCHIVE)
    check_list_word(r, "archive", len(letters))
    check_list_word(r, "archive, its list", len(letters))
    r.open(ARCHIVE, f"person={key}&letter=o:hsa.letter.5377")
    check_list_word(r, "archive, an open letter", len(letters))
    check_topic_names(r, letters)
    r.open(ARCHIVE)
    page.fill("#q", "Baskisch")
    page.keyboard.press("Enter")
    r.equal(
        "archive, a topic", sorted(r.listed()), sorted(x["id"] for x in letters if "Baskisch" in topic(x))
    )
    for query in (
        "",
        f"person={key}",
        "start=1885&end=1890",
        "view=persons",
        "view=map",
        "view=languages",
        "view=topics",
        "view=letters&sort=-person",
        f"person={key}&person=18030027&letter-language=fr&letter-language=es",
        "place=2778067&place=2988507@1",
        f"view=languages&person={key}",
        "list=1",
    ):
        r.open(ARCHIVE, query)
        r.equal(f"archive {query}, cut off", page.evaluate(CUT), [])
        r.equal(f"archive {query}, over another", page.evaluate(OVERLAP), [])
        check_links(r, f"archive {query}")


def check_topic_names(r: Reader, letters: list[dict]) -> None:
    """A language as a subject is marked wherever topics are named, any other topic is not."""
    page = r.page
    categories = {
        s["label"]: s["category"] for x in letters for s in (x.get("mentions") or {}).get("subjects") or []
    }
    marked = {
        f"Sprache {label}" if category in ("lexvo", "hsa_language") else label
        for label, category in categories.items()
    }
    r.open(ARCHIVE)
    line = page.evaluate("[...document.querySelectorAll('#topics .name')].map(a => a.title)")
    r.check("the line of topics", "Sprache Baskisch" in line and set(line) <= marked, line)
    page.fill("#q", "Baskisch")
    hits = page.evaluate(
        "[...document.querySelectorAll('#hits li')].map(li => [li.children[0].textContent, li.children[1].textContent])"
    )
    r.check("the search", ["Sprache Baskisch", "Thema"] in hits and ["Baskisch", "Sprache"] in hits, hits)
    page.keyboard.press("Enter")
    r.equal("the choice", page.inner_text("#chosen button span"), "Thema Sprache Baskisch")
    r.open(ARCHIVE, "view=topics")
    rows = page.evaluate("[...document.querySelectorAll('#persons .name')].map(b => b.title)")
    r.check("the rows of topics", "Sprache Französisch" in rows and set(rows) <= marked, rows)
    r.open(ARCHIVE, "letter=o:hsa.letter.5377")
    r.check(
        "the topics of a letter",
        "Sprache Etruskisch" in page.inner_text("#letter"),
        page.inner_text("#letter"),
    )
    page.click("#ui a[lang=en]")
    r.check("in English", "language Etruskisch" in page.inner_text("#letter"), page.inner_text("#letter"))


def check_pauses(r: Reader) -> None:
    """The longest pause of two persons, the days around a letter and who is mentioned."""
    page, letters = r.page, archive()
    # Counted from the file: 193 letters, two of them without a date
    r.open(r.source("two persons, a long pause"))
    r.equal("Gauss and Bessel", r.shown(), 193)
    r.go(f"{page.url}&view=persons")
    r.equal("two of them without a year", r.outside("undated=1"), 2)
    page.go_back()
    r.until("document.querySelector('#extent').checkVisibility()", "back to both")
    r.equal(
        "their longest pause",
        page.inner_text("#pause"),
        "Längste Pause 1 Jahr 8 Monate, 24.9.1835 – 28.5.1837",
    )
    r.equal("nothing over it", page.evaluate(OVERLAP), [])
    page.click("#pause")
    r.check("the letter before it", "24. September 1835" in page.inner_text("#letter .facts"), page.url)
    page.click("#letter .steps a >> nth=-1")
    r.check("the next letter ends it", "28. Mai 1837" in page.inner_text("#letter .facts"), page.url)

    def name(letter: dict, side: str) -> str:
        return (letter[side] or {}).get("name") or ""

    def key_of(start: str) -> str:
        return next(
            x[s]["id"] for x in letters for s in ("sender", "recipient") if name(x, s).startswith(start)
        )

    r.open(ARCHIVE, f"person={key_of('Baudouin de Courtenay')}")
    r.equal("in the archive", page.inner_text("#pause"), "Längste Pause 8 Jahre, 30.6.1912 – 7.7.1920")
    whole = page.url
    for query in ("letter-language=de", "place=2778067", "direction=from", "direction=to"):
        r.go(whole)
        r.equal(f"a pause before {query}", page.locator("#pause").count(), 1)
        r.go(f"{whole}&{query}")
        r.equal(f"no pause among some letters, {query}", page.locator("#pause").count(), 0)
    # The days around a letter lead to all letters of these days
    day = next(x for x in letters if x["date"] == "1884-07-13" and name(x, "recipient").startswith("Cuervo"))
    r.open(ARCHIVE, f"person={key_of('Cuervo')}&letter={day['id']}")
    near = sorted(
        x["id"] for x in letters if len(x["date"] or "") == 10 and "1884-07-10" <= x["date"] <= "1884-07-16"
    )
    r.equal(
        "the days around", page.inner_text("#letter .around"), f"10. bis 16. Juli 1884, {len(near)} Briefe"
    )
    # The neighbours say who wrote. Outside the chosen day they take the day out of the choice
    r.equal(
        "the neighbours",
        page.locator("#letter .steps a").all_inner_texts(),
        ["7.7.1884 von Cuervo", "17.7.1884 von Cuervo"],
    )
    heights = page.evaluate(
        "[...document.querySelectorAll('#letter .steps > span')].map(e => e.getBoundingClientRect()).map(b => [b.top, b.height])"
    )
    r.check(
        "each on a line of its own",
        len({top for top, _ in heights}) == 3 and max(h for _, h in heights) < 26,
        heights,
    )
    r.open(ARCHIVE, f"person={key_of('Cuervo')}&start=1884-07-13&letter={day['id']}")
    r.equal("one letter of this day", r.number(), 1)
    for side in (0, 1):
        page.click(f"#letter .steps a >> nth={side}")
        r.equal(
            "the choice named above has the letter", (set(r.state()), r.number()), ({"person", "letter"}, 205)
        )
        r.go(f"?source={ARCHIVE}&person={key_of('Cuervo')}&start=1884-07-13&letter={day['id']}&lang=de")
    r.open(ARCHIVE, f"person={key_of('Cuervo')}&letter={day['id']}")
    page.click("#letter .around a")
    r.equal("without the person", (set(r.state()), sorted(r.listed())), ({"start", "end"}, near))
    # Who is mentioned, from the page of the person and by the search
    r.open(ARCHIVE, f"person={key_of('Spitzer, Leo')}")
    page.click("#persons .mentions")
    r.equal("those who mention a person", (list(r.state()), r.shown()), (["mentions"], 148))
    r.open(ARCHIVE)
    page.fill("#q", "Spitzer, Leo")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    r.equal("the second hit", (list(r.state()), r.shown()), (["mentions"], 148))
    # A new choice made in a letter begins at the top of the list, the letter closed goes on where it was
    r.open(ARCHIVE, f"person={key_of('Lacombe')}")
    top = "document.getElementById('letters-scroll').scrollTop"
    page.evaluate(f"{top} = 6000")
    page.wait_for_timeout(100)
    page.click("#letters-list a >> nth=3")
    page.keyboard.press("Escape")
    r.until(f"{top} > 5000", "a closed letter keeps the place in the list")
    page.click("#letters-list a >> nth=3")
    page.click("#letter .choices a >> nth=-1")
    r.equal("another choice begins at the top", page.evaluate(top), 0)
    # Nobody wrote between 1915 and 1918, which the page says in words
    r.open(ARCHIVE, f"person={key_of('Menéndez Pidal')}&start=1915&end=1918")
    r.equal("no letters", page.inner_text("#extent"), "0 von 11.576 Briefen")
    r.equal("their row is still there", page.locator("#persons .on .name").count(), 1)
    # Letters without a topic, and a holding without any
    r.open(ARCHIVE, "start=1890")
    lacking = sum(
        (x["date"] or "").startswith("1890") and not (x.get("mentions") or {}).get("subjects")
        for x in letters
    )
    r.equal("without a topic", page.inner_text("#topics .aside"), f"ohne Thema {lacking}")
    page.click("#topics .name")
    r.equal("beside a chosen topic there is no word for none", page.locator("#topics .aside").count(), 0)
    r.open(r.source("only from the central person"))
    r.equal("no topics", page.inner_text("#topics").strip(), "")
    r.equal(
        "what is missing is named",
        page.inner_text("#lacking"),
        "Fehlende Angaben: 81 ohne sicheres Jahr, weitere Lücken\nNicht verzeichnet: Briefe an Goethe, Empfangsorte, Themen, Sprachen, Erwähnungen",
    )


def check_few_places(r: Reader) -> None:
    """Where one or two places have no point the line below the map names them."""
    table = json.loads((ROOT / "docs/app/data/places.json").read_text(encoding="utf-8"))["places"]
    lacking: dict[str, Counter] = defaultdict(Counter)
    for letter in archive():
        place = letter.get("place_sent") or {}
        if (
            place
            and not UNNAMED.search(place["name"])
            and len(table.get(str(place.get("geonames_id"))) or []) != 2
        ):
            for side in ("sender", "recipient"):
                lacking[(letter[side] or {}).get("id")][place["name"]] += 1
    few = [(key, places) for key, places in lacking.items() if key and key != "3301" and len(places) == 1]
    for key, places in few[:6]:
        r.open(ARCHIVE, f"person={key}")
        texts = r.page.locator("#unmapped a:not(#lacking)").all_inner_texts()
        [(place, count)] = places.items()
        r.check(f"person {key}, {place}", f"{place} {count}" in texts, texts)
    r.check("such persons were seen", len(few) > 3, len(few))


def check_archive_places(r: Reader) -> None:
    """The line below the map names what has no point, counted from the letters and the table of places."""
    table = json.loads((ROOT / "docs/app/data/places.json").read_text(encoding="utf-8"))["places"]
    regions: dict[str, Counter] = defaultdict(Counter)
    nowhere, lacking = 0, Counter()
    for letter in archive():
        place = letter.get("place_sent") or {}
        entry = table.get(str(place.get("geonames_id"))) or []
        if not place or UNNAMED.search(place["name"]):
            nowhere += 1
        elif len(entry) > 2:
            # Two names with one number are one region under its more frequent name
            regions[place["geonames_id"]][place["name"]] += 1
        elif not entry:
            lacking[place["name"]] += 1
    numbers = {key: names.total() for key, names in regions.items()}
    regions = Counter({names.most_common(1)[0][0]: names.total() for names in regions.values()})
    ranked = sorted(regions, key=lambda name: (-regions[name], name))
    # A few places are named, many are one number
    without = {
        **(lacking if len(lacking) < 4 else {"ohne Koordinaten": lacking.total()}),
        "ohne Ort": nowhere,
    }
    others = {"weitere Regionen": sum(regions[name] for name in ranked[3:])}
    for query, wanted in (
        ("view=map", {**without, **{name: regions[name] for name in ranked[:3]}, **others}),
    ):
        r.open(ARCHIVE, query)
        texts = r.page.locator("#unmapped a:not(#lacking)").all_inner_texts()
        seen = {
            re.sub(r" [\d.]+$", "", text): int(re.search(r"[\d.]+$", text)[0].replace(".", ""))
            for text in texts
        }
        r.equal(f"archive {query}, not on the map", seen, wanted)
    # With a place chosen that has no point, the line counts this place and leads to it
    single = Counter(
        place["geonames_id"]
        for place in (letter.get("place_sent") or {} for letter in archive())
        if place.get("geonames_id") and not table.get(str(place["geonames_id"]))
    )
    for key, count in [*numbers.items(), *single.items()][:6] + list(single.items())[-1:]:
        r.open(ARCHIVE, f"place={key}")
        texts = r.page.locator("#unmapped a:not(#lacking)").all_inner_texts()
        r.check(f"place {key}, its line", len(texts) == 1 and texts[0].endswith(f" {count}"), texts)
        r.equal(f"place {key}, its letters", r.shown(), count)
        r.page.click("#unmapped a")
        r.equal(f"place {key}, where the number leads", r.shown(), count)
    key, other = list(numbers)[:2]
    r.open(ARCHIVE, f"place={key}&place={other}&place=2778067")
    texts = [int(text.split()[-1]) for text in r.page.locator("#unmapped a:not(#lacking)").all_inner_texts()]
    r.equal("two regions beside a town", texts, [numbers[key], numbers[other]])


def check_labels(r: Reader, part: int = 0, parts: int = 1) -> None:
    """Coloured places and the largest circle are named on the map, in every kind and the largest holdings."""
    sizes = {url: path.stat().st_size for url, path in r.files.items()}
    largest = sorted(sizes, key=sizes.get, reverse=True)[:MANY]
    sources = list(dict.fromkeys([ARCHIVE, *(r.source(kind) for kind in KINDS), *largest]))[part::parts]
    mapped = 0
    for source in sources:
        for query in ("", "view=map"):
            try:
                r.open(source, query)
            except TimeoutError:
                # Five files of the directory are no readable XML
                r.check(f"{source} opens", r.page.is_visible("#notice"), "neither letters nor a message")
                break
            if not r.page.evaluate("Boolean(window.explorerMap?.view)"):
                break
            mapped += 1
            r.equal(f"names on the map of {source} {query}", r.page.evaluate(UNNAMED_CIRCLES), [])
            r.equal(f"names over another on {source} {query}", r.page.evaluate(OVERLAP), [])
    r.check("maps were seen", mapped > len(sources) / 2, mapped)


def check_map(r: Reader) -> None:
    """A circle leads to the letters its tooltip counts, a name to those of its place."""
    page = r.page
    for source, query in (
        (ARCHIVE, ""),
        (ARCHIVE, "view=map"),
        (ARCHIVE, "start=1885&end=1890"),
        (r.source("languages, many places beyond Europe"), ""),
        (r.source("no central person, many letters"), "view=map"),
    ):
        r.open(source, query)
        before, tried = page.url, 0
        box = page.locator("#map").bounding_box()
        seen = set()
        for step in range(1, 1200):
            if tried == 12:
                break
            # A walk that meets every part of the map
            x, y = box["x"] + (step * 97) % box["width"], box["y"] + 60 + (step * 61) % (box["height"] - 60)
            page.evaluate(
                "([x, y]) => document.elementFromPoint(x, y)?.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }))",
                [x, y],
            )
            tip = page.text_content("#tip") if page.is_visible("#tip") else ""
            found = re.search(r"\n(\d[\d.]*) Brief", tip)
            if not found or tip in seen:
                continue
            seen.add(tip)
            page.mouse.click(x, y)
            r.equal(f"circle {tip!r} {query}", r.shown(), int(found[1].replace(".", "")))
            # Between two circles lies a way, a ring only received letters
            is_way = "→" in tip or (" hierher" in tip and " von hier" not in tip)
            r.check(f"{tip!r} stands in the address", ("route" if is_way else "place") in r.state(), page.url)
            r.go(before)
            tried += 1
        r.check(f"circles found on {source} {query}", tried > 7, tried)
        label = page.locator("#map-labels .name").first
        name = label.text_content()
        label.click()
        if "view=map" in query:
            name, count = name.rsplit(" ", 1)
            r.equal(f"the number of {name}", r.shown(), int(count.replace(".", "")))
        r.check(
            "the name of a place chooses it",
            name in page.text_content("#chosen"),
            page.text_content("#chosen"),
        )
    # The map is as high as its part, however it came to fill the page. Elise Richter wrote from three places
    size = """() => { const map = document.getElementById('map').getBoundingClientRect(), part = document.getElementById('place').getBoundingClientRect(); return Math.max(Math.abs(map.height - part.height), Math.abs(map.width - part.width)); }"""
    for window in (page, r.window(PHONE)):
        for query in ("person=19723742", "person=19723742&start=1905", "place=2778067", "", "list=1"):
            r.open(ARCHIVE, query, window)
            for step, selector in (("small", None), ("large", "#map-word .grow"), ("small again", "#shrink")):
                if selector:
                    window.click(selector)
                r.check(
                    f"the map fills its part, {query}, {step}",
                    window.evaluate(size) < 1,
                    window.evaluate(size),
                )
    r.open(r.source("no central person, many letters"), "view=map")
    before = page.text_content("#unmapped")
    page.click("#zoom button")
    page.wait_for_timeout(700)
    r.check("nearer leaves more letters beyond the edge", page.text_content("#unmapped") != before)
    check_links(r, "nearer map")


def check_steps(r: Reader) -> None:
    """Choosing with pointer and keyboard, steps back, language, copied link, leaving."""
    page = r.page
    r.open(ARCHIVE)
    whole = page.url
    page.click("#persons .name >> nth=0")
    first = r.state()
    r.equal("a click on a name chooses the person", list(first), ["person"])
    lacombe = r.number()
    r.equal("letters of the first person", lacombe, 524)
    page.click("#letters-list a >> nth=2")
    r.check(
        "a letter shows in place", page.is_visible("#letter h2") and not page.is_visible("#letters-scroll")
    )
    letter = page.url
    r.check(
        "its main action leads to the edition",
        (page.get_attribute("#read", "href") or "").startswith("https://gams.uni-graz.at/"),
    )
    r.check(
        "the date is exact",
        bool(re.search(r"\d{1,2}\. \w+ \d{4}", page.inner_text("#letter .facts"))),
        page.inner_text("#letter .facts"),
    )
    page.click("#letter .steps a >> nth=-1")
    r.check("the next letter is another one", page.url != letter and page.is_visible("#letter h2"))
    r.check(
        "the position counts on",
        page.inner_text("#letter .steps").startswith("4."),
        page.inner_text("#letter .steps"),
    )
    page.click("#letter .steps a >> nth=-1")
    page.click("#letter .steps a >> nth=-1")
    r.check(
        "and further on",
        page.inner_text("#letter .steps").startswith("6."),
        page.inner_text("#letter .steps"),
    )
    page.go_back()
    r.until(
        "!new URLSearchParams(location.search).has('letter')",
        "one step back from any letter leads to the list",
    )
    r.check("the list is there", page.is_visible("#letters-list a"))
    page.go_forward()
    r.until(
        "document.querySelector('#letter .steps')?.innerText.startsWith('6.')",
        "forward shows the last letter again",
    )
    page.click("#letter .steps a >> nth=0")
    page.keyboard.press("Escape")
    r.until("!new URLSearchParams(location.search).has('letter')", "Escape closes the letter")
    r.equal("and keeps the choice", r.state(), first)
    r.until(
        "document.activeElement.closest('#letters-list') !== null", "the keyboard is at the closed letter"
    )
    page.keyboard.press("Escape")
    r.until("!new URLSearchParams(location.search).has('person')", "Escape takes the choice away")
    # The same from a tile of the figure
    page.go_forward()
    r.until("new URLSearchParams(location.search).has('person')", "forward to the person")
    box = page.locator("#years").bounding_box()
    for x in range(int(box["x"]) + 180, int(box["x"] + box["width"]) - 150, 3):
        page.mouse.click(x, box["y"] + box["height"] * 0.42)
        if "letter" in r.state():
            break
        r.go(whole + "&person=" + first["person"][0])
    r.check("a tile opens its letter", "letter" in r.state(), page.url)
    for _ in range(3):
        page.click("#letter .steps a >> nth=-1")
    page.keyboard.press("Escape")
    r.until(
        "!new URLSearchParams(location.search).has('letter')", "one Escape after three letters from a tile"
    )
    r.check("the list is there again", page.is_visible("#letters-list a"))
    r.equal("with the same choice", r.state(), first)
    page.keyboard.press("Escape")
    r.until("!new URLSearchParams(location.search).has('person')", "and the next one takes the choice away")
    r.go(whole + "&person=" + first["person"][0])
    r.equal("the same letters", r.number(), lacombe)

    # A drag over years is one step
    r.open(ARCHIVE)
    box = page.locator("#years").bounding_box()
    y = box["y"] + box["height"] - 60
    page.mouse.move(box["x"] + 330, y)
    page.mouse.down()
    page.mouse.move(box["x"] + 360, y, steps=4)
    page.mouse.move(box["x"] + 400, y, steps=4)
    page.mouse.up()
    span = r.state()
    r.check(
        "a drag chooses years",
        {"start", "end"} == set(span) and int(span["end"][0]) - int(span["start"][0]) > 4,
        span,
    )
    page.go_back()
    r.until(f"location.href === {json.dumps(whole)}", "one step back from a drag")
    page.focus("#years")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Shift+ArrowRight")
    r.equal("arrow keys choose years", set(r.state()), {"start", "end"})
    page.go_back()
    r.until(f"location.href === {json.dumps(whole)}", "arrow keys are one step together")

    # Parts fill the page and give the keyboard back
    for part, grow in (
        ("persons", "#persons .grow"),
        ("map", "#map-word .grow"),
        ("languages", "#strip .grow"),
        ("topics", "#topics .grow"),
    ):
        page.focus(grow)
        page.keyboard.press("Enter")
        r.equal(f"{part} fill the page", r.state(), {"view": [part]})
        r.until("document.activeElement.id === 'shrink'", f"{part}: the keyboard is at the way back")
        page.keyboard.press("Enter")
        r.until(f"location.href === {json.dumps(whole)}", f"{part}: closed")
        r.until(
            f"document.activeElement === document.querySelector({json.dumps(grow)})",
            f"{part}: the keyboard is where it was",
        )

    # Search. Every hit replaces its own kind and keeps the others
    kinds: set[str] = set()
    for words, wanted in (
        ("lacombe georges", "person"),
        ("Paris", "place"),
        ("Portuguese", "letter-language|topic"),
        ("1915 bis 1918", "start"),
        ("13.7.1884", "start"),
        ("urquijo", "person"),
    ):
        page.fill("#q", words)
        page.wait_for_selector("#hit-0")
        count = page.locator("#hit-0 > span").nth(1).text_content()
        page.keyboard.press("Enter")
        r.check(f"search {words}", bool(re.search(wanted, " ".join(r.state()))), page.url)
        r.equal(f"search {words} leads to its number", r.number(), int(count.replace(".", "")))
        kinds |= {next(key for key in r.state() if re.fullmatch(wanted, key))}
        r.equal(f"search {words} keeps the rest", set(r.state()) - {"end"}, kinds)
        r.equal(f"search {words}, a chip for each", page.locator("#chosen button").count(), len(kinds))
    page.fill("#q", "gibtesnicht")
    r.check("the search says that it found nothing", page.is_visible("#hits .nothing"))
    page.keyboard.press("Escape")
    r.equal("Escape in the search changes nothing else", set(r.state()), kinds)

    # Language and copied link
    query = "letter-language=fr&start=1890&end=1899&direction=to"
    r.open(ARCHIVE, query)
    before, count = r.state(), r.number()
    page.click("#ui a[lang=en]")
    r.equal("another language keeps the choice", (r.state(), r.number()), (before, count))
    r.check("the words change", " of 11,576 letters" in page.text_content("#extent"))
    r.equal(
        "no German word is left",
        re.findall(r"\b(?:Briefe|von|ohne|Sprachen|weitere)\b", page.inner_text("#page")),
        [],
    )
    copied = r.window(DESKTOP)
    copied.goto(page.url)
    copied.wait_for_selector("#letters-list a")
    r.equal("a copied link shows the same", copied.text_content("#letters"), page.text_content("#letters"))
    r.open(ARCHIVE, "person=nobody&place=nowhere&letter-language=fr&letter=none&view=chaos")
    r.equal("what is not known is ignored, the rest shown", r.number(), 1393)

    # Leaving
    r.open(ARCHIVE, "view=persons")
    r.check("the explorer listens on the window", page.evaluate("explorerListeners.size") > 0)
    page.click("#others")
    r.until("document.body.dataset.page === 'entry'", "another collection leads to the entry")
    r.equal("nothing listens after leaving", page.evaluate("explorerListeners.size"), 0)
    r.equal(
        "no class is left behind",
        page.evaluate("document.body.className + (document.body.dataset.view ?? '')").strip(),
        "",
    )
    page.go_back()
    r.until(
        "document.body.dataset.page === 'explorer' && document.body.classList.contains('large')",
        "back opens the part again",
    )


def check_words(r: Reader) -> None:
    """Names, contrast, keyboard and other screens."""
    page = r.page
    for query in (
        "",
        "person=34446283&letter=o:hsa.letter.5377",
        "view=map",
        "view=topics",
        "view=letters",
        "person=34446283&person=18030027",
    ):
        r.open(ARCHIVE, query)
        nameless = page.evaluate("""() => [...document.querySelectorAll('a, button, input, canvas, section')]
          .filter(e => e.checkVisibility() && !e.hasAttribute('aria-hidden') && !(e.getAttribute('aria-label') || e.textContent.trim())).map(e => e.outerHTML.slice(0, 80))""")
        r.equal(f"everything has a name {query}", nameless, [])
        weak = page.evaluate("""() => {
          const light = c => { const [r, g, b] = c.match(/[\\d.]+/g).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
          const ground = e => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/, 0\\)$/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
          const texts = [...document.querySelectorAll('body *')].filter(e => e.checkVisibility() && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()));
          return texts.map(e => { const [a, b] = [light(getComputedStyle(e).color), light(ground(e))].sort((x, y) => y - x); return [(a + .05) / (b + .05), e.textContent.slice(0, 30)]; }).filter(([ratio]) => ratio < 4.5);
        }""")
        r.equal(f"contrast {query}", weak, [])
        texts = page.evaluate("document.body.innerText")
        r.check(
            f"no forbidden sign {query}",
            not re.search(r"[\u00b7\u2014;]", texts.replace("; ", ", ") if "person" in query else texts),
            query,
        )
    # A link with something this holding does not have shows the rest and says what is missing
    r.open(ARCHIVE, "person=71397982&topic=nothing&start=1700")
    r.equal(
        "an unknown value is named",
        page.inner_text("#notice p"),
        "Nicht in dieser Sammlung: Thema nothing, Datum 1700",
    )
    r.equal("the known value still holds", page.locator("#chosen button").count(), 1)
    page.click("#ui [lang=en]")
    r.equal(
        "an unknown value is named in English",
        page.inner_text("#notice p"),
        "Not in this collection: Topic nothing, Date 1700",
    )
    page.click("#persons .name >> nth=0")
    r.check("the message goes with the next choice", not page.is_visible("#notice"))
    # The tab key goes through every control and never gets lost
    r.open(ARCHIVE)
    reached = set()
    for _ in range(90):
        page.keyboard.press("Tab")
        reached.add(
            page.evaluate(
                "document.activeElement.closest('header, footer, section, #unmapped, #extent')?.id || document.activeElement.closest('header, footer')?.tagName || ''"
            )
        )
    r.check(
        "the tab key reaches every part",
        {"place", "strip", "time", "persons", "topics", "unmapped", "extent"} <= reached,
        reached,
    )
    for size in (
        {"width": 1440, "height": 900},
        {"width": 1920, "height": 1080},
        {"width": 1024, "height": 700},
    ):
        wide = r.window(size)
        for source in (ARCHIVE, r.source("no central person, many letters"), r.source("two persons")):
            for query in ("", "start=1890", "view=letters"):
                r.open(source, query, wide)
                r.equal(f"{size['width']} {source} {query} cut off", wide.evaluate(CUT), [])
                r.equal(f"{size['width']} {source} {query} over another", wide.evaluate(OVERLAP), [])
    phone = r.window(PHONE)
    for source in (
        ARCHIVE,
        r.source("two persons"),
        r.source("no central person, 14 letters"),
        r.source("no year"),
    ):
        for query in ("", "list=1", "view=persons", "view=letters", "view=topics"):
            r.open(source, query, phone)
            width = phone.evaluate("document.documentElement.scrollWidth")
            r.equal(f"phone {source} {query}", width, PHONE["width"])
    r.open(ARCHIVE, "", phone)
    phone.locator("#persons .name").first.click()
    r.check(
        "a person can be chosen on the phone",
        "person=" in phone.url and phone.is_visible("#letters-list a"),
        phone.url,
    )


def check_several(r: Reader) -> None:
    """Several values of one kind, chosen with the plus, hold the letters of all of them."""
    page, letters = r.page, archive()

    def names(letter: dict) -> set[str]:
        return {(letter[side] or {}).get("name") for side in ("sender", "recipient")}

    def subjects(letter: dict) -> set[str]:
        return {s["uri"] for s in (letter.get("mentions") or {}).get("subjects") or []}

    def hold(name: str, test: Callable[[dict], bool]) -> None:
        r.equal(name, sorted(r.listed()), sorted(x["id"] for x in letters if test(x)))

    r.open(ARCHIVE)
    r.equal("nothing chosen, no plus", page.locator(".plus").count(), 0)
    rows = page.evaluate("[...document.querySelectorAll('#persons .name')].map(b => b.title)")
    r.check(
        "seven persons at first sight", page.locator("#persons .names > div:not([inert])").count() >= 7, rows
    )
    page.click("#persons .name >> nth=0")
    page.click(f"#persons .plus[aria-label*={json.dumps(rows[2])}]")
    people = {rows[0], rows[2]}
    r.equal("two persons in the address", len(r.state()["person"]), 2)
    hold("two persons", lambda x: bool(names(x) & people))
    r.equal(
        "each has its own word",
        page.locator("#chosen button span").all_inner_texts(),
        [rows[0], f"oder {rows[2]}"],
    )
    r.equal(
        "both rows are chosen",
        page.evaluate("[...document.querySelectorAll('#persons .on .name')].map(b => b.title)"),
        [rows[0], rows[2]],
    )
    check_links(r, "two persons")
    page.click(".keys a:has-text('Französisch')")
    page.click(".keys .plus[aria-label*='Deutsch']")
    spoken = {"fr", "de"}
    hold("and two languages", lambda x: bool(names(x) & people) and x["language"]["code"] in spoken)
    page.click("#topics .name >> nth=0")
    page.click("#topics .plus >> nth=0")
    chosen = r.state()["topic"]
    hold(
        "and two topics",
        lambda x: (
            bool(names(x) & people) and x["language"]["code"] in spoken and bool(subjects(x) & set(chosen))
        ),
    )
    r.equal("two topics", len(chosen), 2)
    page.click(f"#chosen button[aria-label*={json.dumps(rows[0])}]")
    hold(
        "without the first person",
        lambda x: rows[2] in names(x) and x["language"]["code"] in spoken and bool(subjects(x) & set(chosen)),
    )
    # The name of another row means exactly this one
    r.open(ARCHIVE, "person=34446283&person=18030027")
    page.click("#persons .off .name >> nth=0")
    r.equal("a name chooses one person", len(r.state()["person"]), 1)
    # Four with many letters and one with few, all of them seen in every part that fills the page
    everybody = Counter(name for x in letters for name in names(x) - {None, "Schuchardt, Hugo"})
    ids = {(x[s] or {}).get("name"): (x[s] or {}).get("id") for x in letters for s in ("sender", "recipient")}
    many = {name: ids[name] for name in [*[n for n, _ in everybody.most_common(4)], min(everybody)]}
    for view in ("letters", "persons"):
        r.open(ARCHIVE, "&".join(f"person={quote(key, safe='')}" for key in many.values()) + f"&view={view}")
        r.equal(f"five persons, {view}, cut off", page.evaluate(CUT), [])
        r.equal(f"five persons, {view}, over another", page.evaluate(OVERLAP), [])
        above = page.evaluate(
            "Math.min(...[...document.querySelectorAll('#chosen button')].map(b => b.getBoundingClientRect().top)) - document.getElementById('head').getBoundingClientRect().bottom"
        )
        r.check(f"five persons, {view}, below the head", above >= 0, above)
    first = page.evaluate("[...document.querySelectorAll('#persons .name')].slice(0, 5).map(b => b.title)")
    r.equal("the chosen ones stand first", set(first), set(many))
    # Places by their names on the map and by the search
    r.open(ARCHIVE, "place=2778067")
    town = page.get_attribute("#map-labels .plus >> nth=0", "aria-label")
    other = page.evaluate("document.querySelector('#map-labels .plus').nextSibling.textContent")
    r.check("the plus names its place", other in town, town)
    page.click("#map-labels .plus >> nth=0")
    places = {(x["place_sent"] or {}).get("name") for x in letters}
    r.check("a place of the source", other in places, other)
    hold("two places", lambda x: (x["place_sent"] or {}).get("name") in {"Graz", other})
    page.fill("#q", "Genf")
    page.keyboard.press("Shift+Enter")
    hold("three places", lambda x: (x["place_sent"] or {}).get("name") in {"Graz", "Genf", other})
    # Without a central person two persons have no common side
    source = r.source("no central person, many letters")
    r.open(source)
    page.click("#persons .name >> nth=0")
    r.check(
        "one person has two sides", page.locator(".side .big").count() == 2, page.locator(".side").count()
    )
    page.click("#persons .plus >> nth=0")
    keys = set(r.state()["person"])
    found = [x for x in Letters(r.files[source]).all if keys & set().union(*x["sent"], *x["received"])]
    r.equal("two persons without a central one", (len(keys), r.shown()), (2, len(found)))
    r.equal("and no side", page.locator(".side .big, .side .zero").count(), 0)
    check_links(r, "two persons without a central one")


def check_keeping(r: Reader) -> None:
    """The chosen letters can be saved and collected where they are listed, in both sizes of the list."""
    page, letters = r.page, archive()
    wanted = {
        x["id"]
        for x in letters
        if (x.get("language") or {}).get("code") == "it" and (x["date"] or "").startswith("1890")
    }
    for query in ("start=1890&letter-language=it", "start=1890&letter-language=it&view=letters&sort=person"):
        r.open(ARCHIVE, query)
        with page.expect_download() as download:
            page.click("#letters > .keeping button:has-text('JSON')")
        saved = json.loads(Path(download.value.path()).read_text(encoding="utf-8"))
        r.equal(f"saved letters {query}", {x["id"] for x in saved["letters"]}, wanted)
    page.click("#letters > .keeping .keep")
    r.equal("all are collected", r.number("#collected"), len(wanted))
    r.open(ARCHIVE, "letter=o:hsa.letter.5377")
    page.click("#letter .keep")
    r.equal("and one more letter", r.number("#collected"), len(wanted) + 1)
    page.click("#letter .keep")
    r.equal("and given back", r.number("#collected"), len(wanted))
    # The addresses of the published pages
    r.open(ARCHIVE, "person=3305")
    named = page.inner_text("#chosen button span")
    r.check("a person who is only mentioned", "3305" not in named and "mentions" not in r.state(), named)
    r.equal(
        "their letters",
        r.shown(),
        sum("3305" in {p.get("id") for p in (x.get("mentions") or {}).get("persons") or []} for x in letters),
    )
    r.open(ARCHIVE, "place=2761369")
    vienna = sum((x["place_sent"] or {}).get("geonames_id") in ("2761369", "2761368") for x in letters)
    r.equal("both numbers of Vienna", (page.inner_text("#chosen button span"), r.shown()), ("Wien", vienna))


def check_ends(r: Reader) -> None:
    """The years are chosen at both ends of the axis by hand, with the keys and in words."""
    page, letters = r.page, archive()
    dated = Counter(int(x["date"][:4]) for x in letters if x["date"])

    def years(name: str, first: int, last: int) -> None:
        state = r.state()
        seen = (
            (int(state["start"][0]), int((state.get("end") or state["start"])[0])) if "start" in state else ()
        )
        r.equal(f"{name}, address", seen, (first, last))
        r.equal(f"{name}, letters", r.shown(), sum(n for y, n in dated.items() if first <= y <= last))
        fields = [int(page.input_value(f".year >> nth={i}")) for i in (0, 1)]
        r.equal(f"{name}, fields", fields, [first, last])
        values = page.evaluate("[...document.querySelectorAll('.grip')].map(e => Number(e.ariaValueNow))")
        r.equal(f"{name}, handles", values, [first, last])

    r.open(ARCHIVE)
    whole = page.url
    first, last = min(dated), max(dated)
    r.equal(
        "the ends of all letters",
        [page.input_value(f".year >> nth={i}") for i in (0, 1)],
        [str(first), str(last)],
    )
    grip = page.locator(".grip").first.bounding_box()
    r.check("the handle is large enough", grip["width"] >= 24 and grip["height"] >= 24, grip)
    y = grip["y"] + grip["height"] - 6
    page.mouse.move(grip["x"] + 12, y)
    page.mouse.down()
    page.mouse.move(grip["x"] + 120, y, steps=6)
    page.wait_for_timeout(150)
    start = int(page.input_value(".year >> nth=0"))
    r.check("the page follows the hand", start > first and r.shown() < len(letters), start)
    r.equal("no step before the end", page.url, whole)
    page.mouse.up()
    years("dragged", start, last)
    there = page.locator(".grip").first.bounding_box()
    width = page.locator(".grip").last.bounding_box()["x"] - there["x"]
    r.check(
        "the handle stays under the hand", abs(there["x"] - grip["x"] - 108) <= width / (last - start), there
    )
    r.check("what is outside stays", page.is_visible("#persons .names"), "")
    page.go_back()
    r.until(f"location.href === {json.dumps(whole)}", "a drag is one step")
    page.focus(".grip >> nth=1")
    for _ in range(3):
        page.keyboard.press("ArrowLeft")
    page.keyboard.press("PageDown")
    years("with the keys", first, last - 13)
    # The cases of readFilterYears in docs/js/tests/test-selection.js
    for side, typed, wanted in (
        (0, "1900", (1900, last - 13)),
        (1, "1912", (1900, 1912)),
        (1, "1890", (1890, 1890)),
        (0, "3000", (1890, 1890)),
        (1, "", (1890, 1890)),
        (1, "1899", (1890, 1899)),
    ):
        page.fill(f".year >> nth={side}", typed)
        page.keyboard.press("Enter")
        years(f"typed {typed!r}", *wanted)
    # Without Enter four digits are enough. All that is typed before the field is left is one step back
    r.open(ARCHIVE)
    page.click(".year >> nth=0")
    page.keyboard.type("188")
    r.equal("three digits change nothing", (r.state(), page.input_value(".year >> nth=0")), ({}, "188"))
    page.keyboard.type("5")
    years("four digits", 1885, last)
    r.check("the caret stays", page.evaluate("document.activeElement.selectionStart") == 4)
    page.keyboard.press("Backspace")
    page.evaluate("dispatchEvent(new PopStateEvent('popstate'))")
    r.equal("half a year stays while the page is drawn", page.input_value(".year >> nth=0"), "188")
    page.keyboard.type("7")
    years("typed again", 1887, last)
    page.keyboard.press("Tab")
    page.keyboard.press("Tab")
    page.click(".year >> nth=1")
    page.keyboard.type("1890", delay=40)
    r.check(
        "the second field keeps the keyboard", page.evaluate("document.activeElement.selectionStart") == 4
    )
    years("both typed", 1887, 1890)
    page.keyboard.press("Control+a")
    page.keyboard.type("3000")
    years_before = r.state()
    page.keyboard.press("Tab")
    r.equal("a year outside changes nothing", r.state(), years_before)
    years("and gives way to the chosen one", 1887, 1890)
    page.go_back()
    r.until(
        "!new URLSearchParams(location.search).has('end') || new URLSearchParams(location.search).get('end') !== '1890'",
        "one step back from the second year",
    )
    years("one step back", 1887, last)
    page.go_back()
    r.until(f"location.href === {json.dumps(whole)}", "and one from the first year")
    # Digits on the way to another year may lie beyond the other end, the years before the edit count
    r.open(ARCHIVE, "start=1880&end=1890")
    page.fill(".year >> nth=0", "1900")
    page.fill(".year >> nth=0", "1870")
    years("corrected while typing", 1870, 1890)
    page.focus(".grip >> nth=0")
    page.keyboard.press("Home")
    page.focus(".grip >> nth=1")
    page.keyboard.press("End")
    r.equal("both ends mean all years", (r.state(), r.shown()), ({}, len(letters)))


def check_sorted(r: Reader) -> None:
    """The large list can be sorted, keeps every letter and gives a letter back."""
    page, letters = r.page, archive()
    dates = {x["id"]: x["date"] or "" for x in letters}
    count = sum(x["date"].startswith("1890") for x in letters if x["date"])
    r.open(ARCHIVE, "start=1890")
    page.click("#letters-head .grow")
    r.equal("the list fills the page", r.state()["view"], ["letters"])

    def column(name: str) -> list[str]:
        return page.evaluate(
            "n => [...document.querySelectorAll('#letters-list a')].sort((a, b) => parseFloat(a.parentNode.style.top) - parseFloat(b.parentNode.style.top)).map(a => a.children[n].textContent)",
            {"place": 1, "person": 2}[name],
        )

    seen = r.listed()
    r.equal("all letters of the year", (len(seen), len(set(seen))), (count, count))
    begin = [f"{dates[key]}-01-01"[:10] for key in seen]
    r.equal("by date", begin, sorted(begin))
    page.click("#letters-sort a >> nth=0")
    r.equal("in the other direction", r.state()["sort"], ["-date"])
    seen = r.listed()
    # A year alone stands before its days, and with equal days the order stays
    r.check("the last day first", dates[seen[0]].startswith("1890-12"), dates[seen[0]])
    for i, name in ((1, "place"), (2, "person")):
        page.click(f"#letters-sort a >> nth={i}")
        r.equal(f"by {name}", r.state()["sort"], [name])
        up = column(name)
        page.click(f"#letters-sort a >> nth={i}")
        r.equal(f"by {name}, turned", r.state()["sort"], [f"-{name}"])
        down = column(name)
        order = "([list, sign]) => list.map(s => s.replace(/^Schuchardt → | → Schuchardt$/g, '')).every((s, i, all) => !i || s === 'ohne Ort' || sign * new Intl.Collator('de').compare(all[i - 1], s) <= 0)"
        r.check(f"by {name}, order", page.evaluate(order, [up, 1]), up)
        r.check(f"by {name}, other order", page.evaluate(order, [down, -1]), down)
        r.check(f"by {name}, another beginning", up[0] != down[0], up[0])
    before = r.state()
    page.click("#letters-list a >> nth=3")
    r.check("a letter opens from it", page.is_visible("#letter h2"))
    r.check("without the heads of the columns", not page.is_visible("#letters-sort"))
    page.keyboard.press("Escape")
    r.until("new URLSearchParams(location.search).get('view') === 'letters'", "Escape leads back to it")
    r.equal("with its order", r.state(), before)
    page.click("#shrink")
    r.until("!new URLSearchParams(location.search).has('view')", "and it closes")
    r.equal("the choice stays", r.state()["start"], ["1890"])


def check_topic_numbers(r: Reader) -> None:
    """Topics count letters, not how often they are named, and stand in the order of their number."""
    counts, names = Counter(), {}
    for letter in archive():
        for uri, label in {
            (s["uri"], s["label"]) for s in (letter.get("mentions") or {}).get("subjects") or []
        }:
            counts[uri] += 1
            names[uri] = label
    r.open(ARCHIVE)
    seen = r.page.locator("#topics .name").all_inner_texts()
    r.check("three to five topics", 3 <= len(seen) <= 5, seen)
    r.equal(
        "their numbers",
        [int(text.split()[-1]) for text in seen],
        [n for _, n in counts.most_common(len(seen))],
    )
    r.equal("all topics", r.number("#topics .grow"), len(counts))
    r.open(ARCHIVE, "view=topics")
    rows = r.page.evaluate("""() => [...document.querySelectorAll('.names > div')].slice(0, 6).map(row =>
      [row.firstChild.title.replace(/^Sprache /, ''), [...row.querySelectorAll('a')].reduce((all, a) => all + Number(a.textContent.replace('.', '')), 0)])""")
    r.equal("both sides together", rows, [[names[uri], n] for uri, n in counts.most_common(6)])


def check_archive(r: Reader) -> None:
    check_topic_numbers(r)
    check_archive_lists(r)
    check_archive_places(r)
    check_few_places(r)


# The colours of the languages that have one of their own, written down here a second time on purpose
FIXED = {
    "Deutsch": "#1f4478",
    "Französisch": "#e2482d",
    "Italienisch": "#2a9d78",
    "Spanisch": "#eda81c",
    "Englisch": "#4a9fdb",
    "Latein": "#6b3f16",
}
REST_COLOURS = {"übrige": "#66727d", "ohne Angabe": "#dbd2c3"}


def check_colours(r: Reader) -> None:
    """A language has the same colour in every holding, and a choice changes none."""
    key = """() => Object.fromEntries([...document.querySelectorAll('.keys .key')].map(e =>
      [e.querySelector('a').textContent.replace(/ [\\d.]+$/, ''), getComputedStyle(e).getPropertyValue('--c').trim()]))"""
    seen: dict[str, set[str]] = defaultdict(set)
    for source in (ARCHIVE, *(r.source(name) for name in LANGUAGE_FILES)):
        r.open(source)
        colours = r.page.evaluate(key)
        if source == ARCHIVE:
            r.page.mouse.move(2, 2)
            r.equal("no line at rest", r.page.evaluate(LINES_UNDER), [])
            r.page.locator("#persons .names > div").first.hover()
            r.equal("the numbers of a row", r.page.evaluate(LINES_UNDER), ["289", "235"])
            r.page.locator(".keys .key").last.hover()
            r.equal("the whole key", len(r.page.evaluate(LINES_UNDER)), len(colours))
            r.page.mouse.move(2, 2)
        r.check(f"{source}, coloured by language", len(colours.keys() & FIXED.keys()) >= 2, colours)
        for name, colour in colours.items():
            seen[name].add(source)
            wanted = {**FIXED, **REST_COLOURS}.get(name)
            r.check(
                f"{source}, {name}",
                colour == wanted if wanted else colour not in {*FIXED.values(), *REST_COLOURS.values()},
                colour,
            )
        r.equal(f"{source}, no colour twice", len(set(colours.values())), len(colours))
        whole = r.page.url
        for link in r.page.evaluate(
            "[...document.querySelectorAll('#persons .name')].slice(0, 4).map(a => a.href)"
        ):
            r.go(link)
            chosen = r.page.evaluate(key)
            lit = {n: c for n, c in chosen.items() if c != "#d3dbe0"}
            r.check(f"{source}, a person chosen", lit.items() <= colours.items(), (lit, colours))
        r.go(whole)
    r.check(
        "every fixed colour was seen twice",
        all(len(seen[name]) > 1 for name in FIXED if name != "Spanisch"),
        dict(seen),
    )
    r.check("a further language has a colour", "Hebräisch" in seen, dict(seen))


def ways_of(path: Path) -> list[tuple[str | None, list[str]]]:
    """For every letter the first place of writing and all places of receipt, by number or else by name."""
    table = json.loads((ROOT / "docs/app/data/places.json").read_text(encoding="utf-8"))
    found = []

    def key(node: ET.Element) -> str | None:
        number = re.search(r"geonames\.org/(\d+)", node.get("ref") or "")
        name = " ".join("".join(node.itertext()).split())
        return (
            number[1] if number else table["byName"].get(name) or (name if not UNNAMED.search(name) else None)
        )

    for desc in (n for n in ET.parse(path).iter() if local(n) == "correspDesc"):
        sides: dict[str, list[str | None]] = {"sent": [], "received": []}
        for action in desc:
            if local(action) == "correspAction" and action.get("type") in sides:
                sides[action.get("type")] += [key(n) for n in action.iter() if local(n) == "placeName"]
        found.append((next(iter(sides["sent"]), None), [*dict.fromkeys(filter(None, sides["received"]))]))
    return found


def check_ways(r: Reader) -> None:
    """From where to where letters went, counted in the file without the application."""
    page = r.page
    located = json.loads((ROOT / "docs/app/data/places.json").read_text(encoding="utf-8"))["places"]
    is_point = {number for number, place in located.items() if len(place) == 2}
    drawn = """() => window.explorerMap.ways.map(w => [w.from, w.to].map(p => {
      const { m } = window.explorerMap, i = m.places[p].letters[0], all = m.holding.letters;
      const at = i !== undefined ? all[i].place_sent : all.flatMap(l => l.places_received || []).find(x => (x.geonames_id || x.name) === m.places[p].key);
      return at.geonames_id || at.foundByName;
    }).concat(w.letters))"""
    for kind in ("letters between others, late years", "two persons"):
        source = r.source(kind)
        letters = ways_of(r.files[source])
        r.open(source, "view=map")
        wanted = Counter(
            (start, goal)
            for start, goals in letters
            for goal in goals
            if start in is_point and goal in is_point and goal != start
        )
        seen = Counter({(start, goal): n for start, goal, n in page.evaluate(drawn)})
        r.check(f"{kind}, ways", wanted == seen, [*(wanted - seen).items(), *(seen - wanted).items()][:6])
        lacking = page.locator("#unmapped a[href*='route=_none']")
        none = sum(not goals for _, goals in letters)
        r.equal(
            f"{kind}, without a goal",
            r.number("#unmapped a[href*='route=_none']") if none else lacking.count(),
            none,
        )
        # The strongest way, clicked where no circle covers it
        way = page.evaluate("""() => { const { laid, m } = window.explorerMap, map = window.explorerMap, box = document.getElementById('map').getBoundingClientRect();
          for (const way of [...laid].sort((a, b) => b.hit - a.hit)) for (const [x, y] of way.points) {
            const at = [x + box.x, y + box.y], found = map.nearest({ clientX: at[0], clientY: at[1] });
            if (found?.isWay && found.a === way.a && found.b === way.b) return { at, hit: way.hit, key: m.places[way.from.main].key, names: [way.from, way.to].map(e => m.places[e.main].name) };
          } }""")
        page.mouse.move(*way["at"])
        tip = page.inner_text("#tip")
        r.check(f"{kind}, the way is named", all(name in tip for name in way["names"]) and "→" in tip, tip)
        page.mouse.click(*way["at"])
        r.equal(f"{kind}, letters of the way", r.shown(), way["hit"])
        chip = page.inner_text("#chosen button span")
        r.check(f"{kind}, chip of the way", all(name in chip for name in way["names"]), chip)
        address = page.url
        # A name where letters only arrive says how many, and leads to them
        r.open(source, f"place={way['key']}")
        goals = page.locator("#map-labels div", has_text=re.compile(r" \d+$"))
        r.check(f"{kind}, destinations are named", goals.count() > 0)
        if goals.count():
            named = goals.first.inner_text()
            goals.first.locator(".name").click()
            r.equal(f"{kind}, letters to {named}", r.shown(), int(named.rsplit(" ", 1)[1].replace(".", "")))
        page.goto(address)
        page.wait_for_selector("#letters-count")
        r.equal(
            f"{kind}, the address holds the way", (r.shown(), page.is_visible("#notice")), (way["hit"], False)
        )
        # Every letter to the end of this way, wherever it was written
        goal = wanted.most_common(1)[0][0][1]
        name = page.evaluate(
            "([g]) => { const { m } = window.explorerMap; return m.places.find(p => p.key === g)?.key; }",
            [goal],
        )
        if name:
            r.open(source, f"route=~{name}&view=letters")
            r.equal(f"{kind}, letters to a place", r.shown(), sum(goal in goals for _, goals in letters))
            column = page.evaluate(
                "[...document.querySelectorAll('#letters-list a > :nth-child(2)')].map(e => e.textContent)"
            )
            r.check(
                f"{kind}, the table names both places",
                column and all(" → " in text for text in column),
                column[:3],
            )
            page.click("#letters-list a >> nth=0")
            r.check(f"{kind}, the letter names both places", " → " in page.inner_text("#letter .facts"))
    # Where few letters name a place of receipt the ways are part of the enlarged map only, without any they are absent
    few = r.source("central person, 22,000 letters")
    for query, ways in (("", 0), ("view=map", 1)):
        r.open(few, query)
        r.equal(
            f"few places of receipt {query}", min(1, page.evaluate("window.explorerMap.ways.length")), ways
        )
    r.open(ARCHIVE, "view=map")
    r.equal("no place of receipt", page.evaluate("window.explorerMap.ways.length"), 0)
    r.equal("no word about it", page.locator("#unmapped a[href*='route=']").count(), 0)


def exchanges_of(path: Path) -> tuple[Counter, Counter]:
    """Letters by writer and recipient, and for every two persons in either direction, by authority number."""
    ways, pairs = Counter(), Counter()
    for desc in (n for n in ET.parse(path).iter() if local(n) == "correspDesc"):
        sides: dict[str, set[str]] = {"sent": set(), "received": set()}
        for action in desc:
            if local(action) == "correspAction" and action.get("type") in sides:
                for node in action.iter():
                    if local(node) in ("persName", "orgName") and not UNNAMED.search(text(node)):
                        sides[action.get("type")].add(
                            (node.get("ref") or text(node)).rstrip("/").rsplit("/", 1)[-1]
                        )
        found = {(a, b) for a in sides["sent"] for b in sides["received"] if a != b}
        ways.update(found)
        pairs.update({frozenset(one) for one in found})
    return ways, pairs


def check_pairs(r: Reader) -> None:
    """Without a central person the letters between any two persons, counted in the file."""
    page = r.page
    for kind in ("no central person, many letters", "no central person, few letters"):
        source = r.source(kind)
        ways, pairs = exchanges_of(r.files[source])
        for pair, letters in [pairs.most_common(1)[0], pairs.most_common()[len(pairs) // 3]]:
            a, b = sorted(pair)
            name = f"{kind}, {a} and {b}"
            one, other = quote(a, safe=""), quote(b, safe="")
            r.open(source, f"person={one}")
            partners = sum(a in found for found in pairs)
            r.equal(f"{name}, partners", r.number("#persons .rows-head"), partners)
            r.open(source, f"person={one}&view=persons")
            row = page.locator(f"#persons .names > div:has(a[href*='with={other}'])")
            if row.count():
                r.equal(
                    f"{name}, what the person wrote and received",
                    [text for text in row.locator("a").all_inner_texts()],
                    [f"{ways[way]:,}".replace(",", ".") for way in ((a, b), (b, a)) if ways[way]],
                )
                row.locator(".name").click()
            else:
                r.open(source, f"person={one}&with={other}")
            r.equal(f"{name}, state", (r.state().get("person"), r.state().get("with")), ([a], [b]))
            r.equal(f"{name}, letters", r.shown(), letters)
            sides = [page.locator(f"#{side} a").all_inner_texts() for side in ("up", "down")]
            wanted = [[f"{ways[way]:,}".replace(",", ".")] if ways[way] else [] for way in ((a, b), (b, a))]
            r.equal(f"{name}, both sides", sides, wanted)
            r.check(f"{name}, none outside", page.locator("#outside a[href*='direction=']").count() == 0)
            # Without the first person the other one stands alone, and without the other the first
            page.locator("#chosen button").last.click()
            r.equal(f"{name}, without the partner", r.state().get("with"), None)
            r.open(source, f"person={one}&with={other}")
            page.locator("#chosen button").first.click()
            r.equal(
                f"{name}, the partner alone", (r.state().get("person"), r.state().get("with")), ([b], None)
            )
    # The first row leads back to all letters of its person, however the reader came to the exchange
    many = r.source("no central person, many letters")
    r.open(many)
    first = page.locator("#persons .names > div .name")
    first.nth(0).click()
    r.until("document.querySelectorAll('#chosen button').length === 1", "a person")
    alone = (r.state(), r.shown())
    first.nth(1).click()
    r.until("document.querySelectorAll('#chosen button').length === 2", "and a partner")
    first.nth(0).click()
    r.until("document.querySelectorAll('#chosen button').length === 1", "the person again")
    r.equal("back to all letters of the first person", (r.state(), r.shown()), alone)
    # A number beside a chosen partner never takes the choice back
    first.nth(1).click()
    pair = {key: value[0] for key, value in r.state().items()}
    r.open(many, f"person={pair['person']}&with={pair['with']}&direction=from&view=persons")
    number = page.locator("#persons .names .on a").last
    count = int(number.inner_text().replace(".", ""))
    number.click()
    r.until("!document.body.classList.contains('large')", "the number leads to the letters")
    r.equal("the number of a chosen partner", (r.shown(), r.state().get("with")), (count, [pair["with"]]))
    # Two persons who never wrote to each other are no exchange, and the letters of the first are left
    names = [one for pair in pairs for one in pair]
    stranger = next(one for one in names if one != names[0] and frozenset((one, names[0])) not in pairs)
    r.open(source, f"person={quote(names[0], safe='')}&with={quote(stranger, safe='')}")
    r.equal("no exchange", (page.is_visible("#notice"), page.locator("#chosen button").count()), (True, 1))


def check_shares(r: Reader) -> None:
    """With a topic chosen every person has the number of letters on it, without any topic and altogether."""
    page, words = r.page, "http://lexvo.org/id/iso639-3/eus"
    found: dict[str, Counter] = defaultdict(Counter)
    for letter in archive():
        topics = {s["uri"] for s in (letter.get("mentions") or {}).get("subjects") or []}
        for person in (letter["sender"], letter["recipient"]):
            if person and "Schuchardt, Hugo" not in person["name"] and not UNNAMED.search(person["name"]):
                found[person["name"]].update({"all": 1, "bare": int(not topics), "on": int(words in topics)})
    wanted = {name: count for name, count in found.items() if count["on"]}
    rows = """() => [...document.querySelectorAll('#persons .names > div')].map(row => [row.firstChild.title,
      ...[...row.querySelectorAll('a, .zero, .share')].map(e => e.textContent)])"""

    def number(text: str) -> float:
        return 0 if text == "keine" else float(text.replace(".", "").replace(",", ".").rstrip("\u00a0%"))

    def share(name: str) -> float:
        count = wanted[name]
        return count["on"] / (count["all"] - count["bare"])

    for order, key in (("", lambda name: wanted[name]["on"]), ("&order=share", share)):
        r.open(ARCHIVE, f"view=persons&topic={quote(words, safe='')}{order}")
        r.equal(f"persons on the topic {order}", r.number("#persons .rows-head"), len(wanted))
        seen = page.evaluate(rows)[:8]
        r.check(f"eight rows {order}", len(seen) == 8 and all(len(row) == 5 for row in seen), seen)
        for name, on, part, bare, every in seen:
            count = wanted[name]
            r.equal(
                f"{name}",
                [number(on), number(bare), number(every)],
                [count["on"], count["bare"], count["all"]],
            )
            r.check(f"{name}, share", abs(number(part) / 100 - share(name)) < 0.0051, (part, share(name)))
        values = [key(name) for name, *_ in seen]
        r.equal(f"the order {order}", values, sorted(map(key, wanted), reverse=True)[:8])
    # Both orders are one click apart, and every number leads to its letters
    page.click("#persons .rows-head a.side-word")
    r.equal("back to the number", r.state().get("order"), None)
    name = page.evaluate(rows)[0][0]
    for i, count in enumerate((wanted[name]["on"], wanted[name]["bare"], wanted[name]["all"])):
        r.open(ARCHIVE, f"view=persons&topic={quote(words, safe='')}")
        page.locator("#persons .names > div").first.locator("a").nth(i).click()
        r.equal(f"{name}, letters behind number {i}", r.shown(), count)
    # Taking the topic away takes the order with it
    r.open(ARCHIVE, f"view=persons&order=share&topic={quote(words, safe='')}")
    page.click("#chosen button")
    r.equal("no topic, no share", (r.state().get("order"), page.locator(".share").count()), (None, 0))


def check_joined(r: Reader) -> None:
    """The letters of a person from all editions, against the index that Python counted from the files."""
    page = r.page
    index = json.loads((ROOT / "docs/app/data/entry/persons.json").read_text(encoding="utf-8"))
    key = "d-nb.info/gnd/118556312"
    _, _, *entries = next(person for person in index["persons"] if person[0] == key)
    wanted = {index["sources"][number]: letters for number, letters, _ in entries}
    page.goto(f"{r.base}/app/?person={quote(key, safe='')}&lang=de")
    page.click("#info .go")
    page.wait_for_function(
        "document.body.dataset.page === 'explorer' && document.querySelector('#extent').textContent",
        timeout=60000,
    )
    r.equal("letters from all editions", r.shown(), sum(wanted.values()))
    r.equal("both sides", sum(map(r.number, ("#up a", "#down a"))), sum(wanted.values()))
    r.check("nothing is missing", not page.is_visible("#notice"), page.inner_text("#notice"))
    # A letter in two editions: the same day, writer and recipients, all of them by authority number
    seen: dict[tuple, list[str]] = defaultdict(list)
    ends = (key, key.rsplit("/", 1)[-1])
    for source in wanted:
        for desc in (n for n in ET.parse(r.files[source]).iter() if local(n) == "correspDesc"):
            sides: dict[str, list[str]] = {"sent": [], "received": []}
            day = None
            for action in desc:
                if local(action) == "correspAction" and action.get("type") in sides:
                    for node in action.iter():
                        if local(node) in ("persName", "orgName"):
                            sides[action.get("type")].append(
                                (node.get("ref") or "").rstrip("/").rsplit("/", 1)[-1]
                            )
                        elif local(node) == "date" and action.get("type") == "sent" and not day:
                            day = node.get("when")
            parties = [*sides["sent"][:1], *sorted(sides["received"])]
            if (
                ends[1] in parties
                and all(parties)
                and len(parties) > 1
                and re.fullmatch(r"\d{4}-\d\d-\d\d", day or "")
            ):
                seen[(day, *parties)].append(source)
    twice = sum(len(found) for found in seen.values() if len(set(found)) > 1)
    r.equal("letters in several editions", r.number("#origin span:last-child"), twice)
    page.click("#sources")
    page.wait_for_selector("#about-parts dd span")
    names = page.locator("#about-parts dd span").all_inner_texts()
    r.equal(
        "letters of every edition",
        sorted(
            int(re.search(r"([\d.]+) Briefnachweise?$", text)[1].replace(".", ""))
            for text in names[: len(wanted)]
        ),
        sorted(wanted.values()),
    )
    page.keyboard.press("Escape")
    # A kept letter belongs to its edition, with the name it has there
    page.click("#extent .more")
    page.click("#letters-list a >> nth=0")
    title, who = page.inner_text("#letter .choices a[href*='source=']"), page.inner_text("#letter h2")
    page.click("#letter .keep")
    page.click("#collected")
    r.equal("the collected letter is with its edition", page.inner_text("#collection h2"), title)
    page.click("#collection li a")
    page.wait_for_function(
        "title => document.querySelector('#head h1').textContent === title && document.querySelector('#letter h2')",
        arg=title,
        timeout=60000,
    )
    r.equal("the same letter in its edition", page.inner_text("#letter h2"), who)
    r.check(
        "no edition is named inside its own",
        page.locator("#letter .choices", has_text="Edition").count() == 0,
    )
    # Several own files are one holding, one that cannot be read is named
    files = [r.files[r.source(kind)] for kind in ("two persons", "two persons, a long pause")]
    page.goto(f"{r.base}/app/?show=own&lang=de")
    broken = {"name": "kaputt.xml", "mimeType": "application/xml", "buffer": b"no xml"}
    page.set_input_files(
        "input[type=file]",
        [{"name": f.name, "mimeType": "application/xml", "buffer": f.read_bytes()} for f in files] + [broken],
    )
    page.wait_for_function(
        "document.body.dataset.page === 'explorer' && document.querySelector('#extent').textContent",
        timeout=60000,
    )
    count = sum(sum(local(n) == "correspDesc" for n in ET.parse(f).iter()) for f in files)
    r.equal("letters of both files", r.shown(), count)
    r.check(
        "the file without letters is named",
        "kaputt.xml" in page.inner_text("#notice"),
        page.inner_text("#notice"),
    )
    r.check(
        "it is no part of the title",
        "kaputt" not in page.inner_text("h1 >> nth=0"),
        page.inner_text("h1 >> nth=0"),
    )


def lacks_of(path: Path) -> Counter:
    """How many letters of a file name no sender, no recipient, no place of receipt and no other person."""
    found = Counter()
    for desc in (n for n in ET.parse(path).iter() if local(n) == "correspDesc"):
        sides: dict[str, list[ET.Element]] = {"sent": [], "received": []}
        for action in desc:
            if local(action) == "correspAction" and action.get("type") in sides:
                sides[action.get("type")] += action.iter()
        people = {
            side: [n for n in nodes if local(n) in ("persName", "orgName") and not UNNAMED.search(text(n))]
            for side, nodes in sides.items()
        }
        goals = [
            n
            for n in sides["received"]
            if local(n) == "placeName" and text(n) and not NO_PLACE.search(text(n))
        ]
        notes = [n.get("type") or "" for n in desc.iter() if local(n) == "ref"]
        found.update(
            {
                "ohne Absender": not people["sent"],
                "ohne Empfänger": not people["received"],
                "ohne Empfangsort": not goals,
                "ohne Erwähnungen": not any("mentionsPerson" in kind for kind in notes),
            }
        )
    return found


GAPS = "() => Object.fromEntries([...document.querySelectorAll('#about-parts dl')].slice(1, -1).flatMap(dl => [...dl.querySelectorAll('dt')].map(dt => [dt.textContent, dt.nextElementSibling.textContent])))"


def check_gaps(r: Reader) -> None:
    """What a holding does not record is named, counted, and every number leads to its letters."""
    page, letters = r.page, archive()

    def number(said: str, total: int) -> int:
        return total if said == "alle Briefe" else int(said.split()[0].replace(".", ""))

    bare = {
        person["name"]
        for x in letters
        for person in (x["sender"], x["recipient"])
        if person and not person.get("id") and not UNNAMED.search(person["name"])
    }
    wanted = {
        "ohne Ort": sum(
            not x["place_sent"] or bool(NO_PLACE.search(x["place_sent"]["name"])) for x in letters
        ),
        "ohne Empfangsort": len(letters),
        "ohne Thema": sum(not (x.get("mentions") or {}).get("subjects") for x in letters),
        "ohne Erwähnungen": sum(not (x.get("mentions") or {}).get("persons") for x in letters),
        "ohne Normdaten": len(bare),
        "ohne genauen Ort": 23,
    }
    undated = sum(not x["date"] for x in letters)
    said = f"Fehlende Angaben: {undated} ohne Jahr, {wanted['ohne Ort']} ohne Ort, {wanted['ohne Thema']:,} ohne Thema, weitere Lücken"
    said = said.replace(",", "#").replace("# ", ", ").replace("#", ".")
    r.open(ARCHIVE)
    r.equal(
        "the lines of the archive",
        page.locator("#lacking span").all_inner_texts(),
        [said, "Nicht verzeichnet: Empfangsorte"],
    )
    r.equal(
        "the words above the rows are said from the person beside them",
        page.locator("#persons .side-word").evaluate_all(
            "all => all.map(word => [word.innerText, word.title])"
        ),
        [["erhielt", "erhielt"], ["schrieb", "schrieb"]],
    )
    page.click("#lacking")
    page.wait_for_selector("#about-parts dl:nth-of-type(3) dd")
    seen = page.evaluate(GAPS)
    for name, count in wanted.items():
        r.equal(f"archive, {name}", number(seen.get(name, "0"), len(letters)), count)
    r.check(
        "nothing else is said to be missing",
        "ohne Absender" not in seen and "ohne Empfänger" not in seen,
        seen,
    )
    letters_of = sum(any(p and p["name"] in bare for p in (x["sender"], x["recipient"])) for x in letters)
    page.click("#about-parts dd a[href*='without=record']")
    r.equal("letters of persons without a record", r.number("#letters-count"), letters_of)
    r.equal("their rows", r.number("#persons .rows-head"), len(bare))
    page.go_back()
    r.until("document.querySelector('#about').open", "back to the numbers")
    page.keyboard.press("Escape")
    r.open(ARCHIVE, "without=mention")
    r.equal("letters without mentions", r.shown(), wanted["ohne Erwähnungen"])
    r.open(ARCHIVE, "mentions=71397982")
    r.equal("beside a mention", page.inner_text("#chosen .silent"), "nicht erfasst in 5.025")

    for kind in (
        "https://correspsearch.net/storage/assing/band1.xml",
        r.source("two persons"),
        r.source("letters between others, late years"),
    ):
        found, total = lacks_of(r.files[kind]), 0
        r.open(kind)
        total = r.shown()
        r.open(kind, "show=sources")
        page.wait_for_selector("#about-parts dl:nth-of-type(3) dd")
        seen = page.evaluate(GAPS)
        for name in ("ohne Absender", "ohne Empfänger", "ohne Empfangsort", "ohne Erwähnungen"):
            r.equal(f"{kind}, {name}", number(seen.get(name, "0"), total), found[name])
        for name in [one for one, said in seen.items() if said != "alle Briefe"]:
            r.open(kind, "show=sources")
            page.wait_for_selector("#about-parts dl:nth-of-type(3) dd")
            page.locator("#about-parts dt", has_text=re.compile(f"^{name}$")).locator("+ dd a").first.click()
            if name == "ohne Normdaten":
                r.equal(
                    f"{kind}, rows without a record", r.number("#persons .rows-head"), number(seen[name], 0)
                )
            else:
                r.equal(f"{kind}, letters behind {name}", r.number(), number(seen[name], total))

    # An address that stands for unknown persons joins nobody. Six women and men share it here
    anneke = "https://correspsearch.net/storage/anneke.xml"
    names = {
        text(node)
        for node in ET.parse(r.files[anneke]).iter()
        if local(node) == "persName" and "unknown" in (node.get("ref") or "")
    }
    r.open(anneke, "view=persons")
    rows = page.locator("#persons .names .name").evaluate_all("all => all.map(row => row.title)")
    r.equal("persons behind one address", sorted(names - set(rows)), [])
    r.check("there are several", len(names) > 5, names)

    # A letter whose date, place and writer the edition inferred says so
    r.open("https://correspsearch.net/storage/schwestern_im_geiste_II.xml", "list=1")
    page.locator("#letters-list li a").first.click()
    page.wait_for_selector("#letter .facts")
    said = page.locator("#letter .choices", has_text="Erschlossen").inner_text().replace("\n", " ")
    r.equal("what was inferred", said, "Erschlossen Datum, Schreibort, Absender, Empfänger")
    facts = page.inner_text("#letter .facts")
    r.check("in brackets", facts.count("[") == 2 and facts.count("]") == 2, facts)


def check_dates(r: Reader) -> None:
    """A period of a whole year or month reads as that, and a name for no place is none."""
    r.open(r.source("two persons, no map, one year"))
    r.page.click("#letters-list a >> nth=0")
    facts = r.page.inner_text("#letter .facts")
    r.check("a year", re.match(r"1777\b", facts) is not None and "Januar" not in facts, facts)
    r.check("no unknown place", "unknown" not in facts and "ohne Ort" in facts, facts)


# The map lets the checks see which circles it has drawn
EXPOSE = ("explorer.js", "map = new PlaceMap(", "map = window.explorerMap = new PlaceMap(")
# So many of the largest files are opened for the names on their maps
MANY = 40
LABELS = 4
GROUPS = [
    list(KINDS)[0:1],
    list(KINDS)[1:2],
    list(KINDS)[2:4],
    list(KINDS)[4:9],
    list(KINDS)[9:19],
    list(KINDS)[19:],
]
PARTS: dict[str, Callable[[Reader], None]] = {
    **{f"kinds{i + 1}": partial(check_kind, names=names) for i, names in enumerate(GROUPS)},
    **{f"labels{i + 1}": partial(check_labels, part=i, parts=LABELS) for i in range(LABELS)},
    "archive": check_archive,
    "colours": check_colours,
    "dates": check_dates,
    "ends": check_ends,
    "gaps": check_gaps,
    "joined": check_joined,
    "keeping": check_keeping,
    "map": check_map,
    "pairs": check_pairs,
    "pauses": check_pauses,
    "several": check_several,
    "shares": check_shares,
    "sorted": check_sorted,
    "steps": check_steps,
    "ways": check_ways,
    "words": check_words,
}
MUTATIONS = [
    (
        "an exchange beside the central person stops the page",
        "kinds1",
        "explorer-model.js",
        "const [a, b] = persons.map(one => m.personAt.get(one));",
        "const [a, b] = persons.map((one, i) => i && m.ego !== null ? undefined : m.personAt.get(one));",
    ),
    (
        "a row keeps its first meaning",
        "pairs",
        "explorer-rows.js",
        "page.choose(d3.select(event.currentTarget.parentNode).datum().patch)",
        "page.choose(row.patch)",
    ),
    (
        "a missing recipient is not seen",
        "gaps",
        "holding.js",
        "isReceived: recipients.size > 0",
        "isReceived: true",
    ),
    (
        "persons without a record",
        "gaps",
        "explorer-model.js",
        "filter(key => !known.has(key))",
        "filter(key => known.has(key))",
    ),
    (
        "the lack of mentions",
        "gaps",
        "explorer-model.js",
        "!m.holding.letters[i].mentions?.persons?.length",
        "!m.holding.facts[i].topics.length",
    ),
    (
        "an inferred place without a sign",
        "gaps",
        "explorer-letter.js",
        "f.place !== NONE && letter.place_sent.inferred",
        "false",
    ),
    (
        "the missing side is silent",
        "pauses",
        "explorer.js",
        "about !== null && (one === 'to'",
        "false && (one === 'to'",
    ),
    (
        "letters of others in the editions of a person",
        "joined",
        "joined.js",
        "if (![...letterSenders(letter), ...letterRecipients(letter)].some(isPerson)) return;",
        "",
    ),
    (
        "a kept letter belongs to the person",
        "joined",
        "collection.js",
        "if (!data.origins) return",
        "if (true) return",
    ),
    ("only the first of several files", "joined", "sources.js", "files.length > 1 ?", "files.length > 9 ?"),
    (
        "letters without topics lower the share",
        "shares",
        "explorer-rows.js",
        "share: on / (all - bare || 1)",
        "share: on / (all || 1)",
    ),
    ("the order by share", "shares", "explorer-rows.js", "b.share - a.share || ", ""),
    (
        "a share without a topic",
        "shares",
        "explorer-state.js",
        "if (!hasShare(next)) next.byShare = false;",
        "",
    ),
    (
        "a second person widens the choice",
        "pairs",
        "explorer-model.js",
        "if (state.partner !== null) among(",
        "if (state.partner === -1) among(",
    ),
    (
        "the numbers of a partner change sides",
        "pairs",
        "explorer-rows.js",
        "side[i] = m.holding.facts[i].senders.includes(key) ? FROM : TO;",
        "side[i] = m.holding.facts[i].senders.includes(key) ? TO : FROM;",
    ),
    (
        "the partner is forgotten with the first person",
        "pairs",
        "explorer-state.js",
        "if (!next.persons.length) next.persons = [next.partner];",
        "",
    ),
    (
        "a way counts in both directions",
        "ways",
        "explorer.js",
        "const key = `${placeOf[i]} ${to}`,",
        "const key = [placeOf[i], to].sort().join(' '),",
    ),
    (
        "a way leads to every letter from its start",
        "ways",
        "explorer-model.js",
        "&& m.goalsOf[i].some(p => to.has(p))",
        "",
    ),
    (
        "letters without a goal are not named",
        "ways",
        "explorer.js",
        ".filter(one => one.letters)",
        ".filter(one => one.letters < 0)",
    ),
    (
        "rows by all their letters",
        "kinds1",
        "explorer-rows.js",
        "b.sum - a.sum || b.hits",
        "b.hits",
    ),
    (
        "letters between others stand in the row",
        "kinds5",
        "explorer-rows.js",
        "                : make('span', { class: 'zero', title: words.none }, words.no);",
        "                : make('span', { class: 'zero' }, words.oneSided);",
    ),
    (
        "the key keeps the order of the whole holding",
        "kinds2",
        "explorer.js",
        "|| counts[b] - counts[a]);",
        "|| a - b);",
    ),
    (
        "the languages stand above the bar of the places",
        "kinds3",
        "explorer.js",
        "if (spoken) parts.push(spoken);",
        "if (spoken) parts.unshift(spoken);",
    ),
    (
        "letters between others are not counted below the figure",
        "kinds3",
        "explorer-figure.js",
        "sides[BETWEEN] && entry(",
        "false && entry(",
    ),
    (
        "a line below every value",
        "kinds5",
        "explorer.css",
        "text-decoration-color: transparent; }",
        "}",
    ),
    (
        "nothing in a row shows that it leads on",
        "colours",
        "explorer.css",
        ":is(.keys, .names > div):hover a.n",
        ":is(.keys, .names > div):hover a.none",
    ),
    (
        "the word for the list leads elsewhere",
        "kinds5",
        "explorer.js",
        "say.listAll }, say.list), next)",
        "say.listAll }, say.list), EMPTY)",
    ),
    (
        "the line of topics marks no language",
        "archive",
        "explorer-rows.js",
        "name: topicWord(m.holding, topic.key)",
        "name: topic.name",
    ),
    (
        "the words above the rows are exchanged",
        "gaps",
        "explorer-rows.js",
        "[[FROM, words.rowReceived], [TO, words.rowWrote]]",
        "[[FROM, words.rowWrote], [TO, words.rowReceived]]",
    ),
    (
        "letters from afar stay off the map",
        "kinds5",
        "explorer.js",
        "REMOTE_SHARE = 0.1;",
        "REMOTE_SHARE = 2;",
    ),
    (
        "the line does not say that there is more",
        "gaps",
        "explorer.js",
        "if (large.length < partly.length)",
        "if (false)",
    ),
    (
        "undated letters are named nowhere",
        "kinds5",
        "explorer.js",
        "[UNDATED, undatedWord(m), lacking.years], ",
        "",
    ),
    (
        "regions are no missing place",
        "gaps",
        "explorer.js",
        "[atPlace(INEXACT), say.inexact]",
        "[atPlace(UNMAPPED), say.inexact]",
    ),
    (
        "regions are missing from one number",
        "archive",
        "explorer.js",
        "byName([...others, ...areas], words.inexact",
        "byName(others, words.inexact",
    ),
    (
        "a row leads to the other side",
        "kinds5",
        "explorer-rows.js",
        "{ ...row.patch, direction, view: null }",
        "{ ...row.patch, direction: 1 - direction, view: null }",
    ),
    (
        "the edge of the map moves",
        "map",
        "explorer.js",
        "outside = sum([...placeNumbers(m, geo, patch)]);",
        "outside = sum([...placeNumbers(m, geo, patch)]) + 1;",
    ),
    ("a circle chooses its largest place only", "map", "explorer.js", "others.length ? step : null", "null"),
    (
        "Escape skips the letter",
        "steps",
        "explorer.js",
        "if (state.letter !== null) closeLetter();\n        else if (state.view)",
        "if (state.view)",
    ),
    (
        "a hit of the search throws the rest away",
        "steps",
        "explorer.js",
        "choose: patch => page.go(taking(m, page.state, patch))",
        "choose: patch => page.go({ ...EMPTY, ...patch })",
    ),
    (
        "the number of a hit is that of all letters",
        "steps",
        "explorer.js",
        "countOf: patch => page.count(taking(m, page.state, patch))",
        "countOf: patch => page.count(taking(m, EMPTY, patch))",
    ),
    (
        "the pause leads to the letter after it",
        "pauses",
        "explorer-figure.js",
        "opening(m, page.state, pause.before)",
        "opening(m, page.state, pause.after)",
    ),
    (
        "a pause among some letters",
        "pauses",
        "explorer-figure.js",
        "['place', 'topic', 'language', 'mention', 'lack', 'direction'].some",
        "[].some",
    ),
    (
        "the days around keep the person",
        "pauses",
        "explorer.js",
        "make('a', { class: 'n' }, text), { ...EMPTY, ...patch })",
        "make('a', { class: 'n' }, text), { ...state, letter: null, ...patch, persons: state.persons })",
    ),
    (
        "mentions beside the person",
        "pauses",
        "explorer-rows.js",
        "patch = { persons: [], mention: key }",
        "patch = { persons: [], mention: null }",
    ),
    (
        "a new choice begins in the middle",
        "pauses",
        "explorer.js",
        "shownChoice === choice ? shownLetter : null",
        "shownLetter",
    ),
    ("few places are a number", "archive", "explorer.js", "FEW_BESIDE_LIST = 1;", "FEW_BESIDE_LIST = 0;"),
    (
        "the pause of one direction",
        "pauses",
        "explorer-figure.js",
        "'lack', 'direction'].some",
        "'lack'].some",
    ),
    (
        "a step keeps the day of the letter before",
        "pauses",
        "explorer.js",
        "page.address(opening(m, state, other))",
        "page.address({ ...state, letter: other })",
    ),
    (
        "no writer beside the neighbours",
        "pauses",
        "explorer-letter.js",
        " ${words.from(writer(other))}`",
        "`",
    ),
    (
        "letters without a topic beside a topic",
        "pauses",
        "explorer-rows.js",
        "if (state.topics.length || page.isWhole()) return [];",
        "",
    ),
    ("a year waits for Enter", "ends", "explorer-ends.js", r"if (/^\d{4}$/.test(field.value)) enter();", ""),
    ("every typed year is a step", "ends", "explorer-ends.js", "set(years, isStep);", "set(years, false);"),
    (
        "typing is overwritten",
        "ends",
        "explorer-ends.js",
        "if (edit?.field !== field) field.value",
        "field.value",
    ),
    (
        "the years before an edit are lost",
        "ends",
        "explorer-ends.js",
        "const year = Number(field.value), years = [...edit.years];",
        "const year = Number(field.value), years = now();",
    ),
    (
        "the enlarged map is drawn before its room is known",
        "map",
        "explorer.js",
        "drawLetters();\n        rows.layout();\n        sizeLinks();\n        if (large === 'map') { drawMap({ first, resize, large }); return; }",
        "if (large === 'map') drawMap({ first, resize, large });\n        drawLetters();\n        rows.layout();\n        sizeLinks();\n        if (large === 'map') return;",
    ),
    (
        "numbers of all letters on the map",
        "map",
        "explorer-map.js",
        "number(this.possible[p])",
        "number(this.m.places[p].letters.length + 1)",
    ),
    ("a listener stays", "steps", "explorer.js", "            windowEvents.abort();\n", ""),
    (
        "the keyboard is lost after closing",
        "steps",
        "explorer.js",
        "?.focus({ preventScroll: true });\n    }\n\n    /** The number of places in the corner",
        "?.blur();\n    }\n\n    /** The number of places in the corner",
    ),
    (
        "letters missing from the list",
        "archive",
        "explorer-list.js",
        "lines = chosen;",
        "lines = chosen.slice(1);",
    ),
    (
        "a wrong side of the figure",
        "archive",
        "explorer-model.js",
        "side[i] === state.direction",
        "side[i] !== state.direction",
    ),
    (
        "letters without a year are lost",
        "pauses",
        "explorer-figure.js",
        "if (!m.year[i]) undated++;",
        "if (!m.year[i]) continue;",
    ),
    (
        "a language takes the colour of its rank",
        "colours",
        "explorer-model.js",
        "LANGUAGE_HUES[entry.key] ?? (",
        "PLACE_HUES[sorted.indexOf(entry)] ?? (",
    ),
    (
        "a filter gives the colours anew",
        "colours",
        "explorer.js",
        "link.style.setProperty('--c', lit[g] ? groupColour(m, g) : PALE);",
        "link.style.setProperty('--c', lit[g] ? groupColour(m, groups.indexOf(g)) : PALE);",
    ),
    (
        "steps between letters pile up",
        "steps",
        "explorer.js",
        "go(address, { replace: true });",
        "go(address);",
    ),
    (
        "coloured places have no right of way",
        "labels1",
        "explorer-map.js",
        "if (colouredOf(circle).length) put(circle, colouredOf(circle)[0], true);",
        "",
    ),
    (
        "few letters with a place are coloured",
        "kinds3",
        "explorer-model.js",
        "place.known >= n * ENOUGH && ",
        "place.known > 0 && ",
    ),
    (
        "the plus replaces what was chosen",
        "several",
        "explorer.js",
        "adding(m, page.state, patch)",
        "after(m, page.state, patch)",
    ),
    (
        "a chosen region counts all",
        "archive",
        "explorer.js",
        "add(placeWord(m, word), sum(own),",
        "add(placeWord(m, word), sum(areas) + sum(own),",
    ),
    (
        "the number of a chosen region takes it back",
        "archive",
        "explorer.js",
        "String(state.places) === String(patch.places)",
        "false",
    ),
    (
        "topics count twice",
        "archive",
        "explorer-rows.js",
        "=== row.hits) ? ` ${number(row.hits)}`",
        "=== row.hits) ? ` ${number(row.hits + 1)}`",
    ),
    (
        "a typed year beyond the other end",
        "ends",
        "explorer-ends.js",
        "if (years[0] > years[1]) years.fill(year);",
        "",
    ),
    (
        "a drag leaves many steps",
        "ends",
        "explorer-ends.js",
        "page.preview({ ...page.state, ...patchOf(years), letter: null, list: false });",
        "page.go({ ...page.state, ...patchOf(years), letter: null, list: false });",
    ),
    ("a year too far", "ends", "explorer-ends.js", "/ geo.w) - side", "/ geo.w) - side + 1"),
    ("the letter leads to the small list", "sorted", "explorer.js", "[plain, { ...plain, view }]", "[plain]"),
    ("the head sorts in one direction", "sorted", "explorer-list.js", "`-${sort}` : sort", "sort : sort"),
    (
        "the export forgets letters",
        "keeping",
        "explorer.js",
        "listControls(data, Array.from(page.chosen,",
        "listControls(data, Array.from(page.chosen.slice(1),",
    ),
    ("an unknown place is named", "dates", "holding.js", ".filter(isKnownPlace).map(one", ".map(one"),
    (
        "the position of a letter",
        "steps",
        "explorer-letter.js",
        "number(near.position)",
        "number(near.position + 1)",
    ),
]


def run(
    base: str, files: dict[str, Path], titles: dict[str, str], name: str, change: tuple | None = None
) -> list[str]:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        reader = Reader(browser, base, files, change)
        reader.source = lambda kind: titles.get(KINDS[kind], KINDS[kind])
        try:
            PARTS[name](reader)
        except Exception:  # noqa: BLE001 a broken part is reported and the others still run
            reader.found.append(f"stopped at {reader.page.url}\n{traceback.format_exc(limit=-3)}")
        browser.close()
    if not change:
        print(f"{'BAD' if reader.found else 'ok '}  {name}, {reader.checks} checks", flush=True)
    return [f"{name}: {line}" for line in reader.found]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("parts", nargs="*", metavar="part", help=", ".join(PARTS))
    parser.add_argument("--files", type=Path, default=newest_files())
    parser.add_argument("--mutations", nargs="?", const="1/1", metavar="part/parts")
    arguments = parser.parse_args()
    if not arguments.files or not (arguments.files / "manifest.json").exists():
        print("The files of the editions are missing, preprocessing/fetch_cmif_directory.py fetches them")
        return 2
    manifest = json.loads((arguments.files / "manifest.json").read_text(encoding="utf-8"))
    files = {url: arguments.files / record["file"] for url, record in manifest.items() if record.get("file")}
    # A browser writes the name of a host in small letters
    files |= {
        re.sub(r"^https?://[^/]+", lambda host: host[0].lower(), url): path for url, path in files.items()
    }
    titles = {
        kind: next(
            (url for url, record in manifest.items() if " ".join(record["title"].split()).startswith(kind)),
            kind,
        )
        for kind in KINDS.values()
        if not kind.startswith("http")
    }
    server = Server(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT / "docs")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    start = partial(run, f"http://127.0.0.1:{server.server_port}", files, titles)
    if arguments.mutations:
        part, parts = map(int, arguments.mutations.split("/"))
        # A fault whose place in the code has changed is named before the long run
        gone = [
            name
            for name, _, file, old, _ in MUTATIONS
            if (ROOT / "docs/app" / file.rsplit(".", 1)[-1] / file).read_text(encoding="utf-8").count(old)
            != 1
        ]
        if gone:
            print("the place to change is gone:", *gone, sep="\n")
            return 1
        chosen = MUTATIONS[part - 1 :: parts]
        with ThreadPoolExecutor(5) as pool:
            results = list(pool.map(lambda one: start(one[1], one[2:]), chosen))
        for (name, *_), found in zip(chosen, results, strict=True):
            print("found   " if found else "SURVIVED", name, "|", (found or [""])[0][:110].replace("\n", " "))
        return int(not all(results))
    with ThreadPoolExecutor(len(PARTS)) as pool:
        found = [line for lines in pool.map(start, arguments.parts or list(PARTS)) for line in lines]
    print("\n".join(found[:80]) or "everything as expected")
    return bool(found)


if __name__ == "__main__":
    sys.exit(main())
