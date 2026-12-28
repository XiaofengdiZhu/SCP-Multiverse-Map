import { narrativeAreas } from './worlds/narratives.js'

// Each quadratic baseline is relative to its existing catalogue anchor.
// Camera dimensions are in world units, independent of the miniature's scale.
export const areas = {
  ...narrativeAreas,
  'map-317-2642': {
    curve: [
      [-4.1, -0.8, -0.4],
      [-2.15, 1.46, 0.3],
      [0.22, 0.36, 0.1],
    ],
    overview: { offset: [-0.32, -1.14, 0], size: [6.9, 4.7] },
    style: 'mist',
  },
  'map-1556-2678': {
    curve: [
      [-0.1, 0.07, 0],
      [2.35, 0.07, 0],
      [4.8, 0.07, 0],
    ],
    overview: { offset: [-0.08, -0.23, 0], size: [4.5, 3.96] },
    style: 'wastes',
  },
  'map-1012-1049': {
    curve: [
      [-1.87, -1.08, -0.12],
      [-0.05, 0.58, 0.36],
      [1.92, 2.48, 0.75],
    ],
    overview: { offset: [0.63, 0.47, 0], size: [6.2, 5.7] },
    style: 'branch',
  },
  'map-640-657': {
    style: 'dream',
    curve: [
      [-1.32, -1.53, 0],
      [-0.55, 0.79, 0.24],
      [0.58, 2.25, 0],
    ],
    overview: { offset: [0.79, 0.48, -0.37], size: [4.6, 4.7] },
  },
  'map-1395-1294': {
    style: 'branch',
    curve: [
      [-0.7, -1.42, 0.15],
      [2.37, -0.75, -0.42],
      [3.52, 1.98, -1.21],
    ],
    overview: { offset: [-0.52, 1, -1], size: [6.7, 5.12] },
  },
  voru: {
    style: 'sea',
    // Voru's catalogue anchor is 0.9 above the sea at y = -12.35.
    curve: [
      [4.1, -0.9, -6],
      [8.1, -0.9, -6],
      [12.1, -0.9, -6],
    ],
  },
  'map-633-3556': {
    horizontal: true,
    style: 'mist',
    curve: [
      [-8.9, 0.96, 0],
      [-5.9, 0.96, 0],
      [-2.9, 0.96, 0],
    ],
  },
  alagadda: {
    horizontal: true,
    compactAbove: true,
    style: 'gold',
    curve: [
      [-4.85, -0.68, 0],
      [-2.95, -0.68, 0],
      [-1.05, -0.68, 0],
    ],
  },
  corbenic: {
    style: 'grove',
    curve: [
      [-0.18, 1.44, 0],
      [1.81, 1.13, 0.07],
      [3.47, 0.21, 0.06],
    ],
  },
  'map-162-1264': {
    style: 'mind',
    curve: [
      [1.05, -0.45, 0.1],
      [2.65, 0.22, 0],
      [3.75, 1.91, -0.47],
    ],
  },
  'map-66-1537': {
    style: 'mind',
    curve: [
      [-4.17, 0.55, -0.52],
      [-2.68, -0.51, 0.02],
      [-1.13, -1.01, 0.1],
    ],
  },
  mainline: {
    style: 'gold',
    curve: [
      [1.5, 0.46, 0],
      [3.43, 0.39, 0.07],
      [5.36, 0.36, 0],
    ],
  },
  'map-672-885': {
    style: 'grove',
    curve: [
      [-2, 1.28, -0.1],
      [-1, 0.04, 0.43],
      [-0.5, -1.58, 0],
    ],
    overview: { offset: [-0.91, 0.09, 0], size: [4.45, 4.1] },
    detail: true,
  },
  'map-1342-857': {
    style: 'branch',
    curve: [
      [-0.2, 0.32, 0.2],
      [1.12, 0.69, 0.38],
      [2.52, 0.51, 0],
    ],
    overview: { offset: [0.1, 0.2, 0], size: [3.82, 3.37] },
    detail: true,
  },
  'map-1232-865': {
    style: 'branch',
    curve: [
      [-1.06, 0.63, 0.16],
      [0.02, 0.43, 0.24],
      [0.82, 0.36, 0.14],
    ],
    overview: { offset: [0, 0, 0], size: [3.08, 2.81] },
    detail: true,
  },
  'map-203-1104': {
    style: 'mind',
    curve: [
      [-3.5, 0.77, -0.22],
      [-1.84, 0.92, 0.07],
      [-0.34, 0.67, 0],
    ],
    detail: true,
  },
  'map-1500-1967': {
    style: 'grove',
    curve: [
      [0.12, 0.77, 0],
      [1.5, 0.79, 0.1],
      [2.83, 0.82, 0.1],
    ],
    detail: true,
  },
  'map-286-2675': {
    below: 'map-317-2642',
    overview: { offset: [0, 0, 0], size: [2.68, 2.34] },
  },
  'map-636-3644': {
    style: 'dream',
    curve: [
      [-1.92, -0.28, 0],
      [0, -0.69, 0.12],
      [1.87, -0.35, 0.08],
    ],
    detail: true,
  },
}
