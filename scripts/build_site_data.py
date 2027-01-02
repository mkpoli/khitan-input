#!/usr/bin/env python3
"""Export dist/khitan.sqlite to app/public/data/khitan.json for the site.

usage: python3 scripts/build_site_data.py
"""
import json
import re
import sqlite3
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).parent.parent


def rows(db, sql):
    return [dict(r) for r in db.execute(sql)]


def compact(d):
    return {k: v for k, v in d.items() if v not in (None, "", [])}


def main():
    db = sqlite3.connect(ROOT / "dist" / "khitan.sqlite")
    db.row_factory = sqlite3.Row
    readings = defaultdict(list)
    for r in rows(db, "SELECT rowid, * FROM reading ORDER BY rowid"):
        key = r["grapheme"] or "U+" + r["codepoint"]
        readings[key].append(compact({"s": r["source"], "v": r["value"], "k": r["kind"], "t": r["tier"], "l": r["location"], "p": r["page"]}))
    primary = {r["grapheme"]: r for r in rows(db, "SELECT * FROM primary_reading")}
    chars = {r["codepoint"]: r for r in rows(db, "SELECT * FROM character")}
    numbers = defaultdict(dict)
    for r in rows(db, "SELECT * FROM catalogue_number"):
        numbers[r["codepoint"]][r["scheme"]] = r["value"]
    relation = defaultdict(list)
    for r in rows(db, "SELECT * FROM relation"):
        relation[r["codepoint"]].append([r["type"], r["other"]])

    graphemes, used = [], set()
    for g in rows(db, "SELECT * FROM grapheme"):
        if g["status"] not in ("current", "variant", "uncatalogued"):
            continue
        cp = g["codepoint"]
        used.add(cp)
        c = chars.get(cp, {})
        p = primary.get(g["id"], {})
        types = {r["value_type"] for r in rows(db, f"SELECT value_type FROM reading WHERE grapheme='{g['id']}' AND source IN ('otake2020', 'otake2025') AND value_type IS NOT NULL")}
        graphemes.append(compact({
            "id": g["id"], "cp": cp, "st": g["status"], "tg": g["target"], "um": g["unicode_method"], "uc": g["unicode_confidence"],
            "cand": g["unicode_candidate"], "v": p.get("value"), "vt": p.get("tier"), "vs": p.get("source"), "vp": p.get("page"),
            "ty": sorted(types)[0] if types else None, "rad": c.get("radical_group"), "jur": c.get("jurchen_tentative") or None,
            "rs": readings.get(g["id"]), "num": numbers.get(cp), "rel": relation.get(cp),
        }))
    for cp, c in chars.items():
        if cp not in used:
            key = "U+" + cp
            graphemes.append(compact({"id": key, "cp": cp, "st": "unicode", "rad": c["radical_group"], "jur": c["jurchen_tentative"] or None,
                                      "rs": readings.get(key), "num": numbers.get(cp), "rel": relation.get(cp)}))

    atts = defaultdict(list)
    for a in rows(db, "SELECT * FROM attestation"):
        atts[(a["kind"], a["ref"])].append(f'{a["document"]} {a["line"]}')
    words = []
    reflex = defaultdict(list)
    for r in rows(db, "SELECT * FROM cognate_reflex"):
        if r["source"] == "otake2020" and not r["status"] and not r["page"]:
            reflex[r["n"]].append([r["language"], r["text"]])
        else:
            item = [r["language"], r["text"], r["source"], r["page"], r["status"]]
            while len(item) > 2 and item[-1] is None:
                item.pop()
            reflex[r["n"]].append(item)
    corpus = defaultdict(list)
    for r in rows(db, "SELECT * FROM corpus_lemma ORDER BY n, occurrences DESC"):
        corpus[r["n"]].append([r["lemma"], r["pos"], r["occurrences"], r["texts"], r["url"]])
    for r in rows(db, "SELECT * FROM cognate"):
        words.append(compact({"k": "cognate", "sp": r["spelling"], "x": r["text"], "f": r["form"], "g": r["gloss"], "pos": r["pos"], "src": "otake2020", "p": r["page"], "at": atts[("cognate", r["n"])], "cf": r["cf"], "rf": reflex[r["n"]], "hc": corpus[r["n"]]}))
    uses = defaultdict(list)
    for r in rows(db, "SELECT * FROM loan_use"):
        uses[r["spelling_id"]].append(r["use"])
    for r in rows(db, "SELECT * FROM loan_spelling"):
        words.append(compact({"k": "loan", "sp": r["spelling"], "x": r["text"], "f": r["transliteration"], "h": r["hanzi"], "sec": r["section"], "src": "otake2020", "p": r["page"], "uses": uses[r["id"]]}))
    seen = set()
    for r in rows(db, "SELECT * FROM form"):
        form = r["transcription"] or r["segmentation"]
        key = (r["source"], r["spelling"], form, r["gloss"])
        if key in seen or not form:
            continue
        seen.add(key)
        words.append(compact({"k": "form", "sp": r["spelling"], "x": r["text"], "f": form, "sg": r["segmentation"], "g": r["gloss"], "src": r["source"], "p": r["page"], "at": atts[("form", r["id"])] if r["source"] == "otake2020" else None}))
    rhyme = {}
    for r in rows(db, "SELECT * FROM rhyme WHERE spelling <> ''"):
        key = (r["spelling"], r["reading"])
        entry = rhyme.setdefault(key, compact({"k": "rhyme", "sp": r["spelling"], "x": r["text"], "f": r["reading"], "src": "otake2020", "p": r["page"], "at": []}))
        entry.setdefault("at", []).append(f'{r["document"]} {r["lines"]}')
    words += list(rhyme.values())

    examples = []
    for e in rows(db, "SELECT * FROM example ORDER BY n"):
        lines = []
        for l in rows(db, f"SELECT * FROM example_line WHERE n={e['n']} ORDER BY line"):
            ws = rows(db, f"SELECT * FROM example_word WHERE n={e['n']} AND line={l['line']} ORDER BY position")
            lines.append(compact({"tr": l["transcription"], "gl": l["gloss"], "w": [compact({"sp": w["spelling"], "x": w["text"], "t": w["transcription"]}) for w in ws]}))
        examples.append(compact({"n": e["n"], "cit": e["citation"], "tr": e["translation"], "note": e["note"], "src": e["source"], "p": e["page"], "lines": lines}))

    documents = [compact({"id": d["id"], "s": d["script"], "a": d["abbreviation"], "t": re.sub(r"⟦[^⟧]*⟧", "□", d["title"] or ""), "d": d["date_text"], "y": d["year"], "n": d["khitan_lines"], "p": d["page"]}) for d in rows(db, "SELECT * FROM document")]
    refs = defaultdict(list)
    for r in rows(db, "SELECT * FROM inscription_reference ORDER BY inscription, position"):
        refs[(r["inscription"], r["list"])].append(compact({"c": r["citation"], "u": r["url"]}))
    inscriptions = [compact({"id": r["id"], "s": r["script"], "k": r["kind"], "ne": r["name_en"], "nz": r["name_zh"], "d": r["date_text"],
                             "pe": r["place_en"], "pz": r["place_zh"], "la": r["latitude"], "lo": r["longitude"], "fe": r["found_en"], "fz": r["found_zh"], "he": r["held_en"], "hz": r["held_zh"],
                             "de": r["description_en"], "dz": r["description_zh"], "img": r["image"], "note": r["note_en"], "rfe": refs[(r["id"], "en")], "rfz": refs[(r["id"], "zh")]})
                    for r in rows(db, "SELECT * FROM inscription ORDER BY rowid")]
    large_cog = defaultdict(list)
    for r in rows(db, "SELECT * FROM large_cognate"):
        large_cog[r["liu_wang_no"]].append(compact({"l": r["language"], "t": r["text"], "s": r["source"], "p": r["page"], "st": r["status"], "nt": r["note"]}))
    variants, identified = defaultdict(list), defaultdict(list)
    for r in rows(db, "SELECT * FROM liaoshi_variant ORDER BY rowid"):
        variants[r["n"]].append(compact({"f": r["field"], "a": r["ming"], "b": r["print_1606"], "st": r["status"]}))
    for r in rows(db, "SELECT * FROM liaoshi_identification ORDER BY rowid"):
        identified[r["n"]].append(compact({"w": r["part"], "sp": r["spelling"], "r": r["reading"], "s": r["source"], "p": r["page"], "st": r["status"]}))
    liaoshi = [compact({"n": r["n"], "sec": r["section"], "a": r["leaf_ming"], "b": r["leaf_1606"], "h": r["head"], "nt": r["note"], "g": r["gloss"], "vr": variants[r["n"]], "id": identified[r["n"]]}) for r in rows(db, "SELECT * FROM liaoshi_entry ORDER BY n")]
    claims, forms = defaultdict(list), defaultdict(list)
    remarks = {r["en"]: list(r.values()) for r in rows(db, "SELECT * FROM turkic_remark")}
    for r in rows(db, "SELECT * FROM turkic_claim ORDER BY rowid"):
        claims[r["n"]].append(compact({"s": r["source"], "p": r["page"], "v": r["relation"], "c": r["certainty"], "t": r["cited"], "af": r["after"], "nt": remarks[r["note"]] if r["note"] else None}))
    for r in rows(db, "SELECT * FROM turkic_form ORDER BY rowid"):
        forms[r["n"]].append(compact({"l": r["language"], "f": r["form"], "g": remarks[r["gloss"]] if r["gloss"] else None, "nt": remarks[r["note"]] if r["note"] else None, "s": r["source"], "e": r["ref"], "rev": r["revision"]}))
    turkic = [compact({"n": r["n"], "k": r["part"], "f": r["form"], "sp": r["spelling"], "h": r["hanzi"], "t": r["turkic"], "g": [r["gloss"], r["gloss_zh_hant"], r["gloss_zh_hans"], r["gloss_ja"], r["gloss_ko"]], "by": claims[r["n"]], "fm": forms[r["n"]]}) for r in rows(db, "SELECT * FROM turkic_word ORDER BY n")]
    persian = [compact({"n": r["n"], "co": r["corpus"], "sc": r["script"], "o": r["original"], "r": r["roman"], "l": r["language"], "g": r["gloss"], "h": r["hanzi"], "s": r["source"], "loc": r["location"], "cf": r["khitan_cf"], "nt": r["note"]}) for r in rows(db, "SELECT * FROM persian_entry ORDER BY n")]
    data = {
        "graphemes": graphemes, "words": words, "liaoshi": liaoshi, "turkic": turkic, "persian": persian, "examples": examples, "documents": documents, "inscriptions": inscriptions,
        "sources": [compact({"id": s["id"], "c": s["citation"], "u": s["url"], "t": s["terms"], "n": s["note"]}) for s in rows(db, "SELECT * FROM source")],
        "large": [compact({"n": r["number"], "pua": r["babelstone_pua"], "r": r["reconstruction"], "c": r["chinese_transcription"], "m": r["meaning"], "cg": large_cog.get(r["number"])}) for r in rows(db, "SELECT * FROM large_reading")],
        "jurchen": [compact({"j": r["jurchen_unicode"], "jr": r["jurchen_reading"], "pua": r["khitan_pua"], "kr": r["khitan_reading"], "lw": r["liu_wang_no"], "rel": r["relation"], "g": r["gloss"], "w": r["work"]}) for r in rows(db, "SELECT * FROM jurchen_link")],
    }
    out = ROOT / "app" / "public" / "data" / "khitan.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print({k: len(v) for k, v in data.items()}, out.stat().st_size)


if __name__ == "__main__":
    main()
