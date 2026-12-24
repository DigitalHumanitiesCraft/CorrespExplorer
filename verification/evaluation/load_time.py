"""Measure how long a throttled first visit takes until the figure with all letters is on screen.

Both versions are measured by this script under the same conditions, which stand in CONDITIONS.
The folder is served with gzip, as GitHub Pages does. The end point is a JavaScript condition that
is checked in every animation frame, so it is the first frame in which the condition holds.

    python verification/evaluation/load_time.py <docs folder> <address below it> <condition> [--runs 5]
"""

from __future__ import annotations

import argparse
import gzip
import json
import threading
from functools import cache, partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright

CONDITIONS = {
    "browser": "Chromium of Playwright, headless",
    "window": [1280, 800],
    "bytes_per_second": 500_000,
    "latency_ms": 40,
    "cpu_slowdown": 4,
    "cache": "empty, new context per run",
    "transfer": "gzip level 6",
}
PACKED = {".html", ".js", ".mjs", ".css", ".json", ".xml", ".svg"}

WATCH = """(() => {
    const met = () => { try { return Boolean(CONDITION); } catch { return false; } };
    const step = () => {
        if (met()) { window.__ready = performance.now(); return; }
        requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
})()"""


@cache
def packed(path: Path) -> bytes:
    return gzip.compress(path.read_bytes(), 6)


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_GET(self) -> None:
        path = Path(self.translate_path(self.path))
        if path.is_dir():
            path /= "index.html"
        if not path.is_file():
            self.send_error(404)
            return
        body = packed(path) if path.suffix in PACKED else path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", self.guess_type(str(path)))
        if path.suffix in PACKED:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_: object) -> None:
        pass


def measure(browser, origin: str, address: str, condition: str) -> dict:
    width, height = CONDITIONS["window"]
    context = browser.new_context(
        viewport={"width": width, "height": height}, locale="de-AT"
    )
    # Only the application itself is measured, so requests to other sites are cut off
    context.route(lambda url: not url.startswith(origin), lambda route: route.abort())
    page = context.new_page()
    session = context.new_cdp_session(page)
    session.send("Network.enable")
    rate = CONDITIONS["bytes_per_second"]
    session.send(
        "Network.emulateNetworkConditions",
        {
            "offline": False,
            "latency": CONDITIONS["latency_ms"],
            "downloadThroughput": rate,
            "uploadThroughput": rate,
        },
    )
    session.send("Emulation.setCPUThrottlingRate", {"rate": CONDITIONS["cpu_slowdown"]})
    received = []
    session.on(
        "Network.loadingFinished",
        lambda event: received.append(event["encodedDataLength"]),
    )
    page.add_init_script(WATCH.replace("CONDITION", condition))
    page.goto(origin + address, wait_until="commit")
    page.wait_for_function("window.__ready", timeout=60_000)
    result = {
        "ms": round(page.evaluate("window.__ready")),
        "kilobytes": round(sum(received) / 1000),
        "requests": len(received),
    }
    context.close()
    return result


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("folder", type=Path)
    parser.add_argument("address")
    parser.add_argument("condition")
    parser.add_argument("--runs", type=int, default=5)
    args = parser.parse_args()
    handler = partial(Handler, directory=str(args.folder))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}/"
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            runs = [
                measure(browser, origin, args.address, args.condition)
                for _ in range(args.runs)
            ]
            browser.close()
        server.shutdown()
    print(
        json.dumps(
            {
                "conditions": CONDITIONS,
                "address": args.address,
                "ready_when": args.condition,
                "median_ms": median(run["ms"] for run in runs),
                "runs": runs,
            },
            ensure_ascii=False,
            indent=1,
        )
    )


if __name__ == "__main__":
    main()
