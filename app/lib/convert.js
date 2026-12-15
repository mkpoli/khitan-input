// Convert Khitan text between Private Use Area encodings and Unicode, and list codes with no
// counterpart. Non-Khitan text passes through unchanged.
import {
  KLS_BABELSTONE_RANGE,
  KLS_ZHZK_GAPS,
  KLS_ZHZK_RANGE,
  KSS_BABELSTONE,
  KSS_BABELSTONE_UNMAPPED,
} from './pua-map.js'
import { hexOf } from './script.js'

/** @typedef {'small' | 'large'} Script */
/** @typedef {'unicode' | 'babelstone'} Direction */
/** @typedef {'no-unicode' | 'no-pua' | 'babelstone-large' | 'zhzk-large' | 'unknown-pua'} UnconvertedKind */
/** @typedef {{ char: string, code: string, kind: UnconvertedKind }} UnconvertedItem */

/** @type {Map<number, string>} */
const FROM_KSS_BABELSTONE = new Map()
/** @type {Map<number, string>} */
const TO_KSS_BABELSTONE = new Map()

for (const [pua, target] of KSS_BABELSTONE) {
  if (typeof target === 'number') {
    FROM_KSS_BABELSTONE.set(pua, String.fromCodePoint(target))
    if (!TO_KSS_BABELSTONE.has(target)) TO_KSS_BABELSTONE.set(target, String.fromCodePoint(pua))
  } else {
    FROM_KSS_BABELSTONE.set(pua, String.fromCodePoint(...target))
  }
}

const KSS_UNMAPPED_SET = new Set(KSS_BABELSTONE_UNMAPPED)

const BMP_PUA = /[\uE000-\uF8FF]/g
const ANY_PUA = /[\uE000-\uF8FF\u{F0000}-\u{FFFFD}\u{100000}-\u{10FFFD}]/gu
const KSS_UNICODE = /[\u{18B00}-\u{18CFF}\u{16FE4}]/gu
const KSS_QUDUG = /\u{18C5B}\u200D?\u{18CD1}/gu

/** @param {number} cp */
export const isKlsBabelStone = cp => cp >= KLS_BABELSTONE_RANGE[0] && cp <= KLS_BABELSTONE_RANGE[1]

/** @param {number} cp */
export const isKlsZhzk = cp => cp >= KLS_ZHZK_RANGE[0] && cp <= KLS_ZHZK_RANGE[1] && !KLS_ZHZK_GAPS.has(cp)

/**
 * Convert pre-Unicode BabelStone Khitan Small PUA (U+E000–U+E1C4) to Unicode Khitan Small Script.
 * Unmapped code points (including U+E1C3) and all other text stay unchanged.
 * @param {string} text
 */
export function fromBabelStoneSmall(text) {
  return text.replace(BMP_PUA, char => FROM_KSS_BABELSTONE.get(/** @type {number} */ (char.codePointAt(0))) ?? char)
}

/**
 * Convert Unicode Khitan Small Script back to BabelStone Khitan Small PUA where a mapping exists.
 * The combined sequence U+18C5B (with optional ZWJ) U+18CD1 maps to U+E17A; characters with no PUA code stay.
 * @param {string} text
 */
export function toBabelStoneSmall(text) {
  return text
    .replace(KSS_QUDUG, '\uE17A')
    .replace(KSS_UNICODE, char => TO_KSS_BABELSTONE.get(/** @type {number} */ (char.codePointAt(0))) ?? char)
}

/**
 * Convert text for the chosen Khitan script and target encoding.
 * Khitan Large Script is not yet in Unicode, so large-script text passes through unchanged.
 * @param {string} text
 * @param {{ script?: Script, direction?: Direction }} [options]
 */
export function convert(text, options = {}) {
  const script = options.script ?? 'small'
  const direction = options.direction ?? 'unicode'
  if (script === 'large') return text
  return direction === 'unicode' ? fromBabelStoneSmall(text) : toBabelStoneSmall(text)
}

/**
 * Count recognized Khitan Small Script encodings in a text.
 * @param {string} text
 */
export function analyzeSmall(text) {
  let unicode = 0
  let babelstone = 0
  /** @type {Set<string>} */
  const unmapped = new Set()
  /** @type {Set<string>} */
  const unknown = new Set()

  for (const _ of text.matchAll(KSS_UNICODE)) unicode++
  for (const [char] of text.matchAll(ANY_PUA)) {
    const cp = /** @type {number} */ (char.codePointAt(0))
    if (FROM_KSS_BABELSTONE.has(cp)) babelstone++
    else if (KSS_UNMAPPED_SET.has(cp)) unmapped.add(char)
    else unknown.add(char)
  }
  return { unicode, babelstone, unmapped: [...unmapped], unknown: [...unknown] }
}

/**
 * Count recognized Khitan Large Script Private Use encodings in a text.
 * @param {string} text
 */
export function analyzeLarge(text) {
  let babelstone = 0
  let zhzk = 0
  /** @type {Set<string>} */
  const unknown = new Set()

  for (const [char] of text.matchAll(ANY_PUA)) {
    const cp = /** @type {number} */ (char.codePointAt(0))
    if (isKlsBabelStone(cp)) babelstone++
    else if (isKlsZhzk(cp)) zhzk++
    else unknown.add(char)
  }
  return { babelstone, zhzk, unknown: [...unknown] }
}

/**
 * List unique characters in the conversion output that have no counterpart in the target encoding.
 * @param {string} output
 * @param {{ script?: Script, direction?: Direction }} [options]
 * @returns {UnconvertedItem[]}
 */
export function unconverted(output, options = {}) {
  const script = options.script ?? 'small'
  const direction = options.direction ?? 'unicode'
  /** @type {Map<string, UnconvertedItem>} */
  const seen = new Map()

  /** @param {string} char @param {UnconvertedKind} kind */
  const add = (char, kind) => {
    if (!seen.has(char)) seen.set(char, { char, code: `U+${hexOf(char)}`, kind })
  }

  if (script === 'large') {
    for (const [char] of output.matchAll(ANY_PUA)) {
      const cp = /** @type {number} */ (char.codePointAt(0))
      if (isKlsBabelStone(cp)) add(char, 'babelstone-large')
      else if (isKlsZhzk(cp)) add(char, 'zhzk-large')
      else add(char, 'unknown-pua')
    }
    return [...seen.values()]
  }

  if (direction === 'unicode') {
    for (const [char] of output.matchAll(ANY_PUA)) {
      const cp = /** @type {number} */ (char.codePointAt(0))
      add(char, KSS_UNMAPPED_SET.has(cp) ? 'no-unicode' : 'unknown-pua')
    }
    return [...seen.values()]
  }

  // Small script -> BabelStone PUA: any remaining Unicode KSS char has no PUA code,
  // and any PUA char outside the BabelStone Small table is also unconverted.
  for (const [char] of output.matchAll(KSS_UNICODE)) add(char, 'no-pua')
  for (const [char] of output.matchAll(ANY_PUA)) {
    const cp = /** @type {number} */ (char.codePointAt(0))
    if (!FROM_KSS_BABELSTONE.has(cp)) add(char, KSS_UNMAPPED_SET.has(cp) ? 'no-unicode' : 'unknown-pua')
  }
  return [...seen.values()]
}
