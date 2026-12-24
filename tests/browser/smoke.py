# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Browser smoke test of CorrespExplorer: the researcher's path through the real pages.

The browser test runner (docs/test.html) checks the modules; this script checks what only a
browser shows, meaning loading, views, links, Back, basket and export. It serves docs/ on a
free local port, drives Chrome headless through Playwright and prints one line per check, then a
summary. The exit code is 0 only when every check passed.

Usage, from the repository root:

    uv run tests/browser/smoke.py
    uv run tests/browser/smoke.py --online --axe path/to/axe.min.js

--online adds the checks against the live correspSearch API; without it the script sends no
request outside the local server and checks the map fallback without OpenFreeMap. --axe runs
axe-core over the pages when a copy of axe.min.js is given; axe-core is not vendored, because the
pages do not need it.

Design decisions: single-file script with inline dependencies (house style, script regime), the
stdlib HTTP server instead of an extra dependency, and expected figures read from the bundled data
files rather than written into the script (CLAUDE.md, nothing invented). The load-time limit is
deliberately generous (decision E10 of 2026-11-05): it catches a regression by an order of
magnitude, not machine noise. Introduced with decision E9 of 2026-11-05.
"""

from __future__ import annotations

import argparse
import csv
import functools
import hashlib
import json
import re
import sys
import tempfile
import threading
import time
from collections import Counter
from collections.abc import Callable
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import StringIO
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlparse
from xml.etree import ElementTree

from playwright.sync_api import (
    Browser,
    BrowserContext,
    Page,
    Route,
    expect,
    sync_playwright,
)

DOCS = Path(__file__).resolve().parents[2] / "docs"
VIEWS = (
    "overview",
    "map",
    "place-years",
    "persons",
    "letters",
    "timeline",
    "topics",
    "places",
    "network",
    "mentions-flow",
    "comparison",
)
HSA = "json=data/hsa-letters.json"
CS_QUERY = "https://correspsearch.net/api/v2.0/tei-json.xql?d=1890-01-01"
BULLINGER_CMIF = "https://raw.githubusercontent.com/stazh/bullinger-korpus-tei/refs/heads/main/data/cmif/bullinger-korpus-cmif.xml"


class _QuietHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(
        self, format: str, *args: object
    ) -> None:  # signature of the base class
        pass


def _serve() -> tuple[ThreadingHTTPServer, str]:
    handler = functools.partial(_QuietHandler, directory=str(DOCS))
    # Let Chrome request parallel modules without exhausting the default socket backlog.
    ThreadingHTTPServer.request_queue_size = 128
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}/"


# The header offers subjects; a subject with several views opens them as a menu
GROUP_OF = {
    "overview": "overview",
    "letters": "letters",
    "persons": "persons",
    "network": "persons",
    "mentions-flow": "persons",
    "comparison": "persons",
    "map": "places",
    "place-years": "places",
    "places": "places",
    "timeline": "time",
    "topics": "topics",
}


def _open_view(page, view: str) -> None:
    page.click(f'.view-group-btn[data-group="{GROUP_OF[view]}"]')
    entry = page.locator(f'#view-menu-{GROUP_OF[view]} [data-view="{view}"]')
    if entry.count():
        entry.click()


def _loaded(page: Page) -> None:
    page.wait_for_selector("#loading-overlay.hidden", state="attached", timeout=30_000)


def _place_years(key: str) -> Counter[int]:
    """Letters per year sent from one place of the HSA, for places whose letters all have clear dates"""
    data = json.loads((DOCS / "data" / "hsa-letters.json").read_text(encoding="utf-8"))
    return Counter(
        letter["year"]
        for letter in data["letters"]
        if (letter.get("place_sent") or {}).get("geonames_id") == key and letter["year"]
    )


def _hsa_letters_between(first: int, last: int) -> int:
    data = json.loads((DOCS / "data" / "hsa-letters.json").read_text(encoding="utf-8"))
    return sum(
        1
        for letter in data["letters"]
        if letter.get("year") and first <= letter["year"] <= last
    )


def _hsa_letters() -> list[dict]:
    path = DOCS / "data" / "hsa-letters.json"
    return json.loads(path.read_text(encoding="utf-8"))["letters"]


def _key(entity: dict | None) -> str | None:
    """Key of a person or place in the interface: the authority id, else the name (ADR-001)."""
    entity = entity or {}
    return entity.get("id") or entity.get("geonames_id") or entity.get("name")


def _number(text: str) -> int:
    return int(re.sub(r"\D", "", text))


def _table_counts(page: Page, host: str) -> list[int]:
    """First value column of a data table, the letters of each row."""
    cells = page.locator(f"{host} tbody tr td:nth-child(2)").all_text_contents()
    return [_number(cell) for cell in cells]


def _download_export(page: Page, kind: str, *, atlas: bool) -> bytes:
    if atlas:
        menu = page.locator("#export-menu")
        if not menu.evaluate("menu => menu.open"):
            menu.locator("summary").click()
        button = page.locator(f"#{kind}")
    else:
        page.locator("#export-btn").click()
        button = page.locator(f'#export-modal .export-option[data-format="{kind}"]')
    with page.expect_download() as downloaded:
        button.click()
    return downloaded.value.path().read_bytes()


def _sender_ids(letter: dict, *, include_recipients: bool) -> set[str]:
    people = letter.get("senders") or [letter.get("sender")]
    if include_recipients:
        people = people + (letter.get("recipients") or [letter.get("recipient")])
    return {str(person.get("id")) for person in people if person}


def _expect_selection(page: Page, count: int, view: str, *, atlas: bool) -> None:
    if atlas:
        expect(page.locator("#summary-count")).to_have_attribute(
            "data-count", str(count)
        )
        expect(page.locator(f"#view-{view}")).to_have_attribute("aria-pressed", "true")
    else:
        expect(page.locator(f"#{view}-view.active")).to_be_visible()
        expect(page.locator("#letters-drawer-count")).to_contain_text(f"{count} ")


class Smoke:
    """Holds the browser and the base URL that every check needs."""

    def __init__(self, browser: Browser, base: str, load_limit: float) -> None:
        self.browser = browser
        self.base = base
        self.load_limit = load_limit
        self.online = False

    def context(self) -> BrowserContext:
        context = self.browser.new_context(
            viewport={"width": 1366, "height": 900}, accept_downloads=True
        )
        if not self.online:
            context.route(
                "https://tiles.openfreemap.org/**",
                lambda route: route.abort("blockedbyclient"),
            )
        return context

    def release_ui_regressions(self) -> None:
        """Keep filters reachable and the focus where the network was left."""
        ctx = self.context()
        page = ctx.new_page()
        for width in (360, 768, 1280):
            page.set_viewport_size({"width": width, "height": 800})
            page.goto(f"{self.base}explore.html?view=overview&{HSA}")
            _loaded(page)
            page.wait_for_selector(".language-key__mark", timeout=30_000)
            fits = page.locator(".language-key:visible").evaluate(
                "e => e.scrollWidth <= e.clientWidth + 1"
            )
            assert fits, f"language filter overflows at {width}px"

        page.goto(f"{self.base}explore.html?view=network&{HSA}")
        _loaded(page)
        node = page.locator(".ego-node:not(.ego-node--centre)").first
        node.wait_for(timeout=30_000)
        node.focus()
        node.press("Enter")
        page.wait_for_function("new URL(location.href).searchParams.has('person')")
        page.locator(".ego-node--centre").focus()
        page.keyboard.press("Escape")
        page.wait_for_function("!new URL(location.href).searchParams.has('person')")
        assert page.locator(".ego-node--centre").evaluate(
            "e => e === document.activeElement"
        ), "Escape did not restore focus in the network"
        ctx.close()

    def test_runner(self) -> None:
        ctx = self.context()
        page = ctx.new_page()
        page.goto(self.base + "test.html?test=true")
        page.wait_for_selector("#test-summary.visible", timeout=120_000)
        summary = page.inner_text("#test-summary")
        passed, total = summary.split(" ")[0].split("/")
        ctx.close()
        assert passed == total, summary

    def views_without_errors(self) -> None:
        ctx = self.context()
        page = ctx.new_page()
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))

        def console(message):
            if message.type != "error":
                return
            # Only the deliberately blocked style may fail. Require the fallback below.
            if (
                not self.online
                and message.location.get("url")
                == "https://tiles.openfreemap.org/styles/positron"
                and "ERR_BLOCKED_BY_CLIENT" in message.text
            ):
                return
            errors.append(f"{message.location.get('url')} {message.text}")

        page.on("console", console)
        start = time.monotonic()
        page.goto(f"{self.base}explore.html?view=overview&{HSA}")
        _loaded(page)
        seconds = time.monotonic() - start
        assert seconds < self.load_limit, (
            f"HSA loaded in {seconds:.1f} s, limit {self.load_limit} s"
        )
        for view in VIEWS:
            page.goto(f"{self.base}explore.html?view={view}&{HSA}")
            _loaded(page)
            if view == "map" and not self.online:
                expect(page.locator(".toast-message")).to_contain_text(
                    "Grundkarte nicht erreichbar"
                )
                expect(page.locator("#map canvas.maplibregl-canvas")).to_be_visible()
            page.wait_for_timeout(500)
        ctx.close()
        assert not errors, f"{len(errors)} errors, first: {errors[0]}"

    def fixture_network(self) -> None:
        """Open the real CMIF fixture even when its sibling upload is malformed."""
        fixture = DOCS / "data" / "demo-showcase.xml"
        with self.context() as context:
            page = context.new_page()
            page.goto(self.base + "explore.html?view=overview&" + HSA)
            page.set_input_files(
                "#file-input",
                [
                    {
                        "name": fixture.name,
                        "mimeType": "application/xml",
                        "buffer": fixture.read_bytes(),
                    },
                    {
                        "name": "broken.xml",
                        "mimeType": "application/xml",
                        "buffer": b"<TEI>",
                    },
                ],
            )
            config_notice = page.locator("#config-import-status")
            expect(config_notice).to_be_visible()
            expect(config_notice).to_contain_text("broken.xml")
            page.locator("#config-skip-btn").click()
            page.wait_for_url("**/explore.html*")
            _loaded(page)
            notice = page.locator("#import-notice")
            expect(notice).to_be_visible()
            expect(notice).to_contain_text("broken.xml")
            assert "broken.xml" not in page.url and fixture.name not in page.url
            _open_view(page, "network")
            expect(page.locator("#network-graph g.node").first).to_be_visible()
            exported = json.loads(_download_export(page, "json", atlas=False))
            assert exported["letterCount"] > 0
            assert {letter["file"] for letter in exported["letters"]} == {fixture.name}
            files = exported["dataset"]["files"]
            assert files["loaded"] == 1 and files["total"] == 2
            assert [failure["name"] for failure in files["skipped"]] == ["broken.xml"]

    def retired_links(self) -> None:
        # Legacy tutorial parameters leave the restored calendar and chronicle intact.
        ctx = self.context()
        page = ctx.new_page()
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on(
            "console", lambda m: errors.append(m.text) if m.type == "error" else None
        )
        views = {}
        for old in ("activity", "chronik"):
            page.goto(f"{self.base}explore.html?view={old}&{HSA}&demo=true&tour=0")
            _loaded(page)
            page.wait_for_timeout(500)
            selector = ".ch-calendar" if old == "activity" else ".ch-records"
            expect(page.locator("#calendar-history " + selector)).to_be_visible()
            assert parse_qs(urlparse(page.url).query)["view"] == [old]
            views[old] = page.get_attribute(".tab-content.active", "id")
        # A fresh context, so no dataset of the visits above is left in the session
        ctx.close()
        ctx = self.context()
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on(
            "console", lambda m: errors.append(m.text) if m.type == "error" else None
        )
        page.goto(self.base + "explore.html?view=network&demo=true&tour=0")
        # The static overview is active even before the redirected HSA download starts.
        page.wait_for_url("**/explore.html?*json=*")
        _loaded(page)
        page.locator("#overview-view.active").wait_for()
        count = len(
            json.loads((DOCS / "data" / "hsa-letters.json").read_bytes())["letters"]
        )
        shown = page.inner_text("#letters-drawer-count").split(" ")[0].replace(".", "")
        assert shown == str(count), f"tutorial loaded {shown} of {count} letters"
        assert not page.locator("#data-modal").is_visible(), (
            "a tutorial link shows the missing-dataset notice"
        )
        ctx.close()
        assert all(v == "timeline-view" for v in views.values()), (
            f"old views opened {views}"
        )
        assert not errors, f"{len(errors)} errors, first: {errors[0]}"

    def missing_dataset_notice(self) -> None:
        ctx = self.context()
        page = ctx.new_page()
        page.goto(self.base + "explore.html?view=letters")
        # The archive opens and the dialog above it says why the shared letters are not there
        page.wait_for_url(re.compile("json="), timeout=15_000)
        _loaded(page)
        dialog = page.locator("#data-modal")
        expect(dialog.get_by_role("alert")).to_contain_text("Browser der teilenden")
        assert "notice" not in page.url, page.url
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        expect(page.locator("#overview-view")).to_be_visible()
        ctx.close()

    def back_undoes_one_step(self) -> None:
        """Back undoes one filter at a time and closes an opened letter within its view."""
        with self.context() as ctx:
            page = ctx.new_page()
            page.goto(f"{self.base}explore.html?json=data/hsa-letters.json&view=timeline")
            _loaded(page)

            def arrives(expected: str) -> None:
                page.wait_for_function("query => location.search === query", arg=expected)

            timeline = page.evaluate("location.search")
            _open_view(page, "letters")
            page.wait_for_function("location.search.includes('view=letters')")
            letters = page.evaluate("location.search")
            card = page.locator("#letters-list [data-id]").first
            card.click()
            page.wait_for_function("location.search.includes('letter=')")
            page.go_back()
            arrives(letters)
            expect(page.locator("#letter-modal")).to_be_hidden()
            card.click()
            page.wait_for_function("location.search.includes('letter=')")
            page.keyboard.press("Escape")
            arrives(letters)
            page.go_back()
            arrives(timeline)

            # The entry of a closed letter is passed over later as well, in both directions
            _open_view(page, "letters")
            page.wait_for_function("location.search.includes('view=letters')")
            page.evaluate("document.querySelector('#letters-list [data-id]').scrollIntoView()")
            card.click()
            page.wait_for_function("location.search.includes('letter=')")
            page.keyboard.press("Escape")
            arrives(letters)
            _open_view(page, "timeline")
            arrives(timeline)
            page.go_back()
            arrives(letters)
            page.go_back()
            arrives(timeline)
            page.go_forward()
            arrives(letters)
            page.go_forward()
            arrives(timeline)

            _open_view(page, "overview")
            page.locator("#dash-person-rows button").nth(2).click()
            page.wait_for_function("location.search.includes('person=')")
            one = page.evaluate("location.search")
            page.wait_for_timeout(1000)  # changes within 800 ms count as one step
            page.locator("#dash-subjects button").nth(2).click()
            page.wait_for_function("location.search.includes('subject=')")
            page.go_back()
            arrives(one)
            page.go_back()
            page.wait_for_function("!location.search.includes('person=')")

    def import_dialog(self) -> None:
        """Own data by address, by dropping and by file list, and the reason when none can be read."""
        drop = """async paths => {
            const transfer = new DataTransfer();
            for (const path of paths) {
                transfer.items.add(new File([await (await fetch(path)).blob()], path.split('/').pop(), { type: 'text/xml' }));
            }
            for (const type of ['dragover', 'drop']) {
                document.body.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: transfer }));
            }
        }"""
        with self.context() as ctx:
            page = ctx.new_page()
            dialog = page.locator("#data-modal")
            counts = page.locator("#config-modal")
            opener = page.get_by_role("button", name="Eigene Briefdaten öffnen")

            def entry() -> None:
                page.goto(f"{self.base}explore.html?view=overview&{HSA}")
                _loaded(page)

            entry()
            # By keyboard in and out, the focus returns to the entry
            opener.press("Enter")
            expect(dialog).to_be_visible()
            page.keyboard.press("Escape")
            expect(dialog).to_be_hidden()
            expect(opener).to_be_focused()

            opener.click()
            address = dialog.get_by_label("Oder Webadresse einer CMIF-Datei")
            address.fill("schoenbach")
            address.press("Enter")
            expect(dialog.get_by_role("alert")).to_contain_text("vollständige Webadresse")
            address.fill(self.base + "about.html")
            address.press("Enter")
            expect(dialog.get_by_role("alert")).to_contain_text("ist eine Webseite")
            address.fill(self.base + "data/schoenbach.xml")
            address.press("Enter")
            expect(counts).to_be_visible()
            expect(dialog).to_be_hidden()
            expect(page.locator("#config-letters-count")).to_have_text("5")
            page.keyboard.press("Escape")
            expect(counts).to_be_hidden()
            assert "json=" in page.url

            page.evaluate(drop, ["data/schoenbach.xml", "data/demo-showcase.xml"])
            expect(counts).to_be_visible()
            both = page.locator("#config-letters-count").inner_text()
            # A second drop replaces the one that waits
            page.evaluate(drop, ["data/schoenbach.xml"])
            expect(page.locator("#config-letters-count")).to_have_text("5")
            assert _number(both) > 5
            page.locator("#config-skip-btn").click()
            page.wait_for_url(re.compile(r"explore\.html\?view=overview$"))
            _loaded(page)
            expect(page.locator("#letters-drawer-count")).to_contain_text("5 ")

            # An edition of many files, as verification/serve_local_corpus.py offers it
            page.route(
                "**/data/local/files.json",
                lambda route: route.fulfill(
                    json={"files": ["schoenbach.xml", "demo-showcase.xml"]}
                ),
            )
            page.route(
                "**/data/local/*.xml",
                lambda route: route.fulfill(
                    path=DOCS / "data" / urlparse(route.request.url).path.split("/")[-1]
                ),
            )
            listed = "explore.html?files=data/local/files.json&view=letters"
            page.goto(self.base + listed)
            expect(page.locator("#config-letters-count")).to_have_text(both)
            page.locator("#config-skip-btn").click()
            page.wait_for_url(re.compile(r"explore\.html\?view=letters$"))
            _loaded(page)
            # Without the list there is nothing behind the dialog, so closing opens the archive
            page.goto(self.base + listed.replace("files.json", "missing.json"))
            expect(dialog.get_by_role("alert")).to_contain_text("404")
            page.keyboard.press("Escape")
            page.wait_for_url(re.compile("json="))
            _loaded(page)

    def back_returns_to_previous_view(self) -> None:
        ctx = self.context()
        page = ctx.new_page()
        page.goto(f"{self.base}explore.html?view=overview&{HSA}")
        _loaded(page)
        _open_view(page, "letters")
        _open_view(page, "map")
        page.go_back()
        page.wait_for_timeout(800)
        url = page.url
        active = page.get_attribute(".view-groups [aria-current='page']", "data-view")
        ctx.close()
        assert "view=letters" in url and active == "letters", (
            f"Back led to {url}, active view {active}"
        )

    def shared_view_variants(self) -> None:
        with self.context() as ctx:
            page = ctx.new_page()
            options = page.locator("#network-options-toggle")
            network = "#network-levels [data-value='{}']"

            def choose_network(value: str) -> None:
                page.click("#network-scope")
                page.click(network.format(value))

            topics = "#topics-variants [data-variant='{}']"
            page.goto(f"{self.base}explore.html?view=network&{HSA}&variant=unknown")
            _loaded(page)
            assert not page.locator("#network-key").is_visible()
            options.click()
            assert page.locator("#network-key").is_visible()
            page.wait_for_selector(
                network.format("correspondence") + "[aria-current=true]",
                state="attached",
            )
            assert "variant=" not in page.url
            choose_network("mentions")
            page.click("#sidebar-toggle")
            page.click("#rail-lang-btn")
            page.locator('input[name="language"][value="fr"]').uncheck()
            page.wait_for_url("**/*langs=*")
            assert "variant=mentions" in page.url
            page.reload()
            _loaded(page)
            options.click()
            page.wait_for_selector(
                network.format("mentions") + "[aria-current=true]", state="attached"
            )
            assert not page.locator('input[name="language"][value="fr"]').is_checked()
            choose_network("whole")
            assert "variant=whole" in page.url
            page.go_back()
            page.wait_for_selector(
                network.format("mentions") + "[aria-current=true]", state="attached"
            )
            page.go_forward()
            page.wait_for_selector(
                network.format("whole") + "[aria-current=true]", state="attached"
            )
            _open_view(page, "topics")
            page.wait_for_selector(topics.format("grid") + "[aria-pressed=true]")
            assert "variant=" not in page.url
            page.click(topics.format("treemap"))
            assert "variant=treemap" in page.url
            page.go_back()
            page.wait_for_selector(topics.format("grid") + "[aria-pressed=true]")
            page.go_forward()
            page.reload()
            _loaded(page)
            page.wait_for_selector(topics.format("treemap") + "[aria-pressed=true]")

    def shared_calendar_day(self) -> None:
        date = "1913-12-30"
        with self.context() as ctx:
            page = ctx.new_page()
            entry = f"{self.base}explore.html?{HSA}&view=letters"
            page.goto(f"{entry}&year=1913&day={date}")
            _loaded(page)
            day = page.locator(f'[data-calendar-key="{date}"]')
            rows = page.locator(".lc-evidence-list .btn-letter-basket")
            assert day.get_attribute("aria-pressed") == "true" and rows.count() == 4
            page.locator("[data-calendar-back]").click()
            assert (
                "day=" not in page.url and not page.locator(".lc-evidence").is_visible()
            )
            page.go_back()
            rows.first.wait_for()
            assert rows.count() == 4
            page.go_forward()
            page.locator(".lc-evidence").wait_for(state="hidden")
            page.locator('[data-calendar-control="direction"]').select_option("from")
            day.click()
            assert f"day={date}" in page.url and "dayDirection=from" in page.url
            page.reload()
            _loaded(page)
            assert rows.count() == 3
            _open_view(page, "timeline")
            assert "day=" not in page.url and "dayDirection=" not in page.url
            for query in (
                "year=1912&day=1913-12-30",
                "year=1913&day=1913-02-31",
                "day=invalid",
            ):
                page.goto(f"{entry}&{query}")
                _loaded(page)
                assert (
                    "day=" not in page.url
                    and not page.locator(".lc-evidence").is_visible()
                )
            page.goto(f"{entry}&day={date}")
            _loaded(page)
            assert rows.count() == 4 and "year=" not in page.url

    def shared_letter_search(self) -> None:
        """Search and opened letter stand in the address, and the export holds what the search left."""
        term = "Spitzer"
        hsa = json.loads(
            (DOCS / "data" / "hsa-letters.json").read_text(encoding="utf-8")
        )["letters"]
        expected = {
            letter["id"]
            for letter in hsa
            if any(
                term in ((person or {}).get("name") or "")
                for person in [
                    letter.get("sender"),
                    *(letter.get("recipients") or [letter.get("recipient")]),
                ]
            )
        }

        def parameter(page: Page, name: str) -> str | None:
            return parse_qs(urlparse(page.url).query).get(name, [None])[0]

        with self.context() as ctx:
            page = ctx.new_page()
            page.goto(f"{self.base}explore.html?{HSA}&view=letters")
            _loaded(page)
            field = page.locator("#letter-search")
            result = page.locator("#letters-result")
            dialog = page.locator("#letter-modal")
            field.fill(term)
            expect(result).to_contain_text(f"{len(expected)} von")
            assert parameter(page, "search") == term, page.url

            page.locator("#letters-list .letter-toggle").first.click()
            title = page.locator("#letter-modal-title").inner_text()
            letter = parameter(page, "letter")
            assert letter in expected, page.url
            shared = page.url
            page.goto("about:blank")
            page.goto(shared)
            _loaded(page)
            expect(dialog).to_be_visible()
            expect(page.locator("#letter-modal-title")).to_have_text(title)
            expect(field).to_have_value(term)
            expect(result).to_contain_text(f"{len(expected)} von")
            assert page.url == shared
            page.keyboard.press("Escape")
            expect(dialog).to_be_hidden()
            assert parameter(page, "letter") is None and parameter(page, "search")

            page.click("#export-btn")
            expect(page.locator("#export-info")).to_contain_text(
                f"{len(expected)} von 11.576 Briefen, gefiltert nach Suchbegriff „{term}“"
            )
            page.locator("#export-modal .modal-close").click()
            exported = json.loads(_download_export(page, "json", atlas=False))
            assert {row["id"] for row in exported["letters"]} == expected
            assert exported["filters"]["search"] == term
            table = _download_export(page, "csv", atlas=False).decode("utf-8-sig")
            assert len(list(csv.DictReader(StringIO(table)))) == len(expected)

            _open_view(page, "timeline")
            assert parameter(page, "search") is None
            page.go_back()
            expect(field).to_have_value(term)
            expect(result).to_contain_text(f"{len(expected)} von")
            field.fill("")
            expect(result).not_to_contain_text("Suchbegriff")
            assert parameter(page, "search") is None

            # Over another view, and with an identifier the dataset does not hold
            page.goto(f"{self.base}explore.html?{HSA}&view=persons&letter={letter}")
            _loaded(page)
            expect(page.locator("#letter-modal-title")).to_have_text(title)
            page.goto(f"{self.base}explore.html?{HSA}&view=letters&letter=unknown")
            _loaded(page)
            expect(dialog).to_be_hidden()
            assert parameter(page, "letter") is None

            # A search in a local file names persons, so it stays out of the visible address
            page.goto(self.base + "explore.html?view=overview&" + HSA)
            page.set_input_files(
                "#file-input", DOCS / "data" / "test-letter-records.xml"
            )
            page.locator("#config-skip-btn").click()
            page.wait_for_url("**/explore.html*")
            _loaded(page)
            _open_view(page, "letters")
            name = page.locator("#letters-list .letter-toggle").first
            name.click()
            page.keyboard.press("Escape")
            field.fill("1937")
            expect(result).to_contain_text("Suchbegriff")
            name.click()
            assert parameter(page, "search") is None and parameter(page, "letter") is None
            page.reload()
            _loaded(page)
            expect(dialog).to_be_visible()
            expect(field).to_have_value("1937")

    def letter_search_returns(self) -> None:
        """Back from a person leads to the search and its open letter, and closing keeps the place."""
        with self.context() as ctx:
            page = ctx.new_page()
            field = page.locator("#letter-search")
            dialog = page.locator("#letter-modal")
            page.goto(f"{self.base}explore.html?{HSA}&view=letters")
            _loaded(page)
            field.fill("Spitzer")
            expect(page.locator("#letters-result")).to_contain_text("Suchbegriff")
            page.locator("#letters-list .letter-toggle").nth(3).click()
            left = page.url
            assert "search=Spitzer" in left and "letter=" in left, left
            title = page.locator("#letter-modal-title").inner_text()
            dialog.locator(".letter-person").first.click()
            expect(page.locator("#persons-view.active")).to_be_visible()
            expect(dialog).to_be_hidden()
            assert "letter=" not in page.url and "person=" in page.url, page.url
            page.go_back()
            expect(dialog).to_be_visible()
            expect(page.locator("#letter-modal-title")).to_have_text(title)
            expect(field).to_have_value("Spitzer")
            assert page.url == left, page.url

            # A shared letter leaves the focus at its row, or at the title of a view without rows
            letter = parse_qs(urlparse(left).query)["letter"][0]
            for view, target in (
                ("letters", f'#letters-list [data-letter-id="{letter}"]'),
                ("persons", "#persons-view .view-header__title"),
            ):
                page.goto("about:blank")
                page.goto(f"{self.base}explore.html?{HSA}&view={view}&letter={letter}")
                _loaded(page)
                expect(dialog).to_be_visible()
                page.keyboard.press("Escape")
                expect(dialog).to_be_hidden()
                assert page.locator(target).first.evaluate(
                    "node => (node.closest('.letter-card') || node).contains(document.activeElement)"
                ), f"{view}: focus lost after closing a shared letter"

    def letter_search_stays_with_its_file(self) -> None:
        """Back to the entry of an earlier upload shows no search over the letters of the later one."""
        with self.context() as ctx:
            page = ctx.new_page()
            field = page.locator("#letter-search")
            for name in ("test-letter-records.xml", "demo-showcase.xml"):
                page.goto(self.base + "explore.html?view=overview&" + HSA)
                page.set_input_files("#file-input", DOCS / "data" / name)
                page.locator("#config-skip-btn").click()
                page.wait_for_url("**/explore.html*")
                _loaded(page)
                _open_view(page, "letters")
                if name == "test-letter-records.xml":
                    field.fill("1937")
                    expect(page.locator("#letters-result")).to_contain_text(
                        "Suchbegriff"
                    )
            while "json=" not in page.url:
                page.go_back()
            page.go_back()
            page.wait_for_url(lambda url: "json=" not in url)
            _loaded(page)
            page.wait_for_timeout(500)
            expect(page.locator("#letters-view.active")).to_be_visible()
            expect(field).to_have_value("")

    def shared_filter_link(self) -> None:
        expected = _hsa_letters_between(1890, 1891)
        ctx = self.context()
        page = ctx.new_page()
        page.goto(
            f"{self.base}explore.html?view=letters&{HSA}&yearMin=1890&yearMax=1891"
        )
        _loaded(page)
        # The letter list states its count in the selection line at the lower edge, like every
        # view (design.md, rule 1); the line above the list names only search hits
        shown = page.inner_text("#letters-drawer-count").split(" ")[0].replace(".", "")
        ctx.close()
        assert shown == str(expected), (
            f"letter list shows {shown}, data hold {expected} letters 1890-1891"
        )

    def csv_export(self) -> None:
        ctx = self.context()
        page = ctx.new_page()
        page.goto(
            f"{self.base}explore.html?view=letters&{HSA}&yearMin=1890&yearMax=1890"
        )
        _loaded(page)
        page.click("#export-btn")
        with page.expect_download() as info:
            page.click('#export-modal .export-option[data-format="csv"]')
        raw = Path(info.value.path()).read_bytes()
        ctx.close()
        assert raw.startswith(b"\xef\xbb\xbf"), "CSV has no UTF-8 byte order mark"
        header = raw[3:].split(b"\n")[0].decode("utf-8").split(",")
        for column in ("sender_id", "sender_authority", "recipient_authority"):
            assert column in header, f"column {column} missing"

    def decision_e8_and_tables(self) -> None:
        ctx = self.context()
        page = ctx.new_page()
        page.goto(f"{self.base}explore.html?view=network&{HSA}")
        _loaded(page)
        page.wait_for_selector("#network-graph g.node")
        network_type = page.input_value("#network-type")
        network_caption = page.locator("#network-table caption").text_content()
        network_rows = _table_counts(page, "#network-table")
        _open_view(page, "timeline")
        timeline_rows = _table_counts(page, "#timeline-table")
        # Days are part of the time view since 2026-11-14: its lower figure has its own table
        day_rows = _table_counts(page, "#tv-table")
        page.click("#export-btn")
        with page.expect_download() as info:
            page.click('#export-modal .export-option[data-format="json"]')
        export = json.loads(Path(info.value.path()).read_text(encoding="utf-8"))
        ctx.close()
        assert network_type == "correspondence", f"network starts as {network_type}"
        letters = _hsa_letters()
        centre = "261931943"  # Schuchardt, the most connected person
        partners = Counter(
            other
            for row in letters
            for other in {_key(row["sender"]), _key(row["recipient"])} - {centre, None}
            if centre in (_key(row["sender"]), _key(row["recipient"]))
        )
        years = Counter(row["year"] for row in letters)
        undated = years.pop(None)
        # The table names its full size and lists the first 500 rows, most letters first
        assert _number(network_caption) == len(partners), network_caption
        assert network_rows == sorted(partners.values(), reverse=True)[:500], (
            "network table differs from the letters of its centre"
        )
        assert timeline_rows == [years[year] for year in sorted(years)] + [undated], (
            "timeline table differs from the letters per year"
        )
        # A letter dated to the year alone has no place in the months of the lower figure
        monthly = sum(row["datePrecision"] in ("day", "month") for row in letters)
        assert sum(day_rows) == monthly, (
            f"time table holds {sum(day_rows)} of {monthly} letters with a month"
        )
        assert export["letterCount"] == len(export["letters"]) > 0, "JSON letters"
        assert export["indices"]["persons"] and export["indices"]["places"], (
            "JSON export without indices"
        )

    def workspace_header_keyboard(self) -> None:
        with self.context() as ctx:
            page = ctx.new_page()
            page.goto(f"{self.base}explore.html?view=letters&{HSA}")
            _loaded(page)
            topic = page.locator('.view-group-btn[data-group="persons"]')
            menu = page.locator("#view-menu-persons")
            focused = "el => el === document.activeElement"
            expect(menu).to_be_hidden()
            _open_view(page, "persons")
            for view, name in (("network", "Netzwerk"), ("persons", "Liste")):
                origin = topic.bounding_box()
                topic.press("Enter")
                expect(menu).to_be_visible()
                assert menu.locator("[data-view]").all_inner_texts() == [
                    "Liste",
                    "Netzwerk",
                    "Erwähnungen",
                    "Vergleichen",
                ]
                menu.locator(f'[data-view="{view}"]').press("Enter")
                page.wait_for_selector(f"#{view}-view.active")
                expect(menu).to_be_hidden()
                expect(topic).to_contain_text(name)
                assert topic.evaluate(focused), "focus left the menu button"
                after = topic.bounding_box()
                assert (after["x"], after["y"]) == (origin["x"], origin["y"]), (
                    "The subject moved on changing its view"
                )
            # Arrows walk the entries, Escape closes and returns to the button
            topic.press("ArrowDown")
            assert menu.locator('[data-view="persons"]').evaluate(focused)
            page.keyboard.press("ArrowUp")
            assert menu.locator('[data-view="comparison"]').evaluate(focused)
            page.keyboard.press("Escape")
            expect(menu).to_be_hidden()
            assert topic.evaluate(focused)
            # Tab past the last entry closes the menu and goes on in the header
            topic.press("ArrowDown")
            page.keyboard.press("End")
            page.keyboard.press("Tab")
            expect(menu).to_be_hidden()
            assert page.locator('.view-group-btn[data-group="places"]').evaluate(
                focused
            )
            # A press outside closes it without choosing
            topic.click()
            page.mouse.click(640, 700)
            expect(menu).to_be_hidden()
            assert "view=persons" in page.url
            # Space chooses an entry although it is a link; leaving backwards closes the menu
            topic.press("Space")
            page.keyboard.press("ArrowDown")
            page.keyboard.press("ArrowDown")
            page.keyboard.press("Space")
            page.wait_for_selector("#network-view.active")
            topic.press("Space")
            page.keyboard.press("Shift+Tab")
            expect(menu).to_be_hidden()
            # No subject may lie outside the header, whose row shows no scrollbar
            for width in (768, 1024, 1180):
                page.set_viewport_size({"width": width, "height": 800})
                assert page.locator(".view-groups").evaluate(
                    "el => el.scrollWidth <= el.clientWidth"
                ), f"subjects cut at {width}"

    def classic_comparison_navigation(self) -> None:
        """Restore each comparison's mode and previous selection through normal navigation."""
        with self.context() as context:
            page = context.new_page()
            page.goto(f"{self.base}explore.html?view=comparison&{HSA}")
            _loaded(page)
            panel = page.locator("#comparison-view")
            expect(panel.locator(".view-header__title")).to_have_text(
                "Zwei Briefwechsel im Vergleich"
            )

            page.goto(
                f"{self.base}explore.html?view=comparison&{HSA}"
                "&compareMode=periods&compareA=1890-1891&compareB=1912-1913"
            )
            heading = panel.locator(".view-header__title")
            expect(heading).to_have_text("Zwei Zeiträume im Vergleich")
            expect(panel.locator("#comparison-input-a")).to_have_value("1890-1891")
            expect(panel.locator("#comparison-input-b")).to_have_value("1912-1913")

            page.locator('.view-group-btn[data-group="places"]').press("Enter")
            page.locator('#view-menu-places [data-view="comparison"]').press("Enter")
            expect(heading).to_have_text("Zwei Orte im Vergleich")
            expect(panel.locator("#comparison-input-a")).to_have_value("")
            expect(panel.locator("#comparison-input-b")).to_have_value("")
            assert parse_qs(urlparse(page.url).query)["compareMode"] == ["places"]

            page.reload()
            expect(heading).to_have_text("Zwei Orte im Vergleich")
            # The menu leads from one comparison to the next, so one step back is enough
            page.go_back()
            expect(heading).to_have_text("Zwei Zeiträume im Vergleich")
            expect(panel.locator("#comparison-input-a")).to_have_value("1890-1891")
            expect(panel.locator("#comparison-input-b")).to_have_value("1912-1913")

    def basket_selection(self, view: str, key: str, count: int) -> None:
        """US-35/36 counts independently computed by verification/task_set.py."""
        for width, height in ((1280, 720), (1366, 900), (390, 844)):
            for mode in ("click", "Enter"):
                ctx = self.context()
                try:
                    page = ctx.new_page()
                    page.set_viewport_size({"width": width, "height": height})
                    page.goto(f"{self.base}explore.html?view={view}&tour=0&{HSA}")
                    _loaded(page)
                    if view == "places":
                        page.locator(f'.entity-card[data-place-id="{key}"]').click()
                        button = page.locator("#place-add-basket-btn")
                    else:
                        button = page.locator(
                            f'.btn-person-basket[data-person-id="{key}"]'
                        )
                    if mode == "click":
                        button.click(timeout=5000)
                    else:
                        button.focus()
                        page.keyboard.press("Enter")
                    page.click('[popovertarget="dashboard-tools"]')
                    page.click("#basket-nav-link")
                    expect(page.locator("#stat-letters")).to_have_text(str(count))
                    with page.expect_download() as job:
                        page.click("#export-json-btn")
                    data = json.loads(job.value.path().read_text(encoding="utf-8-sig"))
                    for group in ("places", "persons"):
                        ids = [item["id"] for item in data[group]]
                        assert ids == ([key] if group == view else []), ids
                    assert not data["basket_letters"]
                    assert len(data["letters"]) == count
                finally:
                    ctx.close()

    def basket_takes_person(self) -> None:
        ctx = self.context()
        page = ctx.new_page()
        page.goto(f"{self.base}explore.html?view=persons&{HSA}")
        _loaded(page)
        page.locator(".btn-person-basket").first.click()
        basket = page.evaluate(
            "() => Object.keys(localStorage).filter(k => k.startsWith('correspexplorer-basket:'))"
            ".map(k => JSON.parse(localStorage.getItem(k)))[0]"
        )
        ctx.close()
        assert basket and len(basket["persons"]) == 1 and not basket["letters"], (
            f"basket after star: {basket}"
        )

    def basket_reload_and_figures(self) -> None:
        """Single letters and a person survive a reload; figures and CSV hold their union."""
        letters = _hsa_letters()
        person = "71397982"
        with self.context() as ctx:
            page = ctx.new_page()
            page.goto(f"{self.base}explore.html?view=letters&{HSA}&yearMax=1880")
            _loaded(page)
            stars = page.locator(".btn-letter-basket[data-letter-id]")
            chosen = [stars.nth(i).get_attribute("data-letter-id") for i in range(3)]
            for star in stars.all()[:3]:
                star.click()
            page.goto(f"{self.base}explore.html?view=persons&{HSA}")
            _loaded(page)
            page.click(f'.btn-person-basket[data-person-id="{person}"]')
            page.click('[popovertarget="dashboard-tools"]')
            page.click("#basket-nav-link")
            page.wait_for_url("**/wissenskorb.html*")
            page.reload()

            single = [row for row in letters if row["id"] in chosen]
            pairs = [
                (row, {_key(row["sender"]), _key(row["recipient"])}) for row in letters
            ]
            union = {row["id"] for row in single}
            union |= {row["id"] for row, pair in pairs if person in pair}
            nodes = {person}.union(*(pair for row, pair in pairs if row in single))
            links = {
                frozenset(pair)
                for row, pair in pairs
                if row["id"] in union and len(pair) == 2 and pair <= nodes
            }
            assert len(links) != len(nodes), "the case cannot tell links from persons"
            expect(page.locator("#tab-letters-count")).to_have_text("3")
            expect(page.locator("#stat-letters")).to_have_text(str(len(union)))
            expect(page.locator("#stat-connections")).to_have_text(str(len(links)))
            with page.expect_download() as job:
                page.click("#export-csv-btn")
            text = job.value.path().read_text(encoding="utf-8-sig")
            exported = [row["id"] for row in csv.DictReader(StringIO(text))]
            assert sorted(exported) == sorted(union), (
                f"CSV holds {len(exported)} of {len(union)} letters"
            )

    def figures_match_data(self) -> None:
        """Counts of persons, places, languages, years and map equal the file, also filtered."""
        everything = _hsa_letters()
        precise = [row for row in everything if row["datePrecision"] == "day"]
        with self.context() as ctx:
            page = ctx.new_page()
            for query, letters in (("", everything), ("&precise=1", precise)):
                page.goto(f"{self.base}explore.html?view=persons&{HSA}{query}")
                _loaded(page)
                cards = page.locator(".person-card").evaluate_all(
                    "cards => cards.map(card => [card.dataset.id,"
                    " card.querySelector('.person-stats span').textContent])"
                )
                shown = {
                    key: tuple(_number(part) for part in text.split(","))
                    for key, text in cards
                    if "gesendet" in text  # the others are only mentioned
                }
                sent = Counter(_key(row["sender"]) for row in letters)
                received = Counter(_key(row["recipient"]) for row in letters)
                assert shown == {
                    key: (sent[key], received[key]) for key in sent | received if key
                }, f"persons{query}: sent and received differ from the file"

                languages = page.locator('input[name="language"]').evaluate_all(
                    "boxes => boxes.map(box => [box.value,"
                    " document.getElementById(`count-lang-${box.value}`).textContent])"
                )
                expected = Counter(
                    (row["language"] or {}).get("code") or "_none" for row in letters
                )
                shown = {key: _number(text) for key, text in languages if _number(text)}
                assert shown == expected, f"languages{query}: {languages}"

                _open_view(page, "places")
                cards = page.locator(".entity-card").evaluate_all(
                    "cards => cards.map(card => [card.dataset.placeId,"
                    " card.querySelector('.entity-card-count').textContent])"
                )
                # The placeholder is no place of the list (isKnownPlace in utils.js)
                expected = Counter(
                    _key(row["place_sent"])
                    for row in letters
                    if (row["place_sent"] or {}).get("name") not in (None, "", "Unbekannt")
                )
                assert {key: _number(text) for key, text in cards} == expected, (
                    f"places{query}: counts differ from the file"
                )

                _open_view(page, "timeline")
                bars = page.locator(".tv-bar").evaluate_all(
                    "bars => bars.map(bar => [Number(bar.dataset.year),"
                    " bar.querySelector('.tv-stack').getBoundingClientRect().height])"
                )
                years = Counter(row["year"] for row in letters if row["year"])
                peak = max(years, key=years.get)
                scale = dict(bars)[peak] / years[peak]
                wrong = [
                    (year, height, years[year])
                    for year, height in bars
                    # The stylesheet keeps a year with letters at least one pixel high
                    if abs(height - years[year] * scale) > 1
                ]
                assert not wrong, f"bars{query} not proportional: {wrong[:3]}"

            # One place alone stands in the centre of the map. It is the place with most letters
            # whose sender has no authority id; the popup counts them like any other.
            nameless = Counter(
                _key(row["place_sent"])
                for row in precise
                if not (row["sender"] or {}).get("id") and row["place_sent"].get("lat")
            )
            place = nameless.most_common(1)[0][0]
            count = sum(_key(row["place_sent"]) == place for row in precise)
            page.goto(f"{self.base}explore.html?view=map&{HSA}&precise=1&place={place}")
            _loaded(page)
            popup = page.locator(".popup-stats strong").first
            # The map draws its marks after its style, without a signal in the page
            for _ in range(40):
                page.locator("#map canvas").click()
                if popup.count():
                    break
                page.wait_for_timeout(250)
            expect(popup).to_have_text(str(count))

    def person_profile(self) -> None:
        """A name opens the person on the time axis; marks, keyboard and Back lead on from there."""
        for width, height in ((1280, 800), (360, 740)):
            with self.context() as context:
                page = context.new_page()
                errors: list[str] = []
                page.on("pageerror", lambda error, seen=errors: seen.append(str(error)))
                page.set_viewport_size({"width": width, "height": height})
                page.goto(f"{self.base}explore.html?view=persons&{HSA}")
                page.fill("#person-search", "Meringer")
                expect(page.locator(".person-card").first).to_contain_text(
                    "Meringer, Rudolf"
                )
                page.locator(".person-filter-btn").first.click()
                title = page.locator("#persons-view .view-header__title")
                expect(title).to_have_text("Meringer, Rudolf")
                expect(page.locator(".pp-label--absent")).to_contain_text(
                    "Keine Briefe an Meringer"
                )
                mark = page.locator('.pp-mark[aria-label^="1911: 20 Briefe nennen"]')
                mark.focus()
                page.keyboard.press("Enter")
                expect(page.locator("#letters-drawer-count")).to_have_text("20 Briefe")
                page.keyboard.press("Escape")
                expect(mark).to_be_focused()
                assert page.evaluate(
                    "document.documentElement.scrollWidth <= innerWidth"
                )
                page.go_back()
                expect(title).to_have_text(
                    "1.031 Personen mit Briefen, 1.377 nur erwähnt"
                )
                # A person without own letters is found and opens the letters that mention that person
                page.fill("#person-search", "Saussure")
                expect(page.locator(".person-card")).to_have_count(1)
                expect(page.locator(".person-card")).to_contain_text(
                    "nur erwähnt, in 37 Briefen"
                )
                page.click(".person-filter-btn")
                expect(page.locator("#letters-drawer-count")).to_have_text(
                    "37 von 11.576 Briefen"
                )
                expect(page.locator(".pp-label--absent")).to_contain_text(
                    "Keine Briefe von oder an"
                )
                # Letters of others still mention the person in a year without own letters
                page.goto(
                    f"{self.base}explore.html?view=persons&{HSA}"
                    "&person=17549012&yearMin=1911&yearMax=1911"
                )
                expect(page.locator(".pp-label").first).to_contain_text(
                    "20 andere Briefe nennen"
                )
                assert not errors, errors

    def letter_dialog_steps(self) -> None:
        """The letter dialog leads through one exchange, past the filter, and opens it in full."""
        with self.context() as context:
            page = context.new_page()
            page.goto(
                f"{self.base}explore.html?view=letters&{HSA}&yearMin=1912&yearMax=1912"
            )
            page.locator(".letter-toggle", has_text="Meyer, Kuno").first.click()
            steps = page.locator(".letter-exchange")
            expect(steps).to_contain_text(
                "Alle 14 Briefe zwischen Meyer und Schuchardt"
            )
            expect(page.locator('[data-step="next"]')).to_contain_text("6.1.1913")
            page.locator('[data-step="previous"]').focus()
            page.keyboard.press("Enter")
            expect(page.locator("#letter-modal")).to_contain_text("17.12.1912")
            expect(page.locator('[data-step="previous"]')).to_be_focused()
            page.click(".letter-exchange__all")
            expect(page.locator("#letter-modal")).to_be_hidden()
            expect(page.locator("#letters-drawer-count")).to_have_text(
                "14 von 11.576 Briefen"
            )

    def mentioned_person_across_views(self) -> None:
        """A person the letters only mention narrows every view, and each count opens that many letters."""
        letters = json.loads(
            (DOCS / "data" / "hsa-letters.json").read_text(encoding="utf-8")
        )["letters"]
        naming = [
            l
            for l in letters
            if any(
                p.get("id") == "2898" for p in l.get("mentions", {}).get("persons", [])
            )
        ]
        with_lacombe = [
            l
            for l in naming
            if "34446283" in (l["sender"].get("id"), l["recipient"].get("id"))
        ]
        total = f"{len(naming)} von 11.576"
        with self.context() as context:
            page = context.new_page()
            page.goto(
                f"{self.base}explore.html?view=network&{HSA}&person=2898&partner=34446283"
            )
            _loaded(page)
            expect(page.locator("#letters-drawer-count")).to_contain_text(total)
            assert "partner=" not in page.url, (
                f"partner kept beside a mentioned person: {page.url}"
            )
            row = page.locator('.ego-row[data-id="34446283"] .ego-row__count')
            expect(row).to_contain_text(f"{len(with_lacombe)} Briefe")
            row.click()
            expect(page.locator("#letters-drawer")).to_contain_text(
                f"{len(with_lacombe)} Briefe"
            )
            expect(page.locator("#letters-drawer")).to_contain_text("Briefe zwischen")
            assert "person=2898" in page.url, (
                f"the count replaced the mention filter: {page.url}"
            )
            page.goto(f"{self.base}explore.html?view=overview&{HSA}&person=2898")
            _loaded(page)
            expect(page.locator("#dash-persons-count")).to_contain_text(" von 1.031")
            page.goto(f"{self.base}explore.html?view=mentions-flow&{HSA}")
            _loaded(page)
            _open_view(page, "persons")
            page.fill("#person-search", "Uhlenbeck")
            page.locator(".person-card", has_text="nur erwähnt").first.click()
            _open_view(page, "mentions-flow")
            expect(page.locator("#mentions-person-search")).to_have_value(
                re.compile("Uhlenbeck")
            )

    def span_bin_and_map_hint(self) -> None:
        ctx = self.context()
        page = ctx.new_page()
        page.goto(self.base + "explore.html?view=overview&" + HSA)
        page.set_input_files("#file-input", str(DOCS / "data" / "test-uncertainty.xml"))
        page.click("#config-skip-btn")
        page.wait_for_url("**/explore.html*")
        _loaded(page)
        _open_view(page, "timeline")
        page.wait_for_timeout(500)
        span_visible = page.locator("#timeline-span-bin").is_visible()
        _open_view(page, "map")
        _open_view(page, "places")
        url = page.url
        ctx.close()
        assert span_visible, "timeline shows no bin for multi-year spans (case 025)"
        assert "view=places" in url, f"map hint did not open the place list: {url}"

    def drawer_keeps_the_view(self) -> None:
        # A year bar of the time view chooses that year, and the selection line opens its letters
        # in the drawer below the view instead of switching to the letter list (since the merge of
        # the time views a choice narrows the figure and leaves the drawer closed); the count comes
        # from the data file
        expected = _hsa_letters_between(1900, 1900)
        ctx = self.context()
        page = ctx.new_page()
        page.goto(f"{self.base}explore.html?view=timeline&{HSA}")
        _loaded(page)
        page.click('.tv-bar[data-year="1900"]', position={"x": 2, "y": 4})
        page.wait_for_function(
            "new URLSearchParams(location.search).get('yearMin') === '1900'"
        )
        # The time view has no show-letters button of its own any more; the selection line opens
        # the drawer, as under every view
        page.click("#letters-drawer-toggle")
        page.wait_for_selector("#letters-drawer-panel:not(.hidden)")
        count = page.inner_text("#letters-drawer-count").split(" ")[0].replace(".", "")
        url = page.url
        in_list = page.evaluate(
            "() => !!document.activeElement.closest('#letters-drawer-list')"
        )
        ctx.close()
        assert "view=timeline" in url and "drawer=1" in url, (
            f"left the view or lost the drawer: {url}"
        )
        assert count == str(expected), (
            f"drawer shows {count}, data hold {expected} letters of 1900"
        )
        assert in_list, "focus did not move into the list of letters"

    def timeline_letter_evidence(self) -> None:
        """Follow an actual year-only HSA letter through the responsive timeline."""
        for width, height, touch in ((1280, 800, False), (360, 740, True)):
            with self.browser.new_context(
                viewport={"width": width, "height": height}, has_touch=touch
            ) as context:
                page = context.new_page()
                if touch:
                    page.goto(f"{self.base}explore.html?view=timeline&{HSA}&year=1913")
                    _loaded(page)
                    expect(page.locator("#reset-filters")).to_be_hidden()
                    page.get_by_role("button", name="1913 entfernen").tap()
                    expect(page.locator("#workspace-selection")).to_be_hidden()
                page.goto(
                    f"{self.base}explore.html?view=timeline&{HSA}&place=2778067&langs=de"
                )
                _loaded(page)
                legend = page.locator("#timeline-chart-key")
                german = legend.locator('.language-key__mark[data-key="de"]')
                if touch:
                    expect(german).to_be_hidden()
                    summary = legend.locator("summary")
                    summary.tap()
                    expect(german).to_be_visible()
                    expect(german).to_have_attribute("aria-pressed", "true")
                    summary.tap()
                    expect(german).to_be_hidden()
                else:
                    expect(german).to_be_visible()
                    expect(legend.locator("summary")).to_be_hidden()
                year = page.locator('.tv-bar[data-year="1913"]')
                if touch:
                    year.tap()
                else:
                    year.press("Enter")
                expect(page.locator("#letters-drawer-count")).to_contain_text("59 von")
                expect(page.locator("#tv-unit")).to_have_text("Einzelne Briefe")
                mark = page.get_by_role(
                    "button", name=re.compile("^1913, nur Jahr bekannt")
                )
                if touch:
                    mark.scroll_into_view_if_needed()
                    bounds = mark.bounding_box()
                    assert bounds is not None
                    page.touchscreen.tap(bounds["x"], bounds["y"])
                else:
                    mark.press("Enter")

                evidence = page.locator("#letter-modal")
                expect(evidence).to_contain_text("Nur das Jahr ist angegeben.")
                expect(
                    evidence.locator(
                        'a[href^="https://gams.uni-graz.at/o:hsa.letter.2835"]'
                    )
                ).to_be_visible()
                assert page.evaluate(
                    "document.documentElement.scrollWidth <= innerWidth"
                )

    def off_axis_replaces_year(self) -> None:
        data = json.loads((DOCS / "data/hsa-letters.json").read_text(encoding="utf-8"))
        expected = sum(
            1
            for letter in data["letters"]
            if not letter["year"] and (letter.get("language") or {}).get("code") == "de"
        )
        assert expected > 0
        ctx = self.context()
        try:
            page = ctx.new_page()
            page.goto(f"{self.base}explore.html?{HSA}&view=timeline&year=1887&langs=de")
            _loaded(page)
            page.click("#timeline-undated-bin")
            page.wait_for_function("""() => {
                const p = new URLSearchParams(location.search);
                return p.get('undated') === '1' && !p.has('year') && p.get('langs') === 'de';
            }""")
            for restored in (False, True):
                if restored:
                    page.reload()
                    _loaded(page)
                count = (
                    page.inner_text("#letters-drawer-count")
                    .split(" ")[0]
                    .replace(".", "")
                )
                assert count == str(expected), (
                    f"drawer shows {count}, expected {expected}"
                )
        finally:
            ctx.close()

    def page_structure(self) -> None:
        ctx = self.context()
        page = ctx.new_page()
        styles: list[str] = []
        page.on(
            "request",
            lambda r: (
                styles.append(r.url) if "openfreemap.org/styles/" in r.url else None
            ),
        )
        # Letters view: the sidebar is shown, so its headings count. Every heading in DOM order
        # outside the load error, hidden views included, so no level is skipped anywhere
        page.goto(f"{self.base}explore.html?view=letters&{HSA}")
        _loaded(page)
        heading_problem = page.evaluate(
            "() => { const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]"
            ".filter(h => !h.closest('#load-error')).map(h => Number(h.tagName[1]));"
            " if (hs[0] !== 1) return 'first heading is h' + hs[0];"
            " const i = hs.findIndex((l, k) => k > 0 && l > hs[k - 1] + 1);"
            " return i < 0 ? '' : `h${hs[i - 1]} followed by h${hs[i]} at heading ${i}`; }"
        )
        page.goto(f"{self.base}explore.html?view=overview&{HSA}")
        _loaded(page)
        undescribed = page.evaluate(
            "() => [...document.querySelectorAll('.view-groups .view-menu__item')]"
            ".filter(b => !b.title).map(b => b.dataset.view)"
        )
        _open_view(page, "letters")
        _open_view(page, "topics")
        # The years of the time view are the keyboard way to a period
        _open_view(page, "timeline")
        years = page.locator("#timeline-chart .tv-bar").count()
        _open_view(page, "map")
        page.wait_for_timeout(1000)
        ctx.close()
        assert not heading_problem, heading_problem
        assert not undescribed, f"menu entries without description: {undescribed}"
        assert years > 2, f"time view has {years} years"
        assert styles and "positron" in styles[0], f"map starts with {styles[:1]}"

    def topics_figure(self) -> None:
        # Every subject of the data file is a row; Enter on a row sets the subject filter and the
        # figure keeps all rows; a correspondent of the strip adds the person filter
        data = json.loads(
            (DOCS / "data" / "hsa-letters.json").read_text(encoding="utf-8")
        )
        expected = len(
            {
                s.get("uri") or s.get("id") or s.get("label")
                for letter in data["letters"]
                for s in (letter.get("mentions") or {}).get("subjects") or []
            }
        )
        ctx = self.context()
        page = ctx.new_page()
        page.goto(f"{self.base}explore.html?view=topics&{HSA}")
        _loaded(page)
        rows = page.locator("#topics-rows .tp-row").count()
        painted = page.evaluate(
            "() => { const c = document.getElementById('topics-canvas');"
            " return c.width > 0 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v); }"
        )
        page.locator('#topics-rows .tp-row[tabindex="0"]').focus()
        page.keyboard.press("ArrowDown")
        key = page.evaluate("document.activeElement.dataset.key")
        page.keyboard.press("Enter")
        page.wait_for_timeout(300)
        subject = page.evaluate("new URLSearchParams(location.search).get('subject')")
        rows_chosen = page.locator("#topics-rows .tp-row").count()
        page.locator("#topics-choice [data-person]").first.click()
        page.wait_for_timeout(300)
        params = page.evaluate(
            "Object.fromEntries(new URLSearchParams(location.search))"
        )
        ctx.close()
        assert rows == expected, f"{rows} rows for {expected} subjects"
        assert painted, "topics canvas is empty"
        assert subject == key, f"Enter on {key} set subject {subject}"
        assert rows_chosen == expected, f"{rows_chosen} rows after choosing a subject"
        assert params.get("person") and params.get("subject") == key, (
            f"after a correspondent: {params}"
        )

    def dashboard_filters(self) -> None:
        # A subject row of the start view filters the persons, the map and the drawer line; the
        # count comes from the data file. A row chooses a person by keyboard as well
        data = json.loads(
            (DOCS / "data" / "hsa-letters.json").read_text(encoding="utf-8")
        )
        ctx = self.context()
        page = ctx.new_page()
        page.goto(f"{self.base}explore.html?view=overview&{HSA}")
        _loaded(page)
        page.wait_for_selector("#dash-subjects .dash-profile")
        persons = page.inner_text("#dash-persons-count")
        places = page.inner_text("#dash-places-count")
        row = page.locator("#dash-subjects .dash-profile").first
        key = row.get_attribute("data-key")
        expected = sum(
            1
            for letter in data["letters"]
            if any(
                (s.get("uri") or s.get("id") or s.get("label")) == key
                for s in (letter.get("mentions") or {}).get("subjects") or []
            )
        )
        row.click()
        page.wait_for_timeout(300)
        subject = page.evaluate("new URLSearchParams(location.search).get('subject')")
        drawer = page.inner_text("#letters-drawer-count").split(" ")[0].replace(".", "")
        followed = (
            page.inner_text("#dash-persons-count") != persons
            and page.inner_text("#dash-places-count") != places
        )
        page.locator("#dash-subjects .dash-profile[aria-pressed='true']").click()
        page.wait_for_timeout(300)
        released = page.evaluate("new URLSearchParams(location.search).get('subject')")
        page.locator("#dash-person-rows .dash-profile").nth(1).focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(300)
        person = page.evaluate("new URLSearchParams(location.search).get('person')")
        # Koehler is not among the ten, so his row leaves the list with the filter; focus stays
        page.goto(f"{self.base}explore.html?view=overview&person=49335637&{HSA}")
        _loaded(page)
        page.locator("#dash-person-rows [aria-pressed='true']").press("Escape")
        expect(page.locator("#dash-person-rows [aria-pressed='true']")).to_have_count(0)
        expect(page.locator("#dash-person-rows button").last).to_be_focused()
        # No name of a person or subject is cut, from the desktop to the phone
        for width in (1280, 1180, 1024, 768, 320):
            page.set_viewport_size({"width": width, "height": 800})
            page.wait_for_timeout(400)
            cut = page.evaluate(
                "[...document.querySelectorAll('.dash-row-item__label, .dash-profile__label')]"
                ".filter(e => e.scrollWidth > e.clientWidth).map(e => e.innerText)"
            )
            assert not cut, f"names cut at {width}: {cut}"
        ctx.close()
        assert subject == key, f"row {key} set subject {subject}"
        assert drawer == str(expected), (
            f"drawer shows {drawer}, data hold {expected} letters of {key}"
        )
        assert followed, "persons or map did not follow the subject"
        assert released is None, f"the pressed row did not release {released}"
        assert person, "Enter on a row chose no person"

    def dashboard_time_scale(self) -> None:
        # The time profile of the start view keeps its scale and its language colours at short and
        # tall windows and after the language key toggles a language and releases it: the tallest
        # pale column fills the plot, no stack rises above it, and the stacks carry several colours.
        # A plot taller than its box once cut every bar at the top, leaving one blue
        probe = (
            "() => { const svg = document.querySelector('#dash-years svg');"
            " const v = d => [...(d || '').matchAll(/v([\\d.]+)/g)].map(m => +m[1]);"
            " const fills = [...svg.querySelectorAll('path[fill]')].filter(p => p.getAttribute('d'));"
            " return { plot: +svg.getAttribute('height') - 5,"
            " pale: Math.max(...v(svg.querySelector('.dash-pale').getAttribute('d'))),"
            " stack: Math.max(...fills.flatMap(p => v(p.getAttribute('d')))), colours: fills.length }; }"
        )
        problems = []
        for width, height in ((1280, 800), (1280, 520), (1720, 1000)):
            ctx = self.browser.new_context(viewport={"width": width, "height": height})
            page = ctx.new_page()
            page.goto(f"{self.base}explore.html?view=overview&{HSA}")
            _loaded(page)
            page.wait_for_timeout(400)
            states = [("loaded", page.evaluate(probe))]
            if width == 1280 and height == 800:
                page.click('.language-key__mark[data-key="fr"]')
                page.wait_for_timeout(300)
                french = page.evaluate(probe)
                page.click('.language-key__mark[data-key="fr"]')
                page.wait_for_timeout(300)
                states.append(("released", page.evaluate(probe)))
                if french["colours"] != 1 or french["stack"] >= french["pale"]:
                    problems.append(f"French alone: {french}")
            ctx.close()
            for name, r in states:
                if (
                    abs(r["pale"] - r["plot"]) > 1
                    or r["stack"] > r["pale"] + 0.5
                    or r["colours"] < 2
                ):
                    problems.append(f"{width}x{height} {name}: {r}")
        assert not problems, "; ".join(problems)

    def zoom_ego_network(self) -> None:
        for width, height in ((1280, 800), (360, 740)):
            with self.browser.new_context(
                viewport={"width": width, "height": height}
            ) as ctx:
                page = ctx.new_page()
                page.goto(
                    f"{self.base}explore.html?{HSA}&view=network&variant=mentions"
                )
                _loaded(page)
                svg = page.locator(".ego-svg")
                page.wait_for_function("""() => {
                    const svg = document.querySelector('.ego-svg');
                    const line = document.querySelector('.letters-drawer__line');
                    return svg && line && svg.getBoundingClientRect().bottom <= line.getBoundingClientRect().top + 1;
                }""")
                page.locator('[data-zoom="in"]').click()
                assert "scale(1.6)" in page.locator(".ego-scene").get_attribute(
                    "transform"
                )
                svg.focus()
                page.keyboard.press("ArrowRight")
                page.keyboard.press("+")
                assert page.locator(".ego-details text").count() > 0
                page.keyboard.press("0")
                assert (
                    page.locator(".ego-scene").get_attribute("transform")
                    == "translate(0,0) scale(1)"
                )
                assert not page.locator(".ego-details text").count()

    def reduced_motion_network(self) -> None:
        ctx = self.browser.new_context(
            viewport={"width": 1366, "height": 900}, reduced_motion="reduce"
        )
        page = ctx.new_page()
        page.goto(f"{self.base}explore.html?view=network&{HSA}")
        _loaded(page)
        read = (
            "() => [...document.querySelectorAll('#network-graph g.node')]"
            ".slice(0, 20).map(n => n.getAttribute('transform'))"
        )
        page.wait_for_selector("#network-graph g.node")
        first = page.evaluate(read)
        page.wait_for_timeout(700)
        second = page.evaluate(read)
        ctx.close()
        assert first and first == second, "network still moves under reduced motion"
        assert len(set(first)) > 1, "nodes were not laid out"

    def correspsearch_share_link(self) -> None:
        ctx = self.context()
        page = ctx.new_page()
        page.goto(self.base + "explore.html?view=overview&" + HSA)
        page.click("#open-data")
        page.fill("#url-input", CS_QUERY)
        page.click("#url-submit")
        page.click("#config-skip-btn", timeout=60_000)
        page.wait_for_url("**/explore.html*")
        _loaded(page)
        link = page.url
        letters = page.inner_text("#letters-drawer-count")
        ctx.close()
        assert "cs=" in link, f"shared link carries no query: {link}"
        fresh = self.context()
        receiver = fresh.new_page()
        receiver.goto(link)
        _loaded(receiver)
        received = receiver.inner_text("#letters-drawer-count")
        fresh.close()
        assert received == letters, f"receiver sees {received}, sender {letters}"

    def place_roles(self) -> None:
        """schoenbach.xml names one receiving place, Graz, so the role shows in all three views"""
        with self.context() as ctx:
            page = ctx.new_page()
            page.goto(f"{self.base}explore.html")
            page.set_input_files("#file-input", str(DOCS / "data" / "schoenbach.xml"))
            page.click("#config-skip-btn")
            page.wait_for_url("**/explore.html?**", timeout=30_000)
            _loaded(page)
            _open_view(page, "places")
            view = page.locator("#places-view")
            expect(view.locator('[data-role="sent"]')).to_have_attribute(
                "aria-pressed", "true"
            )
            assert "placeRole" not in page.url
            view.locator('[data-role="received"]').click()
            page.wait_for_url("**/*placeRole=received*")
            expect(view.locator(".view-header__title")).to_have_text("1 Empfangsort")
            _open_view(page, "place-years")
            page.wait_for_url("**/*view=place-years*placeRole=received*")
            expect(page.locator(".py-row")).to_have_count(1)
            page.locator(".py-row .py-name").click()
            expect(page.locator(".py-row.is-chosen")).to_have_count(1)
            # The place of a local file stays out of the address
            assert "2778067" not in page.url
            expect(page.locator("#letters-drawer-count")).to_contain_text("1 von")
            page.go_back()
            expect(page.locator(".py-row.is-chosen")).to_have_count(0)
            page.go_back()
            expect(view.locator(".view-header__title")).to_have_text("1 Empfangsort")
            page.go_back()
            expect(view.locator('[data-role="sent"]')).to_have_attribute(
                "aria-pressed", "true"
            )
            # A place of the map opens the letters received there, not those sent from it
            _open_view(page, "map")
            role = page.locator("#map-view [data-place-role]")
            role.locator('[data-role="received"]').click()
            expect(page.locator("#map-view .view-header__title")).to_have_text(
                "1 Empfangsort auf der Karte"
            )
            expect(page.locator("#map-missing")).to_contain_text(
                "ohne bekannten Empfangsort"
            )
            show = page.locator(".maplibregl-popup button", has_text="Briefe anzeigen")
            box = page.locator("#map").bounding_box()
            assert box
            # The only place stands in the middle once the map has moved there
            for _ in range(20):
                page.mouse.click(
                    box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
                )
                page.wait_for_timeout(500)
                if show.count():
                    break
            show.click()
            expect(page.locator(".selection-mark")).to_contain_text("empfangen in Graz")
            expect(page.locator("#letters-drawer-count")).to_contain_text("1 von")
            # A holding without receiving places offers no choice and ignores the address
            page.goto(f"{self.base}explore.html?{HSA}&view=map&placeRole=received")
            _loaded(page)
            expect(page.locator("#map-view [data-place-role]")).to_be_hidden()
            assert "placeRole" not in page.url

    def place_years_keyboard(self) -> None:
        with self.context() as ctx:
            page = ctx.new_page()
            page.goto(f"{self.base}explore.html?{HSA}&view=place-years&tour=0")
            _loaded(page)
            search = page.locator("#py-search")
            names = page.locator("#py-rows .py-row:not(.hidden) .py-name")
            search.fill("Paris Rabat")
            expect(names).to_have_count(0)
            expect(page.locator("#py-empty")).to_be_visible()
            search.fill("Par")
            search.press("Tab")
            expect(names.first).to_be_focused()
            page.keyboard.press("ArrowDown")
            expect(names.nth(1)).to_be_focused()
            page.keyboard.press("End")
            expect(names.last).to_be_focused()
            page.keyboard.press("Home")
            expect(names.first).to_be_focused()
            # Right goes through the years with letters, Enter chooses the year, Escape releases it
            paris = page.locator('#py-rows [data-key="2988507"] .py-name')
            years = _place_years("2988507")
            for year in sorted(years)[:3]:
                page.keyboard.press("ArrowRight")
                expect(paris).to_have_attribute(
                    "aria-label", re.compile(rf"^Paris, {year}: {years[year]} Brief")
                )
            page.keyboard.press("Enter")
            page.wait_for_url(re.compile(rf"(?=.*place=2988507).*year={year}"))
            # The choice opens the letters and leads there; back in the row Escape releases it
            expect(page.locator("#letters-drawer-list .letter-toggle").first).to_be_focused()
            paris.focus()
            page.keyboard.press("Escape")
            expect(page.locator(".py-row.is-chosen")).to_have_count(0)
            assert "place=" not in page.url

    def place_years_evidence(self) -> None:
        """An address of the former space-time view opens the places by years with its filters, down
        to the source of a letter."""
        context = self.context()
        try:
            page = context.new_page()
            page.goto(
                f"{self.base}explore.html?{HSA}&view=spacetime&place=2778067&year=1913&drawer=1"
            )
            _loaded(page)
            page.wait_for_url("**/*view=place-years*")
            page.reload()
            _loaded(page)
            assert page.locator("#place-years-view").is_visible()
            row = page.locator(".py-row.is-chosen")
            expect(row).to_have_attribute("data-key", "2778067")
            expect(row.locator(".py-mark--chosen")).to_be_visible()
            # The other places stay beside the chosen one
            assert page.locator(".py-row").count() > 700
            expect(page.locator("#letters-drawer-count")).to_contain_text(
                str(_place_years("2778067")[1913])
            )
            letter = page.locator('#letters-drawer-list [data-id="o:hsa.letter.5744"]')
            letter.locator(".letter-toggle").press("Enter")
            link = page.locator(
                '#letter-modal a[href="https://gams.uni-graz.at/o:hsa.letter.5744"]'
            )
            assert link.is_visible(), (
                "The selected map record must open its exact edition link"
            )
        finally:
            context.close()

    def shared_public_frame(self) -> None:
        """Keep the site navigation and the selection tools usable at narrow widths."""
        for width in (1280, 360):
            with self.context() as context:
                page = context.new_page()
                page.set_viewport_size({"width": width, "height": 850})
                for route in (
                    "about.html",
                    f"explore.html?{HSA}",
                    "atlas.html?dataset=hsa&view=spacetime",
                ):
                    page.goto(self.base + route)
                    if route.startswith("explore"):
                        _loaded(page)
                    classic = route.startswith("explore")
                    brand = page.locator(
                        ".public-head .public-brand"
                        if classic
                        else ".study-head .brand"
                    )
                    expect(brand).to_have_text("CorrespExplorer")
                    expect(brand).to_have_attribute(
                        "href", "atlas.html" if route.startswith("atlas") else "index.html"
                    )
                    assert brand.evaluate(
                        "link => link.scrollWidth <= link.clientWidth"
                    )
                    footer = page.get_by_role("contentinfo")
                    expect(
                        footer.get_by_role("link", name="Über CorrespExplorer")
                    ).to_be_visible()
                    assert page.evaluate(
                        "document.documentElement.scrollWidth <= innerWidth"
                    )
                    skip = page.get_by_role("link", name=re.compile("^Zum Inhalt"))
                    if route.startswith("atlas"):
                        expect(skip).to_have_attribute("href", "#main-content")
                    destination = skip.get_attribute("href")
                    assert destination and destination.startswith("#")
                    skip.press("Enter")
                    expect(page.locator(destination)).to_be_focused()
                    if route.startswith("atlas"):
                        export = page.locator("#export-menu")
                        export.locator("summary").click()
                        panel = export.locator("div").first
                        bounds = panel.bounding_box()
                        assert bounds and 0 <= bounds["x"] <= width - bounds["width"]
                        expect(
                            panel.get_by_role("button", name=re.compile("als CSV$"))
                        ).to_be_visible()
                        panel.get_by_role("button", name=re.compile("als CSV$")).press(
                            "Escape"
                        )
                        expect(export).not_to_have_attribute("open", "")
                        expect(export.locator("summary")).to_be_focused()

    def shared_filter_sidebar(self) -> None:
        """Apply, inspect and reset HSA filters in both responsive workspaces."""
        for width, height in ((1280, 800), (360, 740)):
            with self.context() as context:
                page = context.new_page()
                page.set_viewport_size({"width": width, "height": height})
                # The filters are a menu; the figures of every view need the width
                page.goto(f"{self.base}explore.html?{HSA}")
                _loaded(page)
                expect(page.locator("#sidebar-toggle")).to_have_attribute(
                    "aria-expanded", "false"
                )
                for atlas in (True, False):
                    route = (
                        "atlas.html?dataset=hsa&view=spacetime"
                        if atlas
                        else f"explore.html?{HSA}&view=timeline"
                    )
                    page.goto(self.base + route)
                    if not atlas:
                        _loaded(page)
                    toggle = page.get_by_role("button", name="Filter", exact=True)
                    sidebar = page.get_by_role(
                        "complementary", name="Filter", exact=True
                    )
                    expect(toggle).to_have_attribute("aria-expanded", "false")
                    toggle.press("Enter")
                    expect(sidebar).to_be_visible()
                    start = sidebar.get_by_role("spinbutton", name="Von")
                    end = sidebar.get_by_role("spinbutton", name="Bis")
                    expect(start).to_be_focused()
                    bounds = sidebar.bounding_box()
                    assert bounds and 0 <= bounds["x"] <= width - bounds["width"]
                    assert page.evaluate(
                        "document.documentElement.scrollWidth <= innerWidth"
                    )

                    start.fill("1913")
                    start.press("Tab")
                    end.fill("1913")
                    end.press("Tab")
                    if atlas:
                        result = page.locator("#summary-count")
                        expect(result).to_have_attribute("data-count", "333")
                        sidebar.get_by_label("Absendeort", exact=True).select_option(
                            label="Graz"
                        )
                        expect(result).to_have_attribute("data-count", "59")
                    else:
                        result = page.locator("#filter-status")
                        expect(result).to_contain_text("333 von")
                        sidebar.get_by_role(
                            "checkbox", name=re.compile("^Datierung auf den Tag genau")
                        ).press("Space")
                        expect(result).to_contain_text("328 von")

                    sidebar.get_by_role("button", name="Filter schließen").press(
                        "Escape"
                    )
                    expect(sidebar).to_be_hidden()
                    expect(toggle).to_be_focused()
                    expect(result).to_contain_text("59" if atlas else "328")
                    toggle.press("Enter")
                    expect(start).to_have_value("1913")
                    expect(end).to_have_value("1913")
                    start.fill("1920")
                    start.press("Tab")
                    expect(start).to_have_value("1920")
                    expect(end).to_have_value("1920")
                    end.fill("1927")
                    end.press("Tab")
                    expect(start).to_have_value("1920")
                    expect(end).to_have_value("1927")
                    sidebar.get_by_role("button", name="Filter zurücksetzen").click()
                    if atlas:
                        expect(result).to_have_attribute("data-count", "11576")
                    else:
                        expect(result).to_have_text("Alle 11.576 Briefe")
                    expect(start).to_have_value("1859")
                    expect(end).to_have_value("1927")
                    if width < 861:
                        count = sidebar.locator(".filter-sidebar__result")
                        expect(count).to_have_text("11.576 Briefe")
                        last = sidebar.locator(
                            "#reset" if atlas else "#classic-dataset-info > summary"
                        )
                        last.press("Tab")
                        expect(sidebar).to_be_hidden()
                    else:
                        sidebar.get_by_role("button", name="Filter schließen").click()
                        expect(toggle).to_be_focused()
                        expect(sidebar).to_be_hidden()

    def atlas_workspace(self) -> None:
        context = self.context()
        try:
            page = context.new_page()
            # The entry lists no examples since 2026-11-29; the bundled collection opens by its link.
            page.goto(self.base + "atlas.html?dataset=schoenbach&view=time")
            page.locator(".atlas-event").first.wait_for()
            assert page.locator("#view-time").get_attribute("aria-pressed") == "true"
            assert not page.locator("#view-space").is_visible()
            assert not page.locator("#view-spacetime").is_visible()
            expect(page.locator("#perspective-oblique")).to_be_hidden()
            expect(page.locator("#perspective-top")).to_be_hidden()
            entries = page.locator(".atlas-event")
            assert entries.count() == 5
            assert page.locator(".atlas-events__lane").count() == 2
            assert "03.01.1888" in entries.first.get_attribute("aria-label")
            assert "01.09.1911" in entries.last.get_attribute("aria-label")
            positions = entries.evaluate_all(
                "(marks) => marks.map(mark => Number.parseFloat(mark.style.getPropertyValue('--event-left')))"
            )
            assert positions == sorted(positions)
            assert 0 < positions[1] - positions[0] < positions[2] - positions[1]
            entries.last.press("Enter")
            origin = page.locator('#atlas-evidence a[href$="schoenbach005.html"]')
            assert origin.is_visible()
            page.keyboard.press("Escape")
            page.locator("#atlas-collection-actions summary").press("Enter")
            page.locator("#dataset").select_option("hsa")
            page.locator(".atlas-time__figure [data-year='1913']").wait_for()
            assert page.locator("#view-time").get_attribute("aria-pressed") == "true"
            assert not page.locator("#view-space").is_visible()
            assert page.locator("#view-spacetime").is_visible()

            page.goto(self.base + "atlas.html?camera=oblique")
            graz = page.locator('#map [data-geo="2778067"][data-year="1913"]')
            graz.wait_for()
            page.locator("#coverage").click()
            assert page.get_by_role("dialog").is_visible()
            assert page.locator("#quality-items button").count() == 3
            page.locator("#dismiss-quality").click()

            graz.press("Enter")
            preview = page.locator(".spacetime-preview")
            expect(preview).to_contain_text("Graz, 1913: 59 Briefe")
            # ADR-014: the main action follows the chosen year mark and names its count.
            main_action = page.locator("#open-evidence")
            expect(main_action).to_have_text("59 Briefe öffnen")
            main_action.click()
            evidence = page.locator("#atlas-evidence")
            evidence.get_by_role("searchbox").fill("Lacombe")
            evidence.locator('[data-record="o:hsa.letter.5744"]').click()
            expect(
                evidence.locator('[data-evidence-link="edition"]')
            ).to_have_attribute("href", "https://gams.uni-graz.at/o:hsa.letter.5744")
            page.goto(page.url + "&record=o:hsa.letter.5744")
            assert page.locator('#detail [data-evidence-link="edition"]').get_attribute(
                "href"
            ) == ("https://gams.uni-graz.at/o:hsa.letter.5744")
            page.locator("#perspective-top").click()
            expect(page.locator("#view-spacetime")).to_have_attribute(
                "aria-pressed", "true"
            )
            expect(page.locator("#perspective-top")).to_have_attribute(
                "aria-pressed", "true"
            )
            assert page.locator("#detail").is_visible()
            counts = page.locator("#atlas-map-counts")
            expect(counts).to_have_attribute("data-mappable", "10333")
            expect(page.locator("#summary-count")).to_have_attribute(
                "data-count", "11576"
            )
            page.locator("#back").click()
            page.locator("#search").fill("")
            assert page.locator("#record-list li").count() == 59

            page.locator("#toggle").click()
            page.locator("#other-filters summary").click()
            page.locator("#sender").select_option(label="Hugo Schuchardt")
            assert page.locator("#record-list li").count() == 48
            page.locator("#point-export-menu summary").click()
            with page.expect_download() as downloaded:
                page.locator("#point-json").click()
            contents = json.loads(downloaded.value.path().read_text(encoding="utf-8"))
            assert contents["atlasFilters"]["scope"] == "point"
            assert contents["atlasFilters"]["sender"]
            assert contents["letterCount"] == 48
            selection_count = page.locator("#summary-count").get_attribute("data-count")
            assert selection_count and int(selection_count) > 48
            page.locator("#view-time").click()
            expect(page.locator("#summary-count")).to_have_attribute(
                "data-count", selection_count
            )
            assert page.locator(".atlas-time__figure").is_visible()
            page.locator("#open-evidence").click()
            page.locator("#atlas-evidence input").fill("13.07.1913")
            page.locator('#atlas-evidence [data-record="o:hsa.letter.5744"]').click()
            assert page.locator(
                '#atlas-evidence a[href$="o:hsa.letter.5744"]'
            ).is_visible()
            page.keyboard.press("Escape")
            page.locator("#view-spacetime").click()
            page.locator("#perspective-top").click()
            assert page.locator("#point-title").inner_text() == "Graz, 1913"
            assert any(
                row["id"] == "o:hsa.letter.5744" and row["atlas"]["atlas_source"]
                for row in contents["letters"]
            ), "Atlas export omitted the filtered record's source"

            page.goto(self.base + "atlas.html?dataset=triangle&open=1")
            preview = page.locator(".spacetime-preview")
            expect(preview).to_contain_text("Königsberg, 1835: 2 Briefe")
            page.locator("#open-evidence").click()
            evidence = page.locator("#atlas-evidence")
            expect(evidence.locator("tbody tr")).to_have_count(2)
            evidence.get_by_role("button", name="Bessel → Humboldt").click()
            expect(evidence.locator('[data-evidence-field="number"]')).to_have_text(
                "37"
            )
            page.keyboard.press("Escape")
            evidence.get_by_role("button", name="Bessel → Gauß").click()
            expect(evidence.locator('[data-evidence-field="number"]')).to_have_text(
                "173"
            )
            page.keyboard.press("Escape")
            page.keyboard.press("Escape")

            page.locator("#cmif").set_input_files(
                [
                    str(DOCS / "data" / "schoenbach.xml"),
                    str(DOCS / "data" / "test-uncertainty.xml"),
                ]
            )
            page.wait_for_function(
                "document.querySelector('#dataset').value === 'imported'"
            )
            assert page.locator("#series input").count() == 2
            page.locator("#cmif").set_input_files(
                [
                    {
                        "name": "test-letter-records.xml",
                        "mimeType": "application/xml",
                        "buffer": (
                            DOCS / "data" / "test-letter-records.xml"
                        ).read_bytes(),
                    },
                    {
                        "name": "broken.xml",
                        "mimeType": "application/xml",
                        "buffer": b"<TEI>",
                    },
                ]
            )
            page.locator("#message").filter(has_text="broken.xml").wait_for()
            assert page.locator("#series input").count() == 3
        finally:
            context.close()

    def atlas_discovery(self) -> None:
        """Discover a registered corpus and use the documented person-query format."""
        context = self.context()
        try:
            page = context.new_page()
            page.set_viewport_size({"width": 360, "height": 740})
            # The Atlas entry searches correspSearch live (collection-search.js); the registered
            # catalogue stays reachable through the collection menu, addressed here by its URL.
            page.goto(
                self.base + "atlas.html?import=catalog&q=Hugo+Schuchardt"
                "&catalogSource=https%3A%2F%2Fgams.uni-graz.at%2Fcontext%3Ahsa%2FCMIF"
            )
            catalogue = page.locator("#atlas-import-catalog")
            expect(catalogue).to_be_visible()
            expect(
                catalogue.locator(
                    'input[value="https://gams.uni-graz.at/context:hsa/CMIF"]'
                )
            ).to_be_checked()
            expect(catalogue.locator("#atlas-catalog-scope")).to_be_visible()

            page.route("https://correspsearch.net/**", lambda route: route.abort())
            page.goto(self.base + "atlas.html?import=people")
            people = page.locator("#atlas-people")
            expect(people).to_be_visible()
            # This Goethe identifier is used in the official correspSearch API examples.
            people.get_by_label("Person oder Institution").fill("118540238")
            people.get_by_role(
                "combobox", name="Rolle der ersten Person"
            ).select_option("sent")
            people.get_by_label("Zweite Person (optional)").fill("11871483X")
            people.get_by_role(
                "combobox", name="Rolle der zweiten Person"
            ).select_option("received")
            people.get_by_label("Ab Jahr").fill("1793")
            people.get_by_label("Bis Jahr").fill("1794")
            people.get_by_role("button", name="Briefe laden").click()
            page.wait_for_url("**/atlas.html?source=*")
            address = parse_qs(urlparse(page.url).query)["source"][0]
            assert urlparse(address).hostname == "correspsearch.net"
            assert parse_qs(urlparse(address).query) == {
                "s": [
                    "https://d-nb.info/gnd/118540238::sent,https://d-nb.info/gnd/11871483X::received"
                ],
                "d": ["1793-01-01-1794-12-31"],
            }
        finally:
            context.close()

    def atlas_entry_import(self) -> None:
        """Open a file and an address from the entry of the Atlas."""
        fixture = DOCS / "data/schoenbach.xml"
        for width, height in ((1280, 800), (360, 740)):
            with self.context() as context:
                page = context.new_page()
                page.set_viewport_size({"width": width, "height": height})
                page.goto(self.base + "atlas.html#upload-home")
                with page.expect_file_chooser() as choosing:
                    page.get_by_role("button", name="Dateien auswählen").press("Enter")
                choosing.value.set_files(fixture)
                expect(page.locator("#summary-count")).to_have_attribute(
                    "data-count", "5"
                )

                page.goto(self.base + "atlas.html#upload-home")
                page.get_by_role("link", name="CMIF-Datei aus dem Netz laden").click()
                page.locator("#atlas-import-address").fill(
                    self.base + "data/schoenbach.xml"
                )
                page.get_by_role("button", name="Adresse laden").click()
                expect(page.locator("#summary-count")).to_have_attribute(
                    "data-count", "5"
                )

    def partial_api_imports(self) -> None:
        """Compare both remote imports and exports after page two fails."""
        fixture = DOCS / "data/test-correspsearch.json"
        header = json.loads(fixture.read_text(encoding="utf-8"))["teiHeader"]
        records = header["profileDesc"]["correspDesc"]
        source_urls = Counter(record.get("ref", "") for record in records)
        total_hits = int(
            header["fileDesc"]["notesStmt"]["note"].split(" of ")[1].split()[0]
        )
        assert total_hits > len(records) > 0

        with self.context() as context:
            page = context.new_page()
            pages: set[str] = set()

            def serve_page(route: Route) -> None:
                page_number = parse_qs(urlparse(route.request.url).query)["x"][0]
                pages.add(page_number)
                if page_number == "1":
                    route.fulfill(path=fixture, content_type="application/json")
                else:
                    route.fulfill(status=503, body="")

            page.route("https://correspsearch.net/api/**", serve_page)
            for atlas in (True, False):
                pages.clear()
                entry = "atlas.html" if atlas else "explore.html"
                query = (
                    {"source": CS_QUERY}
                    if atlas
                    else {"cs": CS_QUERY, "view": "letters"}
                )
                page.goto(self.base + entry + "?" + urlencode(query))
                if atlas:
                    expect(page.locator("#atlas-import-coverage")).to_be_visible()
                    expect(page.locator("#summary-count")).to_have_attribute(
                        "data-count", str(len(records))
                    )
                    page.locator("#coverage").click()
                    expect(page.locator("#quality-import-coverage")).to_contain_text(
                        "unvollständig"
                    )
                    page.keyboard.press("Escape")
                else:
                    _loaded(page)
                    expect(page.locator("#import-notice")).to_be_visible()
                    expect(page.locator("#import-notice")).to_contain_text(
                        "unvollständig"
                    )
                    expect(page.locator("#letters-drawer-count")).to_contain_text(
                        str(len(records))
                    )
                assert {"1", "2"} <= pages, (
                    f"Expected one successful and one failed page: {pages}"
                )
                export = json.loads(_download_export(page, "json", atlas=atlas))
                assert export["letterCount"] == len(records)
                assert (
                    Counter(letter.get("url") or "" for letter in export["letters"])
                    == source_urls
                )
                if atlas:
                    [source] = export["atlasImport"]
                    assert source["status"] == "partial"
                    assert (
                        source["loaded"] == len(records)
                        and source["total"] == total_hits
                    )
                    assert source["request"] == CS_QUERY
                    assert all(
                        row["atlas"]["atlas_source"] == CS_QUERY
                        for row in export["letters"]
                    )
                else:
                    assert export["dataset"]["incomplete"] is True
                    assert export["dataset"]["total_hits"] == total_hits
                    assert export["source"]["source"] == CS_QUERY

                # A reload follows the same public query, including the partial outcome.
                page.reload()
                expect(
                    page.locator(
                        "#atlas-import-coverage" if atlas else "#import-notice"
                    )
                ).to_be_visible()
                key = "source" if atlas else "cs"
                assert parse_qs(urlparse(page.url).query)[key] == [CS_QUERY]

    def atlas_import_history(self) -> None:
        """Restore independent public and local import snapshots across Back and Forward."""
        api_fixture = DOCS / "data/test-correspsearch.json"
        header = json.loads(api_fixture.read_text(encoding="utf-8"))["teiHeader"]
        api_records = header["profileDesc"]["correspDesc"]
        api_urls = Counter(record.get("ref", "") for record in api_records)
        local_fixture = DOCS / "data/schoenbach.xml"
        local_records = ElementTree.parse(local_fixture).findall(".//{*}correspDesc")
        local_urls = Counter(record.attrib["ref"] for record in local_records)

        with self.context() as context:
            page = context.new_page()

            def serve_page(route: Route) -> None:
                page_number = parse_qs(urlparse(route.request.url).query)["x"][0]
                if page_number == "1":
                    route.fulfill(path=api_fixture, content_type="application/json")
                else:
                    route.fulfill(status=503, body="")

            def expect_count(count: int) -> None:
                expect(page.locator("#summary-count")).to_have_attribute(
                    "data-count", str(count)
                )

            def expect_export(expected_urls: Counter[str]) -> list[dict]:
                export = json.loads(_download_export(page, "json", atlas=True))
                assert export["letterCount"] == sum(expected_urls.values())
                assert (
                    Counter(letter.get("url") or "" for letter in export["letters"])
                    == expected_urls
                )
                return export["atlasImport"]

            page.route("https://correspsearch.net/api/**", serve_page)
            page.goto(self.base + "atlas.html?" + urlencode({"source": CS_QUERY}))
            expect_count(len(api_records))

            page.locator("#atlas-collection-actions > summary").click()
            page.locator("#dataset").select_option("schoenbach")
            expect_count(len(local_records))
            page.locator("#cmif").set_input_files(local_fixture)
            expect_count(len(api_records) + len(local_records))
            private_url = page.url
            private_query = parse_qs(urlparse(private_url).query)
            assert private_query.get("dataset") == ["imported"]
            assert "source" not in private_query
            assert local_fixture.name not in private_url

            page.go_back()
            expect_count(len(local_records))
            page.go_back()
            expect_count(len(api_records))
            assert parse_qs(urlparse(page.url).query)["source"] == [CS_QUERY]
            [public] = expect_export(api_urls)
            assert public["request"] == CS_QUERY
            assert public["status"] == "partial"
            assert public["loaded"] == len(api_records)

            page.go_forward()
            expect_count(len(local_records))
            page.go_forward()
            expect_count(len(api_records) + len(local_records))
            assert page.url == private_url
            [public_again, local] = expect_export(api_urls + local_urls)
            assert public_again == public
            assert local["file"] == local_fixture.name
            assert local["status"] == "complete"
            assert local["loaded"] == local["total"] == len(local_records)

            page.go_back()
            page.go_back()
            expect_count(len(api_records))
            page.reload()
            expect_count(len(api_records))
            expect(page.locator("#atlas-import-coverage")).to_be_visible()
            assert expect_export(api_urls) == [public]

            page.go_forward()
            expect_count(len(local_records))
            page.go_forward()
            expect(page.locator("#message")).to_contain_text(
                "Öffnen Sie die CMIF-Datei erneut."
            )
            expect(page.locator("#summary-count")).to_have_text("")

    def filter_history_and_exports(self) -> None:
        """Keep a HSA URL's selected letters through navigation, Back, and export."""
        hsa = json.loads(
            (DOCS / "data" / "hsa-letters.json").read_text(encoding="utf-8")
        )
        year, graz, schuchardt = 1912, "2778067", "261931943"
        for atlas in (True, False):
            candidates = [
                row
                for row in hsa["letters"]
                if row.get("year") == year
                and not row.get("dateBound")
                and not row.get("dateImplausible")
                and str((row.get("place_sent") or {}).get("geonames_id")) == graz
                and schuchardt in _sender_ids(row, include_recipients=not atlas)
            ]
            by_language = {
                code: [
                    row
                    for row in candidates
                    if (row.get("language") or {}).get("code") == code
                ]
                for code in ("de", "es")
            }
            assert all(by_language.values()), (
                "The HSA no longer contains both tested languages"
            )
            expected = by_language["de"]
            expanded_count = len(expected) + len(by_language["es"])
            with self.context() as context:
                page = context.new_page()
                if atlas:
                    entry = "atlas.html"
                    filters = {
                        "dataset": "hsa",
                        "view": "time",
                        "from": year,
                        "to": year,
                        "place": graz,
                        "sender": schuchardt,
                        "series": "de",
                    }
                    next_view = "spacetime"
                else:
                    entry = "explore.html"
                    filters = {
                        "json": "data/hsa-letters.json",
                        "view": "letters",
                        "yearMin": year,
                        "yearMax": year,
                        "place": graz,
                        "person": schuchardt,
                        "langs": "de",
                    }
                    next_view = "timeline"
                page.goto(self.base + entry + "?" + urlencode(filters))
                if not atlas:
                    _loaded(page)

                initial_view = str(filters["view"])
                _expect_selection(page, len(expected), initial_view, atlas=atlas)
                if atlas:
                    page.locator(f"#view-{next_view}").click()
                    if page.locator("#sidebar").is_hidden():
                        page.locator("#toggle").click()
                    page.locator('#series input[value="es"]').check()
                else:
                    _open_view(page, next_view)
                    if page.locator("#explore-sidebar").is_hidden():
                        page.locator("#sidebar-toggle").click()
                    if not page.locator('input[name="language"]').first.is_visible():
                        page.locator("#rail-lang-btn").click()
                    spanish = page.locator('input[name="language"][value="es"]')
                    if not spanish.is_visible():
                        page.locator("#rail-lang details summary").click()
                    spanish.check()
                _expect_selection(page, expanded_count, next_view, atlas=atlas)
                language_key = "series" if atlas else "langs"
                assert set(
                    parse_qs(urlparse(page.url).query)[language_key][0].split(",")
                ) == {"de", "es"}

                # In the explorer the language is a step of its own beside the view
                steps = 1 if atlas else 2

                def travel(move: str) -> None:
                    for _ in range(steps):
                        page.evaluate(
                            "move => new Promise(done => { addEventListener('popstate', () => setTimeout(done, 50), { once: true }); history[move](); })",
                            move,
                        )

                travel("back")
                _expect_selection(page, len(expected), initial_view, atlas=atlas)
                assert parse_qs(urlparse(page.url).query)[language_key] == ["de"]
                travel("forward")
                _expect_selection(page, expanded_count, next_view, atlas=atlas)
                travel("back")
                _expect_selection(page, len(expected), initial_view, atlas=atlas)

                json_export = json.loads(_download_export(page, "json", atlas=atlas))
                csv_export = _download_export(page, "csv", atlas=atlas)
                assert csv_export.startswith(b"\xef\xbb\xbf")
                rows = list(csv.DictReader(StringIO(csv_export.decode("utf-8-sig"))))
                assert json_export["letterCount"] == len(expected)
                assert Counter(row["id"] for row in rows) == Counter(
                    row["id"] for row in expected
                )
                assert Counter(row["url"] for row in rows) == Counter(
                    row["url"] for row in expected
                )
                assert Counter(row["id"] for row in json_export["letters"]) == Counter(
                    row["id"] for row in expected
                )
                assert {row["language"] for row in rows} == {"de"}
                assert {row["id"]: row["sender_authority"] for row in rows} == {
                    row["id"]: (row.get("sender") or {}).get("authority") or ""
                    for row in expected
                }
                if atlas:
                    assert json_export["atlasFilters"]["sender"] == schuchardt
                    assert json_export["atlasFilters"]["series"] == ["de"]
                    assert all(
                        row["atlas_source"]
                        == "https://gams.uni-graz.at/context:hsa/CMIF"
                        for row in rows
                    )
                else:
                    assert json_export["filters"]["person"] == schuchardt
                    assert json_export["filters"]["languages"] == ["de"]
                    assert json_export["source"]["source"] == "data/hsa-letters.json"

    def atlas_pair_export(self) -> None:
        """Reconcile pair evidence with the letter export and replay local selections."""
        context = self.context()
        try:
            page = context.new_page()
            page.goto(self.base + "atlas.html?dataset=triangle&view=overlap")
            pairs = page.locator("select[aria-label=Bestandspaar]")
            expect(pairs).to_be_visible()

            def report() -> dict:
                with page.expect_download() as info:
                    page.locator(".overlap__export").press("Enter")
                return json.loads(info.value.path().read_bytes())

            letters = json.loads(_download_export(page, "json", atlas=True))["letters"]
            sources = {}
            for letter in letters:
                provenance = letter["atlas"]
                sources.setdefault(provenance["atlas_source"], {})[
                    provenance["atlas_uid"]
                ] = letter
            assert len(sources) == 3
            seen = set()
            for index in range(3):
                pairs.select_option(index=index)
                result = report()
                assert result["scope"] == "collection-pair"
                left, right = result["selection"]
                seen.add(frozenset([left["identity"], right["identity"]]))
                assert len(result["matches"]) == 1
                match = result["matches"][0]
                assert match["roleGroup"] == "both-parties"
                for side, group in zip(("left", "right"), (left, right)):
                    records = sources[group["identity"]]
                    assert sorted(group["records"]) == sorted(records)
                    for role in ("sender", "recipient"):
                        evidence = [
                            uid
                            for uid, row in records.items()
                            if "gnd:" + row[role]["id"] == match["key"]
                        ]
                        assert sorted(match[side][role + "s"]) == sorted(evidence)
            assert len(seen) == 3
            files = sorted((DOCS / "data" / "atlas").glob("*.xml"))
            page.locator("#cmif").set_input_files(files)
            page.wait_for_function(
                "document.querySelector('#dataset').value === 'imported'"
            )
            page.locator("#view-overlap").click()
            pairs.select_option("0-2")
            first = report()
            assert [group["fileHashes"] for group in first["selection"]] == [
                ["sha256:" + hashlib.sha256(files[i].read_bytes()).hexdigest()]
                for i in (0, 2)
            ]
            pairs.select_option("1-2")
            assert report()["selection"] != first["selection"]
            assert "overlapSource" not in page.url
            state = page.evaluate("history.state")
            assert set(state) == {"atlasImport", "atlasPair", "localRoute"}
            assert isinstance(state["atlasPair"], int)
            assert isinstance(state["localRoute"], int)
            assert parse_qs(urlparse(page.url).query) == {
                "dataset": ["imported"],
                "view": ["overlap"],
            }
            page.go_back()
            expect(pairs).to_have_value("0-2")
            assert report() == first
        finally:
            context.close()

    def atlas_metadata_views(self) -> None:
        """Compare letter pairs and source profiles and open the underlying records."""
        context = self.context()
        try:
            page = context.new_page()
            page.goto(self.base + "atlas.html?dataset=triangle&view=exchanges")
            workspace = page.locator("#atlas-exchanges")
            expect(
                page.get_by_role("heading", name="Briefwechsel", exact=True, level=1)
            ).to_be_visible()
            primary = page.locator("#atlas-exchange-primary")
            expect(primary.locator("option")).to_have_count(3)
            primary.select_option(index=1)
            workspace.locator("#atlas-exchange-compare").press("Enter")
            expect(workspace.locator(".atlas-exchanges__pair")).to_have_count(2)
            year = workspace.locator("#atlas-exchange-year")
            year.fill("1835")
            year.press("Enter")
            records = workspace.locator('.atlas-exchanges__records[data-year="1835"]')
            records.first.press("Enter")
            evidence = page.locator("#atlas-evidence")
            expect(evidence).to_be_visible()
            expect(evidence.locator("#evidence-heading")).to_contain_text("1835")
            assert evidence.locator("tbody tr").count() > 0
            page.keyboard.press("Escape")
            page.reload()
            expect(year).to_have_value("1835")
            expect(workspace.locator(".atlas-exchanges__pair")).to_have_count(2)
            workspace.get_by_role("button", name="Vergleich entfernen").press("Enter")
            expect(workspace.locator(".atlas-exchanges__pair")).to_have_count(1)
            expect(primary).to_be_focused()

            page.goto(self.base + "atlas.html?dataset=triangle&view=collections")
            contexts = page.locator("#atlas-contexts")
            expect(contexts.locator(".atlas-contexts__source")).to_have_count(3)
            shared = contexts.locator(".atlas-contexts__shared")
            expect(shared).to_contain_text("Humboldt")
            expect(shared).to_contain_text("Bessel")

            page.goto(self.base + "atlas.html?dataset=schoenbach&view=connections")
            expect(
                contexts.get_by_role("heading", name="Ortsverbindungen", exact=True)
            ).to_be_visible()
            connection = contexts.locator(".atlas-contexts__row").filter(
                has_text="Zdislavice"
            )
            expect(connection).to_contain_text("Graz")
            connection.get_by_role("button").first.press("Enter")
            evidence.locator("tbody button").first.press("Enter")
            expect(evidence.locator('a[href$="schoenbach005.html"]')).to_be_visible()

            page.goto(self.base + "atlas.html?dataset=hsa&view=connections")
            expect(
                contexts.get_by_role("heading", name="Erwähnungen", exact=True)
            ).to_be_visible()
            expect(
                contexts.get_by_role("button", name="Ortsverbindungen")
            ).to_have_count(0)
        finally:
            context.close()

    def atlas_schoenbach_comparison(self) -> None:
        """Compare both editions and reach the conflicting original record."""
        for width, height in ((1280, 800), (360, 740)):
            with self.context() as context:
                page = context.new_page()
                page.set_viewport_size({"width": width, "height": height})
                page.goto(
                    self.base
                    + "atlas.html?dataset=schoenbach-comparison&collectionYear=1900"
                )
                comparison = page.locator("#atlas-contexts")
                expect(comparison.get_by_role("heading", level=1)).to_have_text(
                    "Anton Emanuel Schönbach in zwei Editionen"
                )
                comparison.get_by_text("Normdaten", exact=True).click()
                for label, link in (
                    ("VIAF 7520092", "https://viaf.org/viaf/7520092"),
                    ("GND 116859989", "https://d-nb.info/gnd/116859989"),
                    (
                        "Zuordnung der Deutschen Nationalbibliothek",
                        "https://d-nb.info/gnd/116859989/about/lds",
                    ),
                ):
                    expect(
                        comparison.get_by_role("link", name=label)
                    ).to_have_attribute("href", link)
                comparison.get_by_text("Normdaten", exact=True).click()
                year = comparison.get_by_label("Vergleichsjahr")
                expect(year).to_have_value("1900")
                year.select_option("1905")
                expect(page.locator("#summary-count")).to_have_attribute(
                    "data-count", "26"
                )
                sources = comparison.locator(".atlas-contexts__edition")
                expect(sources.first.get_by_text("22 gesamt")).to_be_visible()
                sources.first.get_by_text("22 gesamt").press("Enter")
                expect(
                    sources.first.get_by_text("21 als Absender, 1 als Empfänger")
                ).to_be_visible()
                sources.first.get_by_text("22 gesamt").press("Enter")
                expect(sources.last.get_by_text("4 gesamt")).to_be_visible()
                sources.last.get_by_text("4 gesamt").click()
                expect(
                    sources.last.get_by_text("0 als Absender, 4 als Empfänger")
                ).to_be_visible()
                sources.last.get_by_text("4 gesamt").click()
                evidence = page.locator("#atlas-evidence")
                for index, sample_date, address in (
                    (0, "22.4.1905", "https://gams.uni-graz.at/o:hsa.letter.8317"),
                    (
                        1,
                        "20.10.1905",
                        "https://schoenbach.acdh.oeaw.ac.at/schoenbach003.html",
                    ),
                ):
                    sources.nth(index).get_by_role(
                        "button", name=re.compile(r"Briefe? für 1905")
                    ).click()
                    expect(evidence).to_be_visible()
                    evidence.get_by_role(
                        "row", name=re.compile(re.escape(sample_date))
                    ).get_by_role("button").click()
                    expect(
                        evidence.get_by_role("link", name="Brief in der Edition öffnen")
                    ).to_have_attribute("href", address)
                    evidence.get_by_role("button", name="Schließen", exact=True).click()
                    expect(
                        sources.nth(index).get_by_role(
                            "button", name=re.compile(r"Briefe? für 1905")
                        )
                    ).to_be_focused()

                year.select_option("1900")
                expect(
                    sources.first.get_by_role(
                        "button", name=re.compile(r"4 Briefe für 1900")
                    )
                ).to_be_visible()
                expect(
                    sources.last.locator(".atlas-contexts__zero-count")
                ).to_be_visible()
                expect(sources.last.get_by_role("button")).to_have_count(0)
                page.reload()
                expect(year).to_have_value("1900")
                comparison.get_by_role("button", name="Datierung prüfen").click()
                expect(comparison).to_contain_text("25.2.1919")
                expect(comparison).to_contain_text("25.2.1900")
                expect(
                    comparison.get_by_role(
                        "link", name="CMIF-Briefverzeichnis", exact=True
                    )
                ).to_have_attribute("href", "https://gams.uni-graz.at/context:hsa/CMIF")
                expect(
                    comparison.get_by_role(
                        "link", name="Editionsanmerkung und Poststempel"
                    )
                ).to_have_attribute(
                    "href", "https://gams.uni-graz.at/o:hsa.letter.8307/sdef:TEI/get"
                )
                comparison.get_by_role(
                    "button", name="Betroffenen Brief öffnen, Datierungswiderspruch"
                ).click()
                evidence.get_by_role(
                    "row", name=re.compile(re.escape("25.2.1919"))
                ).get_by_role("button").click()
                readings = evidence.locator('[data-evidence-field="date-readings"]')
                expect(readings).to_contain_text("25.2.1919")
                expect(readings).to_contain_text("25.2.1900")
                expect(
                    evidence.locator(".letter-evidence").get_by_text(
                        "25.2.1919", exact=False
                    )
                ).to_have_count(1)
                expect(
                    evidence.get_by_role("link", name="Brief in der Edition öffnen")
                ).to_have_attribute(
                    "href", "https://gams.uni-graz.at/o:hsa.letter.8307"
                )
                assert page.evaluate(
                    "document.documentElement.scrollWidth <= innerWidth"
                )
                page.goto(
                    self.base + "atlas.html?dataset=schoenbach-comparison&series="
                )
                expect(comparison).to_contain_text(
                    "Diese Auswahl enthält keine Briefe."
                )
                expect(sources).to_have_count(2)

    def atlas_schoenbach_date_choice(self) -> None:
        """Switch the analysis date in the real Atlas and read both downloads."""
        record_url = "https://gams.uni-graz.at/o:hsa.letter.8307"
        source_cmif = "https://gams.uni-graz.at/context:hsa/CMIF"
        source_note = record_url + "/sdef:TEI/get"
        for width, height in ((1280, 800), (360, 740)):
            with self.context() as context:
                page = context.new_page()
                page.set_viewport_size({"width": width, "height": height})
                page.goto(
                    self.base
                    + "atlas.html?dataset=schoenbach-comparison&collectionYear=1900"
                )
                original = page.get_by_role("radio", name="25.2.1919")
                alternative = page.get_by_role("radio", name="25.2.1900")
                sources = page.locator("#atlas-contexts .atlas-contexts__edition")
                hsa, schoenbach = sources.first, sources.last
                toggle = hsa.get_by_role("button", name="Datierung prüfen")
                expect(original).to_be_hidden()
                toggle.press("Enter")
                expect(toggle).to_have_attribute("aria-expanded", "true")
                expect(original).to_be_checked()
                expect(hsa).to_contain_text("22 gesamt")
                expect(
                    hsa.get_by_role("button", name=re.compile(r"4 Briefe für 1900"))
                ).to_be_visible()
                expect(schoenbach).to_contain_text("4 gesamt")

                original.focus()
                original.press("ArrowRight")
                expect(toggle).to_have_attribute("aria-expanded", "true")
                expect(alternative).to_be_checked()
                expect(alternative).to_be_focused()
                expect(hsa).to_contain_text("23 gesamt")
                expect(
                    hsa.get_by_role("button", name=re.compile(r"5 Briefe für 1900"))
                ).to_be_visible()
                expect(schoenbach).to_contain_text("4 gesamt")
                expect(page.locator("#summary-count")).to_have_attribute(
                    "data-count", "27"
                )
                expect(page).to_have_url(re.compile("dateReading=editorial-note"))

                hsa.get_by_role("button", name=re.compile(r"5 Briefe für 1900")).press(
                    "Enter"
                )
                dialog = page.locator("#atlas-evidence")
                dialog.get_by_role("row", name=re.compile(r"25\.2\.1900")).get_by_role(
                    "button"
                ).click()
                expect(
                    dialog.get_by_role("link", name="Brief in der Edition öffnen")
                ).to_have_attribute("href", record_url)
                expect(
                    dialog.locator(
                        '[data-evidence-field="date-readings"] > div'
                    ).filter(has_text="25.2.1900")
                ).to_contain_text("Für die Auswertung gewählt.")
                dialog.get_by_role("button", name="Schließen", exact=True).click()

                exported = json.loads(_download_export(page, "json", atlas=True))
                assert len(exported["letters"]) == 27
                assert exported["atlasFilters"]["dateReading"] == "editorial-note"
                conflict = next(
                    row for row in exported["letters"] if row["url"] == record_url
                )
                assert conflict["date"] == "1919-02-25"
                decision = conflict["atlas"]["dateDecision"]
                assert decision["choice"] == "editorial-note"
                assert decision["appliedDate"] == "1900-02-25"
                assert {
                    value["date"]: value["source"] for value in decision["readings"]
                } == {
                    "1919-02-25": source_cmif,
                    "1900-02-25": source_note,
                }

                csv_text = _download_export(page, "csv", atlas=True).decode("utf-8-sig")
                csv_rows = list(csv.DictReader(StringIO(csv_text)))
                assert len(csv_rows) == 27
                csv_conflict = next(row for row in csv_rows if row["url"] == record_url)
                assert csv_conflict["date"] == "1919-02-25"
                assert csv_conflict["atlas_date_cmif"] == "1919-02-25"
                assert csv_conflict["atlas_date_cmif_source"] == source_cmif
                assert csv_conflict["atlas_date_alternative"] == "1900-02-25"
                assert csv_conflict["atlas_date_alternative_source"] == source_note
                assert csv_conflict["atlas_date_applied"] == "1900-02-25"
                assert csv_conflict["atlas_date_decision"] == "editorial-note"

                page.reload()
                toggle.click()
                expect(alternative).to_be_checked()
                expect(hsa).to_contain_text("23 gesamt")
                original.check()
                expect(hsa).to_contain_text("22 gesamt")
                expect(
                    hsa.get_by_role("button", name=re.compile(r"4 Briefe für 1900"))
                ).to_be_visible()
                expect(page.locator("#summary-count")).to_have_attribute(
                    "data-count", "26"
                )

    def atlas_topic_coverage(self) -> None:
        """Check stable coverage denominators and the compact filter keyboard route."""
        context = self.context()
        try:
            page = context.new_page()
            page.set_viewport_size({"width": 360, "height": 740})
            topic_url = "https://gams.uni-graz.at/o:hsa.subjects#S.948"
            cases = [
                ("1908", "1913", "1.839", "902", "49", "5,4"),
                ("1914", "1919", "1.375", "701", "88", "12,6"),
            ]
            for first, last, total, annotated, matches, share in cases:
                page.goto(
                    self.base
                    + "atlas.html?"
                    + urlencode(
                        {
                            "dataset": "hsa",
                            "from": first,
                            "to": last,
                            "topic": topic_url,
                        }
                    )
                )
                counts = page.locator("#atlas-topic-counts")
                expect(counts).to_contain_text(
                    f"{total} Briefe, davon {annotated} mit Themenangabe"
                )
                expect(counts).to_contain_text(f"{matches} zum Thema ({share}")
                expect(page.locator(".atlas-time__topic").first).to_be_visible()

            page.locator("#topic").select_option(label="Rezension")
            expect(counts).to_contain_text("701 mit Themenangabe. 16 zum Thema")
            page.locator("#toggle").press("Enter")
            expect(page.locator("#from")).to_be_focused()
            page.locator("#from").press("Escape")
            expect(page.locator("#sidebar")).to_be_hidden()
            expect(page.locator("#toggle")).to_be_focused()

            page.locator("#atlas-collection-actions summary").press("Enter")
            page.locator("#dataset").select_option("schoenbach")
            expect(page.locator("#atlas-topic-profile")).to_be_hidden()
            expect(page.locator(".atlas-event")).to_have_count(5)
        finally:
            context.close()

    def atlas_spatial_comparison(self) -> None:
        """Follow two sending places from the shared selection to one edition record."""
        letters = json.loads(
            (DOCS / "data" / "hsa-letters.json").read_text(encoding="utf-8")
        )["letters"]
        places = {"Graz": "2778067", "Wien": "2761369"}
        years = (1907, 1913)
        counts = Counter(
            (letter["place_sent"].get("geonames_id"), letter["year"])
            for letter in letters
        )
        totals = {
            city: sum(counts[geo, year] for year in range(years[0], years[1] + 1))
            for city, geo in places.items()
        }

        context = self.context()
        try:
            page = context.new_page()
            page.emulate_media(reduced_motion="reduce")
            page.goto(
                self.base
                + f"atlas.html?dataset=hsa&camera=oblique&from={years[0]}&to={years[1]}"
            )
            spatial = page.locator("#view-spacetime")
            oblique = page.locator("#perspective-oblique")
            top = page.locator("#perspective-top")
            expect(spatial).to_have_attribute("aria-pressed", "true")
            expect(page.locator("#view-space")).to_be_hidden()
            expect(oblique).to_have_attribute("aria-pressed", "true")
            expect(top).to_have_attribute("aria-pressed", "false")

            primary = page.locator("#place")
            comparison = page.locator("#compare-place")
            page.locator("#toggle").click()
            primary_value = primary.select_option(label="Graz")[0]
            page.locator("#other-filters summary").click()
            # HSA also labels the distinct Wienfluss authority record as Wien.
            comparison_value = comparison.select_option(value=places["Wien"])[0]
            expect(comparison.locator("option:checked")).to_have_text("Wien")
            expect(comparison.locator('option[value="2761368"]')).to_have_text(
                "Wien (Wienfluss)"
            )
            expect(page.locator("#summary-count")).to_have_attribute(
                "data-count", str(sum(totals.values()))
            )
            for city, geo in places.items():
                expect(
                    page.locator("#atlas-comparison").get_by_text(
                        f"{city} {totals[city]}", exact=True
                    )
                ).to_be_visible()
                count = counts[geo, 1913]
                assert count > 0, f"The bundled HSA data no longer has {city} in 1913"
                mark = page.locator(f'#map [data-geo="{geo}"][data-year="1913"]')
                expect(mark).to_be_visible()
                expect(mark).to_have_attribute(
                    "aria-label", f"{city}, 1913, {count} Briefe"
                )

            graz = page.locator('#map [data-geo="2778067"][data-year="1913"]')
            graz.press("Enter")
            graz_count = counts[places["Graz"], 1913]
            expect(page.locator(".spacetime-preview")).to_contain_text(
                f"Graz, 1913: {graz_count} Briefe"
            )
            selection = page.locator("#summary-count")
            expect(selection).to_have_attribute("data-count", str(sum(totals.values())))
            page.locator("#export-menu summary").click()
            with page.expect_download() as downloaded:
                page.locator("#json").click()
            contents = json.loads(downloaded.value.path().read_text(encoding="utf-8"))
            assert contents["letterCount"] == sum(totals.values())
            assert contents["atlasFilters"]["scope"] == "selection"
            assert contents["atlasFilters"]["point"] is None
            page.locator("#export-menu summary").click()

            page.goto(page.url + "&record=o:hsa.letter.5744")
            page.locator("#toggle").click()
            page.locator("#other-filters summary").click()
            source = page.locator(
                '#detail a[href="https://gams.uni-graz.at/o:hsa.letter.5744"]'
            )
            expect(source).to_be_visible()

            target = graz.locator("rect.target")
            projected_position = """rect => {
                const svg = rect.ownerSVGElement;
                const matrix = svg.getCTM().inverse().multiply(rect.getCTM());
                const point = new DOMPoint(rect.x.baseVal.value, rect.y.baseVal.value);
                const {x, y} = point.matrixTransform(matrix);
                return [x, y];
            }"""
            initial = target.evaluate(projected_position)
            graz.press("ArrowRight")
            expect(graz).to_have_attribute("transform", re.compile(r"^translate"))
            expect(graz).to_be_focused()
            rotated = target.evaluate(projected_position)
            assert abs(rotated[0] - initial[0]) > 0.1

            for perspective in (top, oblique):
                perspective.press("Enter")
                expect(perspective).to_have_attribute("aria-pressed", "true")
                expect(spatial).to_have_attribute("aria-pressed", "true")
                expect(page.locator("#point-title")).to_have_text("Graz, 1913")
                expect(source).to_be_visible()
                expect(primary).to_have_value(primary_value)
                expect(comparison).to_have_value(comparison_value)
                expect(page.locator("#from")).to_have_value(str(years[0]))
                expect(page.locator("#to")).to_have_value(str(years[1]))
            restored = target.evaluate(projected_position)
            assert all(
                abs(a - b) < 0.1 for a, b in zip(rotated, restored, strict=True)
            ), (rotated, restored)
        finally:
            context.close()

    def atlas_map(self) -> None:
        letters = json.loads(
            (DOCS / "data" / "hsa-letters.json").read_text(encoding="utf-8")
        )["letters"]
        coordinates = json.loads(
            (DOCS / "data" / "geonames_coordinates.json").read_text(encoding="utf-8")
        )["coordinates"]
        # All mappable HSA records have an entry in the bundled coordinate table.
        mappable = sum(
            letter["place_sent"].get("geonames_id") in coordinates for letter in letters
        )
        graz_1913 = sum(
            letter["year"] == 1913
            and letter["place_sent"].get("geonames_id") == "2778067"
            for letter in letters
        )
        context = self.context()
        try:
            page = context.new_page()
            page.emulate_media(reduced_motion="reduce")
            tiles = "https://tiles.openfreemap.org/**"
            page.route(tiles, lambda route: route.abort())
            page.goto(self.base + "atlas.html?dataset=hsa&view=map")
            counts = page.locator("#atlas-map-counts")
            selection = page.locator("#summary-count")
            canvas = page.locator("#atlas-map canvas.maplibregl-canvas")
            expect(canvas).to_be_visible()
            expect(page.locator("#view-spacetime")).to_have_attribute(
                "aria-pressed", "true"
            )
            expect(page.locator("#perspective-top")).to_have_attribute(
                "aria-pressed", "true"
            )
            expect(page.locator("#view-space")).to_be_hidden()
            expect(page.locator("#map")).to_be_hidden()
            expect(selection).to_have_attribute("data-count", str(len(letters)))
            expect(counts).to_have_attribute("data-mappable", str(mappable))
            initial_visible = counts.get_attribute("data-visible")
            assert initial_visible and 0 < int(initial_visible) < mappable < len(
                letters
            )

            canvas.press("Equal")
            expect(counts).not_to_have_attribute("data-visible", initial_visible)
            expect(selection).to_have_attribute("data-count", str(len(letters)))
            expect(counts).to_have_attribute("data-mappable", str(mappable))
            offscreen = mappable - int(counts.get_attribute("data-visible"))
            assert offscreen > 0

            page.locator("#coverage").press("Enter")
            quality = page.locator("#quality-items")
            missing = f"{len(letters) - mappable:,}".replace(",", ".")
            outside = f"{offscreen:,}".replace(",", ".")
            expect(
                quality.get_by_role(
                    "button", name=f"Ohne kartierbaren Absendeort ({missing})"
                )
            ).to_be_visible()
            expect(
                quality.get_by_role(
                    "button",
                    name=f"Außerhalb des aktuellen Kartenausschnitts ({outside})",
                )
            ).to_be_visible()
            page.locator("#dismiss-quality").press("Enter")

            place = page.get_by_label("Absendeort", exact=True)
            graz_value = place.select_option(label="Graz")[0]
            for bound in ("from", "to"):
                year = page.locator(f"#{bound}")
                year.fill("1913")
                year.press("Tab")
            expect(selection).to_have_attribute("data-count", str(graz_1913))

            basemap = page.get_by_role("button", name="Detaillierte Grundkarte")
            expect(basemap).to_have_attribute("aria-pressed", "false")
            with page.expect_request(tiles):
                basemap.press("Enter")
            expect(basemap).to_have_attribute("aria-pressed", "false")
            expect(page.locator("#message")).to_contain_text(
                "Grundkarte ist gerade nicht verfügbar"
            )
            canvas.press("Minus")
            expect(canvas).to_be_visible()
            expect(place).to_have_value(graz_value)
            expect(page.locator("#from")).to_have_value("1913")
            expect(page.locator("#to")).to_have_value("1913")
            expect(selection).to_have_attribute("data-count", str(graz_1913))

            page.locator("#open-evidence").press("Enter")
            evidence = page.locator("#atlas-evidence")
            evidence.get_by_role("searchbox").fill("Lacombe")
            evidence.locator('[data-record="o:hsa.letter.5744"]').press("Enter")
            expect(evidence.locator('a[href$="o:hsa.letter.5744"]')).to_be_visible()
            expect(
                evidence.get_by_text("Koordinatenquelle", exact=True)
            ).to_be_visible()
        finally:
            context.close()

    def atlas_map_fallback(self) -> None:
        context = self.context()
        try:
            page = context.new_page()
            page.route(
                "**/vendor/maplibre-gl/maplibre-gl.js", lambda route: route.abort()
            )
            page.goto(self.base + "atlas.html?dataset=hsa&view=map&from=1913&to=1913")
            svg = page.locator("#map")
            graz = svg.locator('[data-geo="2778067"]')
            graz.wait_for(timeout=30_000)
            expect(page.locator("#atlas-map canvas")).to_have_count(0)
            graz.press("Enter")
            expect(page.locator("#point-title")).to_have_text("Graz, 1913")
            expect(
                page.locator('#record-list [data-record="o:hsa.letter.5744"]')
            ).to_be_visible()
        finally:
            context.close()

    def atlas_bullinger_months(self) -> None:
        query = urlencode({"c": BULLINGER_CMIF, "d": "1545-01-01-1545-12-31"})
        source = "https://correspsearch.net/api/v2.0/tei-json.xql?" + query
        context = self.context()
        try:
            page = context.new_page()
            page.goto(self.base + "atlas.html?" + urlencode({"source": source}))
            page.locator("#atlas-month-chart").wait_for(timeout=150_000)
            assert page.locator("#atlas-month-chart h1").inner_text() == "Briefe 1545"
            assert page.locator("#atlas-month-chart [data-month]").count() == 12
            assert page.locator("#view-time").get_attribute("aria-pressed") == "true"
            assert page.locator("#view-space").is_visible()
            assert not page.locator("#view-spacetime").is_visible()
            month = page.locator('#atlas-month-chart [aria-disabled="false"]').first
            key = month.get_attribute("data-month")
            page.locator("#atlas-month-chart [role='listbox']").press("Enter")
            assert month.get_attribute("aria-selected") == "true"
            selection = page.locator("#summary-count").inner_text()
            page.locator("#view-space").click()
            expect(page.locator("#perspective-oblique")).to_be_hidden()
            expect(page.locator("#perspective-top")).to_be_hidden()
            assert page.locator("#summary-count").inner_text() == selection
            page.locator("#view-time").click()
            assert (
                page.locator(f'[data-month="{key}"]').get_attribute("aria-selected")
                == "true"
            )
            page.locator("#open-evidence").click()
            assert page.locator("#atlas-evidence tbody tr").count() > 0
        finally:
            context.close()

    def retired_start_page(self) -> None:
        """The addresses of the start page lead into the explorer and keep what it understands."""
        letter = _hsa_letters()[5]["id"]
        ctx = self.context()
        page = ctx.new_page()
        for entry in (
            "index.html",
            "atlas.html",
            "start.html",
            "index.html?demo=true",
            "start.html?dataset=hsa#classic-preview",
        ):
            page.goto(self.base + entry)
            page.wait_for_url("**/explore.html?*view=overview*", timeout=15_000)
            _loaded(page)
            expect(page.locator("#overview-view")).to_be_visible()
            assert parse_qs(urlparse(page.url).query).keys() == {"json", "view"}, page.url
        for entry in ("index.html", "start.html"):
            page.goto(f"{self.base}{entry}?dataset=hsa&view=letters&letter={letter}")
            page.wait_for_url("**/explore.html?*view=letters*")
            _loaded(page)
            expect(page.locator("#letter-modal")).to_be_visible()
        page.goto(self.base + "atlas.html#upload-home")
        expect(page.locator("#upload-home")).to_be_visible()
        # The entry offers the collection search instead of example figures (design.md).
        expect(page.locator("#collection-search-query")).to_be_visible()
        expect(page.locator(".examples")).to_have_count(0)
        # Without the person index the search silently finds only HSA persons, so its absence fails.
        index = json.loads(
            (DOCS / "data/atlas/correspsearch-persons.json").read_text(encoding="utf-8")
        )
        gnd = {row[2] for row in index["persons"]}
        assert len(gnd) > 10000, f"person index holds only {len(gnd)} GND persons"
        assert {"118540238", "118510215", "104234644"} <= gnd, (
            "known correspondents missing in the person index"
        )
        ctx.close()

    def axe(self, script: str) -> None:
        ctx = self.context()
        page = ctx.new_page()
        violations: list[str] = []
        for url in [
            "about.html",
            *(f"explore.html?view={v}&{HSA}" for v in VIEWS),
        ]:
            page.goto(self.base + url)
            if "explore" in url:
                _loaded(page)
            page.wait_for_timeout(800)
            page.add_script_tag(content=script)
            found = page.evaluate(
                "async () => (await axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']}))"
                ".violations.map(v => v.id)"
            )
            violations += [f"{url}: {v}" for v in found]
        ctx.close()
        # The start view on a phone
        phone = self.browser.new_context(viewport={"width": 390, "height": 844})
        page = phone.new_page()
        page.goto(f"{self.base}explore.html?view=overview&{HSA}")
        _loaded(page)
        page.add_script_tag(content=script)
        found = page.evaluate(
            "async () => (await axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']}))"
            ".violations.map(v => v.id)"
        )
        overflow = page.evaluate(
            "() => document.documentElement.scrollWidth > document.documentElement.clientWidth"
        )
        page.screenshot(path=str(Path(tempfile.gettempdir()) / "ce-start-390.png"))
        phone.close()
        violations += [f"start view at 390px: {v}" for v in found]
        assert not overflow, "start view overflows at 390px"
        assert not violations, "; ".join(violations)


def _checks(
    smoke: Smoke, args: argparse.Namespace
) -> list[tuple[str, Callable[[], None]]]:
    checks = [
        ("test runner without failure", smoke.test_runner),
        ("Shared public frame at desktop and mobile widths", smoke.shared_public_frame),
        (
            "Shared filter sidebar applies and resets real HSA filters",
            smoke.shared_filter_sidebar,
        ),
        (
            "Atlas workspace: evidence, role filters, export and CMIF upload",
            smoke.atlas_workspace,
        ),
        (
            "Atlas space-time: Graz and Wien share the selection and keep the open letter",
            smoke.atlas_spatial_comparison,
        ),
        (
            "Atlas topic coverage, compact filters and corpus switching",
            smoke.atlas_topic_coverage,
        ),
        ("Atlas catalogue and authority-ID entry points", smoke.atlas_discovery),
        (
            "Atlas entry: CMIF import by file and address",
            smoke.atlas_entry_import,
        ),
        (
            "Partial API imports preserve records and provenance in both views",
            smoke.partial_api_imports,
        ),
        (
            "Atlas history restores public, bundled, and mixed local imports",
            smoke.atlas_import_history,
        ),
        (
            "Filter links, browser history, and exports agree in both views",
            smoke.filter_history_and_exports,
        ),
        ("Atlas pair export and local history", smoke.atlas_pair_export),
        ("Atlas exchange, collection and connection views", smoke.atlas_metadata_views),
        (
            "Schönbach: linked authorities, both editions and the documented date conflict",
            smoke.atlas_schoenbach_comparison,
        ),
        (
            "Schönbach: alternative date changes the counts and is exported with its sources",
            smoke.atlas_schoenbach_date_choice,
        ),
        ("Atlas map: coverage, camera, offline basemap and evidence", smoke.atlas_map),
        ("Atlas map: SVG fallback with keyboard evidence", smoke.atlas_map_fallback),
        ("places by years with the keyboard alone", smoke.place_years_keyboard),
        (
            "sent and received places agree in map, years and list, also after Back",
            smoke.place_roles,
        ),
        (
            "space-time address opens the places by years with letter evidence",
            smoke.place_years_evidence,
        ),
        (
            f"all views without errors, HSA under {args.load_limit} s",
            smoke.views_without_errors,
        ),
        (
            "Classic keeps a valid XML upload and names the malformed sibling",
            smoke.fixture_network,
        ),
        (
            "legacy links retain the calendar and chronicle",
            smoke.retired_links,
        ),
        (
            "link without its dataset opens the archive with a notice",
            smoke.missing_dataset_notice,
        ),
        (
            "own data by address, dropped files and file list, with the reason of a failure",
            smoke.import_dialog,
        ),
        ("Back undoes one filter and closes an opened letter", smoke.back_undoes_one_step),
        ("Back returns to the previous view", smoke.back_returns_to_previous_view),
        ("Network and topic variants have shareable links", smoke.shared_view_variants),
        (
            "A shared calendar day opens its evidence under the current filters",
            smoke.shared_calendar_day,
        ),
        (
            "Letter search and opened letter in the address, export of the searched letters",
            smoke.shared_letter_search,
        ),
        (
            "Back from a person returns to the letter search, closing a letter keeps the place",
            smoke.letter_search_returns,
        ),
        (
            "The letter search of an upload does not return over another file",
            smoke.letter_search_stays_with_its_file,
        ),
        ("shared HSA filter link shows the filtered letters", smoke.shared_filter_link),
        ("CSV export with BOM and authority columns", smoke.csv_export),
        (
            "workspace header: one stable keyboard switch for the persons list and network",
            smoke.workspace_header_keyboard,
        ),
        (
            "classic comparison restores modes and selections",
            smoke.classic_comparison_navigation,
        ),
        (
            "US-35 place basket by pointer and keyboard",
            lambda: smoke.basket_selection("places", "2778067", 2371),
        ),
        (
            "US-36 person basket by pointer and keyboard",
            lambda: smoke.basket_selection("persons", "71397982", 447),
        ),
        ("person star puts the person into the basket", smoke.basket_takes_person),
        (
            "basket keeps letters and person on reload, connections and CSV match the data",
            smoke.basket_reload_and_figures,
        ),
        (
            "persons, places, languages, years and map show the counts of the data",
            smoke.figures_match_data,
        ),
        (
            "a person opens as profile with mentions, both sides and Back",
            smoke.person_profile,
        ),
        (
            "the letter dialog steps through one exchange and opens it",
            smoke.letter_dialog_steps,
        ),
        (
            "a person only mentioned narrows every view and its counts open those letters",
            smoke.mentioned_person_across_views,
        ),
        (
            "span bin on the timeline, map hint opens the place list",
            smoke.span_bin_and_map_hint,
        ),
        (
            "a year bar opens its letters in the drawer, the timeline stays",
            smoke.drawer_keeps_the_view,
        ),
        (
            "timeline year and mark open the same real letter on desktop and mobile",
            smoke.timeline_letter_evidence,
        ),
        (
            "off-axis letters replace the selected year and retain language",
            smoke.off_axis_replaces_year,
        ),
        (
            "page structure: h1 first, described views, years of the time view, light map",
            smoke.page_structure,
        ),
        (
            "topics: a row per subject, Enter sets the subject, a correspondent adds the person",
            smoke.topics_figure,
        ),
        (
            "start view: a subject filters persons, map and drawer, a person row works by keyboard",
            smoke.dashboard_filters,
        ),
        (
            "start view: the time profile keeps scale and colours across sizes and a language toggle",
            smoke.dashboard_time_scale,
        ),
        (
            "release UI: wrapping language key, Escape",
            smoke.release_ui_regressions,
        ),
        (
            "Personenkreis fits, zooms and resets on desktop and phone",
            smoke.zoom_ego_network,
        ),
        ("network does not move under reduced motion", smoke.reduced_motion_network),
        (
            "E8: correspondence network, JSON with indices, chart tables",
            smoke.decision_e8_and_tables,
        ),
        (
            "addresses of the retired start page open the explorer with their parameters",
            smoke.retired_start_page,
        ),
    ]
    if args.online:
        checks.append(
            (
                "Bullinger 1545: live import and month selection",
                smoke.atlas_bullinger_months,
            )
        )
        checks.append(
            (
                "shared correspSearch link reloads the query",
                smoke.correspsearch_share_link,
            )
        )
    if args.axe:
        script = Path(args.axe).read_text(encoding="utf-8")
        checks.append(
            ("axe-core without violations", functools.partial(smoke.axe, script))
        )
    return checks


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--online",
        action="store_true",
        help="include checks against the live correspSearch API",
    )
    parser.add_argument(
        "--axe", help="path to axe.min.js; runs axe-core over the pages"
    )
    parser.add_argument(
        "--load-limit",
        type=float,
        default=5.0,
        help="seconds the HSA dataset may take to load",
    )
    parser.add_argument(
        "--channel", default="chrome", help="Playwright browser channel"
    )
    args = parser.parse_args()
    if args.axe and not Path(args.axe).is_file():
        parser.error(f"--axe: no file at {args.axe}")

    server, base = _serve()
    errors: list[tuple[str, str]] = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=args.channel, headless=True)
        smoke = Smoke(browser, base, args.load_limit)
        smoke.online = args.online
        checks = _checks(smoke, args)
        for name, check in checks:
            # Each check runs on its own, a failure is recorded and the next one still runs
            try:
                check()
                print(f"ok    {name}")
            except Exception as error:  # noqa: BLE001 — aggregate independent test failures
                errors.append(
                    (
                        name,
                        str(error).splitlines()[0]
                        if str(error)
                        else type(error).__name__,
                    )
                )
                print(f"FAIL  {name}: {errors[-1][1]}")
        browser.close()
    server.shutdown()
    print(f"\n{len(checks) - len(errors)} of {len(checks)} checks passed")
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
