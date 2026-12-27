import { locales } from '../../locales/index.js'
const fallback = locales[0]
export function createI18n(preferred) {
  let current =
    locales.find((l) => l.id === preferred) ||
    locales.find((l) => l.id.split('-')[0] === preferred?.split('-')[0]) ||
    fallback
  const next = () => locales[(locales.indexOf(current) + 1) % locales.length]
  function t(key, params = {}) {
    const template = current.messages[key] ?? fallback.messages[key] ?? key
    return template.replace(/\{(\w+)\}/g, (m, k) => params[k] ?? m)
  }
  function read(n, field) {
    return current.entries[n.id]?.[field] || fallback.entries[n.id]?.[field] || ''
  }
  function wiki(n) {
    const entry = [current, ...locales].find((l) => l.entries[n.id]?.slug)
    if (entry)
      return {
        url: entry.wikiBase + entry.entries[n.id].slug,
        label: t(entry === current ? 'wiki.local' : 'wiki.other', {
          language: current.messages['language.' + entry.id] || entry.short,
        }),
      }
  }
  return {
    t,
    next,
    get locale() {
      return current.id
    },
    cycle() {
      current = next()
    },
    name: (n) => read(n, 'name'),
    description: (n) => read(n, 'description'),
    wiki,
  }
}
export function searchable(node, field) {
  return locales
    .map((l) => l.entries[node.id]?.[field])
    .filter(Boolean)
    .join('|')
}
