"""Open every packed edition copy in a browser and compare its letters with the counted number.

With the output of count_cmif_directory.py it also compares how many letters have
a year on the axis and how many places of dispatch and of receipt stand on the map.
Needs a running server for docs/.
Usage: python verification/app/check_edition_copies.py <address of docs/> [counts.json]
"""

import asyncio
import json
import sys
import time
from pathlib import Path

from playwright.async_api import async_playwright

INDEX = Path(__file__).resolve().parents[2] / "docs" / "app" / "data" / "editions" / "index.json"
PAGES = 5
OPEN = """async source => {
    const { openCopy } = await import('/app/js/copies.js');
    const { axisYear } = await import('/js/utils.js');
    const start = performance.now();
    try {
        const data = await openCopy(source);
        return { letters: data.letters.length, dated: data.letters.filter(letter => axisYear(letter) !== null).length,
            mapped: data.letters.filter(letter => Number.isFinite(letter.place_sent?.lat)).length,
            received: data.letters.filter(letter => letter.places_received?.some(p => Number.isFinite(p.lat))).length, skipped: data.meta.skippedRecords || 0,
            merged: data.meta.mergedRecords || 0, ms: performance.now() - start };
    } catch (error) { return { error: error.message.slice(0, 160) }; }
}"""


async def work(browser, address: str, queue: list[dict], results: list[tuple]) -> None:
    page = await browser.new_page()
    await page.goto(address + "/app/index.html")
    while queue:
        copy = queue.pop(0)
        results.append((copy, await page.evaluate(OPEN, copy["source"])))


async def main() -> None:
    address = sys.argv[1].rstrip("/")
    queue = sorted(json.loads(INDEX.read_text(encoding="utf-8"))["copies"], key=lambda c: -c["letters"])
    total = len(queue)
    results: list[tuple] = []
    start = time.time()
    async with async_playwright() as play:
        browser = await play.chromium.launch()
        await asyncio.gather(*(work(browser, address, queue, results) for _ in range(PAGES)))
        await browser.close()
    failed = [(c, r) for c, r in results if "error" in r]
    counted = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8")) if len(sys.argv) > 2 else []
    mapped = {c["source"]: (c["letters_with_coordinates"], c["letters_with_mapped_receipt"]) for c in counted}
    off_map = [
        (c, r)
        for c, r in results
        if "error" not in r
        and mapped.get(c["source"], (r["mapped"], r["received"])) != (r["mapped"], r["received"])
    ]
    print(
        sum(r.get("mapped", 0) for _, r in results),
        "letters on the map,",
        sum(r.get("received", 0) for _, r in results),
        "with a place of receipt,",
        len(off_map),
        "copies differ",
    )
    dated = {
        c["source"]: c["letters"] - c["letters_without_year"] - c["letters_in_far_years"] for c in counted
    }
    off_years = [
        (c, r) for c, r in results if "error" not in r and dated.get(c["source"], r["dated"]) != r["dated"]
    ]
    print(sum(r.get("dated", 0) for _, r in results), "letters with a year,", len(off_years), "copies differ")
    other = [(c, r) for c, r in results if "error" not in r and r["letters"] != c["letters"]]
    print(
        total,
        "copies,",
        len(failed),
        "failed,",
        len(other),
        "with another number",
        round(time.time() - start),
        "s",
    )
    for copy, result in failed + other + off_map + off_years:
        print(
            copy["file"],
            copy["title"][:60],
            copy["letters"],
            mapped.get(copy["source"]),
            dated.get(copy["source"]),
            result,
        )
    slow = sorted((r["ms"], c["title"][:50]) for c, r in results if "ms" in r)[-5:]
    print("slowest while", PAGES, "run at once", slow)
    sys.exit(bool(failed or other or off_map or off_years))


asyncio.run(main())
