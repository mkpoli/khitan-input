import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  analyzeLarge,
  analyzeSmall,
  convert,
  fromBabelStoneSmall,
  isKlsBabelStone,
  isKlsZhzk,
  toBabelStoneSmall,
  unconverted,
} from '../app/lib/convert.js'

const rows = readFileSync('data/unicode/kss_pua.tsv', 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map(line => line.split('\t'))

const ch = (/** @type {string} */ hex) => String.fromCodePoint(parseInt(hex, 16))
const seq = (/** @type {string} */ hexes) => String.fromCodePoint(...hexes.split(' ').map(h => parseInt(h, 16)))

describe('Khitan Small Script PUA conversion', () => {
  test('every mapped row in data/unicode/kss_pua.tsv converts to Unicode', () => {
    let mapped = 0
    for (const [pua, unicode] of rows) {
      if (!unicode) continue
      mapped++
      expect(fromBabelStoneSmall(ch(pua))).toBe(seq(unicode))
    }
    expect(mapped).toBe(452)
  })

  test('U+E17A expands to U+18C5B U+18CD1 and round-trips back to U+E17A', () => {
    expect(fromBabelStoneSmall('\uE17A')).toBe('\u{18C5B}\u{18CD1}')
    expect(toBabelStoneSmall('\u{18C5B}\u{18CD1}')).toBe('\uE17A')
    expect(toBabelStoneSmall('\u{18C5B}\u200D\u{18CD1}')).toBe('\uE17A')
    expect(toBabelStoneSmall(fromBabelStoneSmall('\uE17A'))).toBe('\uE17A')
  })

  test('U+E1C3 stays unchanged and is listed as having no Unicode counterpart', () => {
    const out = convert('\uE000\uE1C3\uE001', { script: 'small', direction: 'unicode' })
    expect(out).toBe('\u{18B01}\uE1C3\u{18B02}')
    expect(unconverted(out, { script: 'small', direction: 'unicode' })).toEqual([
      { char: '\uE1C3', code: 'U+E1C3', kind: 'no-unicode' },
    ])
  })

  test('duplicate PUA codes both convert and round-trip to the first PUA code', () => {
    expect(fromBabelStoneSmall('\uE071\uE152')).toBe('\u{18C64}\u{18C64}')
    expect(toBabelStoneSmall('\u{18C64}')).toBe('\uE071')
    expect(fromBabelStoneSmall('\uE0B5\uE1C4')).toBe('\u{18BF1}\u{18BF1}')
    expect(toBabelStoneSmall('\u{18BF1}')).toBe('\uE0B5')
  })

  test('Unicode KSS characters without a BabelStone PUA code stay and are listed', () => {
    const input = '\u{18B01}\u{16FE4}\u{18CD6}\u{18CFF}\u{18B14}'
    const out = convert(input, { script: 'small', direction: 'babelstone' })
    expect(out).toBe('\uE000\u{16FE4}\u{18CD6}\u{18CFF}\u{18B14}')
    expect(unconverted(out, { script: 'small', direction: 'babelstone' })).toEqual([
      { char: '\u{16FE4}', code: 'U+16FE4', kind: 'no-pua' },
      { char: '\u{18CD6}', code: 'U+18CD6', kind: 'no-pua' },
      { char: '\u{18CFF}', code: 'U+18CFF', kind: 'no-pua' },
      { char: '\u{18B14}', code: 'U+18B14', kind: 'no-pua' },
    ])
  })

  test('non-Khitan text and unknown PUA pass through unchanged', () => {
    const input = 'abc 契丹 \uE200 \u{F0000}\n'
    expect(fromBabelStoneSmall(input)).toBe(input)
    expect(toBabelStoneSmall(input)).toBe(input)
    expect(unconverted(input, { script: 'small', direction: 'unicode' })).toEqual([
      { char: '\uE200', code: 'U+E200', kind: 'unknown-pua' },
      { char: '\u{F0000}', code: 'U+F0000', kind: 'unknown-pua' },
    ])
  })

  test('analyzeSmall counts Unicode, BabelStone PUA, unmapped, and unknown PUA', () => {
    expect(analyzeSmall('\u{18B01}\u{16FE4}\uE000\uE001\uE1C3\uE1C3\uE500a')).toEqual({
      unicode: 2,
      babelstone: 2,
      unmapped: ['\uE1C3'],
      unknown: ['\uE500'],
    })
  })
})

describe('Khitan Large Script PUA handling', () => {
  test('recognizes BabelStone Large and Zhonghua Ziku N5319 ranges and gaps', () => {
    expect(isKlsBabelStone(0xE000)).toBe(true)
    expect(isKlsBabelStone(0xE5C3)).toBe(true)
    expect(isKlsBabelStone(0xE5C4)).toBe(false)
    expect(isKlsZhzk(0xFC2F6)).toBe(true)
    expect(isKlsZhzk(0xFCB98)).toBe(true)
    expect(isKlsZhzk(0xFCB90)).toBe(false)
    expect(isKlsZhzk(0xFCB93)).toBe(false)
  })

  test('leaves large-script text unchanged and lists every PUA code as unmapped', () => {
    const input = '\uE000\uE5C3 \u{FC2F6}\u{FCB98} \u{FCB90}\uE000 天'
    const out = convert(input, { script: 'large', direction: 'unicode' })
    expect(out).toBe(input)
    expect(analyzeLarge(input)).toEqual({
      babelstone: 3,
      zhzk: 2,
      unknown: ['\u{FCB90}'],
    })
    expect(unconverted(out, { script: 'large', direction: 'unicode' })).toEqual([
      { char: '\uE000', code: 'U+E000', kind: 'babelstone-large' },
      { char: '\uE5C3', code: 'U+E5C3', kind: 'babelstone-large' },
      { char: '\u{FC2F6}', code: 'U+FC2F6', kind: 'zhzk-large' },
      { char: '\u{FCB98}', code: 'U+FCB98', kind: 'zhzk-large' },
      { char: '\u{FCB90}', code: 'U+FCB90', kind: 'unknown-pua' },
    ])
  })
})
