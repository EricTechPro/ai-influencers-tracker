#!/usr/bin/env python3
"""Backfill channel history from the ViewStats Apify actor instead of vidIQ.

Same output as vidiq.backfill: _raw/backfill/<channel_id>.json holding {channel_id, series},
so the rest of the pipeline cannot tell which source paid for it apart from the `source` tag.
Costs ~$1/1000 channels against APIFY_TOKEN, where vidIQ wanted 5 credits each.

Resumable the same way: a channel that already has a file is skipped, never re-bought.
"""
from __future__ import annotations

import json
import os
import pathlib
import sys
import urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4]))
from pipeline import config, growth, util  # noqa: E402

ACTOR = "abotapi~viewstats-channel-analytics"
PRICE_PER_1K = 1.00


def to_series(points: list[dict]) -> list[dict]:
    """ViewStats daily points -> the row shape channel_stats_series produces."""
    rows = []
    for p in points:
        subscribers = p.get("subscriberCount")
        rows.append({
            "date": str(p.get("date"))[:10],
            "status": "ok",
            "view_count": p.get("viewCount"),
            "subscriber_count": subscribers,
            "subscriber_bucket": growth.bucket_width(subscribers),
            "video_count": p.get("videoCount"),
            "source": "viewstats_backfill",
        })
    g = config.thresholds()["growth"]
    return growth.filter_monotonic(rows, view_drop_tolerance=g["view_drop_tolerance"],
                                   rebase_min_days=g["rebase_min_days"])


def fetch(handles: list[str], token: str) -> list[dict]:
    payload = json.dumps({
        "mode": "channels", "channels": handles, "includeStatsTimeSeries": True,
        "statsRange": "365", "statsGroupBy": "daily", "includeProfileDetails": True,
        "maxItems": len(handles),
    }).encode()
    url = (f"https://api.apify.com/v2/acts/{ACTOR}/run-sync-get-dataset-items"
           f"?token={token}&timeout=1800")
    req = urllib.request.Request(url, data=payload,
                                 headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=1900) as r:
        return json.loads(r.read())


def from_dataset(dataset_id: str, token: str) -> list[dict]:
    """Read a finished run's dataset. Recovers a run that was killed client-side after the
    actor had already been billed, so the same data is never bought twice."""
    url = f"https://api.apify.com/v2/datasets/{dataset_id}/items?token={token}&format=json"
    with urllib.request.urlopen(url, timeout=300) as r:
        return json.loads(r.read())


def main(argv: list[str]) -> int:
    dataset_id = next((a.split("=", 1)[1] for a in argv if a.startswith("--from-dataset=")), None)
    dry = "--run" not in argv and not dataset_id
    roster = config.roster()
    out = config.raw_dir() / "backfill"
    todo = [c for c in roster if not (out / f"{c['channel_id']}.json").exists()]

    print(f"roster {len(roster)} | already have {len(roster) - len(todo)} | to fetch {len(todo)}")
    print(f"cost {len(todo)} x ${PRICE_PER_1K}/1000 = ${len(todo) * PRICE_PER_1K / 1000:.3f}")
    if dry:
        print("\nnothing spent. Re-run with --run to buy.")
        return 0
    if not todo:
        return 0

    token = os.environ.get("APIFY_TOKEN") or config.require_env("APIFY_TOKEN")
    if dataset_id:
        print(f"reading dataset {dataset_id} (already billed, no new spend)")
        items = from_dataset(dataset_id, token)
    else:
        items = fetch([c["handle"] for c in todo], token)
    by_id = {i.get("channelId"): i for i in items if i.get("channelId")}

    written, missing, empty = 0, [], []
    for c in todo:
        item = by_id.get(c["channel_id"])
        if item is None:
            missing.append(c["handle"])
            continue
        series = to_series(item.get("statsTimeSeries") or [])
        if not series:
            empty.append(c["handle"])
            continue
        util.write_json(out / f"{c['channel_id']}.json",
                        {"channel_id": c["channel_id"], "series": series})
        written += 1

    print(f"\nwrote {written} | no match {len(missing)} | empty series {len(empty)}")
    for label, xs in (("no match", missing), ("empty", empty)):
        if xs:
            print(f"  {label}: {', '.join(xs)}")
    return 0


def _selfcheck() -> None:
    rows = to_series([
        {"date": "2026-01-01", "subscriberCount": 1000, "viewCount": 10, "videoCount": 1},
        {"date": "2026-01-02", "subscriberCount": 1010, "viewCount": 20, "videoCount": 2},
    ])
    assert [r["date"] for r in rows] == ["2026-01-01", "2026-01-02"], rows
    assert rows[0]["view_count"] == 10 and rows[1]["subscriber_count"] == 1010
    assert all(r["source"] == "viewstats_backfill" and r["status"] == "ok" for r in rows)
    print("selfcheck ok")


if __name__ == "__main__":
    if "--selfcheck" in sys.argv:
        _selfcheck()
    else:
        raise SystemExit(main(sys.argv[1:]))
