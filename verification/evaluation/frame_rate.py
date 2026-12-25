"""Measure the frames per second while the enlarged persons are scrolled and years are dragged, unthrottled.

python verification/evaluation/frame_rate.py <address> <ready>
"""

from __future__ import annotations

import argparse
import json

from load_time import CONDITIONS
from playwright.sync_api import Page, sync_playwright

WATCH = """() => {
    window.__frames = [];
    const step = now => { window.__frames.push(now); window.__watch = requestAnimationFrame(step); };
    window.__watch = requestAnimationFrame(step);
}"""
RESULT = """() => {
    cancelAnimationFrame(window.__watch);
    const gaps = window.__frames.slice(1).map((t, i) => t - window.__frames[i]).sort((a, b) => a - b);
    const time = gaps.reduce((a, b) => a + b, 0);
    return { fps: Math.round(gaps.length / time * 1000), slowest_frame_ms: Math.round(gaps.at(-1)) };
}"""


def scroll(page: Page) -> None:
    page.click('[data-grow="persons"]')
    page.wait_for_timeout(500)
    page.mouse.move(600, 600)
    for _ in range(120):
        page.mouse.wheel(0, 240)
        page.wait_for_timeout(16)


def drag(page: Page) -> None:
    box = page.locator(".grip").first.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    for i in range(120):
        page.mouse.move(x + i * 3, y)
        page.wait_for_timeout(16)
    page.mouse.up()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("address")
    parser.add_argument("ready")
    args = parser.parse_args()
    width, height = CONDITIONS["window"]
    result = {}
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        for action in (scroll, drag):
            page = browser.new_page(viewport={"width": width, "height": height})
            page.goto(args.address)
            page.wait_for_function(args.ready)
            page.wait_for_timeout(500)
            page.evaluate(WATCH)
            action(page)
            result[action.__name__] = page.evaluate(RESULT)
        browser.close()
    print(json.dumps(result, indent=1))


if __name__ == "__main__":
    main()
