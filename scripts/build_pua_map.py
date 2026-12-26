#!/usr/bin/env python3
"""Build the Khitan Private Use Area mapping table and JS module.

Reads Andrew West's KSS_PUA_Mappings.txt (cached under cache/web/KSS_PUA_Mappings.txt)
and writes:
- data/unicode/kss_pua.tsv
- app/lib/pua-map.js

Khitan Large Script has no Unicode encoding yet, so its known Private Use ranges
(BabelStone Khitan Large Glyphs U+E000..U+E5C3 and Zhonghua Ziku WG2 N5319
U+FC2F6..U+FCB98) are recorded as unmapped ranges.
"""
from __future__ import annotations

import csv
import urllib.request
from pathlib import Path

from chart_order import to_chart

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "cache" / "web" / "KSS_PUA_Mappings.txt"
TSV_OUT = ROOT / "data" / "unicode" / "kss_pua.tsv"
JS_OUT = ROOT / "app" / "lib" / "pua-map.js"
URL = "https://www.babelstone.co.uk/Fonts/KSS_PUA_Mappings.txt"


def load_source() -> str:
    if not CACHE.exists():
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(URL, headers={"User-Agent": "khitan-input"})
        CACHE.write_bytes(urllib.request.urlopen(req, timeout=60).read())
    return CACHE.read_text(encoding="utf-8-sig")


def main() -> None:
    text = load_source()
    rows: list[tuple[str, str, str]] = []
    seen_unicode: dict[str, str] = {}

    for line in text.splitlines():
        if not line.strip():
            continue
        parts = line.rstrip("\r\n").split("\t")
        pua = parts[0].strip().upper()
        uni = " ".join(map(to_chart, parts[2].upper().split())) if len(parts) >= 3 else ""
        note = ""
        if not uni:
            note = "no Unicode counterpart"
        elif " " in uni:
            note = "combined sequence"
        elif uni in seen_unicode:
            note = f"duplicate of {seen_unicode[uni]}"
        else:
            seen_unicode[uni] = pua
        rows.append((pua, uni, note))

    TSV_OUT.parent.mkdir(parents=True, exist_ok=True)
    with TSV_OUT.open("w", encoding="utf-8", newline="") as out:
        writer = csv.writer(out, delimiter="\t", lineterminator="\n")
        writer.writerow(["pua", "unicode", "note"])
        writer.writerows(rows)

    mapped_lines: list[str] = []
    unmapped_codes: list[str] = []
    for pua, uni, _ in rows:
        if not uni:
            unmapped_codes.append(f"0x{pua}")
            continue
        cps = uni.split()
        if len(cps) == 1:
            mapped_lines.append(f"  [0x{pua}, 0x{cps[0]}],")
        else:
            seq = ", ".join(f"0x{cp}" for cp in cps)
            mapped_lines.append(f"  [0x{pua}, [{seq}]],")

    js = "\n".join([
        "// Generated from data/unicode/kss_pua.tsv by scripts/build_pua_map.py.",
        "// Source: Andrew West, KSS_PUA_Mappings.txt (BabelStone Khitan Small PUA E000..E1C4).",
        "",
        "/** @type {readonly [number, number | readonly number[]][]} */",
        "export const KSS_BABELSTONE = [",
        *mapped_lines,
        "]",
        "",
        "/** BabelStone Khitan Small PUA code points with no Unicode counterpart. @type {readonly number[]} */",
        f"export const KSS_BABELSTONE_UNMAPPED = [{', '.join(unmapped_codes)}]",
        "",
        "// Khitan Large Script has no Unicode encoding yet.",
        "// BabelStone Khitan Large Glyphs (v1.012 bundled woff2): 1,476 glyphs at U+E000..U+E5C3.",
        "export const KLS_BABELSTONE_RANGE = /** @type {const} */ ([0xE000, 0xE5C3])",
        "",
        "// Zhonghua Ziku Khitan Large Script (WG2 N5319, 2025): 2,209 codes at U+FC2F6..U+FCB98 (gaps at FCB90, FCB93).",
        "export const KLS_ZHZK_RANGE = /** @type {const} */ ([0xFC2F6, 0xFCB98])",
        "export const KLS_ZHZK_GAPS = new Set([0xFCB90, 0xFCB93])",
        "",
    ])
    JS_OUT.write_text(js, encoding="utf-8")
    print(f"Wrote {len(rows)} rows to {TSV_OUT.relative_to(ROOT)} and {JS_OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
