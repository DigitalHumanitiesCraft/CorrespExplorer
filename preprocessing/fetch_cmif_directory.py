"""Fetch the CMIF files listed in the bundled correspSearch directory into a local folder.

The folder lies outside the repository, because the files keep the licences of their editions.
manifest.json records per entry the status, size, checksum and whether the host lets a page on
another site read the file. A second run repeats only what failed.

Usage: python preprocessing/fetch_cmif_directory.py <folder>
"""

import argparse
import hashlib
import json
import time
import urllib.error
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock
from urllib.parse import quote, urlparse

CATALOG = Path(__file__).resolve().parent.parent / "docs" / "data" / "atlas" / "catalog.json"
ORIGIN = "https://example.org"
MAX_BYTES = 150_000_000
PAUSE_SECONDS = 1.0
SAFE = ":/?&=%#+,;@!$'()*~"


def fetch(url: str) -> tuple[dict, bytes]:
    """Return the record of one request and its content, empty when the request failed."""
    request = urllib.request.Request(
        quote(url, safe=SAFE), headers={"User-Agent": "CMIF directory reader", "Origin": ORIGIN}
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as answer:
            body = answer.read(MAX_BYTES + 1)
            allowed = answer.headers.get("Access-Control-Allow-Origin") in ("*", ORIGIN)
    except urllib.error.HTTPError as error:
        return {"status": error.code}, b""
    except (OSError, ValueError) as error:
        return {"status": "failed", "reason": str(error)[:120]}, b""
    if len(body) > MAX_BYTES:
        return {"status": "too large"}, b""
    digest = hashlib.sha256(body).hexdigest()
    return {"status": 200, "bytes": len(body), "sha256": digest, "readable_in_browser": allowed}, body


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("folder", type=Path)
    folder = parser.parse_args().folder
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / "manifest.json"
    manifest = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    entries = json.loads(CATALOG.read_text(encoding="utf-8"))["entries"]
    hosts = defaultdict(list)
    for number, entry in enumerate(entries):
        if manifest.get(entry["source"], {}).get("status") != 200:
            hosts[urlparse(entry["source"]).netloc.lower()].append((number, entry))
    lock = Lock()

    def read_host(work: list) -> None:
        for number, entry in work:
            record, body = fetch(entry["source"])
            if record["status"] in (429, 503):
                time.sleep(20)
                record, body = fetch(entry["source"])
            if body:
                record["file"] = f"{number:03d}.xml"
                (folder / record["file"]).write_bytes(body)
            with lock:
                manifest[entry["source"]] = {"title": entry["title"], "provider": entry["provider"], **record}
                path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
            time.sleep(PAUSE_SECONDS)

    # One request at a time per host, so that no edition's server is burdened
    with ThreadPoolExecutor(12) as pool:
        list(pool.map(read_host, hosts.values()))
    done = [r for r in manifest.values() if r["status"] == 200]
    print(len(done), "of", len(entries), "files,", sum(r["bytes"] for r in done) // 1_000_000, "MB")


if __name__ == "__main__":
    main()
