// Keep the original sea anchor. The contacts are measured in world coordinates
// against the fixed root paths in tree.js, then expressed relative to #voru.
function shot(node, [x, y, z], direction, size) {
  return { node, anchor: [x - 3.4, y + 11.45, z - 3], direction, size }
}

export const deep = {
  id: 'voru',
  scale: 1,
  shots: {
    'map-1498-3195': shot('Voruteut', [2.94, -9.92, 3.84], [0.19, 0.08, 1], [3.8, 5.67]),
    'map-276-3189': shot('Screamers', [-5.16, -9.31, 3.95], [-0.18, 0.14, 1], [2.5, 3.85]),
    'map-336-3241': shot('Dwellers', [-3.63, -8.59, 4.39], [0.2, 0.11, 1], [2.12, 5.43]),
    'map-633-3556': shot(
      'Remains of the First Hytoth',
      [-3.29, -11.1, 4.65],
      [-0.18, 0.55, 1],
      [6.35, 4.3],
    ),
    'map-636-3644': shot('Unreality', [-3.21, -11.6, 6.74], [0.15, 0.12, 1], [2.08, 1.28]),
  },
}
