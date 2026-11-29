# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Profile the warm HSA space-time camera in Headless Chrome.

Serve docs/ and profile the working tree or a baseline selected with --ref. The browser instruments its local copy
of the renderer. JSON includes each run and elapsed JS time, excluding paint and input.
"""

import argparse
import json
import subprocess
from pathlib import Path
from statistics import median
from urllib.parse import urlsplit

from playwright.sync_api import Page, Route, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
RENDERER = "js/spacetime-renderer.js"
MODULES = (RENDERER, "js/atlas.js", "js/views/spacetime-view.js")
DRAWS = ("drawAtlasMotion", "drawSpacetimeScene", "drawSpacetimeProfile")
COUNTS = ("prepareAtlasMotion", "segmentsForRows", "makeSvg")


def _instrument(source: str) -> str:
    wrappers = []
    for name in DRAWS:
        marker = f"export function {name}("
        if source.count(marker) != 1:
            raise ValueError(f"Cannot instrument {marker}")
        source = source.replace(marker, f"function {name}Impl(")
        wrappers.append(f"""
export function {name}(...args) {{
    const start = performance.now();
    try {{ return {name}Impl(...args); }}
    finally {{ bench.draw('{name}', performance.now() - start); }}
}}
""")
    for name in COUNTS:
        marker = f"function {name}("
        start = source.index("{\n", source.index(marker)) + 2
        source = source[:start] + f"    bench.count('{name}');\n" + source[start:]
    return (
        source
        + "\n".join(wrappers)
        + """
const bench = window.motionBench = {
    durations: {}, counts: {},
    draw(name, ms) { (this.durations[name] ||= []).push(ms); },
    count(name, n = 1) { this.counts[name] = (this.counts[name] || 0) + n; },
    clear() { this.durations = {}; this.counts = {}; }
};
"""
    )


def _task(page: Page, selector: str, gesture: str) -> dict:
    view = page.locator(selector)
    box = view.bounding_box()
    assert box and box["width"] > 0
    x = box["x"] + box["width"] * 0.49
    y = box["y"] + box["height"] * 0.43
    page.mouse.move(x, y)
    page.wait_for_timeout(160)
    page.evaluate("motionBench.clear()")
    if gesture == "rotate":
        page.mouse.down()
        page.mouse.move(x + 128, y + 32, steps=24)
        page.mouse.up()
    else:
        view.evaluate("""async (svg) => {
            const box = svg.getBoundingClientRect();
            for (let frame = 0; frame < 8; frame++) {
                await new Promise(resolve => requestAnimationFrame(resolve));
                for (let event = 0; event < 4; event++) {
                    svg.dispatchEvent(new WheelEvent('wheel', {
                        deltaY: frame % 2 ? 20 : -20, cancelable: true, bubbles: true,
                        clientX: box.left + box.width * .49, clientY: box.top + box.height * .43
                    }));
                }
            }
        }""")
    page.wait_for_timeout(300)
    data = page.evaluate(
        "({ durations: motionBench.durations, counts: motionBench.counts })"
    )
    return {
        "draws": {
            name: {
                "count": len(samples),
                "total_ms": round(sum(samples), 2),
                "median_ms": round(median(samples), 2),
            }
            for name, samples in data["durations"].items()
        },
        "work": data["counts"],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", nargs="?", default="http://127.0.0.1:60958")
    parser.add_argument("--runs", type=int, default=5)
    parser.add_argument("--ref", help="Git revision to use for the camera modules")
    args = parser.parse_args()
    if args.runs < 1:
        parser.error("--runs must be positive")
    modules = {}
    for path in MODULES:
        modules[path] = (
            subprocess.check_output(
                ["git", "show", f"{args.ref}:docs/{path}"],
                cwd=ROOT,
                encoding="utf-8",
            )
            if args.ref
            else (ROOT / "docs" / path).read_text(encoding="utf-8")
        )
    modules[RENDERER] = _instrument(modules[RENDERER])

    def serve_module(route: Route) -> None:
        path = urlsplit(route.request.url).path
        key = next(key for key in modules if path.endswith("/" + key))
        route.fulfill(content_type="text/javascript", body=modules[key])

    result = {}
    with (
        sync_playwright() as runner,
        runner.chromium.launch(channel="chrome") as browser,
    ):
        for app, path, selector, ready in (
            ("atlas", "atlas.html?dataset=hsa&view=spacetime", "#map", "#map .mark"),
            (
                "classic",
                "explore.html?json=data/hsa-letters.json&view=spacetime",
                "#spacetime-figure",
                "#spacetime-canvas",
            ),
        ):
            for gesture in ("rotate", "zoom"):
                samples = []
                with browser.new_context(
                    viewport={"width": 1280, "height": 900}
                ) as context:
                    for module in modules:
                        context.route("**/" + module, serve_module)
                    for _ in range(args.runs):
                        page = context.new_page()
                        with page.expect_response("**/countries-110m.geo.json"):
                            page.goto(args.base.rstrip("/") + "/" + path)
                        page.locator(ready).first.wait_for()
                        page.wait_for_timeout(250)
                        sample = _task(page, selector, gesture)
                        if not sample["draws"]:
                            raise RuntimeError(f"No renderer calls for {app}.{gesture}")
                        samples.append(sample)
                        page.close()
                result[f"{app}.{gesture}"] = samples
        print(json.dumps({"chrome": browser.version, "scenarios": result}, indent=2))


if __name__ == "__main__":
    main()
