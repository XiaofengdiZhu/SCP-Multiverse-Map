import { locales } from './locales/index.js'

// Use the base language so switching languages preserves index order and label priority.
export function orderCatalog(core, minor) {
  const base = locales[0].entries
  const priority = (n) => (n.id.startsWith('scp-') ? 2 : base[n.id]?.description ? 1 : 0)
  const compare = new Intl.Collator(locales[0].id, { numeric: true }).compare
  const ranked = minor
    .slice()
    .sort(
      (a, b) => priority(b) - priority(a) || compare(base[a.id]?.name ?? a.id, base[b.id]?.name ?? b.id),
    )
  return {
    ordered: [...core, ...ranked],
    labelOrder: [
      ...core,
      ...ranked.filter((n) => priority(n) === 1),
      ...ranked.filter((n) => priority(n) !== 1),
    ],
  }
}
