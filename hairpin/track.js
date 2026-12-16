import { toDirection } from './math.js'

/**
 * One piece of a stage's road: a straight of a length in metres, or a turn through an angle in degrees, graded from
 * 1 (tightest) to 6 (fastest), or a hairpin.
 * @typedef {{ kind: 'straight', length: number }
 *   | { kind: 'turn', direction: 'left' | 'right', grade: 1 | 2 | 3 | 4 | 5 | 6 | 'hairpin', angle: number }} Segment
 */

/**
 * @typedef {object} TrackPoint
 * @property {number} x
 * @property {number} y
 * @property {number} heading
 * @property {number} distance metres along the road from its start
 */

/**
 * @typedef {object} Turn
 * @property {'left' | 'right'} direction
 * @property {1 | 2 | 3 | 4 | 5 | 6 | 'hairpin'} grade
 * @property {number} startDistance
 * @property {number} endDistance
 */

/**
 * @typedef {object} Track
 * @property {TrackPoint[]} points the centerline, one point every `SAMPLE_SPACING` metres
 * @property {Turn[]} turns
 * @property {number} length
 * @property {number} roadWidth
 */

/**
 * Where a point sits against the road: the nearest centerline point, how far along the road it is, and how far to
 * the right of the centerline (negative is left).
 * @typedef {object} RoadPosition
 * @property {number} index
 * @property {number} distance
 * @property {number} offset
 */

/** Metres between centerline points. */
export const SAMPLE_SPACING = 1.5

/** Turn radius in metres for each grade. */
export const RADIUS_BY_GRADE = { hairpin: 10, 1: 15, 2: 22, 3: 32, 4: 46, 5: 64, 6: 90 }

const FOLLOW_WINDOW = 6

/**
 * Lays out a road from its segments, starting at the origin and heading up the screen.
 * @param {Segment[]} segments
 * @param {number} roadWidth
 * @returns {Track}
 */
export function buildTrack(segments, roadWidth) {
  const points = [{ x: 0, y: 0, heading: 0, distance: 0 }]
  const turns = []
  for (const segment of segments) {
    const startDistance = points.at(-1).distance
    appendSegment(points, segment)
    if (segment.kind === 'turn') {
      turns.push({
        direction: segment.direction,
        grade: segment.grade,
        startDistance,
        endDistance: points.at(-1).distance,
      })
    }
  }
  return { points, turns, length: points.at(-1).distance, roadWidth }
}

function appendSegment(points, segment) {
  const { length, curvature } = toArc(segment)
  const steps = Math.max(1, Math.round(length / SAMPLE_SPACING))
  const step = length / steps
  for (let index = 0; index < steps; index += 1) points.push(advance(points.at(-1), step, curvature))
}

function toArc(segment) {
  if (segment.kind === 'straight') return { length: segment.length, curvature: 0 }
  const radius = RADIUS_BY_GRADE[segment.grade]
  const sign = segment.direction === 'right' ? 1 : -1
  return { length: (radius * segment.angle * Math.PI) / 180, curvature: sign / radius }
}

function advance(from, step, curvature) {
  const turned = step * curvature
  const along = toDirection(from.heading + turned / 2)
  const chord = curvature === 0 ? step : (2 * Math.sin(turned / 2)) / curvature
  return {
    x: from.x + along.x * chord,
    y: from.y + along.y * chord,
    heading: from.heading + turned,
    distance: from.distance + step,
  }
}

/**
 * The road position of a point, searching the whole road. Use it when nothing is known about where the point is.
 * @param {Track} track
 * @param {number} x
 * @param {number} y
 * @returns {RoadPosition}
 */
export function findRoadPosition(track, x, y) {
  return nearestBetween(track, x, y, 0, track.points.length - 1)
}

/**
 * The road position of a point that was last near centerline point `hint`, searching only a few points either side.
 * Following a moving car this way keeps it on its own stretch of road where the road passes close to itself.
 * @param {Track} track
 * @param {number} x
 * @param {number} y
 * @param {number} hint
 * @returns {RoadPosition}
 */
export function followRoadPosition(track, x, y, hint) {
  const last = track.points.length - 1
  const position = nearestBetween(track, x, y, Math.max(0, hint - FOLLOW_WINDOW), Math.min(last, hint + FOLLOW_WINDOW))
  const isAtWindowEdge = Math.abs(position.index - hint) === FOLLOW_WINDOW
  return isAtWindowEdge ? followRoadPosition(track, x, y, position.index) : position
}

function nearestBetween(track, x, y, first, last) {
  let nearest = first
  let nearestSquared = Number.POSITIVE_INFINITY
  for (let index = first; index <= last; index += 1) {
    const point = track.points[index]
    const squared = (point.x - x) ** 2 + (point.y - y) ** 2
    if (squared < nearestSquared) {
      nearest = index
      nearestSquared = squared
    }
  }
  return toRoadPosition(track.points[nearest], nearest, x, y)
}

function toRoadPosition(point, index, x, y) {
  const along = toDirection(point.heading)
  const dx = x - point.x
  const dy = y - point.y
  return { index, distance: point.distance + dx * along.x + dy * along.y, offset: dx * -along.y + dy * along.x }
}

/**
 * Whether a road position is on the road surface rather than the verge.
 * @param {Track} track
 * @param {RoadPosition} position
 * @returns {boolean}
 */
export function isOnRoad(track, position) {
  return Math.abs(position.offset) <= track.roadWidth / 2
}

/**
 * The centerline point nearest to a distance along the road.
 * @param {Track} track
 * @param {number} distance
 * @returns {TrackPoint}
 */
export function pointAt(track, distance) {
  let low = 0
  let high = track.points.length - 1
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2)
    if (track.points[middle].distance <= distance) low = middle
    else high = middle
  }
  const isNearerLow = distance - track.points[low].distance <= track.points[high].distance - distance
  return isNearerLow ? track.points[low] : track.points[high]
}
