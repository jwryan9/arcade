import { clamp, lerp, lerpAngle } from './math.js'
import { isRunning } from './race.js'
import { PX_PER_METRE } from './units.js'

/**
 * Where the car was at one moment of a run, as whole numbers: x and y in game pixels and the heading in degrees.
 * @typedef {[number, number, number]} GhostSample
 */

/**
 * Where a ghost car is drawn: x and y in metres and the heading in radians, like a car state.
 * @typedef {object} GhostPose
 * @property {number} x
 * @property {number} y
 * @property {number} heading
 */

/** Seconds of the race clock between two recorded samples. */
export const GHOST_INTERVAL_SECONDS = 0.1

const DEGREES_PER_RADIAN = 180 / Math.PI

/**
 * Adds the car's position to a recording each time the race clock passes the next tenth of a second. Only a running,
 * unpaused race records, so the countdown, a pause and the roll to a stop after the finish add nothing. Returns the
 * recording it was given when nothing is due.
 * @param {GhostSample[]} samples
 * @param {import('./race.js').Race} race
 * @returns {GhostSample[]}
 */
export function recordGhost(samples, race) {
  const isDue = race.clock >= samples.length * GHOST_INTERVAL_SECONDS
  if (!isRunning(race) || !isDue) return samples
  return [...samples, toSample(race.car)]
}

/**
 * @param {{ x: number, y: number, heading: number }} car
 * @returns {GhostSample}
 */
function toSample({ x, y, heading }) {
  return [Math.round(x * PX_PER_METRE), Math.round(y * PX_PER_METRE), Math.round(heading * DEGREES_PER_RADIAN)]
}

/**
 * Where the recorded car was at a moment of the race clock, found between the two samples either side of it, turning
 * the short way round between two headings. Before the first sample it is the first, and after the last it is the
 * last.
 * @param {GhostSample[]} samples at least one
 * @param {number} clock seconds since the start
 * @returns {GhostPose}
 */
export function ghostPoseAt(samples, clock) {
  const position = clamp(clock / GHOST_INTERVAL_SECONDS, 0, samples.length - 1)
  const from = samples[Math.floor(position)]
  const to = samples[Math.ceil(position)]
  const share = position - Math.floor(position)
  return {
    x: lerp(from[0], to[0], share) / PX_PER_METRE,
    y: lerp(from[1], to[1], share) / PX_PER_METRE,
    heading: lerpAngle(from[2] / DEGREES_PER_RADIAN, to[2] / DEGREES_PER_RADIAN, share),
  }
}
