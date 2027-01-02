"""python3 -m unittest discover tests (after scripts/build_db.py)"""
import re
import sqlite3
import unittest
from pathlib import Path

DB = Path(__file__).parent.parent / "dist" / "khitan.sqlite"


class Database(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = sqlite3.connect(DB)

    def one(self, sql, *args):
        return self.db.execute(sql, args).fetchone()[0]

    def test_catalogue_size_matches_otake(self):
        self.assertEqual(self.one("SELECT count(*) FROM grapheme WHERE status='current'"), 368)

    def test_block_size_matches_unicode(self):
        self.assertEqual(self.one("SELECT count(*) FROM character"), 477)

    def test_stated_values_from_the_printed_tables(self):
        for grapheme, value in {"348": "əə", "189": "aa", "339": "ii", "247": "əəd", "139": "naa", "229": "taa",
                                "205": "ənd", "372": "uğʷ", "090": "ʊğʷ", "274": "äğ", "327": "ee"}.items():
            self.assertEqual(self.one("SELECT value FROM primary_reading WHERE grapheme=?", grapheme), value, grapheme)

    def test_unicode_join_samples(self):
        for grapheme, cp in {"001": "18B01", "378": "18B00", "004D": "18B09", "141D": "18CA8"}.items():
            self.assertEqual(self.one("SELECT codepoint FROM grapheme WHERE id=?", grapheme), cp, grapheme)

    def test_codepoints_are_unique_among_graphemes(self):
        self.assertEqual(self.db.execute(
            "SELECT codepoint FROM grapheme WHERE codepoint IS NOT NULL GROUP BY codepoint HAVING count(*)>1").fetchall(), [])

    def test_every_value_names_a_known_source(self):
        known = {r[0] for r in self.db.execute("SELECT id FROM source")}
        for (source,) in self.db.execute("SELECT DISTINCT source FROM reading"):
            self.assertIn(source.split(":")[0], known)

    def test_mnemonic_readings_are_not_marked_phonetic(self):
        self.assertEqual(self.one("SELECT count(*) FROM reading WHERE source='kane2009' AND kind='phonetic' AND value GLOB '*[ảẻỉỏủ]*'"), 0)

    def test_rona_tas_list_reaches_code_points_by_number_and_by_eye(self):
        for cp, value in (("18B01", "hoi"), ("18B02", "jur₂"), ("18B09", "siuᵒ"), ("18BE1", "as"), ("18C25", "ur₂"), ("18C30", "parᵒ")):
            self.assertEqual(self.one("SELECT count(*) FROM reading WHERE source='rona_tas2026' AND codepoint=? AND value=?", cp, value), 1, cp)
        self.assertEqual(self.one("SELECT value FROM catalogue_number WHERE scheme='cwj_rona_tas2026' AND codepoint='18B19'"), "017.1")
        self.assertEqual(self.one("SELECT kind FROM reading WHERE source='rona_tas2026' AND value='ETERNAL'"), "semantic")

    def test_later_papers_add_spellings_with_their_page(self):
        self.assertEqual(self.one("SELECT page FROM form WHERE source='otake2016' AND transcription='mɵɵ-n' LIMIT 1"), 60)
        for source in ("otake2016", "otake2017"):
            self.assertGreater(self.one("SELECT count(*) FROM form WHERE source=?", source), 50, source)

    def test_rhyme_scans_stay_in_their_document(self):
        self.assertEqual(self.one("SELECT reading FROM rhyme WHERE document='B.CAL' AND verse='2'"), "tuu")

    def test_turkic_words_have_sources_and_known_graphemes(self):
        self.assertEqual(self.one("SELECT count(*) FROM turkic_word"), 64)
        self.assertEqual(self.one("SELECT count(*) FROM turkic_word WHERE n NOT IN (SELECT n FROM turkic_claim)"), 0)
        self.assertEqual(self.one("SELECT count(DISTINCT n) FROM turkic_form"), 33)
        self.assertEqual(self.one("SELECT count(*) FROM turkic_form WHERE source='wiktionary_turkic' AND revision IS NULL"), 0)
        for remark in ("note FROM turkic_claim", "note FROM turkic_form", "gloss FROM turkic_form"):
            column = remark.split()[0]
            self.assertEqual(self.one(f"SELECT count(*) FROM (SELECT {remark}) WHERE {column} NOT IN (SELECT en FROM turkic_remark)"), 0, remark)
        for table in ("turkic_claim", "turkic_form"):
            for (source,) in self.db.execute(f"SELECT DISTINCT source FROM {table}"):
                self.assertEqual(self.one("SELECT count(*) FROM source WHERE id=?", source), 1, source)
        graphemes = {r[0] for r in self.db.execute("SELECT id FROM grapheme")}
        for n, spelling in self.db.execute("SELECT n, spelling FROM turkic_word WHERE spelling IS NOT NULL"):
            for grapheme in spelling.replace("~", " ").replace("/", " ").split():
                self.assertIn(grapheme, graphemes, n)

    def test_liaoshi_glossary_keeps_text_and_identifications_apart(self):
        self.assertEqual(self.one("SELECT count(*) FROM liaoshi_entry"), 198)
        self.assertEqual(self.one("SELECT count(DISTINCT n) FROM liaoshi_identification"), 39)
        self.assertEqual(self.one("SELECT count(*) FROM (SELECT n FROM liaoshi_identification GROUP BY n HAVING count(status)=count(*))"), 4)
        self.assertEqual(self.one("SELECT gloss FROM liaoshi_entry WHERE head='敞穩'"), "諸帳下官亦作常袞盖字音相近也")
        for (source,) in self.db.execute("SELECT DISTINCT source FROM liaoshi_identification"):
            self.assertEqual(self.one("SELECT count(*) FROM source WHERE id=?", source), 1, source)
        entries = {n: dict(section=s, head=h, note=t or "", gloss=g) for n, s, h, t, g in self.db.execute("SELECT n, section, head, note, gloss FROM liaoshi_entry")}
        for n, field, ming in self.db.execute("SELECT n, field, ming FROM liaoshi_variant"):
            self.assertIn(ming, entries[n][field])
        graphemes = {r[0] for r in self.db.execute("SELECT id FROM grapheme")}
        for n, part, spelling in self.db.execute("SELECT n, part, spelling FROM liaoshi_identification"):
            self.assertIn(part, entries[n]["head"] + entries[n]["gloss"])
            for grapheme in (spelling or "").replace("~", " ").replace("/", " ").split():
                self.assertIn(grapheme, graphemes, part)

    def test_persian_records_keep_original_roman_and_known_sources(self):
        self.assertEqual(self.one("SELECT count(*) FROM persian_entry"), 52)
        self.assertEqual(self.one("SELECT count(*) FROM persian_entry WHERE corpus='jami'"), 22)
        self.assertEqual(self.one("SELECT count(*) FROM persian_entry WHERE corpus='khitan_pa'"), 10)
        self.assertEqual(self.one("SELECT count(*) FROM persian_entry WHERE corpus='tuyuhun_zh'"), 13)
        self.assertEqual(self.one("SELECT count(*) FROM persian_entry WHERE corpus='tuyuhun_bo'"), 7)
        self.assertEqual(self.one("SELECT count(*) FROM persian_entry WHERE original='' OR roman=''"), 0)
        for (source,) in self.db.execute("SELECT DISTINCT source FROM persian_entry"):
            self.assertEqual(self.one("SELECT count(*) FROM source WHERE id=?", source), 1, source)
        self.assertIn("gür", self.one("SELECT note FROM persian_entry WHERE original='گورخان'"))

    def test_loan_spelling_keeps_its_hanzi(self):
        self.assertEqual(self.one("SELECT transliteration FROM loan_spelling WHERE hanzi='檀'"), "taan")

    def test_paper_tables_keep_their_notation(self):
        for source, grapheme, value in (("otake2018", "122", "ay"), ("otake2018", "254", "ed"), ("otake2015", "229", "tā"), ("otake2025", "226", "ɵ̈ɵ̈")):
            self.assertEqual(self.one("SELECT count(*) FROM reading WHERE source=? AND grapheme=? AND value=?", source, grapheme, value), 1, grapheme)

    def test_later_published_table_leads_the_primary_reading(self):
        self.assertEqual(self.one("SELECT value FROM primary_reading WHERE grapheme='226'"), "ɵ̈ɵ̈")
        self.assertEqual(self.one("SELECT value_type FROM reading WHERE source='otake2025' AND grapheme='226'"), "V")

    def test_otake_2020_plus_forbids_non_initial_s_and_keeps_schwa_correspondence(self):
        def has_non_initial_s(text: str) -> bool:
            for tok in re.split(r"[\s~,/()]+", text or ""):
                clean = tok.lstrip("*?….-=")
                if "s" in clean[1:]:
                    return True
            return False

        for (val,) in self.db.execute("SELECT value FROM primary_reading"):
            self.assertFalse(has_non_initial_s(val), f"primary_reading: {val}")
        for table, col, where in (
            ("cognate", "form", ""),
            ("rhyme", "reading", ""),
            ("loan_spelling", "transliteration", ""),
            ("form", "transcription", "WHERE source IN ('otake2020', 'otake2024')"),
        ):
            for (val,) in self.db.execute(f"SELECT {col} FROM {table} {where}"):
                self.assertFalse(has_non_initial_s(val), f"{table}.{col}: {val}")
        for gid, val in (("348", "əə"), ("254", "əd"), ("327", "ee"), ("023", "ed"), ("335", "ää")):
            self.assertEqual(self.one("SELECT value FROM primary_reading WHERE grapheme=?", gid), val, gid)

    def test_dissertation_record_states_its_availability(self):
        self.assertIn('abstracts only', self.one("SELECT terms FROM source WHERE id='otake2020'"))

    def test_classics_paper_is_cited_by_the_cognates(self):
        self.assertIn('KOTONOHA', self.one("SELECT citation FROM source WHERE id='otake2015c'"))
        for form in ('mɵɵr', 'yaw-'):
            self.assertIn('2015c', self.one("SELECT cf FROM cognate WHERE form=?", form))

    def test_example_sentence_keeps_transcription_and_citation(self):
        self.assertEqual(self.one("SELECT citation FROM example WHERE n=2"), "B.CAL 10‒11")
        self.assertEqual(self.one("SELECT transcription FROM example_word WHERE n=2 AND line=1 AND position=1"), "miin")

    def test_inscriptions_follow_the_wikipedia_lists(self):
        counts = dict(self.db.execute("SELECT script || ' ' || kind, count(*) FROM inscription GROUP BY 1"))
        self.assertEqual(counts, {"large monument": 18, "large other": 11, "large seal": 19, "small monument": 40, "small other": 13, "small seal": 1})
        self.assertEqual(self.one("SELECT description_en FROM inscription WHERE id='large-seal-15'"),
                         'Seal script inscription interpreted as meaning "Seal of the Right Vice Commander of the Marshal of the Army" (元帥右都監印).')
        self.assertEqual(self.one("SELECT name_zh FROM inscription WHERE id='small-monument-39'"), "大金皇弟都統經略郎君行記")
        self.assertIsNone(self.one("SELECT name_zh FROM inscription WHERE id='small-other-06'"))
        self.assertEqual(self.one("SELECT count(*) FROM inscription i WHERE NOT EXISTS (SELECT 1 FROM inscription_reference r WHERE r.inscription=i.id AND r.list='en')"), 0)
        self.assertEqual(self.one("SELECT count(*) FROM inscription_reference WHERE inscription='large-monument-16' AND list='zh' AND citation LIKE '董新林%: 78'"), 1)
        self.assertEqual(self.one("SELECT count(*) FROM inscription_reference WHERE inscription='small-other-04' AND citation LIKE '%Jin Yongtian 金永田%'"), 1)
        self.assertEqual(self.one("SELECT count(*) FROM inscription WHERE name_en || coalesce(place_en,'') || coalesce(description_en,'') GLOB '*[{}<>]*'"), 0)

    def test_spelling_ids_exist(self):
        known = {r[0] for r in self.db.execute("SELECT id FROM grapheme")}
        for table in ("rhyme", "loan_spelling", "form", "cognate"):
            for (spelling,) in self.db.execute(f"SELECT spelling FROM {table} WHERE spelling<>''"):
                for gid in re.findall(r"\S+", spelling.replace("~", " ")):
                    self.assertIn(gid, known, f"{table}: {spelling}")

    def test_c04_is_the_character_read_adzh(self):
        """The thesis (p. 77) quotes aʤi/aʤu for C04; that reading belongs to 18B66, not the similar 18CC5."""
        self.assertEqual(self.one("SELECT codepoint FROM grapheme WHERE id='C04'"), "18B66")
        self.assertEqual(self.one("SELECT value FROM reading WHERE grapheme='C04' AND source='n4725r:takeuchi2012'"), "adʒ")

    def test_174_and_175_follow_the_unicode_chart(self):
        """The chart has 冬 (as) at 18BE1 and 各 (eng) at 18BE2; the BabelStone tables print them the other way round."""
        for grapheme, codepoint, kane, rona_tas in (("174", "18BE1", "as", "as"), ("175", "18BE2", "êŋ", "eng")):
            self.assertEqual(self.one("SELECT codepoint FROM grapheme WHERE id=?", grapheme), codepoint)
            self.assertEqual(self.one("SELECT value FROM reading WHERE grapheme=? AND source='kane2009'", grapheme), kane)
            self.assertEqual(self.one("SELECT value FROM reading WHERE grapheme=? AND source='rona_tas2026'", grapheme), rona_tas)

    def test_later_papers_share_the_thesis_spelling_of_a_word(self):
        for source, spelling, form in (("otake2017", "068 334", "bideg"), ("otake2016", "311 084 144", "bärer"), ("otake2016", "244 161 246", "sawγʷ")):
            self.assertEqual(self.one("SELECT count(*) FROM form WHERE source=? AND spelling=? AND transcription=?", source, spelling, form), 1, form)

    def test_later_papers_pair_each_word_of_a_phrase(self):
        for source, spelling, form in (("otake2018", "295 123", "par"), ("otake2018", "178", "kuu"), ("otake2016", "122 254", "ayd"), ("otake2016", "339 235", "iir"), ("otake2016", "020 327 084 131", "yëëruu"), ("otake2016", "063 335 023 339", "örääd-ii")):
            found = [r[0] for r in self.db.execute("SELECT transcription FROM form WHERE source=? AND spelling=?", (source, spelling))]
            self.assertEqual(found, [form], spelling)

    def test_later_papers_keep_the_dots_of_partly_read_words(self):
        for spelling, form in (("162 299", "č..."), ("162 335 299", "čää..."), ("133 253 118", "m...öγʷ"), ("248 118", "...öγʷ"), ("365 339", "...ii")):
            found = [r[0] for r in self.db.execute("SELECT transcription FROM form WHERE source='otake2016' AND spelling=?", (spelling,))]
            self.assertEqual(found, [form], spelling)

    def test_jurchen_links_match_large_readings(self):
        self.assertEqual(self.one("SELECT count(*) FROM jurchen_link"), 18)
        for pua, kr, lw in self.db.execute("SELECT khitan_pua, khitan_reading, liu_wang_no FROM jurchen_link WHERE liu_wang_no IS NOT NULL"):
            row_pua, row_rec = self.db.execute("SELECT babelstone_pua, reconstruction FROM large_reading WHERE number=?", (lw,)).fetchone()
            self.assertIn(pua, row_pua.split(), f"#{lw}: {pua} not in {row_pua}")
            self.assertEqual(kr, row_rec, f"#{lw}: {kr} != {row_rec}")

    def test_corpus_lemmas_link_to_the_corpus_and_count_plausibly(self):
        rows = self.db.execute("SELECT n, pos, occurrences, texts, url, source FROM corpus_lemma").fetchall()
        self.assertEqual((len(rows), len({r[0] for r in rows})), (139, 133))
        for _, pos, occurrences, texts, url, source in rows:
            self.assertNotIn(pos, ("proper name", "foreign word"))
            self.assertTrue(occurrences >= texts > 0)
            self.assertTrue(url.startswith("https://mongoliancorpus.org/lemma/"))
            self.assertEqual(source, "gruntov2024")

    def test_jurchen_comparisons_cite_a_page_and_keep_reservations(self):
        rows = self.db.execute("SELECT n, source, page, status FROM cognate_reflex WHERE language='Jur'").fetchall()
        self.assertEqual(len(rows), 20)
        self.assertTrue(all(page for _, _, page, _ in rows))
        numerals = {48, 70, 79, 145}
        self.assertEqual(
            {(n, source) for n, source, _, status in rows if status == "uncertain"},
            {(n, source) for n in numerals for source in ("kane2009", "janhunen2003")} | {(127, "kane_miyake2024")},
        )
        for n, gloss in ((100, "馬"), (114, "犬"), (142, "露"), (173, "福")):
            self.assertIn(gloss, self.one(f"SELECT gloss FROM cognate WHERE n={n}"))

    def test_oirat_and_large_cognates_keep_sources_and_uncertainty(self):
        known = {r[0] for r in self.db.execute("SELECT id FROM source")}
        for (source,) in self.db.execute("SELECT DISTINCT source FROM cognate_reflex"):
            self.assertIn(source, known)
        for (source,) in self.db.execute("SELECT DISTINCT source FROM large_cognate"):
            self.assertIn(source, known)
        self.assertGreater(self.one("SELECT count(*) FROM cognate_reflex WHERE language='WO'"), 40)
        self.assertGreater(self.one("SELECT count(*) FROM cognate_reflex WHERE language='SO'"), 90)
        self.assertGreater(self.one("SELECT count(*) FROM cognate_reflex WHERE language='Kalm'"), 15)
        self.assertGreater(self.one("SELECT count(*) FROM cognate_reflex WHERE language='Dag'"), 80)
        self.assertGreater(self.one("SELECT count(*) FROM cognate_reflex WHERE language='MgrH'"), 70)
        self.assertGreater(self.one("SELECT count(*) FROM cognate_reflex WHERE language='Dgx'"), 60)
        self.assertGreater(self.one("SELECT count(*) FROM cognate_reflex WHERE language='Bao'"), 50)
        self.assertGreater(self.one("SELECT count(*) FROM cognate_reflex WHERE language='EYu'"), 80)
        self.assertGreaterEqual(self.one("SELECT count(DISTINCT liu_wang_no) FROM large_cognate"), 20)
        self.assertGreater(self.one("SELECT count(*) FROM large_cognate WHERE language='Dgx'"), 10)
        self.assertGreater(self.one("SELECT count(*) FROM large_cognate WHERE language='MgrH'"), 10)
        self.assertGreater(self.one("SELECT count(*) FROM large_cognate WHERE language='Bao'"), 10)
        self.assertGreater(self.one("SELECT count(*) FROM large_cognate WHERE status='uncertain'"), 0)
        self.assertEqual(self.one("SELECT count(*) FROM large_cognate WHERE liu_wang_no=81 AND status='uncertain'"), 9)
        self.assertEqual(self.one("SELECT count(*) FROM large_cognate WHERE liu_wang_no=81 AND status IS NULL"), 0)
        self.assertEqual(self.one("SELECT count(*) FROM cognate_reflex WHERE text LIKE '--%'"), 0)
        self.assertEqual(self.one("SELECT count(*) FROM large_cognate WHERE text LIKE '--%'"), 0)
        self.assertEqual(self.one("SELECT count(*) FROM large_cognate WHERE liu_wang_no=109 AND language='SO'"), 1)


if __name__ == "__main__":
    unittest.main()
