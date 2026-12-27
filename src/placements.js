import { placeRegion, court, scarlet } from './regions.js'
import { afterlifeRegion } from './afterlife.js'
import { deep } from './abyss-region.js'
import { landmarks, ideas } from '../noosphere.js'

// Legacy index entries have bookmarks but no mark in the original drawing.
export const mapped = (n) => n.id !== 'scp-239' && n.id !== 'scp-999'

const portraits = {
  mainline: ['mainline', 'Mainline', [0.09, 0.21, 1], [3, 2.45]],
  serpent: ['serpent', 'Serpent head', [0.03, 0.59, 1], [2.52, 1.89]],
  'map-655-1946': ['serpent', 'map-655-1946', [-0.35, 0.08, 1], [1.2, 1.05]],
  'scp-6000': ['serpent', 'Serpent head', [-0.75, 0.59, 1], [1.7, 1.2], [-3.04, 5.91, 1.68]],
  'scp-5024': ['serpent', 'scp-5024', [0.2, 0.1, 1], [1.08, 0.85]],
}

export function placeAtlas(nodes) {
  for (const n of nodes) if (landmarks[n.id]) [n.x, n.y, n.z] = landmarks[n.id]
  for (const region of [ideas, afterlifeRegion, deep, scarlet]) placeRegion(region, nodes)
  const courtOrigin = placeRegion(court, nodes)
  for (const [id, [region, node, direction, size, anchor]] of Object.entries(portraits)) {
    const n = nodes.find((n) => n.id === id)
    if (anchor) [n.x, n.y, n.z] = anchor
    Object.assign(n, { region, scale: 1, shot: { node, direction, size } })
  }
  const major = [
    'tree',
    'serpent',
    'king',
    'alagadda',
    'corbenic',
    'mainline',
    ...Object.keys(landmarks),
  ]
  const core = major.map((id) => nodes.find((n) => n.id === id))
  const minor = nodes.filter((n) => !major.includes(n.id))
  const miniatures = minor.filter((n) => mapped(n) && !n.region)
  return { courtOrigin, major, core, minor, miniatures }
}
