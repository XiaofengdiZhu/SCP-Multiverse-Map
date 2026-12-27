import { searchable } from './src/core/i18n.js'
import { singleLine } from './editor.js'
const normalize = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·—_.-]+/g, '')
export function searchIndex(nodes, onChange, onVisualChange) {
  const records = nodes.map((n) => ({
    n,
    title: normalize(
      [searchable(n, 'name'), n.id.startsWith('map-') ? '' : n.id, searchable(n, 'aliases')].join('|'),
    ),
    body: normalize(searchable(n, 'description')),
  }))
  let matches = nodes
  const editor = singleLine(
    document.querySelector('#space'),
    (query) => {
      const key = normalize(query)
      const hits = [],
        others = []
      for (const r of records) {
        if (r.title.includes(key)) hits.push(r.n)
        else if (r.body.includes(key)) others.push(r.n)
      }
      matches = hits.concat(others)
      onChange()
    },
    onVisualChange,
  )
  Object.defineProperty(editor, 'results', { get: () => matches })
  return editor
}
