// Where the reader is: the page in the path (or null when unknown), the open grapheme in `?g=`, the page's query in `?q=`.
import { pageOf } from './seo.js'

/** @returns {{ page: string | null, q: string, g: string, path: string, nav: number }} */
function read() {
  const page = pageOf(location.pathname)
  const params = new URLSearchParams(location.search)
  return { page, q: params.get('q') ?? '', g: params.get('g') ?? '', path: location.pathname, nav: 0 }
}

export const route = $state(read())

/** @param {{ page: string, q: string, g: string }} next */
function href(next) {
  const params = new URLSearchParams()
  if (next.q) params.set('q', next.q)
  if (next.g) params.set('g', next.g)
  const search = params.toString()
  return `/${next.page}${search ? `?${search}` : ''}`
}

/** @param {string} page @param {string} [q] */
export function go(page, q = '') {
  history.pushState(null, '', href({ page, q, g: route.g }))
  route.page = page
  route.q = q
  route.path = `/${page}`
  route.nav += 1
  scrollTo(0, 0)
}

/** @param {string} id */
export function open(id) {
  route.g = id
  if (route.page !== null) history.replaceState(null, '', href({ page: route.page, q: route.q, g: route.g }))
}

/** Take the open grapheme out of the address and leave the rest of it as it is. */
export function close() {
  route.g = ''
  const url = new URL(location.href)
  url.searchParams.delete('g')
  history.replaceState(null, '', url)
}

/** @param {string} q */
export function setQuery(q) {
  route.q = q
  if (route.page !== null) history.replaceState(null, '', href({ page: route.page, q: route.q, g: route.g }))
}

/** @param {string} page @param {string} [q] */
export const link = (page, q = '') => href({ page, q, g: route.g })

addEventListener('popstate', () => {
  const next = read()
  next.nav = route.nav + 1
  Object.assign(route, next)
})
