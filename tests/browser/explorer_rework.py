# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Check the HSA place route and browser history without external requests."""

import json
import re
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
        expect(page.locator("#letters-view")).to_be_visible()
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


def workspace(page: Page, base: str, output: Path, width: int) -> None:
    """Check public records, a local import and its isolation between tabs."""
    page.set_default_timeout(8000)
    raw = json.loads((DOCS / "data/hsa-letters.json").read_bytes())["letters"]
    years = Counter(r["year"] for r in raw if r.get("year"))
    page.goto(f"{base}explore.html?{HSA}&view=overview&yearMin=1913&yearMax=1913")
    _loaded(page)
    page.screenshot(path=output / f"overview-{width}.png")
    expect(page.locator("#letters-drawer-count")).to_contain_text(f"{years[1913]} von")
    assert parse_qs(urlparse(page.url).query)["yearMin"] == ["1913"]
    page.locator('.view-group-btn[data-group="persons"]').click()
    page.locator('#view-menu-persons [data-view="network"]').click()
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
    for group, view in (
        ("time", "timeline"),
        ("overview", None),
        ("persons", "network"),
    ):
        nav = page.locator(f'.view-group-btn[data-group="{group}"]')
        if view:
            nav.press("Enter")
            nav = page.locator(f'#view-menu-{group} [data-view="{view}"]')
        assert "person=" in nav.get_attribute("href")
        nav.press("Enter")
        expect(page.locator("#letters-drawer-count")).to_contain_text(f"{count} von")
    page.reload()
    _loaded(page)
    expect(target).to_contain_text(str(count))
    page.locator("#open-data").click()
    page.locator("#file-input").set_input_files(DOCS / "data/schoenbach.xml")
    page.locator("#config-skip-btn").click()
    page.wait_for_url(re.compile(r"explore\.html\?view=overview$"))
    _loaded(page)
    local = page.url
    assert "schoenbach" not in local
    expect(page.locator("#letters-drawer-count")).to_contain_text("5 Briefe")
    page.locator('.view-group-btn[data-group="persons"]').click()
    page.locator('#view-menu-persons [data-view="network"]').click()
    page.locator(".ego-row__name").first.click()
    assert set(parse_qs(urlparse(page.url).query)) <= {"view", "variant"}
    page.reload()
    _loaded(page)
    expect(page.locator("#network-view")).to_be_visible()
    browser = page.context.browser
    assert browser is not None
    other = browser.new_page()
    other.route("https://**", lambda route: route.abort())
    other.goto(local)
    _loaded(other)
    # Another tab holds no letters of the file and opens the archive
    expect(other.locator("#letters-drawer-count")).not_to_contain_text("5 Briefe")
    assert "json=" in other.url
    other.close()
    print(
        width,
        "public year and person",
        count,
        "local import stays in its tab",
    )


def three_exchanges(page: Page, base: str, width: int) -> None:
    """Testers could neither see nor reach the third exchange of a comparison."""
    page.goto(
        f"{base}explore.html?{HSA}&view=comparison&yearMin=1915&yearMax=1918"
        "&compareA=71397982&compareB=18030027&compareC=54151405"
    )
    _loaded(page)
    figure = page.locator(".exchange-years")
    sums = figure.locator(".exchange-years__period button")
    for index, text in enumerate(("149 Briefe", "12 Briefe", "0 Briefe")):
        expect(sums.nth(index)).to_contain_text(text)
    numbers = figure.locator(".exchange-years__count, .exchange-years__value")
    shown = [text for text in numbers.all_text_contents() if len(text) < 4]
    assert shown == ["9", "23", "67", "50", "9", "2", "1", "0", "0", "0", "0", "0"], (
        shown
    )
    # The two years beside the sums are the period of the page, a list never stays on another year
    figure.locator(".exchange-years__actions button").first.click()
    expect(page.locator("#letters-drawer-evidence")).to_be_visible()
    figure.locator("figcaption select").select_option("1916")
    expect(page.locator("#letters-drawer-evidence")).to_be_hidden()
    period = figure.locator("[data-period=to]")
    period.select_option("1916")
    expect(sums.first).to_contain_text("32 Briefe")
    expect(period).to_be_focused()
    assert "yearMax=1916" in page.url
    period.select_option("1918")
    expect(sums.first).to_contain_text("149 Briefe")
    page.locator("#comparison-view").hover(position={"x": 100, "y": 300})
    last = figure.locator(".exchange-years__actions button").last
    if width >= 500:
        page.mouse.wheel(0, 3000)
    else:
        last.scroll_into_view_if_needed()
    expect(last).to_be_in_viewport()
    print(width, "three exchanges reachable", flush=True)


def comparison_from_profile(page: Page, base: str) -> None:
    """Two testers read "0 Briefe" for Urquijo because the filter of the profile went along."""
    page.goto(f"{base}explore.html?{HSA}&view=persons&person=71397982")
    _loaded(page)
    page.locator('.view-group-btn[data-group="persons"]').click()
    page.get_by_role("button", name="Vergleichen").click()
    expect(page.locator("#comparison-input-a")).to_have_value("Spitzer, Leo")
    expect(page.locator("#comparison-input-b")).to_have_value("Lacombe, Georges")
    expect(page.locator("#comparison-exchanges")).to_be_visible()
    expect(page).not_to_have_url(re.compile(r"[?&]person="))
    page.fill("#comparison-input-b", "Urquijo Ybarra")
    page.locator("#comparison-dropdown-b [role=option]").first.click()
    page.locator("#comparison-metrics-details summary").click()
    expect(page.locator("#comparison-metrics-b")).to_contain_text("521")
    # The profile counts the journal under both names the source gives it
    expect(page.locator("#comparison-metrics-b")).to_contain_text(
        "Revue internationale des études basques (141)"
    )


def overview_without_column(page: Page, base: str) -> None:
    """The figure takes the years, the menu the rest, and nothing the column offered is lost."""
    page.goto(f"{base}explore.html?json=data/hsa-letters.json")
    expect(page.locator("#dash-letters-count")).to_have_text(
        "11.576 Briefe", timeout=30_000
    )
    expect(page.locator("#dash-holding")).to_have_text("Hugo Schuchardt Archiv")
    expect(page.locator("#explore-sidebar")).to_be_hidden()
    expect(page.locator("#letters-drawer-toggle")).to_be_hidden()

    # The two years are typed at the handles and exist once
    first = page.get_by_role("spinbutton", name="Von")
    last = page.get_by_role("spinbutton", name="Bis")
    expect(first).to_have_count(1)
    first.fill("1890")
    first.press("Tab")
    last.fill("1900")
    last.press("Tab")
    count = page.locator("#dash-letters-count")
    letters = json.loads((DOCS / "data/hsa-letters.json").read_text(encoding="utf-8"))[
        "letters"
    ]
    chosen = sum(1890 <= (letter["year"] or 0) <= 1900 for letter in letters)
    expect(count).to_have_text(f"{chosen:,} von 11.576 Briefen".replace(",", "."))
    handles = page.locator(".dash-handle")
    for field, handle in ((first, handles.first), (last, handles.last)):
        a, b = field.bounding_box(), handle.bounding_box()
        assert abs(a["x"] + a["width"] / 2 - b["x"] - b["width"] / 2) < 3, (a, b)

    # With a selection its letters open below the figures
    page.locator("#letters-drawer-toggle").click()
    expect(page.locator("#letters-drawer-list .letter-toggle").first).to_be_visible()
    page.keyboard.press("Escape")

    # The menu holds what no figure offers; the remaining languages open their list in it
    menu = page.locator("#explore-sidebar")
    page.locator("#sidebar-toggle").click()
    expect(menu.get_by_text("Datierung auf den Tag genau")).to_be_visible()
    # The key chooses one language alone, two together need the list
    expect(menu.locator("#classic-language-filter")).to_be_visible()
    menu.get_by_text("Bestand und Datenlage").click()
    expect(menu.get_by_role("link", name="CC BY")).to_be_visible()
    page.keyboard.press("Escape")
    page.locator("#dash-languages").get_by_role(
        "button", name=re.compile("^Übrige Sprachen")
    ).click()
    expect(menu.get_by_text("Ungarisch")).to_be_visible()
    page.keyboard.press("Escape")

    # The name of the holding opens where its letters come from, without the filters
    page.locator("#dash-holding-open").click()
    expect(menu.get_by_role("link", name="CC BY")).to_be_visible()
    expect(menu.get_by_text("Datierung auf den Tag genau")).to_be_hidden()
    page.keyboard.press("Escape")
    expect(page.locator("#dash-holding-open")).to_be_focused()

    # A handle let go at the end of a year ends the period there, and nothing moves meanwhile
    years = page.locator("#dash-years").bounding_box()
    before = page.locator("#dash-person-rows").bounding_box()["y"]
    band = years["width"] / (1927 - 1859 + 1)
    grip = handles.last.bounding_box()
    page.mouse.move(grip["x"] + grip["width"] / 2, years["y"] + 30)
    page.mouse.down()
    page.mouse.move(years["x"] + band * (1895 - 1859 + 1) + 2, years["y"] + 30, steps=5)
    page.mouse.up()
    expect(last).to_have_value("1895")
    assert abs(page.locator("#dash-person-rows").bounding_box()["y"] - before) < 1

    # The ten most frequent persons stand by name with their number from the data; the person on
    # every letter says so instead of a bar that would press the others flat
    page.locator("#reset-filters").click()
    rows = page.locator("#dash-person-rows .dash-profile")
    expect(rows).to_have_count(10)
    expect(rows.first).to_have_text("Schuchardt, Hugoin allen Briefen")
    counts: Counter[str] = Counter()
    for letter in letters:
        people = [
            letter["sender"],
            *(letter.get("recipients") or [letter["recipient"]]),
        ]
        counts.update({p["name"] for p in people if p and p.get("name")})
    leading = counts.most_common(10)
    assert rows.evaluate_all("all => all.slice(1).map(row => row.innerText)") == [
        f"{name}\n{count}" for name, count in leading[1:]
    ], leading
    # A language chosen in the key ranks them anew and colours every part; without it all are neutral
    fill = (
        "() => ['#dash-person-rows', '#dash-subjects'].map(list =>"
        " getComputedStyle(document.querySelector(`${list} .dash-fill`)).fill)"
    )
    neutral = page.evaluate(fill)
    french = page.locator('#dash-languages [data-key="fr"]')
    expect(french).to_have_text("Französisch 12\u00a0%")
    french.click()
    expect(rows.nth(2)).to_contain_text("Paris, Gaston")
    swatch = french.evaluate("e => getComputedStyle(e, '::before').backgroundColor")
    assert page.evaluate(fill) == [swatch, swatch] != neutral, neutral
    french.click()
    expect(rows.nth(1)).to_contain_text("Lacombe")
    assert page.evaluate(fill) == neutral
    rows.nth(1).focus()
    page.keyboard.press("Enter")
    expect(count).to_have_text("524 von 11.576 Briefen")
    expect(rows.nth(1)).to_have_attribute("aria-pressed", "true")
    expect(rows.nth(1)).to_be_focused()
    page.keyboard.press("Enter")
    expect(count).to_have_text("11.576 Briefe")
    first.fill("1890")
    first.press("Tab")

    # The map redraws when its share of the row changes while the dashboard keeps its size; it once
    # kept its old width beside an empty strip
    filled = (
        "() => { const map = document.querySelector('#dash-places-figure');"
        " return Math.abs(map.clientWidth - map.querySelector('canvas').clientWidth) < 1; }"
    )
    width = page.locator("#dash-places-figure").bounding_box()["width"]
    page.evaluate("document.querySelector('#dash-stack').style.flexBasis = '700px'")
    page.wait_for_function(filled)
    assert page.locator("#dash-places-figure").bounding_box()["width"] < width - 100
    page.evaluate("document.querySelector('#dash-stack').style.flexBasis = ''")
    page.wait_for_function(filled)

    # The sign beside the persons says what is counted and what the holding lacks
    page.locator("#dash-persons-info").focus()
    expect(page.locator("#dash-tip")).to_contain_text("nur die Briefe an Schuchardt")
    # On a phone the axis keeps its labels and the years are in the menu
    wide = page.viewport_size
    page.set_viewport_size({"width": 360, "height": 740})
    expect(page.locator("#dash-period input")).to_have_count(0)
    page.locator("#sidebar-toggle").click()
    expect(menu.get_by_role("spinbutton", name="Von")).to_have_value("1890")
    page.keyboard.press("Escape")
    page.set_viewport_size(wide)
    expect(page.locator("#dash-period input")).to_have_count(2)

    # Elsewhere the years are in the menu
    page.locator('.view-group-btn[data-group="letters"]').click()
    page.locator("#sidebar-toggle").click()
    expect(menu.get_by_role("spinbutton", name="Von")).to_have_value("1890")
    print("the overview needs no column", flush=True)


def honest_figures(page: Page, base: str) -> None:
    """Shares are true, a mention may be a footnote, and an open list hides no year."""
    page.goto(f"{base}explore.html?json=data/hsa-letters.json&view=overview")
    expect(page.locator('#dash-languages [data-key="de"]')).to_have_text(
        "Deutsch 68\u00a0%", timeout=30_000
    )
    page.goto(f"{base}explore.html?json=data/hsa-letters.json&view=persons")
    shares = page.locator(".language-key__shares:visible").first
    shares.wait_for(timeout=30_000)
    widths = shares.evaluate(
        "bar => Object.fromEntries([...bar.children].map(part => [part.dataset.key,"
        " part.getBoundingClientRect().width / bar.getBoundingClientRect().width]))"
    )
    # 7,896 of 11,576 letters are German; the bar once gave them a third of its width
    assert abs(widths["de"] - 7896 / 11576) < 0.01, widths
    page.goto(
        f"{base}explore.html?json=data/hsa-letters.json&view=persons&person=71397982"
    )
    # The limit of the count stands behind the sign beside it, in reach of the keyboard
    page.get_by_role("button", name="Was als Erwähnung zählt").press("Enter")
    expect(page.locator(".info-note:popover-open")).to_contain_text("Fußnote der Edition")
    page.keyboard.press("Escape")
    expect(page.locator(".info-note:popover-open")).to_have_count(0)
    page.locator('.pp-mark[aria-label^="1917: 67"]').focus()
    page.keyboard.press("Enter")
    expect(page.locator("#letters-drawer-evidence-title")).to_contain_text("1917")
    expect(page.locator(".pp-mark.is-chosen")).to_have_count(1)
    edge = page.locator("#letters-drawer").bounding_box()["y"]
    # The lowest column of the exchange, 1927, stays above the list
    low = page.locator('.pp-mark[data-mark^="out-"]').last.bounding_box()
    assert low["y"] + low["height"] <= edge, (low, edge)
    print("shares, footnotes and years are honest", flush=True)


def names_reach_persons(page: Page, base: str) -> None:
    """A name typed into the search for published letters leads to the person."""
    page.goto(f"{base}explore.html?{HSA}&view=overview")
    _loaded(page)
    page.locator("#open-data").click()
    page.fill("#collection-search-query", "Leo Spitzer")
    page.keyboard.press("Enter")
    page.wait_for_url("**/explore.html*person=71397982*", timeout=30_000)

    # On a slow connection Enter comes before the search module, which then answers it
    held = []
    page.route("**/collection-search.js", lambda route: held.append(route))
    page.goto(f"{base}explore.html?{HSA}&view=overview")
    _loaded(page)
    page.locator("#open-data").click()
    page.fill("#collection-search-query", "Leo Spitzer")
    page.keyboard.press("Enter")
    page.wait_for_timeout(500)
    expect(page.locator("#collection-search-query")).to_have_value("Leo Spitzer")
    assert len(held) == 1, held
    held[0].continue_()
    page.wait_for_url("**/explore.html*person=71397982*", timeout=30_000)
    page.unroute("**/collection-search.js")
    print("names reach persons", flush=True)


def review_december(page: Page, base: str) -> None:
    """Faults the browser review of 24 December 2026 found on the published page."""

    def view(query: str) -> None:
        page.goto(f"{base}explore.html?{HSA}&tour=0&{query}")
        _loaded(page)

    letters = json.loads((DOCS / "data/hsa-letters.json").read_bytes())["letters"]
    with_subject = sum(
        bool((item.get("mentions") or {}).get("subjects")) for item in letters
    )

    view("view=letters&search=Leo Spitzer")
    expect(page.locator("#letters-result")).to_contain_text("447 von 11.576 Briefen")
    expect(page).to_have_title("Briefe | Hugo Schuchardt Archiv | CorrespExplorer")

    view("view=comparison&compareA=71397982&compareB=999999")
    expect(page.locator("#view-notice")).to_contain_text("kommt in diesem Bestand")
    page.locator("#comparison-view input").first.fill("Meyer Lubke")
    expect(page.get_by_role("option", name="Meyer-Lübke").first).to_be_visible()

    for query, words in (
        ("view=letters&letter=nix", "Der Brief aus dem Link"),
        ("view=persons&person=999", "Die Person aus dem Link"),
        ("view=places&placeRole=received", "keine Empfangsorte"),
    ):
        view(query)
        expect(page.locator("#view-notice")).to_contain_text(words)
    view("view=persons&person=71397982")
    expect(page.locator("#view-notice")).to_be_hidden()
    view("view=letters&person=999")
    expect(page.locator("#view-notice")).to_be_visible()
    page.locator("#reset-filters").click()
    expect(page.locator("#view-notice")).to_be_hidden()

    view("view=topics&variant=treemap")
    shown = f"{with_subject:,}".replace(",", ".")
    expect(page.locator("#topics-map-note")).to_contain_text(f"in {shown} Briefen")

    # A phone held sideways, and a laptop at 200 percent
    size = page.viewport_size
    page.set_viewport_size({"width": 667, "height": 375})
    view("view=places")
    head, groups, title = page.evaluate("""() => [
        document.querySelector('.navbar').getBoundingClientRect().bottom,
        document.querySelector('.view-groups').getBoundingClientRect().bottom,
        document.querySelector('#places-view .view-header__title').getBoundingClientRect().top]""")
    assert groups <= head <= title, (head, groups, title)
    page.set_viewport_size(size)
    print("review of december", flush=True)


def topic_shares(page: Page, base: str) -> None:
    """The exact subject comes first, and letters without any topic stay out of the share."""
    page.goto(f"{base}explore.html?{HSA}&view=topics&tour=0")
    _loaded(page)
    raster = page.get_by_role("button", name="Raster", exact=True)
    if raster.is_visible():
        raster.click()
    page.fill("#topic-search", "Baskisch")
    first = page.locator("#topics-rows .tp-row").first
    expect(first).to_contain_text("Baskisch")
    expect(first).not_to_contain_text("Studien")
    first.click()
    marks = page.locator(".tp-mark[data-person]")
    for name, share in (
        ("Webster", "55 von 55, 100 %"),
        ("Lacombe", "96 von 261, 37 %"),
    ):
        expect(marks.filter(has_text=name)).to_contain_text(share)


def truthful_selection(page: Page, base: str) -> None:
    """A filter must not turn a part of the holding into a statement about the whole."""

    def view(query: str) -> None:
        page.goto(f"{base}explore.html?{HSA}&{query}")
        _loaded(page)

    count = page.locator("#letters-drawer-count")
    # The notes behind the signs of the figure included
    profile = page.locator("#person-profile-figure")
    select = page.locator("#letters-drawer-evidence-select")

    # 235 letters by Lacombe are held, none of them in German
    view("view=persons&person=34446283&langs=de")
    expect(page.locator("#person-profile-table")).to_be_attached()
    assert "heißt nicht, dass es keine gab" not in profile.text_content()
    # The pause is the one of the exchange, whatever subject is chosen beside it
    view(
        "view=persons&person=18030027&subject=http%3A%2F%2Flexvo.org%2Fid%2Fiso639-3%2Feus"
    )
    page.get_by_role("button", name="Längste Pause: 1 Jahr und 7 Monate").press("Enter")
    expect(page.locator(".info-note:popover-open")).to_contain_text(
        "9.11.1917 bis 30.6.1919"
    )
    # A letter opened from the note returns the focus to the sign
    page.locator(".info-note:popover-open button").first.press("Enter")
    expect(page.locator("#letter-modal")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator(".pp-pause")).to_be_focused()
    # A letter dated to a year has no day
    view("view=persons&person=29660379")
    expect(profile).to_contain_text("mindestens 14 Jahre und 6 Monate: 8.6.1885 bis 1900")

    # The selection holds the letters the list showed, and the keyboard stays in the view
    view("view=persons&person=18030027")
    page.get_by_role("button", name="In 313 anderen Briefen erwähnt").press("Enter")
    page.locator("#export-btn").click()
    with page.expect_download() as download:
        page.locator('.export-option[data-format="json"]').click()
    exported = Path(download.value.path()).read_text(encoding="utf-8")
    assert (
        '"person": "18030027"' not in exported and '"person":"18030027"' not in exported
    )
    assert "Nennt Urquijo" in exported
    select.press("Enter")
    expect(count).to_have_text("313 von 11.576 Briefen")
    assert page.evaluate("document.activeElement !== document.body")
    view("view=letters&person=18030027")
    page.locator("#letter-search").fill("azkue")
    page.locator("#letters-mentioned button", has_text="110 Briefe").click()
    expect(count).to_have_text("110 von 11.576 Briefen")
    page.locator("#letter-search").fill("spitzer")
    expect(page.locator("#letters-list")).to_contain_text("keinem Brief dieser Auswahl")

    # Mentions: the profile names who mentions the person and whom the person mentions, each count
    # opens that many letters, the list puts the most mentioned person first
    view("view=mentions-flow&person=18030027")
    writers = page.locator(".pp-mentions__list").filter(
        has=page.get_by_role("heading", name="Urquijo Ybarra wird erwähnt von")
    )
    expect(writers.locator("li")).to_have_count(5)
    expect(writers.locator("li").first).to_contain_text("127 Briefe, 1907–1926")
    writers.get_by_role("button", name="29 weitere zeigen").press("Enter")
    expect(writers.locator("li")).to_have_count(34)
    writers.get_by_role("button", name="127 Briefe").press("Enter")
    expect(page.locator("#letters-drawer")).to_contain_text("127 Briefe")
    page.keyboard.press("Escape")
    writers.get_by_role("button", name="Lacombe, Georges").press("Enter")
    expect(page.locator("#persons-view")).to_contain_text("Lacombe wird erwähnt von")
    view("view=mentions-flow&yearMin=1859&yearMax=1859")
    expect(page.locator(".person-card")).to_have_count(2)
    expect(page.locator("#persons-list")).not_to_contain_text("erwähnt")
    view("view=mentions-flow&mention=18030027")
    expect(page.locator("#persons-view")).to_contain_text("Urquijo Ybarra wird erwähnt von")
    page.locator("#sidebar-toggle").click()
    page.locator("#classic-filter-reset").click()
    view("view=mentions-flow")
    expect(page.locator("#person-sort")).to_have_value("mentions-desc")
    expect(page.locator(".person-card").first).to_contain_text(
        "Meyer-Lübke, Wilhelm"
    )
    expect(page.locator(".person-card").first).to_contain_text(
        "in 389 anderen Briefen erwähnt"
    )
    expect(page.locator(".person-count").first).to_have_text("389")

    # The centre of all exchanges is no third exchange
    view("view=comparison&compareA=71397982&compareB=18030027&compareC=261931943")
    expect(page.locator("#comparison-view .view-header__title")).to_have_text(
        "Zwei Briefwechsel im Vergleich"
    )
    print("statements hold under a filter", flush=True)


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
                    three_exchanges(page, base, width)
                if width == 1366:
                    truthful_selection(page, base)
                    topic_shares(page, base)
                    comparison_from_profile(page, base)
                    overview_without_column(page, base)
                    honest_figures(page, base)
                    names_reach_persons(page, base)
                    review_december(page, base)
                page.close()
            browser.close()
            assert not errors, errors
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
