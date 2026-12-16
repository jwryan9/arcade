import { createRandom, hashCell, toDirection } from './math.js'
import { findRoadPosition, pointAt } from './track.js'

/**
 * A model standing in the world. Solid pieces carry the obstacle the car hits.
 * @typedef {object} Piece
 * @property {string} kind
 * @property {number} variant which of the kind's models
 * @property {number} x
 * @property {number} y
 * @property {number} angle
 * @property {import('./collisions.js').Obstacle | null} obstacle
 */

/**
 * @typedef {{ cellSize: number, cells: Map<string, Piece[]> }} SceneryIndex
 */

const CLEARANCE = 4
const DEPTH = 46
const TRIES_PER_SIDE = 3
const circle = (radius) => ({ shape: 'circle', radius })
const box = (halfWidth, halfDepth) => ({ shape: 'box', halfWidth, halfDepth })
const PINE_SOLIDS = [0.8, 0.9, 1].map(circle)
const SOLIDS = {
  pine: PINE_SOLIDS,
  rock: [1.1, 1.6].map(circle),
  'snow-pine': PINE_SOLIDS,
  bank: [box(1.9, 1.05), box(2.4, 1.33)],
  wall: [box(2, 0.5)],
  bollard: [circle(0.35)],
  crate: [box(0.83, 0.83), box(1.33, 1)],
}
const RUN_BLOCK = 8
const RUN_SLACK = 1
const MARKER_OFFSET = 2.5
const MARKERS_PER_TURN = 3
const MARKER_GAP = 7
const TIGHT_GRADES = ['hairpin', 1, 2, 3]

/**
 * Scatters the stage's scenery either side of the road from its seed, keeping the road and its verge clear, sets its
 * runs of walls and bollards along the road, and puts marker boards on the outside of the tighter turns.
 * @param {import('./track.js').Track} track
 * @param {import('./stages.js').Stage} stage
 * @returns {Piece[]}
 */
export function placeScenery(track, stage) {
  const random = createRandom(stage.seed)
  const pieces = []
  for (let distance = 0; distance <= track.length; distance += stage.scenery.spacing) {
    for (let tries = 0; tries < TRIES_PER_SIDE * 2; tries += 1) {
      const piece = tryPlace(track, stage, random, distance)
      if (piece) pieces.push(piece)
    }
  }
  return [...pieces, ...placeRuns(track, stage), ...placeMarkers(track)]
}

function tryPlace(track, stage, random, distance) {
  const point = pointAt(track, distance + random() * stage.scenery.spacing)
  const side = random() < 0.5 ? -1 : 1
  const reach = track.roadWidth / 2 + CLEARANCE + random() ** 1.6 * DEPTH
  const { x, y } = besideRoad(point, side * reach)
  const isClear = isClearOfRoad(track, x, y, CLEARANCE)
  const kind = pickKind(stage.scenery.kinds, random())
  const variant = Math.floor(random() * SOLIDS[kind].length)
  const angle = random() * Math.PI * 2
  if (!isClear) return null
  return toSolidPiece(kind, variant, x, y, angle)
}

function isClearOfRoad(track, x, y, gap) {
  const nearest = track.points[findRoadPosition(track, x, y).index]
  return Math.hypot(nearest.x - x, nearest.y - y) >= track.roadWidth / 2 + gap
}

function toSolidPiece(kind, variant, x, y, angle) {
  return { kind, variant, x, y, angle, obstacle: toObstacle(SOLIDS[kind][variant], x, y, angle) }
}

function toObstacle(solid, x, y, angle) {
  return solid.shape === 'circle' ? { ...solid, x, y } : { ...solid, x, y, angle }
}

function placeRuns(track, stage) {
  return (stage.scenery.runs ?? []).flatMap((run, index) => placeRun(track, stage.seed + index, run))
}

function placeRun(track, seed, { kind, step, offset, coverage }) {
  const slots = Array.from({ length: Math.floor(track.length / step) + 1 }, (_, slot) => slot)
  return [-1, 1].flatMap((side) =>
    slots
      .filter((slot) => hashCell(Math.floor(slot / RUN_BLOCK), side, seed) < coverage)
      .map((slot) => placeAlongRoad(track, kind, slot * step, side * (track.roadWidth / 2 + offset)))
      .filter(({ x, y }) => isClearOfRoad(track, x, y, offset - RUN_SLACK)),
  )
}

function placeAlongRoad(track, kind, distance, offset) {
  const point = pointAt(track, distance)
  const { x, y } = besideRoad(point, offset)
  return toSolidPiece(kind, 0, x, y, point.heading - Math.PI / 2)
}

function besideRoad(point, offset) {
  const along = toDirection(point.heading)
  return { x: point.x - along.y * offset, y: point.y + along.x * offset }
}

function pickKind(kinds, roll) {
  const total = kinds.reduce((sum, { weight }) => sum + weight, 0)
  let boundary = 0
  return kinds.find(({ weight }) => {
    boundary += weight
    return roll * total < boundary
  }).kind
}

function placeMarkers(track) {
  return track.turns
    .filter((turn) => TIGHT_GRADES.includes(turn.grade))
    .flatMap((turn) =>
      Array.from({ length: MARKERS_PER_TURN }, (_, index) => placeMarker(track, turn, index * MARKER_GAP)),
    )
}

function placeMarker(track, turn, gap) {
  const point = pointAt(track, turn.startDistance + gap)
  const outside = turn.direction === 'right' ? -1 : 1
  const { x, y } = besideRoad(point, outside * (track.roadWidth / 2 + MARKER_OFFSET))
  return { kind: `marker-${turn.direction}`, variant: 0, x, y, angle: point.heading, obstacle: null }
}

/**
 * Buckets pieces into square cells so the ones near a point can be found without looking at them all.
 * @param {Piece[]} pieces
 * @param {number} cellSize metres
 * @returns {SceneryIndex}
 */
export function indexScenery(pieces, cellSize) {
  const cells = new Map()
  for (const piece of pieces) {
    const key = cellKey(Math.floor(piece.x / cellSize), Math.floor(piece.y / cellSize))
    const bucket = cells.get(key) ?? []
    bucket.push(piece)
    cells.set(key, bucket)
  }
  return { cellSize, cells }
}

/**
 * Every piece in the cells that a square of `reach` metres either side of a point touches. It may include pieces a
 * little further away than `reach`.
 * @param {SceneryIndex} index
 * @param {number} x
 * @param {number} y
 * @param {number} reach
 * @returns {Piece[]}
 */
export function sceneryNear(index, x, y, reach) {
  const found = []
  const first = { x: Math.floor((x - reach) / index.cellSize), y: Math.floor((y - reach) / index.cellSize) }
  const last = { x: Math.floor((x + reach) / index.cellSize), y: Math.floor((y + reach) / index.cellSize) }
  for (let cellY = first.y; cellY <= last.y; cellY += 1) {
    for (let cellX = first.x; cellX <= last.x; cellX += 1) found.push(...(index.cells.get(cellKey(cellX, cellY)) ?? []))
  }
  return found
}

function cellKey(x, y) {
  return `${x},${y}`
}
