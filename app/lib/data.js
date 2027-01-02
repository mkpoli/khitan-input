// The records, and the indexes every page reads. Filled once, when the file arrives.
import { fold, fromHex } from './script.js'

export const ix = {
  /** @type {any[]} */ graphemes: [],
  /** @type {Map<string, any>} */ byId: new Map(),
  /** @type {Map<string, any>} */ byChar: new Map(),
  /** @type {any[]} */ words: [],
  /** @type {any[]} */ liaoshi: [],
  /** @type {any[]} */ turkic: [],
  /** @type {any[]} */ persian: [],
  /** @type {any[]} */ examples: [],
  /** @type {any[]} */ documents: [],
  /** @type {any[]} */ inscriptions: [],
  /** @type {any[]} */ sources: [],
  /** @type {any[]} */ large: [],
  /** @type {any[]} */ jurchenLinks: [],
  /** @type {{ pua: string, khitan: string, khitanReading: string, j: string, jurchen: string, reading: string, gloss: string, lw: number | null, items: { rel: string, g: string, w: string }[] }[]} */ jurchenPairs: [],
  /** @type {Map<string, { pua: string, khitan: string, khitanReading: string, j: string, jurchen: string, reading: string, gloss: string, lw: number | null, items: { rel: string, g: string, w: string }[] }[]>} */ jurchenByPua: new Map(),
  /** @type {Map<string, any>} */ largeByPua: new Map(),
  /** @type {Map<string, { r: any, role: string, context?: string }[]>} */ largeByHanzi: new Map(),
  /** @type {Map<string, any[]>} */ wordsByHanzi: new Map(),
  /** @type {Map<string, any>} */ source: new Map(),
  /** @type {{ key: string, g: any, rank: number }[]} */ readings: [],
}

/** Decode a space-separated Private Use hex list into characters. @param {string} [pua] */
export function largeGlyphs(pua) {
  return (pua ?? '').split(' ').filter(Boolean).map(hex => String.fromCodePoint(parseInt(hex, 16))).join('')
}

/** Pre-2020 Otake papers whose notation predates the dissertation (e/ee for ə/əə, ä for e, non-initial s in 2015–2017). */
export const LEGACY_OTAKE_SOURCES = new Set(['otake2015', 'otake2016', 'otake2017', 'otake2018'])

/** Whether a source ID uses Otake's pre-2020 transcription system. @param {string} [src] */
export const isLegacyOtake = src => Boolean(src && LEGACY_OTAKE_SOURCES.has(src))

/** Otake's 2020+ values rank above earlier Otake papers and other scholars', stated values above inferred ones. @param {any} r */
export function rankOf(r) {
  if (r.s === 'otake2025') return 0
  if (r.s === 'otake2020') return r.t?.startsWith('stated') ? 1 : r.t === 'single_grapheme_word' ? 2 : 3
  if (r.s?.startsWith('otake')) return 4
  return 5
}

const ROLE_ORDER = /** @type {Record<string, number>} */ ({ whole: 0, initial: 1, medial: 2, final: 3 })

/** Check whether a small-script word satisfies an optional context phrase from a large-script entry. @param {any} w @param {string} [context] */
function matchesContext(w, context) {
  return !context || (w.uses ?? []).some((/** @type {string} */ u) => u.includes(context))
}

/** @param {any} data */
export function fill(data) {
  ix.byId.clear()
  ix.byChar.clear()
  ix.largeByPua.clear()
  ix.jurchenByPua.clear()
  ix.largeByHanzi.clear()
  ix.wordsByHanzi.clear()
  ix.source.clear()
  ix.readings = []
  Object.assign(ix, { graphemes: data.graphemes, words: data.words, liaoshi: data.liaoshi ?? [], turkic: data.turkic ?? [], persian: data.persian ?? [], examples: data.examples, documents: data.documents, inscriptions: data.inscriptions, sources: data.sources, large: data.large, jurchenLinks: data.jurchen ?? [] })
  /** @type {Map<string, { pua: string, khitan: string, khitanReading: string, j: string, jurchen: string, reading: string, gloss: string, lw: number | null, items: { rel: string, g: string, w: string }[] }>} */
  const jurchenMap = new Map()
  for (const row of ix.jurchenLinks) {
    const pua = row.pua ?? ''
    const key = `${pua}:${row.j}`
    let pair = jurchenMap.get(key)
    if (!pair) {
      pair = {
        pua,
        khitan: pua ? String.fromCodePoint(parseInt(pua, 16)) : '',
        khitanReading: row.kr ?? '',
        j: row.j,
        jurchen: String.fromCodePoint(parseInt(row.j, 16)),
        reading: row.jr ?? '',
        gloss: row.g,
        lw: row.lw ?? null,
        items: [],
      }
      jurchenMap.set(key, pair)
      if (pua) {
        let list = ix.jurchenByPua.get(pua)
        if (!list) ix.jurchenByPua.set(pua, list = [])
        list.push(pair)
      }
    }
    pair.items.push({ rel: row.rel, g: row.g, w: row.w })
  }
  ix.jurchenPairs = [...jurchenMap.values()]
  for (const g of ix.graphemes) {
    g.char = g.cp ? fromHex(g.cp) : ''
    ix.byId.set(g.id, g)
    if (g.char) ix.byChar.set(g.char, g)
    for (const r of g.rs ?? []) if (r.k !== 'semantic' && r.k !== 'mnemonic') ix.readings.push({ key: fold(r.v), g, rank: rankOf(r) })
  }
  for (const r of ix.large) {
    const parts = /** @type {string[]} */ ((r.pua ?? '').split(' ').filter(Boolean))
    r.char = parts.map(hex => String.fromCodePoint(parseInt(hex, 16))).join('')
    for (const hex of parts) ix.largeByPua.set(String.fromCodePoint(parseInt(hex, 16)), r)
    for (const { word, role, context } of largeHanzi(r.c)) {
      let list = ix.largeByHanzi.get(word)
      if (!list) ix.largeByHanzi.set(word, list = [])
      if (!list.some(item => item.r.n === r.n && item.role === role && item.context === context)) list.push({ r, role, context })
    }
  }
  for (const list of ix.largeByHanzi.values()) {
    list.sort((a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9) || a.r.n - b.r.n)
  }
  for (const s of ix.sources) ix.source.set(s.id, s)
  for (const w of ix.words) {
    w.large = w.h ? (ix.largeByHanzi.get(w.h) ?? []).filter(item => matchesContext(w, item.context)) : []
    if (w.h) {
      let list = ix.wordsByHanzi.get(w.h)
      if (!list) ix.wordsByHanzi.set(w.h, list = [])
      list.push(w)
    }
    const largeTerms = w.large.flatMap((/** @type {{ r: any }} */ item) => [item.r.char, item.r.r, item.r.r && fold(item.r.r)])
    const reflexTerms = (w.rf ?? []).flatMap((/** @type {any[]} */ r) => [r[0], r[1], r[1] && fold(r[1])])
    w.search = [w.f, w.f && fold(w.f), w.g, w.h, w.sg, ...largeTerms, ...reflexTerms].filter(Boolean).join(' ').toLowerCase()
  }
  for (const e of ix.liaoshi) {
    const readings = (e.id ?? []).flatMap((/** @type {any} */ i) => [i.w, i.r, i.r && fold(i.r)])
    e.search = [e.h, e.nt, e.g, ...(e.vr ?? []).map((/** @type {any} */ v) => v.b), ...readings].filter(Boolean).join(' ').toLowerCase()
  }
  ix.turkic.sort((a, b) => TURKIC_PARTS.indexOf(a.k) - TURKIC_PARTS.indexOf(b.k) || a.n - b.n)
  for (const w of ix.turkic) {
    const cited = w.by.flatMap((/** @type {any} */ c) => c.t ? [c.t, fold(c.t)] : [])
    const forms = (w.fm ?? []).map((/** @type {any} */ f) => f.f)
    w.search = [w.f, w.f && fold(w.f), w.h, w.t, fold(w.t), ...w.g, ...cited, ...forms, ...forms.map(fold)].filter(Boolean).join(' ').toLowerCase()
  }
  for (const e of ix.persian) {
    const plainOrig = normalizeArabicPersian(e.o)
    const plainRoman = stripLatinMarks(e.r)
    e.search = [e.o, plainOrig, e.r, plainRoman, fold(e.r), e.g, e.h, e.loc, e.cf, e.nt].filter(Boolean).join(' ').toLowerCase()
  }
}

/** The parts of the list of words connected with Turkic, in the order shown. */
export const TURKIC_PARTS = ['borrowing', 'title', 'name', 'uncertain', 'compared']

/** Words a scholar connects with Turkic. @param {string} query @param {string} [part] one of TURKIC_PARTS */
export function searchTurkic(query, part = '') {
  const q = query.trim().toLowerCase()
  const folded = fold(q)
  return ix.turkic.filter(w => (!part || w.k === part) && (!q || w.search.includes(q) || (folded && w.search.includes(folded))))
}

/** Whether the scholars quoted for a word disagree on where it comes from. @param {any} w */
export function turkicDisputed(w) {
  /** The work a statement follows, or else its author, so that an author's later doubt is not a dispute. @param {any} c */
  const author = c => c.af ?? c.s.replace(/\d.*$/, '')
  const doubts = w.by.filter((/** @type {any} */ c) => ['open', 'other', 'opposite', 'shared', 'reread', 'rejected'].includes(c.v))
  const origins = w.by.filter((/** @type {any} */ c) => ['turkic', 'uyghur', 'oguric', 'through'].includes(c.v))
  return doubts.some((/** @type {any} */ d) => origins.some((/** @type {any} */ o) => author(o) !== author(d)))
}

export const PERSIAN_CORPORA = /** @type {const} */ (['jami', 'khitan_pa', 'tuyuhun_zh', 'tuyuhun_bo'])

/** Strip Arabic/Persian vowel marks, fold kaf/yeh variants (ك→ک, ي/ى→ی), and normalize ZWNJ to space for search. @param {string} text */
const normalizeArabicPersian = text => text.replace(/[\u064B-\u065F\u0670]/g, '').replaceAll('\u0643', '\u06A9').replace(/[\u064A\u0649]/g, '\u06CC').replaceAll('\u200C', ' ').replace(/\s+/g, ' ')

/** Remove Latin macrons/dots/acute/caron/ayn/hamza marks so plain ASCII finds Romanized forms. @param {string} text */
const stripLatinMarks = text => text.normalize('NFD').replace(/[\u0300-\u036fʿʾ']/g, '').normalize('NFC')

/** Persian and Arabic records matching the query and optional corpus filter. @param {string} query @param {string} [corpus] */
export function searchPersian(query, corpus = '') {
  const q = query.trim().toLowerCase()
  const qPlain = stripLatinMarks(normalizeArabicPersian(q))
  const folded = fold(q)
  return ix.persian.filter(e =>
    (!corpus || e.co === corpus)
    && (!q || e.search.includes(q) || (qPlain && e.search.includes(qPlain)) || (folded && e.search.includes(folded))))
}

/** Entries of the 遼史 glossary holding the query. @param {string} query @param {boolean} [identified] only those a scholar identifies with a small-script word */
export function searchLiaoshi(query, identified = false) {
  const q = query.trim().toLowerCase()
  const folded = fold(q)
  return ix.liaoshi.filter(e => (!identified || e.id?.length) && (!q || e.search.includes(q) || (folded && e.search.includes(folded))))
}

/** Graphemes whose reading matches, best first. @param {string} query */
export function searchReadings(query) {
  const key = fold(query.trim())
  if (!key) return []
  /** @type {Map<any, number>} */
  const best = new Map()
  for (const r of ix.readings) {
    const exact = r.key === key
    if (!exact && !r.key.startsWith(key)) continue
    const score = r.rank + (exact ? 0 : 10)
    if (!best.has(r.g) || /** @type {number} */ (best.get(r.g)) > score) best.set(r.g, score)
  }
  return [...best].sort((a, b) => a[1] - b[1] || a[0].id.localeCompare(b[0].id)).map(([g]) => g)
}

/** The value a reading search matched, preferring Otake's 2020+ notation over earlier editions and other scholars. @param {any} g @param {string} query */
export function matchedReading(g, query) {
  const key = fold(query.trim())
  const values = (g.rs ?? [])
    .filter((/** @type {any} */ r) => r.k !== 'semantic' && r.k !== 'mnemonic')
    .sort((/** @type {any} */ a, /** @type {any} */ b) => rankOf(a) - rankOf(b))
  const hit = values.find((/** @type {any} */ r) => fold(r.v) === key) ?? values.find((/** @type {any} */ r) => key && fold(r.v).startsWith(key))
  return hit?.v ?? g.v
}

/** Words whose form, gloss, Chinese or segmentation holds the query. Excludes pre-2020 Otake notations by default so the active transcription system stays consistent. @param {string} query @param {string} [kind] @param {string} [branch] @param {boolean} [includeLegacy] */
export function searchWords(query, kind = '', branch = '', includeLegacy = false) {
  const q = query.trim().toLowerCase()
  const folded = fold(q)
  return ix.words.filter(w => {
    if (!includeLegacy && isLegacyOtake(w.src)) return false
    if (kind === 'paired') {
      if (!w.large?.length) return false
    } else if (kind && w.k !== kind) {
      return false
    }
    if (branch && !hasBranch((w.rf ?? []).map((/** @type {any[]} */ r) => r[0]), branch)) return false
    return !q || w.search.includes(q) || w.search.includes(folded)
  })
}

/** A grapheme by catalogue number or code point. @param {string} query */
export function lookup(query) {
  const q = query.trim()
  const cp = /^u\+?([0-9a-f]{4,5})$/i.exec(q)
  if (cp) return ix.graphemes.filter(g => g.cp === cp[1].toUpperCase())
  const number = /^(\d{1,3})([dD]?\??)$|^([cC]\d{2})$/.exec(q)
  if (!number) return []
  const id = number[3] ? number[3].toUpperCase() : number[1].padStart(3, '0') + number[2].toUpperCase()
  const hit = ix.byId.get(id)
  return hit ? [hit] : []
}

/** The grapheme a link names. A `U+` link follows its code point to a grapheme now filed under a catalogue number. @param {string} id */
export const graphemeAt = id => ix.byId.get(id) ?? (/^U\+[0-9A-F]{4,5}$/.test(id) ? ix.byChar.get(fromHex(id.slice(2))) : undefined)

/** Words whose spelling holds a grapheme. Excludes pre-2020 Otake notations by default. @param {string} id @param {boolean} [includeLegacy] */
export const wordsWith = (id, includeLegacy = false) => ix.words.filter(w =>
  (includeLegacy || !isLegacyOtake(w.src)) && w.sp && w.sp.replace(/~/g, ' ').split(/\s+/).includes(id))

/** The graphemes of a spelling that have no code point, each once. @param {string} [sp] @returns {any[]} */
export const uncoded = sp => [...new Set((sp ?? '').replace(/~/g, ' ').split(/\s+/).filter(Boolean))]
  .map(id => ix.byId.get(id)).filter(g => g && !g.char)

/** Prose with written words quoted as ⟦id⟧ runs, cut into text and spellings. @param {string} text @returns {{ text?: string, spelling?: string }[]} */
export const quotedSpellings = text => text.split(/((?:⟦[^⟦⟧\s]+⟧)+)/).filter(Boolean)
  .map(part => /^⟦[^⟦⟧\s]+⟧/.test(part) ? { spelling: part.slice(1, -1).split('⟧⟦').join(' ') } : { text: part })

/** The primary reading of a character, for transcription. @param {string} ch */
export const readingOf = ch => ix.byChar.get(ch)?.v ?? ''

// Liu and Wang mark a character's job inside a word after the word: "建 initial", "建, 勸 final".
const ROLE = /\b(initial|final|medial)\b/g

/**
 * The words a large-script character helps spell, with its job in each.
 * @param {string} [c] the Chinese transcription as printed
 * @returns {{ role: string, word: string }[]}
 */
export function largeUses(c) {
  return largeHanzi(c)
    .filter(({ role }) => role !== 'whole')
    .map(({ role, word }) => ({ role, word }))
}

/**
 * Every Chinese word a large-script character transcribes, with its job
 * ('whole' when printed without a role marker, or 'initial' | 'medial' | 'final')
 * and an optional context phrase when restricted by a parenthetical such as "(in 尚父)".
 * Handles flattened line breaks where a whole-syllable line meets a role-marked line
 * (e.g. "雲, 尹巡 final" -> 雲/尹 whole, 巡 final).
 * @param {string} [c]
 * @returns {{ role: string, word: string, context?: string }[]}
 */
export function largeHanzi(c) {
  if (!c) return []
  const ctxMatch = /\(([^)]*)\)/.exec(c)
  const ctxHanzi = ctxMatch ? ctxMatch[1].match(/[\u4E00-\u9FFF]+/)?.[0] : undefined
  const clean = c.replace(/\([^)]*\)/g, '').trim()
  if (!clean) return []
  /** @type {{ role: string, word: string, context?: string }[]} */
  const out = []
  ROLE.lastIndex = 0
  if (ROLE.test(clean)) {
    let last = 0
    ROLE.lastIndex = 0
    for (let m; (m = ROLE.exec(clean)); ) {
      const tokens = clean.slice(last, m.index).split(/[,，、\s]+/).filter(Boolean)
      const splitAt = tokens.findIndex(tok => [...tok].length === 2)
      if (splitAt >= 0) {
        const [first, second] = [...tokens[splitAt]]
        for (let i = 0; i < splitAt; i++) out.push({ role: 'whole', word: tokens[i] })
        out.push({ role: 'whole', word: first })
        out.push({ role: m[1], word: second })
        for (let i = splitAt + 1; i < tokens.length; i++) out.push({ role: m[1], word: tokens[i] })
      } else {
        for (const word of tokens) out.push({ role: m[1], word })
      }
      last = ROLE.lastIndex
    }
    return out
  }
  for (const word of clean.split(/[,，、\s]+/)) {
    if (word) out.push(ctxHanzi ? { role: 'whole', word, context: ctxHanzi } : { role: 'whole', word })
  }
  return out
}

/** Small-script word entries paired with a Chinese gloss. @param {string} word */
export const smallForHanzi = word => ix.wordsByHanzi.get(word) ?? []

/**
 * Paired small-script word groups for a large-script row, keyed by shared Chinese gloss.
 * Respects parenthetical context restrictions such as "尚 (in 尚父)".
 * @param {any} row
 * @returns {{ word: string, role: string, words: any[] }[]}
 */
export function smallForLarge(row) {
  /** @type {{ word: string, role: string, words: any[] }[]} */
  const groups = []
  const seen = new Set()
  for (const { word, role, context } of largeHanzi(row?.c)) {
    const key = `${word}:${role}:${context ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)
    const words = smallForHanzi(word).filter(w => matchesContext(w, context))
    if (words.length) groups.push({ word, role, words })
  }
  return groups
}

/** Extract a compact headword from a reflex string for inline previews. @param {string} text */
export function reflexHead(text) {
  return (text ?? '')
    .split(/［|《|〔|‘|（|←|cf\./)[0]
    .replace(/,\s*e\.g\..*$/, '')
    .trim()
}

/** Mongolic family branch groupings for filtering cognates. @type {Record<string, string[]>} */
export const COGNATE_BRANCHES = {
  oirat: ['WO', 'SO', 'Kalm'],
  dagur: ['Dag'],
  dongxiang: ['Dgx'],
  mongghul: ['MgrH'],
  bonan: ['Bao'],
  yugur: ['EYu'],
  buryat: ['Bur'],
  khamnigan: ['Kmg'],
  jurchen: ['Jur'],
}

export const WORD_BRANCH_KEYS = Object.keys(COGNATE_BRANCHES)

/** The Mongolic branches. Large-script rows show Jurchen in a column of its own. */
export const COGNATE_BRANCH_KEYS = WORD_BRANCH_KEYS.filter(key => key !== 'jurchen')

/** Whether a reflex language code belongs to a branch filter. @param {string} lang @param {string} [branch] */
export function inBranch(lang, branch = '') {
  return Boolean(branch && COGNATE_BRANCHES[branch]?.includes(lang))
}

/** Whether a list of reflex language codes includes any code in the selected branch. @param {string[]} langs @param {string} [branch] */
export function hasBranch(langs, branch = '') {
  if (!branch) return true
  const codes = COGNATE_BRANCHES[branch]
  return Boolean(codes && langs.some(l => codes.includes(l)))
}

const PREVIEW_GROUPS = [
  ['WM', 'Mong', 'MM'],
  ['WO', 'SO', 'Kalm'],
  ['Dag', 'MgrH', 'Dgx', 'Bao', 'EYu', 'Bur', 'Kmg'],
]
const PREVIEW_FALLBACK = ['Mong', 'MM', 'WO', 'SO', 'Kalm', 'Dag', 'MgrH', 'Dgx', 'Bao', 'EYu', 'Bur', 'Kmg', 'Kgj']

/** Sources that define the dagger they print; the definition is `cog.dagger.<source>`. */
export const DAGGER_SOURCES = new Set(['janhunen2003', 'kane_miyake2024'])

/** Pick up to three representative Mongolic reflexes (prioritizing the active branch filter when set), and the Jurchen comparison if there is one, for a collapsed word row. @param {any[][]} [rf] @param {string} [branch] */
export function cognatePreview(rf, branch = '') {
  if (!rf?.length) return []
  /** @type {{ lang: string, head: string, text: string, uncertain: boolean }[]} */
  const out = []
  const seen = new Set()
  /** @param {string} lang */
  const add = lang => {
    const hit = rf.find(r => r[0] === lang)
    if (!hit) return false
    const head = reflexHead(hit[1])
    if (!head || seen.has(`${lang}:${head}`)) return false
    seen.add(`${lang}:${head}`)
    out.push({ lang, head, text: hit[1], uncertain: hit[4] === 'uncertain' })
    return true
  }
  const full = () => out.filter(r => r.lang !== 'Jur').length >= 3
  if (branch && COGNATE_BRANCHES[branch]) {
    for (const lang of COGNATE_BRANCHES[branch]) if (add(lang)) break
  }
  for (const group of PREVIEW_GROUPS) {
    if (full()) break
    if (branch && group.some(l => inBranch(l, branch))) continue
    for (const lang of group) if (add(lang)) break
  }
  for (const lang of PREVIEW_FALLBACK) {
    if (full()) break
    add(lang)
  }
  add('Jur')
  return out
}

/** Deep link to a Jurchen character card on Jurchen Input. @param {string} unicodeHex */
export const jurchenLink = unicodeHex => `https://jurchen.mkpo.li/?c=${unicodeHex}`

/** Jurchen counterparts linked to any BabelStone PUA code point in a large-script row. @param {any} row */
export function jurchenForLarge(row) {
  /** @type {typeof ix.jurchenPairs} */
  const out = []
  const seen = new Set()
  for (const hex of (row?.pua ?? '').split(' ').filter(Boolean)) {
    for (const pair of ix.jurchenByPua.get(hex) ?? []) {
      if (seen.has(pair.j)) continue
      seen.add(pair.j)
      out.push(pair)
    }
  }
  return out
}

/**
 * The large-script readings pivoted by word: which character spells the word's
 * initial, final or medial. Only readings the source marks for a job appear.
 * @param {any[]} rows
 */
export function phoneticTable(rows) {
  /** @type {Map<string, any>} */
  const byWord = new Map()
  for (const r of rows) {
    for (const { role, word } of largeUses(r.c)) {
      let row = byWord.get(word)
      if (!row) byWord.set(word, row = { word, initial: [], final: [], medial: [] })
      row[role].push(r)
    }
  }
  return [...byWord.values()]
}
