#!/usr/bin/env python3
"""List the YouTube videos about a story, from several searches at once, most viewed first. Free, no key.

Usage: find_videos.py "search 1" "search 2" ... [--must 804 --must egyptair] [-n 20] [-o videos.md]
--must keeps only titles holding at least one of the given words. Needs yt-dlp. Only public search results are read.
"""
import argparse
import json
import subprocess
import sys
import time


def search(query, n, tries=3):
    """YouTube sometimes answers 403 and yt-dlp still prints an empty result, so a failure is never read as "no videos"."""
    for attempt in range(tries):
        time.sleep(attempt * 4)
        r = subprocess.run(["yt-dlp", "--flat-playlist", "-J", "--no-warnings", "--socket-timeout", "20",
                            f"ytsearch{n}:{query}"], capture_output=True, text=True)
        try:
            entries = [e for e in json.loads(r.stdout)["entries"] if e]
        except (json.JSONDecodeError, KeyError, TypeError):
            entries = []
        if entries or "ERROR" not in r.stderr and r.returncode == 0:
            return entries
    print(f"Search failed: {query}: {r.stderr.strip()[-200:]}", file=sys.stderr)
    return None


def table(videos):
    rows = ["| # | الفيديو | القناة | المدة | المشاهدات | لقيناه في كام بحث |", "|---|---|---|---|---|---|"]
    for i, v in enumerate(videos, 1):
        d = int(v.get("duration") or 0)
        title = (v.get("title") or "").replace("|", "/")
        channel = (v.get("channel") or v.get("uploader") or "").replace("|", "/")
        rows.append(f"| {i} | [{title}](https://www.youtube.com/watch?v={v['id']}) | {channel} | "
                    f"{d // 60}:{d % 60:02d} | {v.get('view_count') or 0:,} | {v['hits']} |")
    return "\n".join(rows) + "\n"


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("queries", nargs="+")
    p.add_argument("--must", action="append", default=[])
    p.add_argument("-n", type=int, default=20)
    p.add_argument("-o", "--output")
    a = p.parse_args()

    found, failed = {}, 0
    for q in a.queries:
        entries = search(q, a.n)
        failed += entries is None
        for v in entries or []:
            if not v.get("id") or v.get("ie_key") not in (None, "Youtube") or len(v["id"]) != 11:
                continue  # channels and playlists
            if a.must and not any(m.lower() in (v.get("title") or "").lower() for m in a.must):
                continue
            found.setdefault(v["id"], {**v, "hits": 0})["hits"] += 1
    if failed == len(a.queries):
        sys.exit("Every search failed. Nothing was written.")
    videos = sorted(found.values(), key=lambda v: -(v.get("view_count") or 0))
    out = table(videos)
    if a.output:
        with open(a.output, "w", encoding="utf-8") as f:
            f.write(out)
    print(out if not a.output else f"Wrote {a.output}")
    print(f"{len(videos)} videos, {len(a.queries) - failed} of {len(a.queries)} searches worked.", file=sys.stderr)


if __name__ == "__main__":
    main()
