"""Serve the proposed start page beside the current one.

    python research-artefacts/entry-person-first/serve.py [port]

http://127.0.0.1:18496/vorschlag/ is the proposal, http://127.0.0.1:18496/atlas.html the current page.
Only docs/ and this folder are served, never the repository root.
"""

import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
DOCS = HERE.parents[1] / "docs"
PREFIX = "/vorschlag/"


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        self.directory = str(DOCS)
        if path.startswith(PREFIX):
            self.directory = str(HERE)
            path = path[len(PREFIX) - 1 :]
        return super().translate_path(path)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args: object) -> None:
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 18496
    # The start page asks for some thirty files at once; the default queue of five refuses the rest
    ThreadingHTTPServer.request_queue_size = 128
    ThreadingHTTPServer(
        ("127.0.0.1", port), partial(Handler, directory=str(DOCS))
    ).serve_forever()
