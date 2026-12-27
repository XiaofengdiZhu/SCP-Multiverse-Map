// Coordinates shared by the miniature stand, root sweep and rising stream.
// +Z faces the reader. Keep the white arch behind the three pale streams.
export const koru = [-3.83, -6.15, 4.14, 0.83]
export const lowerMarks = {
  'map-317-2642': [-3.86, -4.04, 2.07, 0.68],
  'map-286-2675': [-4.55, -4.34, 2.23, 0.46],
  'map-66-2805': [-5.79, -5.54, 2.28, 0.63],
  'scp-6747-a1': [-2.88, -4.16, 2.14, 0.47],
  'scp-3001': [-1.28, -5.045, 1.98, 0.55],
  'map-537-2948': [-3.11, -5.86, 3.65, 0.61],
  'map-423-2931': koru,
  'map-750-2525': [-0.77, -3.44, 1.53, 0.75],
  'scp-4525': [1.98, -2.82, 1.04, 0.36],
  'scp-3890': [2.32, -3.13, 1.04, 0.83],
  'map-1138-2579': [1.96, -3.96, 0.96, 0.79],
  'map-1145-2690': [2.22, -4.74, 1.11, 0.59],
  'map-1556-2678': [4.86, -4.5, 1.12, 0.81],
  'scp-3004': [5.03, -7.03, 1.55, 1.03],
}

export function lowerRoots(limb) {
  // Short offshoot at the junction below SCP-3008.
  limb(
    [
      [1.63, -2.84, 0.46, 0.116],
      [1.75, -2.98, 0.81, 0.079],
      [1.98, -2.99, 1.04, 0.04],
      [2.13, -2.98, 1.08, 0.003],
    ],
    18,
    12,
    1,
  )
  // A narrow spur for the ruins, below the blue warehouse.
  limb(
    [
      [0.83, -3.86, 0.09, 0.36],
      [1.45, -3.64, 0.51, 0.19],
      [2.23, -3.55, 0.97, 0.104],
      [2.64, -3.51, 1.05, 0.065],
      [2.94, -3.47, 1.08, 0.004],
    ],
    32,
    18,
    1,
  )
  // Shoulder under Obearwatch. The long root slopes below the Great Wastes.
  limb(
    [
      [0.34, -4.99, 0.06, 0.96],
      [1.52, -4.27, 0.35, 0.36],
      [1.8, -4.07, 0.76, 0.18],
      [1.91, -3.95, 0.86, 0.02],
    ],
    32,
    20,
    1,
  )
  limb(
    [
      [0.48, -4.58, 0.03, 0.97],
      [1.38, -5.02, 0.26, 0.94],
      [2.23, -5.96, 0.69, 0.85],
      [3.54, -7.24, 1.18, 0.74],
      [5.07, -8.05, 1.45, 0.58],
      [6.18, -8.61, 1.38, 0.48],
      [7.01, -9.45, 1.12, 0.36],
      [7.46, -10.45, 0.71, 0.27],
      [7.8, -11.48, 0.38, 0.16],
      [8.29, -12.57, 0.24, 0.04],
    ],
    104,
    32,
  )
  // The pendulum cable ends at 0.61 local units above the station.
  const [sx, sy, sz, size] = lowerMarks['map-537-2948']
  limb(
    [
      [-1.65, -5.55, 1.46, 0.27],
      [-2.25, -5.51, 2.46, 0.13],
      [sx, sy + 0.61 * size, sz, 0.058],
      [-3.27, -5.49, 3.7, 0.003],
    ],
    26,
    14,
    1,
  )
}

export function nevermeant(limb) {
  const arch = limb(
    [
      [-0.38, -5.42, 0.52, 0.88],
      [-1.55, -5.61, 1.42, 0.73],
      [-2.48, -5.25, 1.85, 0.59],
      [-3.51, -4.8, 1.94, 0.52],
      [-4.36, -4.87, 1.88, 0.49],
      [-5.48, -5.56, 1.71, 0.5],
      [-6.43, -6.96, 1.36, 0.45],
      [-6.81, -8.41, 1.22, 0.38],
      [-6.65, -9.78, 1.34, 0.29],
      [-5.73, -10.91, 1.61, 0.1],
    ],
    100,
    36,
  )
  // Loose filaments peel off the outer bend and turn back into the pale wood.
  for (let j = 0; j < 11; j++) {
    const path = []
    for (let k = 0; k <= 12; k++) {
      const { c, radius } = arch[39 + j * 3 + k * 2]
      const t = k / 12
      const theta = j * 2.4 + t * (j % 2 ? 3.7 : -4.1) + 0.55 * Math.sin(t * 13 + j)
      const spread = radius * (0.82 + (0.59 + 0.31 * Math.sin(j * 5)) * Math.sin(t * Math.PI))
      path.push([
        c.x + Math.cos(theta) * spread,
        c.y + 0.16 * Math.sin(theta),
        c.z + Math.sin(theta) * spread,
        0.012 + 0.009 * Math.sin(Math.PI * t),
      ])
    }
    limb(path, 32, 6, 1)
  }
}
