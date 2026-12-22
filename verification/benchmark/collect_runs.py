"""Collect one measured round of the research benchmark into a versioned file.

    python verification/benchmark/collect_runs.py <log dir> <verdicts.json> <out.json> --state <commit>

The driver (drive.cjs) writes one JSONL log per session named r<round>-<task>. The verdicts come from
a person or agent who compared each answer with `research_tasks.py --answers`; this script only counts.
"""

import argparse
import json
import re
from pathlib import Path
from statistics import median

SESSION = re.compile(r"^r\d+-(\d[abc])$")
NOT_A_STEP = {"look", "answer"}


def read_session(path: Path) -> dict:
    rows = [
        json.loads(line)
        for line in path.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    steps = [row for row in rows if row["command"] not in NOT_A_STEP]
    answers = [row for row in rows if row["command"] == "answer"]
    return {
        "steps": len(steps),
        "scrolls": sum(row["command"] == "scroll" for row in steps),
        "answer": " ".join(answers[-1]["args"]) if answers else "",
        "path": [
            {
                key: row[key]
                for key in ("command", "args", "target", "url", "notes", "error")
                if row.get(key)
            }
            for row in rows
            if row["command"] != "answer"
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("logs", type=Path)
    parser.add_argument("verdicts", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument(
        "--state", required=True, help="commit or name of the measured state"
    )
    args = parser.parse_args()

    verdicts = json.loads(args.verdicts.read_text(encoding="utf-8"))
    runs = {}
    for path in sorted(args.logs.glob("*.jsonl")):
        match = SESSION.match(path.stem)
        if not match:
            continue
        verdict = verdicts.get(path.stem)
        if verdict is None:
            raise SystemExit(f"No verdict for {path.stem}")
        runs[path.stem] = {"task": match[1], **verdict, **read_session(path)}

    results = [run["result"] for run in runs.values()]
    per_task = {}
    for run in runs.values():
        per_task.setdefault(run["task"], []).append(run["steps"])
    summary = {
        "runs": len(runs),
        **{name: results.count(name) for name in ("solved", "partly", "wrong")},
        "false_leads": sum(len(run.get("false_leads", [])) for run in runs.values()),
        "median_steps": median(run["steps"] for run in runs.values()),
        "steps_per_task": dict(sorted(per_task.items())),
    }
    document = {"state": args.state, "summary": summary, "runs": runs}
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(document, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(json.dumps(summary, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
