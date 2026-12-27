import { expect, test } from 'bun:test'
import en from '../messages/en.json'
import ja from '../messages/ja.json'
import zhHans from '../messages/zh-Hans.json'
import zhHant from '../messages/zh-Hant.json'
import ko from '../messages/ko.json'

const CATALOGUES = { en, ja, 'zh-Hans': zhHans, 'zh-Hant': zhHant, ko }

/** @param {string} text */
const placeholders = text => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort()

for (const [locale, catalogue] of Object.entries(CATALOGUES)) {
  test(`${locale} keeps the keys in the order of English`, () => {
    expect(Object.keys(catalogue)).toEqual(Object.keys(en))
  })

  test(`${locale} has a text for every key, with the placeholders of English`, () => {
    for (const [key, text] of Object.entries(catalogue)) {
      expect(text.trim(), key).not.toBe('')
      expect(placeholders(text), key).toEqual(placeholders(/** @type {Record<string, string>} */ (en)[key]))
    }
  })
}
