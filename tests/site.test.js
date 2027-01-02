import { describe, expect, test } from 'bun:test'
import { COGNATE_BRANCH_KEYS, cognatePreview, DAGGER_SOURCES, fill, graphemeAt, hasBranch, inBranch, isLegacyOtake, ix, jurchenForLarge, jurchenLink, largeGlyphs, largeHanzi, largeUses, matchedReading, PERSIAN_CORPORA, phoneticTable, quotedSpellings, rankOf, reflexHead, searchLiaoshi, searchPersian, searchTurkic, searchWords, smallForHanzi, smallForLarge, turkicDisputed, uncoded, wordsWith } from '../app/lib/data.js'
import { readFileSync } from 'node:fs'
import { indexShapes, parseShapes, rankShapes, rasterize, SIZE } from '../app/lib/shape.js'
import { blockRows, fold, parseWord, FILLER } from '../app/lib/script.js'
import { BLOCK_START, FILLER as FILLER_CP, NO_GLYPH, PAGE_SIZE, codeChart, codePointLabel, rangeLabel } from '../app/lib/code-chart.js'
import en from '../messages/en.json'
import ja from '../messages/ja.json'
import zhHans from '../messages/zh-Hans.json'
import zhHant from '../messages/zh-Hant.json'
import ko from '../messages/ko.json'

test('a block pairs graphemes and centres an odd last one', () => {
  expect(blockRows([1, 2, 3])).toEqual([[1, 2], [3]])
  expect(blockRows([1, 2, 3, 4])).toEqual([[1, 2], [3, 4]])
})

test('a filler after the first grapheme sets it alone', () => {
  const { chars, single } = parseWord(`\u{18B01}${FILLER}\u{18B02}\u{18B06}`)
  expect(single).toBe(true)
  expect(blockRows(chars, single).map(row => row.length)).toEqual([1, 2])
})

test('readings can be typed in plain letters', () => {
  expect(fold('əəd')).toBe('eed')
  expect(fold('ǰaw')).toBe('jaw')
  expect(fold('χaa')).toBe('xaa')
  expect(fold('uŋγʷ')).toBe('ungg')
  expect(fold('*əəg')).toBe('eeg')
})

test('a large-script character’s jobs split from the words it spells', () => {
  expect(largeUses('建, 勸 final')).toEqual([{ role: 'final', word: '建' }, { role: 'final', word: '勸' }])
  expect(largeUses('等 final牛 initial')).toEqual([{ role: 'final', word: '等' }, { role: 'initial', word: '牛' }])
  expect(largeUses('度節度')).toEqual([])
  expect(largeUses(undefined)).toEqual([])
})

test('the phonetic table pivots characters by word and job', () => {
  const table = phoneticTable([
    { n: 1, c: '元, 原 medial' },
    { n: 2, c: '元, 原 final' },
    { n: 3, c: '等 initial' },
    { n: 4, c: '建, 勸 final' },
  ])
  expect(table.map(r => r.word)).toEqual(['元', '原', '等', '建', '勸'])
  expect(table[0].medial.map(r => r.n)).toEqual([1])
  expect(table[0].final.map(r => r.n)).toEqual([2])
  expect(table[2].initial.map(r => r.n)).toEqual([3])
})

test('every language has every message', () => {
  const keys = Object.keys(en).sort()
  for (const catalogue of [ja, zhHans, zhHant, ko]) expect(Object.keys(catalogue).sort()).toEqual(keys)
})

const codeData = JSON.parse(readFileSync('app/public/data/khitan.json', 'utf8'))
const chart = codeChart(codeData.graphemes)

test('the phonetic table covers the words the source marks', () => {
  const table = phoneticTable(codeData.large)
  expect(table).toHaveLength(31)
  expect(table[0].word).toBe('建')
  for (const row of table) {
    for (const role of ['initial', 'final', 'medial']) for (const r of row[role]) expect(r.c).toContain(row.word)
  }
  const yuan = table.find(r => r.word === '元')
  expect(yuan.medial.map(r => r.r)).toEqual(['wo'])
  expect(yuan.final.map(r => r.r)).toEqual(['ɑn'])
  // Flattened mixed rows split cleanly so table keys match small-script glosses.
  expect(table.find(r => r.word === '韓')?.initial.map(r => r.n)).toEqual([126])
  expect(table.find(r => r.word === '韓')?.final.map(r => r.n)).toEqual([44])
  expect(table.find(r => r.word === '內')?.initial.map(r => r.n)).toEqual([40])
  expect(table.find(r => r.word === '內')?.final.map(r => r.n)).toEqual([41])
  expect(table.find(r => r.word === '承')?.initial.map(r => r.n)).toEqual([18])
  expect(table.find(r => r.word === '承')?.final.map(r => r.n)).toEqual([95])
  expect(table.find(r => r.word === '令')?.initial.map(r => r.n)).toEqual([170])
  for (const broken of ['安韓', '知承', '奴內', '尉內', '尹巡', '理令']) {
    expect(table.find(r => r.word === broken)).toBeUndefined()
  }
})

describe('large and small script pairings', () => {
  test('extracts whole-character, context-restricted, and role-marked Chinese glosses', () => {
    expect(largeHanzi('軍, 郡')).toEqual([{ role: 'whole', word: '軍' }, { role: 'whole', word: '郡' }])
    expect(largeHanzi('討 (in the official title 招討)')).toEqual([{ role: 'whole', word: '討', context: '招討' }])
    expect(largeHanzi('尚 (in 尚父)')).toEqual([{ role: 'whole', word: '尚', context: '尚父' }])
    expect(largeHanzi('開 initial')).toEqual([{ role: 'initial', word: '開' }])
    expect(largeHanzi('元, 原 medial')).toEqual([{ role: 'medial', word: '元' }, { role: 'medial', word: '原' }])
    // Flattened line breaks between whole-syllable and role-marked lines.
    expect(largeHanzi('雲, 尹巡 final')).toEqual([
      { role: 'whole', word: '雲' },
      { role: 'whole', word: '尹' },
      { role: 'final', word: '巡' },
    ])
    expect(largeHanzi('置, 知承, 鄭 initial')).toEqual([
      { role: 'whole', word: '置' },
      { role: 'whole', word: '知' },
      { role: 'initial', word: '承' },
      { role: 'initial', word: '鄭' },
    ])
    expect(largeHanzi('安韓 final')).toEqual([
      { role: 'whole', word: '安' },
      { role: 'final', word: '韓' },
    ])
    expect(largeHanzi('')).toEqual([])
    expect(largeGlyphs('E4A3 E16D')).toBe('\uE4A3\uE16D')
  })

  test('pairs small-script words and large-script readings that share a Chinese gloss', () => {
    fill(structuredClone(codeData))
    const paired = searchWords('', 'paired')
    expect(paired.length).toBeGreaterThan(150)
    for (const w of paired) {
      expect(w.h).toBeTruthy()
      expect(w.large.length).toBeGreaterThan(0)
      for (const item of w.large) expect(item.r.c).toContain(w.h)
    }

    // Whole-character pairing: 軍 appears in both Otake (2020) loans and Liu & Wang (2004).
    const jun = searchWords('軍', 'paired')
    expect(jun.length).toBeGreaterThan(0)
    expect(jun[0].large.map(x => x.r.n)).toEqual([5, 36, 89])
    expect(jun[0].large.every(x => x.role === 'whole')).toBe(true)

    // Mixed whole + phonogram pairing: 上 has whole (#49), initial (#30), final (#31), ordered whole first.
    const shang = ix.largeByHanzi.get('上') ?? []
    expect(shang.map(x => [x.r.n, x.role])).toEqual([[49, 'whole'], [30, 'initial'], [31, 'final']])

    // Flattened mixed rows keep exact roles: 雲/尹 are whole (#43), 知 is whole (#18), 安 is whole (#44).
    expect((ix.largeByHanzi.get('雲') ?? []).map(x => [x.r.n, x.role])).toEqual([[43, 'whole']])
    expect((ix.largeByHanzi.get('尹') ?? []).map(x => [x.r.n, x.role])).toEqual([[43, 'whole']])
    expect((ix.largeByHanzi.get('知') ?? []).map(x => [x.r.n, x.role])).toEqual([[18, 'whole']])
    expect((ix.largeByHanzi.get('安') ?? []).map(x => [x.r.n, x.role])).toEqual([[44, 'whole']])
    expect((ix.largeByHanzi.get('韓') ?? []).map(x => [x.r.n, x.role])).toEqual([[126, 'initial'], [44, 'final']])

    // Parenthetical context restriction: #171 尚 (in 尚父) pairs only with šaŋγ (尚父), not čaŋγ (尚書).
    const shangLoans = smallForHanzi('尚')
    expect(shangLoans.filter(w => w.large.length > 0).map(w => w.f)).toEqual(['šaŋγ'])
    expect(shangLoans.filter(w => w.large.length === 0).every(w => w.f === 'čaŋγ')).toBe(true)
    const row171 = ix.large.find(r => r.n === 171)
    expect(smallForLarge(row171).flatMap(g => g.words.map(w => w.f))).toEqual(['šaŋγ'])

    // Reverse lookup from large script to small script.
    const row5 = ix.large.find(r => r.n === 5)
    expect(smallForLarge(row5).map(g => g.word)).toEqual(['軍', '郡'])
    expect(smallForHanzi('開').length).toBeGreaterThan(0)

    // Large-script reconstruction is searchable on paired words, both raw and folded.
    expect(searchWords('kun', 'paired').some(w => w.h === '軍')).toBe(true)
    expect(searchWords('nǐo', 'paired').some(w => w.h === '女')).toBe(true)
    expect(searchWords('nio', 'paired').some(w => w.h === '女')).toBe(true)
  })
})

test('the code chart pages the block in runs of sixteen', () => {
  expect(chart.pages).toHaveLength(2)
  for (const page of chart.pages) expect(page.cells).toHaveLength(PAGE_SIZE)
  expect(chart.pages[0].start).toBe(BLOCK_START)
  expect(chart.pages[0].cells[0].cp).toBe('18B00')
  expect(chart.pages[1].cells[255].cp).toBe('18CFF')
  expect(chart.pages.flatMap(page => page.cells).filter(Boolean)).toHaveLength(476)
  expect(chart.pages[1].cells.slice(219, 255).every(cell => cell === null)).toBe(true)
  expect(codePointLabel(FILLER_CP)).toBe('U+16FE4')
  expect(rangeLabel(chart.pages[0])).toBe('U+18B00–U+18BFF')
})

test('marks the code points the bundled face does not draw', () => {
  const cells = chart.pages.flatMap(page => page.cells).filter(Boolean)
  for (const cp of NO_GLYPH) expect(cells.find(g => parseInt(g.cp, 16) === cp)?.drawn).toBe(false)
  expect(cells.filter(g => !g.drawn)).toHaveLength(NO_GLYPH.size)
})

test('the code chart counts the inventory and its statuses', () => {
  expect(chart.graphemes).toBe(494)
  expect(chart.codePoints).toBe(477)
  expect(chart.withoutCodePoint).toBe(17)
  expect(chart.block).toBe(476)
  expect(chart.filler).toBe(1)
  expect(chart.status).toEqual({ current: 368, variant: 12, unicode: 112, uncatalogued: 2 })
  expect(chart.confidence).toEqual({ high: 358, medium: 7, none: 112 })
})

describe('drawing search', () => {
  const index = indexShapes(parseShapes(new Uint8Array(readFileSync('app/public/data/shapes.bin'))))

  test('covers the characters the face draws', () => {
    expect(index.chars.length).toBeGreaterThan(460)
  })

  test('a lone tap stays in the middle of the square', () => {
    const mask = rasterize([[[0.3, 0.7]]])
    const cells = [...mask.keys()].filter(c => mask[c]).map(c => [c % SIZE, Math.floor(c / SIZE)])
    expect(cells.length).toBeGreaterThan(0)
    for (const [x, y] of cells) {
      expect(Math.abs(x - SIZE / 2)).toBeLessThanOrEqual(2)
      expect(Math.abs(y - SIZE / 2)).toBeLessThanOrEqual(2)
    }
  })

  test('a drawing means the same at any scale', () => {
    const stroke = [[[0.1, 0.2], [0.9, 0.25]], [[0.5, 0.1], [0.45, 0.9]]]
    const scaled = stroke.map(s => s.map(([x, y]) => [x * 340, y * 340]))
    expect([...rasterize(scaled)]).toEqual([...rasterize(stroke)])
  })

  test('a glyph drawn as its own line ranks first', () => {
    let first = 0
    index.chars.forEach((char, at) => {
      const drawn = new Uint8Array(SIZE * SIZE)
      for (const cell of index.inks[at]) drawn[cell] = 1
      if (rankShapes(index, drawn, { limit: 1 })[0].char === char) first++
    })
    expect(first / index.chars.length).toBeGreaterThan(0.95)
  })
})

describe('large drawing search', () => {
  const index = indexShapes(parseShapes(new Uint8Array(readFileSync('app/public/data/shapes-large.bin'))))

  test('covers the large face on Private Use code points', () => {
    expect(index.chars.length).toBeGreaterThan(1400)
    for (const char of index.chars) expect(char.codePointAt(0)).toBeGreaterThanOrEqual(0xE000)
  })

  test('a glyph drawn as its own line ranks first', () => {
    let first = 0
    const sample = index.chars.filter((_, at) => at % 20 === 0)
    for (const char of sample) {
      const at = index.chars.indexOf(char)
      const drawn = new Uint8Array(SIZE * SIZE)
      for (const cell of index.inks[at]) drawn[cell] = 1
      if (rankShapes(index, drawn, { limit: 1 })[0].char === char) first++
    }
    expect(first / sample.length).toBeGreaterThan(0.95)
  })
})

describe('the reading a search matched', () => {
  const g = { v: 'ard', rs: [{ v: 'ard', k: 'phonetic' }, { v: 'aard', k: 'phonetic' }, { v: 'ABOVE', k: 'semantic' }] }

  test('is the value that matched, not the primary one', () => {
    expect(matchedReading(g, 'aa')).toBe('aard')
    expect(matchedReading(g, 'ard')).toBe('ard')
  })

  test('prefers an exact match over an earlier prefix', () => {
    expect(matchedReading({ v: 'aar', rs: [{ v: 'aar', k: 'phonetic' }, { v: 'aa', k: 'phonetic' }] }, 'aa')).toBe('aa')
  })

  test('falls back to the primary value when no reading matched', () => {
    expect(matchedReading(g, '339')).toBe('ard')
    expect(matchedReading(g, 'above')).toBe('ard')
  })
})

describe('Khitan–Jurchen shared links', () => {
  test('indexes every Khitan–Jurchen correspondence and matches multi-PUA large-script rows', () => {
    fill(structuredClone(codeData))
    expect(ix.jurchenPairs).toHaveLength(14)
    expect(ix.jurchenPairs.filter(p => p.pua)).toHaveLength(11)
    expect(ix.jurchenPairs.some(p => p.pua === 'E157' && p.khitanReading === 'ʃi' && p.j === '18FBD' && p.reading === 'ʃï')).toBe(true)
    const row110 = ix.large.find(r => r.n === 110)
    expect(jurchenForLarge(row110).map(p => p.j)).toEqual(['18EEC'])
    const row130 = ix.large.find(r => r.n === 130)
    expect(jurchenForLarge(row130).map(p => p.j)).toEqual(['18F7A'])
    expect(jurchenLink('18E16')).toBe('https://jurchen.mkpo.li/?c=18E16')
  })
})

describe('Mongolic and Oirat cognate comparisons', () => {
  test('extracts clean headwords and prioritizes Mongolian, Oirat, and Dagur/Qinghai-Gansu in row previews', () => {
    expect(reflexHead('morin［抹舌鄰］《馬》〔HY 1:5a〕')).toBe('morin')
    expect(reflexHead('mör/n ‘horse’')).toBe('mör/n')
    const sample = [
      ['MM', 'morin［抹舌鄰］《馬》〔HY 1:5a〕'],
      ['WM', 'mori(n)'],
      ['Mong', 'mör《馬》'],
      ['WO', 'mori ‘horse’', 'birtalan2003', 226],
      ['SO', 'mör/n ‘horse’', 'birtalan2003', 212],
      ['Dag', 'morj ‘horse’', 'yamakoshi2025'],
    ]
    expect(cognatePreview(sample)).toMatchObject([
      { lang: 'WM', head: 'mori(n)' },
      { lang: 'WO', head: 'mori' },
      { lang: 'Dag', head: 'morj' },
    ])
  })

  test('indexes Mongolic, Oirat, Dagur, and Qinghai-Gansu reflexes in word search and exports large-script cognates', () => {
    fill(structuredClone(codeData))
    expect(searchWords('toulai', 'cognate').some(w => w.f === 'tawľaa')).toBe(true)
    expect(searchWords('yamaa', 'cognate').some(w => w.f?.startsWith('emaa'))).toBe(true)
    expect(searchWords('keln', 'cognate').some(w => w.f === 'kəl')).toBe(true)
    expect(searchWords('fure', 'cognate').some(w => w.f === 'pur')).toBe(true)
    expect(searchWords('taavun', 'cognate').some(w => w.f === 'taw')).toBe(true)
    expect(searchWords('tawun', 'cognate').some(w => w.f === 'taw')).toBe(true)
    const horse = ix.large.find(r => r.n === 109)
    expect(horse?.cg?.some((/** @type {any} */ c) => c.l === 'WM' && c.t === 'mori(n)')).toBe(true)
    expect(horse?.cg?.some((/** @type {any} */ c) => c.l === 'SO' && c.s === 'birtalan2003')).toBe(true)
    expect(horse?.cg?.some((/** @type {any} */ c) => c.l === 'Dag' && c.s === 'yamakoshi2025')).toBe(true)
    expect(horse?.cg?.some((/** @type {any} */ c) => c.l === 'Dgx' && c.s === 'yamakoshi2025')).toBe(true)
    expect(horse?.cg?.some((/** @type {any} */ c) => c.l === 'MgrH' && c.s === 'yamakoshi2025')).toBe(true)
    expect(horse?.cg?.some((/** @type {any} */ c) => c.l === 'Bao' && c.s === 'yamakoshi2025')).toBe(true)
    const name = ix.large.find(r => r.n === 81)
    expect(name?.cg?.every((/** @type {any} */ c) => c.st === 'uncertain')).toBe(true)
  })

  test('filters words and large-script entries by Mongolic branch and prioritizes the active branch in previews', () => {
    fill(structuredClone(codeData))
    expect(COGNATE_BRANCH_KEYS).toContain('dongxiang')
    expect(inBranch('WO', 'oirat')).toBe(true)
    expect(inBranch('Dgx', 'dongxiang')).toBe(true)
    expect(hasBranch(['WM', 'Dgx'], 'dongxiang')).toBe(true)
    expect(hasBranch(['WM', 'Dgx'], 'bonan')).toBe(false)
    const dgxWords = searchWords('', 'cognate', 'dongxiang')
    expect(dgxWords.length).toBeGreaterThan(60)
    expect(dgxWords.every(w => (w.rf ?? []).some((/** @type {any[]} */ r) => r[0] === 'Dgx'))).toBe(true)
    const oiratWords = searchWords('', 'cognate', 'oirat')
    expect(oiratWords.length).toBeGreaterThan(100)
    expect(COGNATE_BRANCH_KEYS).not.toContain('jurchen')
    expect(searchWords('', 'cognate', 'jurchen').map(w => w.f)).toContain('meŋγ')
    const horse = ix.words.find(w => w.k === 'cognate' && w.f === 'mir')
    expect(cognatePreview(horse?.rf, 'jurchen')[0]).toMatchObject({ lang: 'Jur', head: 'morin', uncertain: false })
    expect(cognatePreview(horse?.rf, 'jurchen').map(r => r.lang)).toEqual(['Jur', 'WM', 'WO', 'Dag'])
    const three = ix.words.find(w => w.k === 'cognate' && w.f === 'γʊʊr')
    expect(cognatePreview(three?.rf, 'jurchen')[0]).toMatchObject({ lang: 'Jur', head: 'gurxon', uncertain: true })
    expect(cognatePreview(three?.rf).at(-1)).toMatchObject({ lang: 'Jur', uncertain: true })
    const preview = cognatePreview(horse?.rf, 'dongxiang')
    expect(preview[0]?.lang).toBe('Dgx')
  })
})

test('every Jurchen form printed with a dagger has the definition its source gives', () => {
  const { words } = JSON.parse(readFileSync('app/public/data/khitan.json', 'utf8'))
  const cited = new Set(words.flatMap((/** @type {any} */ w) => w.rf ?? []).filter((/** @type {any[]} */ r) => r[0] === 'Jur' && r[1].includes('†')).map((/** @type {any[]} */ r) => r[2]))
  expect(cited).toEqual(DAGGER_SOURCES)
  for (const source of DAGGER_SOURCES) for (const messages of [en, ja, zhHans, zhHant]) expect(messages[`cog.dagger.${source}`]).toBeTruthy()
})

test('a cognate carries its corpus lemmas, most frequent first', () => {
  const { words } = JSON.parse(readFileSync('app/public/data/khitan.json', 'utf8'))
  const horse = words.find((/** @type {any} */ w) => w.k === 'cognate' && w.f === 'mir')
  expect(horse.hc[0].slice(0, 2)).toEqual(['mori(n)', 'noun'])
  for (const w of words) for (let i = 1; i < (w.hc?.length ?? 0); i++) expect(w.hc[i - 1][2]).toBeGreaterThanOrEqual(w.hc[i][2])
})

test('prose quoting written words gives their spellings, each grapheme on record', () => {
  fill(JSON.parse(readFileSync('app/public/data/khitan.json', 'utf8')))
  expect(quotedSpellings('mirǰ［⟦133⟧⟦235⟧⟦162⟧］《馬飼い》')).toEqual([{ text: 'mirǰ［' }, { spelling: '133 235 162' }, { text: '］《馬飼い》' }])
  expect(quotedSpellings('mori(n)')).toEqual([{ text: 'mori(n)' }])
  const quoted = ix.words.flatMap((/** @type {any} */ w) => [w.cf ?? '', ...(w.rf ?? []).map((/** @type {any[]} */ r) => r[1])]).flatMap(quotedSpellings).flatMap(p => p.spelling?.split(' ') ?? [])
  expect(quoted.length).toBeGreaterThan(50)
  expect(quoted.filter(id => !ix.byId.has(id))).toEqual([])
})

test('a spelling names its graphemes without a code point once each', () => {
  fill(JSON.parse(readFileSync('app/public/data/khitan.json', 'utf8')))
  expect(uncoded('C09 235 246 ~ C09 235 169').map(g => g.id)).toEqual(['C09'])
  expect(uncoded('235 246')).toEqual([])
  expect(uncoded(undefined)).toEqual([])
})

test('an unclosed or empty quotation in a note stays text', () => {
  expect(quotedSpellings('⟦123')).toEqual([{ text: '⟦123' }])
  expect(quotedSpellings('a ⟦b ⟦133⟧')).toEqual([{ text: 'a ⟦b ' }, { spelling: '133' }])
  expect(quotedSpellings('a ⟦ ⟧ ⟦b c⟧')).toEqual([{ text: 'a ⟦ ⟧ ⟦b c⟧' }])
  expect(quotedSpellings('a ⟦⟧ b')).toEqual([{ text: 'a ⟦⟧ b' }])
  expect(quotedSpellings('a ⟦001⟧⟦002⟧ b')).toEqual([{ text: 'a ' }, { spelling: '001 002' }, { text: ' b' }])
})

test('a link by code point opens the grapheme filed under a catalogue number', () => {
  fill(JSON.parse(readFileSync('app/public/data/khitan.json', 'utf8')))
  expect(graphemeAt('U+18B66')?.id).toBe('C04')
  expect(graphemeAt('U+18BD4')?.id).toBe('C17')
  expect(graphemeAt('C04')?.id).toBe('C04')
  expect(graphemeAt('')).toBeUndefined()
  expect(graphemeAt('U+0041')).toBeUndefined()
})

test('the 遼史 glossary is searched by its text, a variant or a scholar’s reading', () => {
  expect(ix.liaoshi).toHaveLength(198)
  expect(searchLiaoshi('', true)).toHaveLength(39)
  const heads = (/** @type {string} */ q) => searchLiaoshi(q).map(e => e.h)
  expect(heads('陶里')).toEqual(['陶里樺'])
  expect(heads('敝穩')).toEqual(['敞穩'])
  expect(heads('tawľaa')).toEqual(['陶里樺'])
  expect(searchLiaoshi('敞穩')[0].id).toEqual([{ w: '敞穩', sp: '162 175 273', r: 'ci-eng-un', s: 'rona_tas2026v1', p: 138 }])
})

test('words connected with Turkic are found by either side, and borrowings come first', () => {
  expect(ix.turkic).toHaveLength(64)
  expect(ix.turkic.map(w => w.k).filter((k, i, all) => k !== all[i - 1])).toEqual(['borrowing', 'title', 'name', 'uncertain', 'compared'])
  expect(searchTurkic('', 'title')).toHaveLength(19)
  const heads = (/** @type {string} */ q) => searchTurkic(q).map(w => w.h ?? w.f)
  expect(heads('惕隱')).toEqual(['惕隱'])
  expect(heads('tabïšgan')).toEqual(['陶里'])
  expect(heads('таушан')).toEqual(['陶里'])
  expect(turkicDisputed(searchTurkic('夷離堇')[0])).toBe(false)
  expect(turkicDisputed(searchTurkic('詳穩')[0])).toBe(true)
  expect(ix.turkic.filter(w => w.f === 'us-g' || w.f === 'kuuz').map(turkicDisputed)).toEqual([true, false])
  expect(heads('tavil')).toEqual(['陶里'])
  expect(searchTurkic('阿魯敦')[0].by[0].nt).toEqual(['rejects two other explanations', '否定另外兩種解釋', '否定另外两种解释', '他の2説を退ける', '다른 두 해석을 기각함'])
})

test('Persian, Arabic, Tuyuhun, and Old Tibetan records are searched by original script, Romanization, gloss, and Chinese', () => {
  expect(PERSIAN_CORPORA).toEqual(['jami', 'khitan_pa', 'tuyuhun_zh', 'tuyuhun_bo'])
  expect(ix.persian).toHaveLength(52)
  expect(searchPersian('', 'jami')).toHaveLength(22)
  expect(searchPersian('', 'khitan_pa')).toHaveLength(10)
  expect(searchPersian('', 'tuyuhun_zh')).toHaveLength(13)
  expect(searchPersian('', 'tuyuhun_bo')).toHaveLength(7)
  const romans = (/** @type {string} */ q) => searchPersian(q).map(e => e.r)
  expect(romans('قوریلتای')).toEqual(['qūrīltāy'])
  expect(romans('quriltay')).toEqual(['qūrīltāy'])
  expect(romans('نوكر')).toEqual(['nōkar'])
  expect(romans('ياسا')).toEqual(['yāsā'])
  expect(romans('خان بالیغ')).toEqual(['Khān-bālīgh'])
  expect(romans('菊兒汗')).toEqual(['gūr-khān / kūr-khān'])
  expect(romans('قز اردو')).toEqual(['Quz-Ordū / Ghuz-Ordū'])
  expect(romans('ujam')).toEqual(['Ūjām'])
  expect(romans('阿干')).toEqual(['*aqan'])
  expect(romans('比德真')).toEqual(['*bitigčin'])
  expect(romans('འ་ཞ')).toEqual(["'a-zha"])
  expect(romans('dru-gu')).toEqual(['dru-gu'])
  expect(romans('zzz')).toEqual([])
})

describe('Otake transcription consistency', () => {
  test('separates pre-2020 Otake editions from the active 2020+ system and forbids non-initial s in default results', () => {
    fill(structuredClone(codeData))
    expect(isLegacyOtake('otake2015')).toBe(true)
    expect(isLegacyOtake('otake2016')).toBe(true)
    expect(isLegacyOtake('otake2017')).toBe(true)
    expect(isLegacyOtake('otake2018')).toBe(true)
    expect(isLegacyOtake('otake2020')).toBe(false)
    expect(isLegacyOtake('otake2024')).toBe(false)
    expect(isLegacyOtake('otake2025')).toBe(false)

    const defaultWords = searchWords('')
    expect(defaultWords.every(w => !isLegacyOtake(w.src))).toBe(true)
    const hasNonInitialS = (/** @type {string} */ s) => s.split(/[\s~,/()]+/).some(tok => tok.replace(/^[*?….\-=]+/, '').slice(1).includes('s'))
    expect(defaultWords.filter(w => hasNonInitialS(w.f ?? ''))).toEqual([])
    expect(searchWords('mağas')).toEqual([])
    expect(searchWords('mağas', '', '', true).some(w => w.src === 'otake2016')).toBe(true)

    expect(wordsWith('254').every(w => !isLegacyOtake(w.src))).toBe(true)
    expect(wordsWith('254', true).some(w => isLegacyOtake(w.src))).toBe(true)
  })

  test('ranks 2025/2020 readings ahead of 2018/2015 and places 226 ɵ̈ɵ̈ in V', () => {
    fill(structuredClone(codeData))
    const g254 = ix.byId.get('254')
    const g348 = ix.byId.get('348')
    const g226 = ix.byId.get('226')
    expect(matchedReading(g254, 'ed')).toBe('əd')
    expect(matchedReading(g348, 'ee')).toBe('əə')
    expect(rankOf({ s: 'otake2025', t: 'stated' })).toBeLessThan(rankOf({ s: 'otake2020', t: 'stated' }))
    expect(rankOf({ s: 'otake2020', t: 'stated' })).toBeLessThan(rankOf({ s: 'otake2018', t: 'stated' }))
    expect(g226?.ty).toBe('V')
    expect(g226?.v).toBe('ɵ̈ɵ̈')
  })
})
