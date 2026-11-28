# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright"]
# ///
"""Check a real CMIF file under Unicode filenames through the local manifest and browser loader."""

import argparse
import shutil
import tempfile
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright
from serve_local_corpus import DOCS, Handler


def check(channel: str) -> None:
    source = DOCS / "data" / "test-uncertainty.xml"
    names = ["001.xml", "Brief 2.xml", "März #1.xml"]
    with tempfile.TemporaryDirectory() as folder:
        for name in names:
            shutil.copyfile(source, Path(folder) / name)

        class CorpusHandler(Handler):
            corpus = Path(folder).resolve()

        with ThreadingHTTPServer(
            ("127.0.0.1", 0), partial(CorpusHandler, directory=str(DOCS))
        ) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                with sync_playwright() as playwright:
                    browser = playwright.chromium.launch(channel=channel)
                    try:
                        page = browser.new_page()
                        page.goto(f"http://127.0.0.1:{server.server_port}/favicon.svg")
                        loaded = page.evaluate("""async () => {
                            const {fetchListedFiles} = await import('/js/corpus-list.js');
                            return fetchListedFiles('/data/local/files.json');
                        }""")
                        assert loaded["names"] == names, loaded["names"]
                        assert loaded["texts"] == [
                            source.read_bytes().decode("utf-8")
                        ] * len(names)
                    finally:
                        browser.close()
            finally:
                server.shutdown()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel", default="chrome")
    check(parser.parse_args().channel)
    print("All manifest entries returned the original CMIF.")
