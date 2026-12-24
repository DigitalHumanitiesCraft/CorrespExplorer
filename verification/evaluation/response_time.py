"""Measure how long one click takes until its result is on screen, with the processor slowed.

    python verification/evaluation/response_time.py <address> <ready> <script> <condition> [--runs 5]

`ready` tells when the page can be used, `script` performs the action, `condition` holds once the
result is in the page. The time ends with the frame after the first one in which it holds.
"""

from __future__ import annotations

import argparse
import json
from statistics import median

from load_time import CONDITIONS
from playwright.sync_api import sync_playwright

ACT = """async () => {
    const met = () => { try { return Boolean(CONDITION); } catch { return false; } };
    if (met()) throw new Error('The condition holds before the action');
    const start = performance.now();
    SCRIPT;
    while (!met()) await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return performance.now() - start;
}"""


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    for name in ("address", "ready", "script", "condition"):
        parser.add_argument(name)
    parser.add_argument("--runs", type=int, default=5)
    args = parser.parse_args()
    width, height = CONDITIONS["window"]
    times = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        for _ in range(args.runs):
            context = browser.new_context(
                viewport={"width": width, "height": height}, locale="de-AT"
            )
            page = context.new_page()
            page.goto(args.address)
            page.wait_for_function(args.ready, timeout=30_000)
            page.wait_for_timeout(1000)
            context.new_cdp_session(page).send(
                "Emulation.setCPUThrottlingRate", {"rate": CONDITIONS["cpu_slowdown"]}
            )
            act = ACT.replace("CONDITION", args.condition)
            times.append(round(page.evaluate(act.replace("SCRIPT", args.script))))
            context.close()
        browser.close()
    result = {
        "address": args.address.split("/", 3)[-1],
        "cpu_slowdown": CONDITIONS["cpu_slowdown"],
        "script": args.script,
        "condition": args.condition,
        "median_ms": median(times),
        "runs_ms": times,
    }
    print(json.dumps(result, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
