/**
 * How long the car has gone without real progress along the road.
 * @typedef {object} StuckWatch
 * @property {number} mark metres along the road of the last progress mark
 * @property {number} seconds racing time since the car last passed the mark by PROGRESS_METRES
 */

/** Seconds without progress before the car is put back on the road. */
export const STUCK_SECONDS = 4

/** Metres along the road the car must get past its mark to count as progress. */
export const PROGRESS_METRES = 5

/** Seconds before the reset during which the player is warned. */
export const WARNING_SECONDS = 2

/**
 * A watch with its mark at the given distance and no time counted.
 * @param {number} distance metres along the road
 * @returns {StuckWatch}
 */
export function createStuckWatch(distance) {
  return { mark: distance, seconds: 0 }
}

/**
 * Moves the watch on by one step. It counts only while the race is running and not paused, and sits at the car's
 * distance otherwise.
 * @param {StuckWatch} watch
 * @param {import('./race.js').Race} race
 * @param {number} dt seconds
 * @returns {StuckWatch}
 */
export function stepStuckWatch(watch, race, dt) {
  if (race.phase !== 'running') return createStuckWatch(race.distance)
  if (race.isPaused) return watch
  if (race.distance >= watch.mark + PROGRESS_METRES) return createStuckWatch(race.distance)
  return { ...watch, seconds: watch.seconds + dt }
}

/**
 * @param {StuckWatch} watch
 * @returns {boolean}
 */
export function isStuck(watch) {
  return watch.seconds >= STUCK_SECONDS
}

/**
 * The whole seconds left before the reset during its last WARNING_SECONDS, or null before then.
 * @param {StuckWatch} watch
 * @returns {number | null}
 */
export function resetCountdownOf(watch) {
  const remaining = STUCK_SECONDS - watch.seconds
  return remaining <= WARNING_SECONDS ? Math.ceil(remaining) : null
}

/**
 * @param {StuckWatch} watch
 * @returns {boolean}
 */
export function isWarning(watch) {
  return resetCountdownOf(watch) !== null
}
