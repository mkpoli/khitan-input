-- A grapheme is Otake's catalogue number. A character is a Unicode code point.
-- Every value keeps its source; nothing here merges scholars into one reading.

CREATE TABLE source (id TEXT PRIMARY KEY, citation TEXT NOT NULL, url TEXT, retrieved TEXT, terms TEXT, note TEXT);

CREATE TABLE character (
  codepoint TEXT PRIMARY KEY, text TEXT NOT NULL, name TEXT NOT NULL, radical_group TEXT,
  jurchen_tentative INTEGER NOT NULL  -- NamesList: tentatively Jurchen Small Script
);
CREATE TABLE catalogue_number (codepoint TEXT NOT NULL REFERENCES character, scheme TEXT NOT NULL, value TEXT NOT NULL);

CREATE TABLE grapheme (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL,      -- current | variant | renumbered | sequence | void | uncatalogued
  target TEXT,               -- variant: the grapheme it varies; renumbered: new number; sequence: its parts
  number_origin TEXT,        -- 1985 | derived (D) | otake (C)
  codepoint TEXT REFERENCES character,
  unicode_method TEXT,       -- west_1985_number | west_1985_renumbered | visual
  unicode_confidence TEXT,
  unicode_candidate TEXT     -- weak match only, not used for text
);

CREATE TABLE reading (
  grapheme TEXT, codepoint TEXT, source TEXT NOT NULL, value TEXT NOT NULL,
  kind TEXT NOT NULL,        -- phonetic | semantic | mnemonic
  value_type TEXT,           -- V | VC | VCC | CV | CVC
  tier TEXT NOT NULL,        -- stated | stated_tentative | stated_unattested | aligned_spelling | single_grapheme_word | scholar | scholar_via_n4725r
  location TEXT, page INTEGER
);
CREATE INDEX reading_grapheme ON reading(grapheme);
CREATE INDEX reading_codepoint ON reading(codepoint);
CREATE TABLE primary_reading (grapheme TEXT PRIMARY KEY, value TEXT NOT NULL, tier TEXT NOT NULL, source TEXT NOT NULL, page INTEGER);
CREATE TABLE relation (codepoint TEXT NOT NULL, type TEXT NOT NULL, other TEXT NOT NULL, source TEXT NOT NULL);

CREATE TABLE document (id TEXT PRIMARY KEY, script TEXT NOT NULL, abbreviation TEXT, title TEXT, date_text TEXT, year INTEGER, khitan_lines INTEGER, cf TEXT, page INTEGER);
-- The corpus as Wikipedia lists it. Names, places and descriptions are each list's own wording.
CREATE TABLE inscription (
  id TEXT PRIMARY KEY, script TEXT NOT NULL,  -- large | small
  kind TEXT NOT NULL,                          -- monument | other | seal
  name_en TEXT NOT NULL, name_zh TEXT, date_text TEXT, place_en TEXT, place_zh TEXT, latitude REAL, longitude REAL,
  found_en TEXT, found_zh TEXT, held_en TEXT, held_zh TEXT, description_en TEXT, description_zh TEXT,
  image TEXT,                                  -- Wikimedia Commons file name
  note_en TEXT, source TEXT NOT NULL REFERENCES source
);
CREATE TABLE inscription_reference (inscription TEXT NOT NULL REFERENCES inscription, list TEXT NOT NULL,  -- en | zh: the list that cites it
  position INTEGER NOT NULL, citation TEXT NOT NULL, url TEXT);
CREATE TABLE attestation (kind TEXT NOT NULL, ref INTEGER NOT NULL, document TEXT NOT NULL, line TEXT NOT NULL);
CREATE INDEX attestation_ref ON attestation(kind, ref);

CREATE TABLE form (id INTEGER PRIMARY KEY, source TEXT NOT NULL, spelling TEXT NOT NULL, text TEXT, segmentation TEXT, transcription TEXT, gloss TEXT, note TEXT, page INTEGER);
CREATE TABLE rhyme (id INTEGER PRIMARY KEY, document TEXT, lines TEXT, stanza TEXT, verse TEXT, spelling TEXT, text TEXT, reading TEXT, note TEXT, page INTEGER);
CREATE TABLE cognate (n INTEGER PRIMARY KEY, form TEXT, spelling TEXT, text TEXT, pos TEXT, gloss TEXT, cf TEXT, page INTEGER);
CREATE TABLE cognate_reflex (n INTEGER NOT NULL REFERENCES cognate, language TEXT NOT NULL, text TEXT NOT NULL, source TEXT NOT NULL REFERENCES source, page INTEGER, status TEXT);
-- A lemma of the Historical Corpus of the Mongolic Languages that matches a comparandum. Counts are those shown on source.retrieved.
CREATE TABLE corpus_lemma (n INTEGER NOT NULL REFERENCES cognate, lemma TEXT NOT NULL, pos TEXT, occurrences INTEGER NOT NULL, texts INTEGER NOT NULL, url TEXT NOT NULL, source TEXT NOT NULL REFERENCES source, PRIMARY KEY (n, lemma, pos));
-- The glossary of the 遼史 (卷116), as printed in the early Ming edition; leaf_1606 is the same entry in the 1606 print.
CREATE TABLE liaoshi_entry (n INTEGER PRIMARY KEY, section TEXT NOT NULL, leaf_ming TEXT NOT NULL, leaf_1606 TEXT NOT NULL, head TEXT NOT NULL, note TEXT, gloss TEXT NOT NULL);
CREATE TABLE liaoshi_variant (n INTEGER NOT NULL REFERENCES liaoshi_entry, field TEXT NOT NULL,  -- section | head | note | gloss
  ming TEXT NOT NULL, print_1606 TEXT NOT NULL, status TEXT);
-- A scholar's identification of a word in the entry (part) with a small-script word. status 'uncertain' is the scholar's own doubt.
CREATE TABLE liaoshi_identification (n INTEGER NOT NULL REFERENCES liaoshi_entry, part TEXT NOT NULL, spelling TEXT, reading TEXT, source TEXT NOT NULL REFERENCES source, page INTEGER NOT NULL, status TEXT);
-- Khitan words that a scholar connects with Turkic, and what each scholar says. turkic is the form the scholars cite.
CREATE TABLE turkic_word (n INTEGER PRIMARY KEY, part TEXT NOT NULL,  -- title | borrowing | name | uncertain | compared
  form TEXT, spelling TEXT, hanzi TEXT, turkic TEXT NOT NULL, gloss TEXT NOT NULL, gloss_zh_hant TEXT NOT NULL, gloss_zh_hans TEXT NOT NULL, gloss_ja TEXT NOT NULL, gloss_ko TEXT NOT NULL);
-- relation: turkic | uyghur | oguric | through | compared | shared | open | other | opposite | reread | rejected | withdrawn; certainty: stated | probable | possible | doubtful
CREATE TABLE turkic_claim (n INTEGER NOT NULL REFERENCES turkic_word, source TEXT NOT NULL REFERENCES source, page TEXT NOT NULL, relation TEXT NOT NULL, certainty TEXT, cited TEXT, after TEXT, note TEXT);
-- The same Turkic word in other Turkic languages. These rows say nothing about Khitan. ref is the source's own cognate set or entry, revision the version read.
CREATE TABLE turkic_remark (en TEXT PRIMARY KEY, zh_hant TEXT NOT NULL, zh_hans TEXT NOT NULL, ja TEXT NOT NULL, ko TEXT NOT NULL);  -- the notes and meanings of the two tables around it, translated
CREATE TABLE turkic_form (n INTEGER NOT NULL REFERENCES turkic_word, language TEXT NOT NULL, form TEXT NOT NULL, gloss TEXT, note TEXT, source TEXT NOT NULL REFERENCES source, ref TEXT NOT NULL, revision TEXT);
-- Mongolian vocabulary in Rashīd al-Dīn's Jāmiʿ al-Tawārīkh and Khitan words in Persian and Arabic historical sources.
CREATE TABLE persian_entry (
  n INTEGER PRIMARY KEY, corpus TEXT NOT NULL, script TEXT NOT NULL, original TEXT NOT NULL, roman TEXT NOT NULL,
  language TEXT NOT NULL, gloss TEXT NOT NULL, hanzi TEXT, source TEXT NOT NULL REFERENCES source,
  location TEXT NOT NULL, khitan_cf TEXT, note TEXT
);
CREATE TABLE loan_spelling (id INTEGER PRIMARY KEY, section TEXT, hanzi TEXT, spelling TEXT, text TEXT, transliteration TEXT, page INTEGER);
CREATE TABLE loan_use (spelling_id INTEGER NOT NULL REFERENCES loan_spelling, use TEXT NOT NULL);
CREATE TABLE bibliography (section TEXT, entry TEXT NOT NULL, page INTEGER);
CREATE TABLE erratum (glyph TEXT NOT NULL, printed_label TEXT NOT NULL, page INTEGER);  -- glyph and printed number disagree in the source

CREATE TABLE large_reading (number INTEGER PRIMARY KEY, babelstone_pua TEXT, reconstruction TEXT, chinese_transcription TEXT, meaning TEXT, source TEXT NOT NULL);
CREATE TABLE large_cognate (liu_wang_no INTEGER NOT NULL REFERENCES large_reading(number), language TEXT NOT NULL, text TEXT NOT NULL, source TEXT NOT NULL REFERENCES source, page INTEGER, status TEXT, note TEXT);
CREATE TABLE jurchen_link (jurchen_unicode TEXT NOT NULL, jurchen_reading TEXT, khitan_pua TEXT, khitan_reading TEXT, liu_wang_no INTEGER, relation TEXT NOT NULL, gloss TEXT NOT NULL, work TEXT NOT NULL);

CREATE TABLE example (n INTEGER PRIMARY KEY, source TEXT NOT NULL, citation TEXT, translation TEXT, note TEXT, page INTEGER);
CREATE TABLE example_line (n INTEGER NOT NULL REFERENCES example, line INTEGER NOT NULL, transcription TEXT, gloss TEXT);
CREATE TABLE example_word (n INTEGER NOT NULL REFERENCES example, line INTEGER NOT NULL, position INTEGER NOT NULL, spelling TEXT, text TEXT, transcription TEXT);
