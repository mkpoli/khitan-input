# Khitan Input

A site for entering the Khitan scripts, and the database behind it: <https://khitan.mkpo.li/>. It holds the small script's graphemes, Unicode code
points, readings by scholar, attested spellings and source documents, and what can so far be
gathered for the large script.

Grapheme values follow 大竹昌巳 (2020, 2025). Other scholars' values sit beside them under their own names.

## Finding a grapheme

- **Find**: one box for pasted Khitan, a reading, a catalogue number, a code point, a meaning or a Chinese word.
- **Syllabary**: Otake's values, vowels across and codas down.
- **Graphemes**: every grapheme, by Unicode group or catalogue number.
- **Draw**: a drawing pad ranked by shape against Noto Serif Khitan Small Script, or against
  BabelStone's large-script glyphs.
- **Reading**: an input method over readings, with phonetic letters or plain ones.
- **Words** and **Sentences**: attested words with their evidence, the glossary of the 遼史, and interlinear sentences.
- **Blocks**: the text being written, set as blocks in columns running right to left.
- **Large script**: reconstructions on BabelStone's Private Use code points.
- **Jurchen**: nine characters a cited figure sets beside a Khitan large-script form, drawn from
  BabelStone's glyphs and the Jurchen face, with what the sources say of the four directions.
- **Seal script**: the two seal-script covers of the Qingling 哀册, with a
  [block record](data/seal/README.md) for each. The [Qingling Seal typeface](data/seal/font/README.md) encodes 36 cover forms at 38 Unicode code points. Sixteen proposed designs extend its coverage to 54 code points. Below them, the [Khitan seals](data/seal/README.md#large-script-seals) of West's survey, most of them in the large script.
- **Inscriptions**: the corpus in both scripts by monument, object and seal, from Wikipedia's lists, and the inscriptions Otake (2020) cites.
- **Code chart**: every mapped character in block order, with the inventory's counts.

## Build

The [family guide to checkboxes, radios and switches](https://github.com/mkpoli/tangut-input/blob/main/design/README.md#which-control) gives the markup for the controls in this app’s [design stylesheets](design/).

```sh
mkdir -p cache/web    # downloads listed in docs/materials.md
scripts/extract_otake2020.py <dissertation.pdf>
scripts/extract_otake_papers.py <directory of the papers>
scripts/extract_kss_mappings.py cache/web/KSS_Mappings.pdf > data/unicode/kss_mappings.tsv
scripts/extract_web_layers.py
scripts/extract_rona_tas2026.py <volume two PDF>
scripts/extract_wikipedia_inscriptions.py   # cache/web/wikipedia/{en,zh}.wikitext
scripts/extract_west_seals.py                 # cache/web/babelstone/khitan-seals.html
python3 scripts/build_db.py          # dist/khitan.sqlite
python3 -m unittest discover tests
python3 scripts/build_site_data.py   # app/public/data/khitan.json
bun install
bun run dev
```

`scripts/build_shapes.py` builds the pen lines the drawing pad compares with, for both faces (`--large` for the large script). The interface texts are in `messages/`, one file for each of the five languages; a new key goes into all five.

The tables are described in [`docs/database.md`](docs/database.md) and the sources in
[`docs/materials.md`](docs/materials.md). `data/sources.tsv` states every source's terms.

## Deployment

A pull request runs the Bun tests, type check and build; `tests/test_database.py` and `tests/seal_gaps.py` are run by hand. A push to `main` builds and deploys to <https://khitan.mkpo.li/>. It needs the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Sponsoring

I build khitan-input on my own, with no funding behind it, and it's free for everyone. If it's useful to you, a tip on [Ko-fi](https://ko-fi.com/mkpoli) or [OFUSE](https://ofuse.me/mkpoli) gives me time to keep improving it. Companies interested in sponsoring can write to mkpoli@mkpo.li.

[![Support me on Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/mkpoli)
