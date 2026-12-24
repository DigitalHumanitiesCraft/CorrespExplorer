"""Read letters straight from CMIF source files, without any code of the application.

Persons, places and topics keep the address the source gives them, so that nothing depends on
spelling. Only the file is read, no value is corrected.
"""

from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from pathlib import Path

TEI = "{http://www.tei-c.org/ns/1.0}"
NUMBER = re.compile(r"(\d+)/?$")


@dataclass(frozen=True)
class Thing:
    key: str
    name: str


@dataclass
class Letter:
    id: str
    senders: list[Thing]
    recipients: list[Thing]
    places: list[Thing]
    received_places: list[Thing]
    date: dict[str, str]
    persons: list[Thing] = field(default_factory=list)
    topics: list[Thing] = field(default_factory=list)
    languages: list[Thing] = field(default_factory=list)

    @property
    def when(self) -> str:
        return self.date.get("when", "")

    @property
    def day(self) -> str:
        return self.when if re.fullmatch(r"\d{4}-\d\d-\d\d", self.when) else ""

    @property
    def year(self) -> int | None:
        """The year only where the source leaves no doubt about it."""
        if self.when:
            return int(self.when[:4])
        ends = [self.date.get(a) or self.date.get(b) for a, b in SPANS]
        if all(ends) and ends[0][:4] == ends[1][:4]:
            return int(ends[0][:4])
        return None

    @property
    def parties(self) -> set[str]:
        return {p.key for p in self.senders + self.recipients}


SPANS = (("notBefore", "from"), ("notAfter", "to"))


def key_of(ref: str | None, name: str) -> str:
    """Authority and number, so that http and https or /viaf/ and / name the same person."""
    ref = (ref or "").split(" ")[0]
    number = NUMBER.search(ref)
    for authority in ("viaf", "geonames"):
        if authority in ref and number:
            return f"{authority}:{number[1]}"
    return ref or f"name:{name}"


def thing(node: ET.Element, attribute: str = "ref") -> Thing:
    name = " ".join("".join(node.itertext()).split())
    return Thing(key_of(node.get(attribute), name), name)


def read(path: Path) -> list[Letter]:
    letters = []
    for desc in ET.parse(path).getroot().iter(TEI + "correspDesc"):
        found = {"sent": ([], []), "received": ([], [])}
        date: dict[str, str] = {}
        for action in desc.findall(TEI + "correspAction"):
            kind = action.get("type")
            if kind not in found:
                continue
            for tag in ("persName", "orgName"):
                found[kind][0].extend(map(thing, action.findall(TEI + tag)))
            found[kind][1].extend(map(thing, action.findall(TEI + "placeName")))
            node = action.find(TEI + "date")
            if kind == "sent" and node is not None:
                date = dict(node.attrib)
        letter = Letter(
            id=(desc.get("ref") or desc.get("key") or "").rsplit("/", 1)[-1],
            senders=found["sent"][0],
            recipients=found["received"][0],
            places=found["sent"][1],
            received_places=found["received"][1],
            date=date,
        )
        for ref in desc.iter(TEI + "ref"):
            relation = re.split("[#:]", ref.get("type") or "")[-1]
            target = {
                "mentionsPerson": letter.persons,
                "mentionsSubject": letter.topics,
                "hasLanguage": letter.languages,
            }.get(relation)
            if target is not None:
                target.append(thing(ref, "target"))
        letters.append(letter)
    return letters
