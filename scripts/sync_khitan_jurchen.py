#!/usr/bin/env python3
"""Sync data/large/khitan_jurchen.tsv from jurchen-input's canonical table.

usage:
  python3 scripts/sync_khitan_jurchen.py [--source PATH | --url URL]
"""
import argparse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).parent.parent
DEST = ROOT / "data" / "large" / "khitan_jurchen.tsv"
DEFAULT_LOCAL = ROOT.parent / "jurchen-input" / "data" / "etymology" / "khitan_jurchen.tsv"
DEFAULT_URL = "https://raw.githubusercontent.com/mkpoli/jurchen-input/main/data/etymology/khitan_jurchen.tsv"
EXPECTED_HEADER = "jurchen_unicode\tjurchen_reading\tkhitan_pua\tkhitan_reading\tliu_wang_no\trelation\tgloss\twork"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, help="Local path to jurchen-input's khitan_jurchen.tsv")
    parser.add_argument("--url", help="Remote URL to fetch khitan_jurchen.tsv from")
    args = parser.parse_args()

    if args.source:
        text = args.source.read_text(encoding="utf-8")
    elif args.url:
        with urllib.request.urlopen(args.url) as response:
            text = response.read().decode("utf-8")
    elif DEFAULT_LOCAL.exists():
        text = DEFAULT_LOCAL.read_text(encoding="utf-8")
    else:
        with urllib.request.urlopen(DEFAULT_URL) as response:
            text = response.read().decode("utf-8")

    lines = text.splitlines()
    assert lines and lines[0] == EXPECTED_HEADER, f"Unexpected header: {lines[:1]}"
    DEST.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Synced {len(lines) - 1} rows -> {DEST.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
