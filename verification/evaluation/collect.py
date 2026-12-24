"""Turn the logs of the testers into one versioned file per state, with the verdicts of the scorer.

    python verification/evaluation/collect.py <log folder> --sheet <out.json>
        writes the answers in random order without tester and state, for a scorer who must not know them
    python verification/evaluation/collect.py <log folder> --verdicts <verdicts.json> --state <name> --out <file>
        joins answers, verdicts and steps, and counts

A verdict is {"result": "correct" | "partly" | "wrong" | "abandoned", "wrong_conclusion": bool,
"reason": "..."}. Looking and answering are no steps, scrolling is one.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path
from statistics import median

NOT_A_STEP = {"look", "answer"}


def read_run(path: Path) -> dict:
    rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
    steps = [row for row in rows if row["command"] not in NOT_A_STEP]
    answers = [" ".join(row["args"]) for row in rows if row["command"] == "answer"]
    return {
        "task": path.stem.split("-")[-1],
        "steps": len(steps),
        "scrolls": sum(row["command"] == "scroll" for row in steps),
        "failed_steps": sum(bool(row["error"]) for row in steps),
        "answer": answers[-1] if answers else "",
        "path": [
            {k: row[k] for k in ("command", "args", "target", "error") if row.get(k)}
            for row in steps
        ],
    }


def code(state: str, run: str) -> str:
    return hashlib.sha256(f"{state}/{run}".encode()).hexdigest()[:8]


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("logs", type=Path)
    parser.add_argument("--sheet", type=Path)
    parser.add_argument("--verdicts", type=Path)
    parser.add_argument("--state", default="")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    runs = {p.stem: read_run(p) for p in sorted(args.logs.glob("*-t*.jsonl"))}

    if args.sheet:
        sheet = [
            {"code": code(args.state, k), "task": r["task"], "answer": r["answer"]}
            for k, r in runs.items()
        ]
        sheet.sort(key=lambda row: (row["task"], row["code"]))
        args.sheet.write_text(
            json.dumps(sheet, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
        )
        return

    verdicts = json.loads(args.verdicts.read_text(encoding="utf-8"))
    for name, run in runs.items():
        run["verdict"] = verdicts[code(args.state, name)]
    tasks = sorted({run["task"] for run in runs.values()})
    per_task = {}
    for task in tasks:
        group = [run for run in runs.values() if run["task"] == task]
        per_task[task] = {
            **Counter(run["verdict"]["result"] for run in group),
            "wrong_conclusions": sum(r["verdict"]["wrong_conclusion"] for r in group),
            "steps": sorted(run["steps"] for run in group),
        }
    summary = {
        "state": args.state,
        "runs": len(runs),
        **Counter(run["verdict"]["result"] for run in runs.values()),
        "wrong_conclusions": sum(
            run["verdict"]["wrong_conclusion"] for run in runs.values()
        ),
        "steps_total": sum(run["steps"] for run in runs.values()),
        "median_steps": median(run["steps"] for run in runs.values()),
        "sum_of_task_medians": sum(median(t["steps"]) for t in per_task.values()),
        "per_task": per_task,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps({"summary": summary, "runs": runs}, ensure_ascii=False, indent=1)
        + "\n",
        encoding="utf-8",
        newline="\n",
    )
    print(json.dumps(summary, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
