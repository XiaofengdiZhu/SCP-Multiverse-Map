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
    const source = [current, ...locales].find((l) => {
      const row = l.entries[n.id]
      return row?.slug || row?.librarySlug
    })
    if (!source) return
    const { slug, librarySlug, related } = source.entries[n.id]
    const language = t('language.' + source.id)
    const label = related
      ? 'wiki.related'
      : librarySlug
        ? 'wiki.library'
        : source === current
          ? 'wiki.local'
          : 'wiki.other'
    return {
      url: librarySlug ? 'https://wanderers-library.wikidot.com/' + librarySlug : source.wikiBase + slug,
      label: t(label, { language }),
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
    areaLines(n) {
      const entry = current.entries[n.id]
      const source = entry?.name || entry?.areaLines ? entry : fallback.entries[n.id]
      return source.areaLines ?? [source.name]
    },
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
