/**
 * @typedef {import('./track.js').Segment} Segment
 */

/**
 * How a road surface other than the stage's own is painted. For water, `rut` is the ripple highlight and `roadEdge`
 * the foam and shore.
 * @typedef {object} RoadPaint
 * @property {string[]} road two shades the surface is dithered from
 * @property {string} rut
 * @property {string} roadEdge
 */

/**
 * The colors of a stage's ground and scenery.
 * @typedef {object} Palette
 * @property {string[]} grass two or more shades the off-road field is dithered from (grass, snow or quay cobbles),
 * darkest first
 * @property {string} verge
 * @property {string[]} road two shades the road surface is dithered from
 * @property {string} rut the darker wheel tracks
 * @property {string} roadEdge
 * @property {Partial<Record<'tarmac' | 'gravel' | 'snow' | 'water', RoadPaint>>} [paints] how the road looks where its
 * surface is not the stage's own, which keeps using `road`, `rut` and `roadEdge`
 * @property {string} sky the color behind everything, where the ground has not loaded
 * @property {string[]} foliage pine needles, darkest first
 * @property {string} trunk
 * @property {string[]} stone rock, darkest first
 * @property {string} board corner marker board face
 * @property {string} chevron corner marker arrow
 * @property {string[]} snow settled snow and snow banks, darkest first
 * @property {string[]} wall quay wall masonry: mortar first, the capping course last
 * @property {string} crate
 * @property {string} crateBand
 * @property {string} bollard
 * @property {string} bollardBand
 * @property {string} shadow
 */

/**
 * A line of pieces set along the road rather than scattered: one every `step` metres of road at `offset` metres
 * beyond the road edge, turned to run with the road, in stretches that cover about `coverage` of the road.
 * @typedef {object} SceneryRun
 * @property {string} kind
 * @property {number} step
 * @property {number} offset
 * @property {number} coverage from 0 to 1
 */

/**
 * Something along the road, at `at` metres from its start. A crest, jump or water crossing spans `length` metres; a
 * surface change holds from `at` until the next one.
 * @typedef {{ kind: 'crest' | 'jump' | 'water', at: number, length: number }
 *   | { kind: 'surface', at: number, surface: 'tarmac' | 'gravel' | 'snow' }} Feature
 */

/**
 * @typedef {object} Stage
 * @property {string} id
 * @property {string} name
 * @property {'tarmac' | 'gravel' | 'snow'} surface
 * @property {number} roadWidth metres
 * @property {number} seed fixes where the scenery goes
 * @property {Segment[]} segments
 * @property {Feature[]} features sorted by `at`
 * @property {Palette} palette
 * @property {{ spacing: number, kinds: { kind: string, weight: number }[], runs?: SceneryRun[] }} scenery `spacing`
 * is metres of road between tries to place a piece on each side
 * @property {{ gold: number, silver: number, bronze: number }} referenceSpeedsKmh average speeds the medal times
 * are set from
 */

/** @type {(length: number) => Segment} */
const straight = (length) => ({ kind: 'straight', length })
/** @type {(grade: 1 | 2 | 3 | 4 | 5 | 6 | 'hairpin', angle: number) => Segment} */
const left = (grade, angle) => ({ kind: 'turn', direction: 'left', grade, angle })
/** @type {(grade: 1 | 2 | 3 | 4 | 5 | 6 | 'hairpin', angle: number) => Segment} */
const right = (grade, angle) => ({ kind: 'turn', direction: 'right', grade, angle })

/** @type {Stage} */
export const PINE_RIDGE = {
  id: 'pine-ridge',
  name: 'Pine Ridge',
  surface: 'gravel',
  roadWidth: 8,
  seed: 4127,
  segments: [
    straight(70),
    right(4, 50),
    straight(40),
    left(3, 80),
    straight(30),
    right(5, 40),
    straight(160),
    right(2, 90),
    straight(25),
    left(2, 85),
    straight(60),
    left(6, 30),
    straight(50),
    right('hairpin', 175),
    straight(45),
    left(4, 70),
    straight(35),
    right(3, 60),
    straight(15),
    left(3, 60),
    straight(70),
    left(1, 100),
    straight(40),
    right(5, 55),
    straight(80),
    left('hairpin', 170),
    straight(40),
    right(4, 80),
    straight(30),
    left(5, 45),
    straight(60),
    right(2, 75),
    straight(120),
  ],
  features: [
    { kind: 'crest', at: 330, length: 14 },
    { kind: 'jump', at: 1514, length: 16 },
  ],
  palette: {
    grass: ['#3f6b2c', '#4b7a33', '#5a8a3b'],
    verge: '#7f8f45',
    road: ['#b49a6e', '#a88d62'],
    rut: '#8f7752',
    roadEdge: '#9a8258',
    sky: '#4b7a33',
    foliage: ['#1f4a2e', '#2b5e38', '#3a7343'],
    trunk: '#6a4a30',
    stone: ['#6f6c66', '#8b877e', '#a7a297'],
    board: '#f4ead5',
    chevron: '#e4572e',
    snow: ['#d9dcd2', '#e8eadf', '#f6f6ef'],
    wall: ['#5f5b55', '#7c776e', '#9a958a'],
    crate: '#a8743a',
    crateBand: '#6b4423',
    bollard: '#3b4a5a',
    bollardBand: '#e9c46a',
    shadow: 'rgba(16, 28, 14, 0.35)',
  },
  scenery: {
    spacing: 7,
    kinds: [
      { kind: 'pine', weight: 7 },
      { kind: 'rock', weight: 1 },
    ],
  },
  referenceSpeedsKmh: { gold: 84, silver: 76, bronze: 68 },
}

/** @type {Stage} */
export const FROSTLINE = {
  id: 'frostline',
  name: 'Frostline',
  surface: 'snow',
  roadWidth: 8,
  seed: 6203,
  segments: [
    straight(80),
    right(5, 40),
    straight(60),
    left(4, 65),
    straight(30),
    left(3, 50),
    straight(120),
    right(2, 95),
    straight(35),
    left(1, 90),
    straight(55),
    right('hairpin', 170),
    straight(60),
    left(5, 50),
    straight(100),
    right(4, 60),
    straight(20),
    left(4, 60),
    straight(50),
    left(3, 75),
    straight(40),
    right(6, 35),
    straight(90),
    left('hairpin', 165),
    straight(50),
    right(3, 70),
    straight(160),
  ],
  features: [
    { kind: 'surface', at: 520, surface: 'gravel' },
    { kind: 'surface', at: 1130, surface: 'tarmac' },
  ],
  palette: {
    grass: ['#c4d3e4', '#d6e2ef', '#e9f1f9'],
    verge: '#9fb7d3',
    road: ['#a3afbf', '#97a4b6'],
    rut: '#6b7a91',
    roadEdge: '#8896ab',
    paints: {
      gravel: { road: ['#a39579', '#968870'], rut: '#7a6d56', roadEdge: '#85795f' },
      tarmac: { road: ['#515a68', '#49525f'], rut: '#3b434f', roadEdge: '#c4d3e4' },
    },
    sky: '#d6e2ef',
    foliage: ['#16363b', '#1f4a49', '#2b5e57'],
    trunk: '#4a3a36',
    stone: ['#566478', '#76869b', '#9cabc0'],
    board: '#f4ead5',
    chevron: '#e4572e',
    snow: ['#c9dcef', '#e2eef9', '#ffffff'],
    wall: ['#566478', '#76869b', '#9cabc0'],
    crate: '#8a6a4a',
    crateBand: '#5a432d',
    bollard: '#3b4a5a',
    bollardBand: '#e9c46a',
    shadow: 'rgba(24, 44, 96, 0.38)',
  },
  scenery: {
    spacing: 7,
    kinds: [
      { kind: 'snow-pine', weight: 6 },
      { kind: 'bank', weight: 2 },
    ],
  },
  referenceSpeedsKmh: { gold: 82, silver: 74, bronze: 66 },
}

/** @type {Stage} */
export const HARBOUR_RUN = {
  id: 'harbour-run',
  name: 'Harbour Run',
  surface: 'tarmac',
  roadWidth: 8,
  seed: 8841,
  segments: [
    straight(100),
    right(1, 90),
    straight(35),
    left(1, 90),
    straight(60),
    right(2, 80),
    straight(20),
    left(2, 80),
    straight(140),
    right(3, 65),
    straight(30),
    right(3, 65),
    straight(45),
    left('hairpin', 175),
    straight(50),
    right(2, 90),
    straight(40),
    right(2, 90),
    straight(70),
    left(4, 60),
    straight(25),
    right(4, 60),
    straight(60),
    left(1, 100),
    straight(80),
    right(5, 45),
    straight(50),
    left(3, 60),
    straight(40),
    right(2, 50),
    straight(100),
  ],
  features: [{ kind: 'water', at: 370, length: 30 }],
  palette: {
    grass: ['#8a7f6c', '#9a8f7a', '#ab9f88'],
    verge: '#625c50',
    road: ['#4b4f57', '#43474f'],
    rut: '#3a3d44',
    roadEdge: '#d4cfbf',
    paints: {
      water: { road: ['#3f7fa6', '#4a8db5'], rut: '#9fd0e8', roadEdge: '#d9ecf5' },
    },
    sky: '#9a8f7a',
    foliage: ['#2e5a45', '#3b6b4f', '#4b7d5b'],
    trunk: '#6a4a30',
    stone: ['#6f6c66', '#8b877e', '#a7a297'],
    board: '#f4ead5',
    chevron: '#e4572e',
    snow: ['#d9dcd2', '#e8eadf', '#f6f6ef'],
    wall: ['#3f464f', '#5b6571', '#7e8a96'],
    crate: '#b07a3c',
    crateBand: '#6b4423',
    bollard: '#2f3d4d',
    bollardBand: '#e9c46a',
    shadow: 'rgba(18, 24, 40, 0.36)',
  },
  scenery: {
    spacing: 22,
    kinds: [{ kind: 'crate', weight: 1 }],
    runs: [
      { kind: 'wall', step: 4, offset: 3, coverage: 0.65 },
      { kind: 'bollard', step: 10, offset: 1.9, coverage: 0.5 },
    ],
  },
  referenceSpeedsKmh: { gold: 103, silver: 93, bronze: 83 },
}

/** Every stage, in the order they are offered. */
export const STAGES = [PINE_RIDGE, FROSTLINE, HARBOUR_RUN]
