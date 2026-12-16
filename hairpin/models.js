import { roadPaintAt } from './ground.js'
import { hashCell } from './math.js'
import { PX_PER_METRE } from './units.js'
import { createModel, fillBox, getVoxel, setVoxel, shadeColor } from './voxel.js'

/**
 * @typedef {import('./voxel.js').VoxelModel} VoxelModel
 */

const TAIL_LIGHT = '#b3261e'
const PINE_SIZES = [
  { width: 9, height: 14 },
  { width: 11, height: 17 },
  { width: 13, height: 21 },
]
const ROCK_SIZES = [
  { width: 7, depth: 6, height: 4 },
  { width: 10, depth: 8, height: 6 },
]
const BANK_SIZES = [
  { width: 14, depth: 8, height: 4 },
  { width: 18, depth: 10, height: 5 },
]
const WALL = { width: 12, depth: 3, height: 5 }
const BOLLARD = { width: 3, depth: 3, height: 5, bandLayer: 3 }
const CRATE_SIZES = [
  { width: 5, depth: 5, height: 5 },
  { width: 8, depth: 6, height: 6 },
]
const TRUNK_LAYERS = 3
const RAMP_HEIGHT = 5
const RAMP_STRIPE_WIDTH = 2
const RAMP_LIP_ROWS = 2
const PLANK_ROWS = 4
const CREST_HEIGHT = 3
const CREST_FAR_SLOPE_SHADE = 1.04
const CREST_NEAR_SLOPE_SHADE = 0.94
const MARKER_WIDTH = 7
const MARKER_ROWS = [2, 3, 4, 5, 6]

/**
 * The Midge: a short hatchback with a stripe down its middle, facing the front of the model (low y).
 * @param {import('./cars.js').Car['colors']} colors
 * @returns {VoxelModel}
 */
export function buildMidgeModel({ body, trim, glass, tyre, lamp }) {
  const model = createModel(7, 12, 5)
  fillBox(model, [1, 0, 0], [5, 11, 0], tyre)
  for (const y of [1, 8]) {
    fillBox(model, [0, y, 0], [0, y + 2, 1], tyre)
    fillBox(model, [6, y, 0], [6, y + 2, 1], tyre)
  }
  fillBox(model, [1, 0, 1], [5, 11, 1], body)
  fillBox(model, [0, 0, 2], [6, 11, 2], body)
  fillBox(model, [3, 0, 2], [3, 3, 2], trim)
  setVoxel(model, [1, 0, 2], lamp)
  setVoxel(model, [5, 0, 2], lamp)
  setVoxel(model, [1, 11, 2], TAIL_LIGHT)
  setVoxel(model, [5, 11, 2], TAIL_LIGHT)
  fillBox(model, [1, 3, 3], [5, 10, 3], glass)
  fillBox(model, [1, 5, 3], [5, 8, 3], body)
  fillBox(model, [1, 4, 4], [5, 10, 4], body)
  fillBox(model, [3, 4, 4], [3, 10, 4], trim)
  return model
}

/**
 * The Badger: a tall, wide, boxy four-wheel drive with chunky wheels that stand proud of the body, a bull bar, a
 * roof rack and a spare on the tail, facing the front of the model (low y).
 * @param {import('./cars.js').Car['colors']} colors
 * @returns {VoxelModel}
 */
export function buildBadgerModel({ body, trim, glass, tyre, lamp }) {
  const model = createModel(9, 14, 8)
  fillBox(model, [2, 0, 0], [6, 13, 0], tyre)
  for (const y of [1, 9]) {
    fillBox(model, [0, y, 0], [1, y + 3, 2], tyre)
    fillBox(model, [7, y, 0], [8, y + 3, 2], tyre)
  }
  fillBox(model, [1, 0, 1], [7, 13, 2], body)
  fillBox(model, [0, 0, 3], [8, 13, 3], body)
  fillBox(model, [1, 0, 2], [7, 0, 2], trim)
  setVoxel(model, [1, 0, 3], lamp)
  setVoxel(model, [7, 0, 3], lamp)
  setVoxel(model, [1, 13, 3], TAIL_LIGHT)
  setVoxel(model, [7, 13, 3], TAIL_LIGHT)
  fillBox(model, [1, 4, 4], [7, 11, 5], glass)
  for (const x of [1, 7]) {
    for (const y of [4, 11]) fillBox(model, [x, y, 4], [x, y, 5], body)
  }
  fillBox(model, [1, 4, 6], [7, 11, 6], body)
  fillBox(model, [2, 5, 7], [2, 10, 7], trim)
  fillBox(model, [6, 5, 7], [6, 10, 7], trim)
  fillBox(model, [3, 12, 4], [5, 12, 5], tyre)
  return model
}

/**
 * The Kestrel: a long, low rear-drive coupe with twin stripes down a long bonnet, the cabin set back and a wing on
 * the tail, facing the front of the model (low y).
 * @param {import('./cars.js').Car['colors']} colors
 * @returns {VoxelModel}
 */
export function buildKestrelModel({ body, trim, glass, tyre, lamp }) {
  const model = createModel(7, 15, 4)
  fillBox(model, [1, 0, 0], [5, 14, 0], tyre)
  for (const y of [1, 11]) {
    fillBox(model, [0, y, 0], [0, y + 2, 1], tyre)
    fillBox(model, [6, y, 0], [6, y + 2, 1], tyre)
  }
  fillBox(model, [1, 0, 1], [5, 14, 1], body)
  fillBox(model, [0, 0, 2], [6, 14, 2], body)
  for (const x of [2, 4]) fillBox(model, [x, 0, 2], [x, 5, 2], trim)
  setVoxel(model, [0, 0, 2], lamp)
  setVoxel(model, [6, 0, 2], lamp)
  setVoxel(model, [1, 14, 2], TAIL_LIGHT)
  setVoxel(model, [5, 14, 2], TAIL_LIGHT)
  fillBox(model, [1, 6, 3], [5, 11, 3], glass)
  fillBox(model, [2, 7, 3], [4, 10, 3], body)
  fillBox(model, [0, 13, 3], [6, 14, 3], trim)
  return model
}

/**
 * A pine: a short trunk under tiers of needles that narrow to a point. Variants 0 to 2 grow taller.
 * @param {number} variant
 * @param {import('./stages.js').Palette} palette
 * @returns {VoxelModel}
 */
export function buildPineModel(variant, { foliage, trunk }) {
  const { width, height } = PINE_SIZES[variant]
  const model = createModel(width, width, height)
  const middle = (width - 1) / 2
  fillBox(
    model,
    [Math.floor(middle), Math.floor(middle), 0],
    [Math.ceil(middle), Math.ceil(middle), TRUNK_LAYERS],
    trunk,
  )
  for (let z = TRUNK_LAYERS - 1; z < height; z += 1) {
    const climb = (z - TRUNK_LAYERS + 1) / (height - TRUNK_LAYERS + 1)
    const tier = (z - TRUNK_LAYERS + 1) % 4 === 0 ? 0.9 : 0
    fillDisc(model, z, middle, (1 - climb) * (middle + 0.5) + tier, (x, y) => pickNeedle(foliage, x, y, z))
  }
  return model
}

function pickNeedle(foliage, x, y, z) {
  return foliage[Math.floor(hashCell(x * 7 + z, y * 13 - z, 31) * foliage.length)]
}

function fillDisc(model, z, middle, radius, colorAt) {
  for (let y = 0; y < model.depth; y += 1) {
    for (let x = 0; x < model.width; x += 1) {
      if (Math.hypot(x - middle, y - middle) <= radius) setVoxel(model, [x, y, z], colorAt(x, y))
    }
  }
}

/**
 * A rounded boulder, flatter on top. Variant 0 is small, 1 is large.
 * @param {number} variant
 * @param {import('./stages.js').Palette} palette
 * @returns {VoxelModel}
 */
export function buildRockModel(variant, { stone }) {
  return buildMound(ROCK_SIZES[variant], stone)
}

function buildMound({ width, depth, height }, shades) {
  const model = createModel(width, depth, height)
  for (let z = 0; z < height; z += 1) {
    for (let y = 0; y < depth; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const reach = ((x - (width - 1) / 2) / (width / 2)) ** 2 + ((y - (depth - 1) / 2) / (depth / 2)) ** 2
        const lift = (z / height) ** 2
        const isInside = reach + lift <= 1 - hashCell(x, y, z) * 0.18
        if (isInside)
          setVoxel(
            model,
            [x, y, z],
            shades[Math.min(shades.length - 1, Math.floor((z / height) * shades.length + hashCell(y, x, z) * 0.8))],
          )
      }
    }
  }
  return model
}

/**
 * A pine with snow settled on every tier: each needle voxel with open sky above it turns to a snow shade. Variants 0
 * to 2 grow taller.
 * @param {number} variant
 * @param {import('./stages.js').Palette} palette
 * @returns {VoxelModel}
 */
export function buildSnowPineModel(variant, palette) {
  const model = buildPineModel(variant, palette)
  for (let z = TRUNK_LAYERS; z < model.height; z += 1) {
    for (let y = 0; y < model.depth; y += 1) {
      for (let x = 0; x < model.width; x += 1) {
        const isNeedle = getVoxel(model, [x, y, z]) !== null
        const isOpenAbove = getVoxel(model, [x, y, z + 1]) === null
        if (isNeedle && isOpenAbove) setVoxel(model, [x, y, z], pickNeedle(palette.snow, x, y, z))
      }
    }
  }
  return model
}

/**
 * A low, wide drift of snow beside the road. Variant 0 is small, 1 is large.
 * @param {number} variant
 * @param {import('./stages.js').Palette} palette
 * @returns {VoxelModel}
 */
export function buildBankModel(variant, { snow }) {
  return buildMound(BANK_SIZES[variant], snow)
}

/**
 * A length of stone quay wall, long across the model's x axis, with mortar lines and a lighter capping course.
 * @param {import('./stages.js').Palette} palette
 * @returns {VoxelModel}
 */
export function buildWallModel({ wall }) {
  const { width, depth, height } = WALL
  const model = createModel(width, depth, height)
  for (let z = 0; z < height - 1; z += 1) {
    for (let y = 0; y < depth; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const isMortar = (x + (z % 2) * 2) % 4 === 0
        setVoxel(model, [x, y, z], isMortar ? wall[0] : wall[1 + Math.floor(hashCell(x, y, z) * (wall.length - 2))])
      }
    }
  }
  fillBox(model, [0, 0, height - 1], [width - 1, depth - 1, height - 1], wall.at(-1))
  return model
}

/**
 * A mooring bollard: a squat rounded post with a painted band near the top.
 * @param {import('./stages.js').Palette} palette
 * @returns {VoxelModel}
 */
export function buildBollardModel({ bollard, bollardBand }) {
  const { width, depth, height, bandLayer } = BOLLARD
  const model = createModel(width, depth, height)
  const last = [width - 1, depth - 1]
  for (const [fromX, fromY, toX, toY] of [
    [1, 0, 1, last[1]],
    [0, 1, last[0], 1],
  ]) {
    fillBox(model, [fromX, fromY, 0], [toX, toY, height - 1], bollard)
    fillBox(model, [fromX, fromY, bandLayer], [toX, toY, bandLayer], bollardBand)
  }
  return model
}

/**
 * A wooden shipping crate with darker corner posts and a frame round its lid. Variant 0 is small, 1 is large.
 * @param {number} variant
 * @param {import('./stages.js').Palette} palette
 * @returns {VoxelModel}
 */
export function buildCrateModel(variant, { crate, crateBand }) {
  const { width, depth, height } = CRATE_SIZES[variant]
  const model = createModel(width, depth, height)
  fillBox(model, [0, 0, 0], [width - 1, depth - 1, height - 1], crate)
  for (const x of [0, width - 1]) {
    for (const y of [0, depth - 1]) fillBox(model, [x, y, 0], [x, y, height - 1], crateBand)
  }
  for (let y = 0; y < depth; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const isRim = x === 0 || y === 0 || x === width - 1 || y === depth - 1
      if (isRim) setVoxel(model, [x, y, height - 1], crateBand)
    }
  }
  return model
}

/**
 * A corner marker: a board on two posts with chevrons that point the way the road turns.
 * @param {'left' | 'right'} direction
 * @param {import('./stages.js').Palette} palette
 * @returns {VoxelModel}
 */
export function buildMarkerModel(direction, { board, chevron, trunk }) {
  const model = createModel(MARKER_WIDTH, 1, MARKER_ROWS.at(-1) + 1)
  fillBox(model, [1, 0, 0], [1, 0, 1], trunk)
  fillBox(model, [5, 0, 0], [5, 0, 1], trunk)
  fillBox(model, [0, 0, MARKER_ROWS[0]], [MARKER_WIDTH - 1, 0, MARKER_ROWS.at(-1)], board)
  for (const z of MARKER_ROWS) {
    const step = 2 - Math.abs(z - 4)
    for (const x of [1 + step, 3 + step]) {
      setVoxel(model, [direction === 'right' ? x : MARKER_WIDTH - 1 - x, 0, z], chevron)
    }
  }
  return model
}

/**
 * A jump ramp across the road, a wedge of planks that climbs toward the front of the model (low y) to a lip, with
 * chevron stripes down both sides and a board colored edge on the lip. Each metre of `length` is `PX_PER_METRE` voxels
 * deep, and it spans the whole road.
 * @param {number} length metres
 * @param {number} roadWidth metres
 * @param {import('./stages.js').Palette} palette
 * @returns {VoxelModel}
 */
export function buildRampModel(length, roadWidth, { crate, crateBand, chevron, board }) {
  const depth = Math.round(length * PX_PER_METRE)
  const width = Math.round(roadWidth * PX_PER_METRE)
  const model = createModel(width, depth, RAMP_HEIGHT)
  for (let y = 0; y < depth; y += 1) {
    const height = Math.ceil((RAMP_HEIGHT * (depth - y)) / depth)
    for (let x = 0; x < width; x += 1) {
      const isStripe = x < RAMP_STRIPE_WIDTH || x >= width - RAMP_STRIPE_WIDTH
      const plank = y % PLANK_ROWS === 0 ? crateBand : crate
      const color = y < RAMP_LIP_ROWS ? board : plank
      fillBox(model, [x, y, 0], [x, y, height - 1], isStripe ? chevron : color)
    }
  }
  return model
}

/**
 * A low, smooth hump across the road, rising from nothing at both ends to its top in the middle, painted like the
 * road it sits on, with ruts and an edge, and lighter on the half beyond the top than on the half before it.
 * Each metre of `length` is `PX_PER_METRE` voxels deep, and it spans the whole road.
 * @param {number} length metres
 * @param {number} roadWidth metres
 * @param {import('./stages.js').Palette} palette
 * @returns {VoxelModel}
 */
export function buildCrestModel(length, roadWidth, palette) {
  const depth = Math.round(length * PX_PER_METRE)
  const width = Math.round(roadWidth * PX_PER_METRE)
  const model = createModel(width, depth, CREST_HEIGHT)
  for (let y = 0; y < depth; y += 1) {
    const height = Math.round((CREST_HEIGHT * (1 - Math.cos((2 * Math.PI * (y + 0.5)) / depth))) / 2)
    for (let x = 0; x < width; x += 1) {
      const offset = Math.abs(x + 0.5 - width / 2) / PX_PER_METRE
      const paint = roadPaintAt(palette, roadWidth, offset, hashCell(x, y, 0), hashCell(x, y, 1))
      const slope = y < depth / 2 ? CREST_FAR_SLOPE_SHADE : CREST_NEAR_SLOPE_SHADE
      for (let z = 0; z < height; z += 1) {
        setVoxel(model, [x, y, z], shadeColor(paint, slope))
      }
    }
  }
  return model
}

/** @type {Record<string, (length: number, roadWidth: number, palette: import('./stages.js').Palette) => VoxelModel>} */
const FEATURE_BUILDERS = { jump: buildRampModel, crest: buildCrestModel }

/**
 * @param {import('./stages.js').Feature} feature
 * @returns {feature is Extract<import('./stages.js').Feature, { length: number }>}
 */
function hasModel(feature) {
  return feature.kind in FEATURE_BUILDERS
}

/**
 * The model of every crest and jump a stage has, each with the feature it stands for.
 * @param {import('./stages.js').Stage} stage
 * @returns {{ feature: Extract<import('./stages.js').Feature, { length: number }>, model: VoxelModel }[]}
 */
export function buildFeatureModels({ features, roadWidth, palette }) {
  return features.filter(hasModel).map((feature) => ({
    feature,
    model: FEATURE_BUILDERS[feature.kind](feature.length, roadWidth, palette),
  }))
}

/**
 * Every scenery model a stage draws, by the piece kind that `scenery.js` places, one model per variant.
 * @param {import('./stages.js').Palette} palette
 * @returns {Record<string, VoxelModel[]>}
 */
export function buildSceneryModels(palette) {
  return {
    pine: PINE_SIZES.map((_, variant) => buildPineModel(variant, palette)),
    rock: ROCK_SIZES.map((_, variant) => buildRockModel(variant, palette)),
    'snow-pine': PINE_SIZES.map((_, variant) => buildSnowPineModel(variant, palette)),
    bank: BANK_SIZES.map((_, variant) => buildBankModel(variant, palette)),
    wall: [buildWallModel(palette)],
    bollard: [buildBollardModel(palette)],
    crate: CRATE_SIZES.map((_, variant) => buildCrateModel(variant, palette)),
    'marker-left': [buildMarkerModel('left', palette)],
    'marker-right': [buildMarkerModel('right', palette)],
  }
}
