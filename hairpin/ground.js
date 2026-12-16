import { clamp, hashCell } from './math.js'
import { roadSurfaceAt } from './road-features.js'
import { PX_PER_METRE } from './units.js'

/** Game pixels along each side of a ground chunk. */
export const CHUNK_PIXELS = 256

const OVERLAP = 1
const GRAIN_PIXELS = 2
const BLOTCH_GRAINS = 4
const VERGE_WIDTH = 1.6
const EDGE_WIDTH = 0.35
const RUT_OFFSET = 1.05
const RUT_HALF_WIDTH = 0.4
const LINE_HALF_LENGTH = 0.5
const BLEND_LENGTH = 3
const FOAM_HALF_WIDTH = 0.5
const GLINT_SHARE = 0.06
const CHECKER_METRES = 0.67
const CHECKER_DARK = '#1d1d1b'
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

/**
 * @typedef {object} GroundSetup
 * @property {import('./track.js').Track} track
 * @property {import('./stages.js').Stage} stage
 * @property {number} seed
 * @property {number[]} lineDistances metres along the road of the start and finish lines
 * @property {import('./voxel.js').CanvasFactory} createCanvas
 */

/**
 * Paints the ground in square chunks the first time each is asked for, and keeps them: dithered grass, a verge band
 * either side of the road, and the road with darker wheel ruts and checkered start and finish lines. The road takes
 * the paint of its surface at that distance along it, dithered across a short blend where the surface changes; water
 * gets ripples and a band of foam where it starts and ends. Each chunk is one
 * pixel larger than its share so that neighbours overlap and no seam shows when they are drawn turned. The grass
 * dither and the road's speckle and ruts come in a grain of 2 by 2 pixel squares: the ground is drawn turned and
 * squashed with sharp pixels, and finer detail would shimmer as the camera moves.
 * @param {GroundSetup} setup
 * @returns {{ chunkAt: (column: number, row: number) => HTMLCanvasElement | OffscreenCanvas }}
 */
export function createGround(setup) {
  const chunks = new Map()
  const layout = { colors: toColors(setup.stage), ...toRoadFeatureEdges(setup.stage) }

  function chunkAt(column, row) {
    const key = `${column},${row}`
    if (!chunks.has(key)) chunks.set(key, paintChunk(setup, layout, column, row))
    return chunks.get(key)
  }

  return { chunkAt }
}

function toColors({ palette, surface }) {
  const otherPaints = Object.entries(palette.paints ?? {}).map(([name, paint]) => [name, toPaintColors(paint)])
  return {
    grass: palette.grass.map(toRgb),
    verge: toRgb(palette.verge),
    paints: { ...Object.fromEntries(otherPaints), [surface]: toPaintColors(palette) },
    checker: [toRgb(palette.board), toRgb(CHECKER_DARK)],
  }
}

function toRoadFeatureEdges({ features }) {
  const shores = features.flatMap((feature) =>
    feature.kind === 'water' ? [feature.at, feature.at + feature.length] : [],
  )
  const surfaceChanges = features.flatMap((feature) => (feature.kind === 'surface' ? [feature.at] : []))
  return { shores, surfaceBoundaries: [...shores, ...surfaceChanges] }
}

function toPaintColors({ road, rut, roadEdge }) {
  return { road: road.map(toRgb), rut: toRgb(rut), roadEdge: toRgb(roadEdge) }
}

function toRgb(color) {
  return [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16))
}

function paintChunk(setup, layout, column, row) {
  const size = CHUNK_PIXELS + OVERLAP
  const canvas = setup.createCanvas(size, size)
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'))
  const image = context.createImageData(size, size)
  const field = measureRoad(setup.track, column * CHUNK_PIXELS, row * CHUNK_PIXELS, size)
  for (let index = 0; index < size * size; index += 1) {
    const grainX = Math.floor((column * CHUNK_PIXELS + (index % size)) / GRAIN_PIXELS)
    const grainY = Math.floor((row * CHUNK_PIXELS + Math.floor(index / size)) / GRAIN_PIXELS)
    const [red, green, blue] = colorAt(setup, layout, field, index, grainX, grainY)
    image.data[index * 4] = red
    image.data[index * 4 + 1] = green
    image.data[index * 4 + 2] = blue
    image.data[index * 4 + 3] = 255
  }
  context.putImageData(image, 0, 0)
  return canvas
}

function measureRoad(track, left, top, size) {
  const nearest = new Float32Array(size * size).fill(Number.POSITIVE_INFINITY)
  const lateral = new Float32Array(size * size)
  const along = new Float32Array(size * size)
  const reach = (track.roadWidth / 2 + VERGE_WIDTH + 1) * PX_PER_METRE
  for (const point of track.points) {
    const centerX = point.x * PX_PER_METRE - left
    const centerY = point.y * PX_PER_METRE - top
    const isNearChunk = centerX > -reach && centerX < size + reach && centerY > -reach && centerY < size + reach
    if (isNearChunk) stampPoint({ nearest, lateral, along, size }, point, centerX, centerY, reach)
  }
  return { nearest, lateral, along }
}

function stampPoint(field, point, centerX, centerY, reach) {
  const sin = Math.sin(point.heading)
  const cos = Math.cos(point.heading)
  const fromY = Math.max(0, Math.floor(centerY - reach))
  const toY = Math.min(field.size - 1, Math.ceil(centerY + reach))
  const fromX = Math.max(0, Math.floor(centerX - reach))
  const toX = Math.min(field.size - 1, Math.ceil(centerX + reach))
  for (let y = fromY; y <= toY; y += 1) {
    for (let x = fromX; x <= toX; x += 1) {
      const dx = (x + 0.5 - centerX) / PX_PER_METRE
      const dy = (y + 0.5 - centerY) / PX_PER_METRE
      const squared = dx * dx + dy * dy
      const index = y * field.size + x
      if (squared >= field.nearest[index]) continue
      field.nearest[index] = squared
      field.lateral[index] = dx * cos + dy * sin
      field.along[index] = point.distance + dx * sin - dy * cos
    }
  }
}

function colorAt(setup, layout, field, index, grainX, grainY) {
  const offset = Math.abs(field.lateral[index])
  const halfRoad = setup.track.roadWidth / 2
  const isMeasured = field.nearest[index] !== Number.POSITIVE_INFINITY
  if (isMeasured && offset <= halfRoad) return roadColor(setup, layout, field, index, grainX, grainY)
  if (isMeasured && offset <= halfRoad + VERGE_WIDTH) return layout.colors.verge
  return grassColor(setup.seed, layout.colors.grass, grainX, grainY)
}

function roadColor(setup, layout, field, index, grainX, grainY) {
  const offset = Math.abs(field.lateral[index])
  const along = field.along[index]
  const line = setup.lineDistances.find((distance) => Math.abs(along - distance) <= LINE_HALF_LENGTH)
  if (line !== undefined) return checkerColor(layout.colors, field.lateral[index], along - line)
  if (isShoreAt(layout.shores, along)) return layout.colors.paints.water.roadEdge
  const surface = roadSurfaceNameAt(setup, layout, along, grainX, grainY)
  const paint = layout.colors.paints[surface]
  const painted = roadPaintAt(
    paint,
    setup.track.roadWidth,
    offset,
    hashCell(grainX, grainY, setup.seed),
    hashCell(grainX, grainY, setup.seed + 1),
  )
  const isGlint =
    surface === 'water' && painted !== paint.roadEdge && hashCell(grainX, grainY, setup.seed + 4) < GLINT_SHARE
  return isGlint ? paint.rut : painted
}

/**
 * The paint of a road pixel: the edge band, a wheel rut, or one of the two road shades. The ruts and the shade are
 * dithered by two hashes of the pixel's grain, each from 0 up to 1.
 * @template Color
 * @param {{ road: Color[], rut: Color, roadEdge: Color }} paint
 * @param {number} roadWidth metres
 * @param {number} offset metres from the middle of the road
 * @param {number} rutHash
 * @param {number} speckleHash
 * @returns {Color}
 */
export function roadPaintAt(paint, roadWidth, offset, rutHash, speckleHash) {
  if (offset >= roadWidth / 2 - EDGE_WIDTH) return paint.roadEdge
  const isRut = Math.abs(offset - RUT_OFFSET) <= RUT_HALF_WIDTH && rutHash < 0.75
  return isRut ? paint.rut : paint.road[speckleHash < 0.3 ? 1 : 0]
}

function roadSurfaceNameAt(setup, layout, along, grainX, grainY) {
  if (layout.surfaceBoundaries.length === 0) return setup.stage.surface
  if (!isNearSurfaceBoundary(layout.surfaceBoundaries, along)) return roadSurfaceAt(setup.stage, along)
  return roadSurfaceAt(setup.stage, along + (hashCell(grainX, grainY, setup.seed + 3) - 0.5) * BLEND_LENGTH)
}

function isNearSurfaceBoundary(boundaries, along) {
  for (const boundary of boundaries) {
    if (Math.abs(along - boundary) <= BLEND_LENGTH / 2) return true
  }
  return false
}

function isShoreAt(shores, along) {
  for (const shore of shores) {
    if (Math.abs(along - shore) <= FOAM_HALF_WIDTH) return true
  }
  return false
}

function checkerColor(colors, lateral, along) {
  const parity = Math.floor(lateral / CHECKER_METRES) + Math.floor((along + LINE_HALF_LENGTH) / CHECKER_METRES)
  return colors.checker[Math.abs(parity) % 2]
}

function grassColor(seed, shades, grainX, grainY) {
  const broad = hashCell(Math.floor(grainX / BLOTCH_GRAINS), Math.floor(grainY / BLOTCH_GRAINS), seed)
  const fine = hashCell(grainX, grainY, seed + 2)
  const dither = BAYER[(grainY & 3) * 4 + (grainX & 3)] / 16 - 0.5
  const level = (broad * 0.65 + fine * 0.35) * shades.length + dither * 0.9
  return shades[clamp(Math.floor(level), 0, shades.length - 1)]
}
