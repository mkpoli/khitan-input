import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

const record = JSON.parse(readFileSync(new URL('../data/seal/records.json', import.meta.url), 'utf8'))
const correspondences = JSON.parse(readFileSync(new URL('../data/seal/correspondences.json', import.meta.url), 'utf8'))
const analogues = JSON.parse(readFileSync(new URL('../data/seal/font/analogues.json', import.meta.url), 'utf8'))
const forms = record.forms
const inscriptions = record.inscriptions

test('four seal-script covers and 87 blocks, counted from the covers', () => {
  expect(inscriptions.map(inscription => inscription.id)).toEqual(['daozong', 'xuanyi', 'hongben', 'songwei'])
  expect(forms).toHaveLength(87)
  expect(record.counts).toEqual({ inscriptions: 4, forms: 87, identified: 87 })
  expect(inscriptions.map(inscription => [inscription.columns, inscription.rows])).toEqual([[6, 6], [4, 4], [3, 5], [4, 5]])
  expect(forms.filter(form => form.inscription === 'daozong')).toHaveLength(36)
  expect(forms.filter(form => form.inscription === 'xuanyi')).toHaveLength(16)
  expect(forms.filter(form => form.inscription === 'hongben')).toHaveLength(15)
  expect(forms.filter(form => form.inscription === 'songwei')).toHaveLength(20)
  // 耶律慈特·兀里本墓志盖 is Chinese regular script, not Khitan seal script (withdrawn 2026-12-31).
  expect(inscriptions.some(i => i.title.includes('慈特'))).toBe(false)
})

test('each inscription carries its verified cover/first-line reading', () => {
  expect(inscriptions.slice(0, 2).map(inscription => inscription.reading)).toEqual(['仁聖大孝文皇帝哀冊文', '宣懿皇后哀冊文'])
  expect(inscriptions.slice(0, 2).every(inscription => inscription.reading_source === 'Wang 1931, 471')).toBe(true)
  expect(inscriptions[2].reading).toContain('故太叔祖哀冊')
  expect(inscriptions[3].reading).toContain('故宋魏國妃墓誌銘')
})

test('the blocks are numbered in reading order, columns right to left and rows top to bottom', () => {
  for (const inscription of inscriptions) {
    const own = forms.filter(form => form.inscription === inscription.id)
    let previous = { col: 1, row: 0 }
    for (const form of own) {
      expect(form.col).toBeGreaterThanOrEqual(1)
      expect(form.col).toBeLessThanOrEqual(inscription.columns)
      expect(form.row).toBeGreaterThanOrEqual(1)
      expect(form.row).toBeLessThanOrEqual(inscription.rows)
      if (form.col !== previous.col) {
        expect(form.col).toBe(previous.col + 1)
        expect(form.row).toBe(1)
      } else {
        expect(form.row).toBe(previous.row + 1)
      }
      previous = form
    }
    expect(own[0]).toMatchObject({ col: 1, row: 1 })
    expect(own.at(-1)).toMatchObject({ col: inscription.columns, row: inscription.rows })
  }
})

test('block ids are unique and in reading order', () => {
  expect(new Set(forms.map(form => form.id)).size).toBe(forms.length)
  const ids = forms.map(form => form.id)
  expect(ids.slice(0, 36)).toEqual(Array.from({ length: 36 }, (_, index) => `DZ-${String(index + 1).padStart(2, '0')}`))
  expect(ids.slice(36, 52)).toEqual(Array.from({ length: 16 }, (_, index) => `XY-${String(index + 1).padStart(2, '0')}`))
  expect(ids.slice(52, 67)).toEqual(Array.from({ length: 15 }, (_, index) => `HB-${String(index + 1).padStart(2, '0')}`))
  expect(ids.slice(67, 87)).toEqual(Array.from({ length: 20 }, (_, index) => `SW-${String(index + 1).padStart(2, '0')}`))
})

test('every block records its identification status and matches its code point', () => {
  for (const form of forms) {
    expect(form.status).toBe('identified')
    expect(form.identification).toBe(String.fromCodePoint(parseInt(form.unicode.slice(2), 16)))
    if (form.inscription === 'daozong' || form.inscription === 'xuanyi') {
      expect(form.confidence).toBe('probable')
      expect(form.basis).toContain('BabelStone')
    } else {
      expect(form.confidence).toBe('verified')
      expect(form.basis).toContain('契丹小字詞彙索引')
    }
  }
})

test('Hongben and Songwei covers hold 29 distinct code points, 19 outside Qingling Seal', () => {
  const qingling = new Set([
    ...Object.values(correspondences.blocks).map(b => b.unicode),
    ...Object.keys(correspondences.unicode_aliases),
    ...analogues.map(a => a.unicode),
  ])
  const added = forms.filter(f => f.inscription === 'hongben' || f.inscription === 'songwei')
  expect(added).toHaveLength(35)
  const distinct = new Set(added.map(f => f.unicode))
  expect(distinct.size).toBe(29)
  const missing = [...distinct].filter(cp => !qingling.has(cp))
  expect(missing).toHaveLength(19)
})
