"""Refresh the list of editions in "Briefdaten öffnen" from the correspSearch file inventory.

Pass a locally saved inventory with --input to reproduce a snapshot without network access.
The catalogue stores bibliographic identifiers only. The browser retrieves records on demand.
"""

import argparse
import json
import os
import sys
from datetime import UTC, datetime
from html.parser import HTMLParser
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.error import URLError
from urllib.parse import parse_qs, urljoin, urlsplit
from urllib.request import Request, urlopen

SOURCE = "https://correspsearch.net/en/data.html?view=cmiFiles"
OUTPUT = Path(__file__).resolve().parents[1] / "docs/data/atlas/catalog.json"
AGENT = "CorrespExplorer (https://github.com/DigitalHumanitiesCraft/CorrespExplorer)"


class Inventory(HTMLParser):
    """Read the title, provider and published search key from each catalogue row."""

    def __init__(self) -> None:
        super().__init__()
        self.records: list[dict[str, str]] = []
        self.excluded: list[str] = []
        self.row = False
        self.section = "title"
        self.title: list[str] = []
        self.provider: list[str] = []
        self.source = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        properties = dict(attrs)
        classes = (properties.get("class") or "").split()
        if tag == "li" and "cmiFile" in classes:
            self.row = True
            self.section = "title"
            self.title = []
            self.provider = []
            self.source = ""
        elif self.row and tag == "span" and "dataPublisher" in classes:
            self.section = "provider"
        elif self.row and tag == "span" and "dataLinks" in classes:
            self.section = "link"
        elif self.row and tag == "a" and self.section == "link":
            link = urlsplit(urljoin(SOURCE, properties.get("href") or ""))
            if link.hostname == "correspsearch.net" and link.path.endswith("/search.html"):
                source = parse_qs(link.query).get("c", [""])[0]
                url = urlsplit(source)
                if url.scheme in {"https", "http"} and url.hostname and not url.username:
                    self.source = source

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        # The official page uses XHTML line breaks. They delimit sections, not text.
        if tag != "br":
            self.handle_starttag(tag, attrs)

    def handle_data(self, data: str) -> None:
        if self.row and self.section == "title":
            self.title.append(data)
        elif self.row and self.section == "provider":
            self.provider.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag != "li" or not self.row:
            return
        title = " ".join("".join(self.title).split())
        provider = " ".join("".join(self.provider).split()).removeprefix("Data provider:").strip()
        if title and self.source:
            self.records.append({"title": title, "provider": provider, "source": self.source})
        else:
            self.excluded.append(title or "(untitled)")
        self.row = False


def fetch_inventory() -> str:
    request = Request(SOURCE, headers={"User-Agent": AGENT})
    with urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, help="Use an already retrieved copy of the HTML")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    parser.add_argument("--retrieved", default=datetime.now(UTC).date().isoformat())
    args = parser.parse_args()
    try:
        html = args.input.read_text(encoding="utf-8") if args.input else fetch_inventory()
        inventory = Inventory()
        inventory.feed(html)
        inventory.close()
        if not inventory.records:
            raise ValueError("No CMIF files with usable source addresses found")
        for title in inventory.excluded:
            print(f"SKIP {title}: no usable source address", file=sys.stderr)
        entries = list({entry["source"]: entry for entry in inventory.records}.values())
        content = {"source": SOURCE, "retrieved": args.retrieved, "entries": entries}
        with NamedTemporaryFile(
            mode="w", encoding="utf-8", dir=args.output.parent, delete=False
        ) as output:
            temporary = Path(output.name)
            json.dump(content, output, ensure_ascii=False, indent=2)
            output.write("\n")
        try:
            os.replace(temporary, args.output)
        finally:
            temporary.unlink(missing_ok=True)
        print(f"OK {len(entries)} CMIF files")
    except (OSError, URLError, ValueError) as error:
        print(f"FEHLER correspSearch inventory: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
