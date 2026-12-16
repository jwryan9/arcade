/** Share of the car's speed it rises at when it leaves a jump's lip. */
export const JUMP_RISE_SHARE = 0.36

/** Speed in m/s above which crossing a crest's top lifts the car. */
export const CREST_MIN_SPEED = 15

/** Rise in m/s a crest adds for each m/s of speed above `CREST_MIN_SPEED`. */
export const CREST_RISE_PER_MS = 0.5

/** The most a crest can make the car rise, in m/s. */
export const CREST_MAX_RISE = 6

/**
 * Metres along the road of a jump's lip, where the car leaves the ground.
 * @param {{ at: number, length: number }} jump
 * @returns {number}
 */
export function lipOf(jump) {
  return jump.at + jump.length
}

/**
 * Metres along the road of a crest's top.
 * @param {{ at: number, length: number }} crest
 * @returns {number}
 */
export function topOf(crest) {
  return crest.at + crest.length / 2
}

/**
 * The surface of the road at a distance along it: water inside a water feature, otherwise the latest surface change
 * at or before it, otherwise the stage's own surface.
 * @param {import('./stages.js').Stage} stage
 * @param {number} distance metres along the road
 * @returns {'tarmac' | 'gravel' | 'snow' | 'water'}
 */
export function roadSurfaceAt(stage, distance) {
  let surface = stage.surface
  for (const feature of stage.features) {
    if (feature.kind === 'water' && feature.at <= distance && distance <= feature.at + feature.length) return 'water'
    if (feature.kind === 'surface' && feature.at <= distance) surface = feature.surface
  }
  return surface
}

/**
 * How fast the car rises, in m/s, when a step along the road takes it over a jump's lip or a crest's top at speed.
 * Zero when the step crosses neither, or the car is not moving forward.
 * @param {import('./stages.js').Stage} stage
 * @param {number} fromDistance metres along the road at the start of the step
 * @param {number} toDistance metres along the road at the end of the step
 * @param {number} speed the car's speed along the road in m/s
 * @returns {number}
 */
export function launchRiseAt(stage, fromDistance, toDistance, speed) {
  if (speed <= 0) return 0
  let best = 0
  for (const feature of stage.features) {
    if (feature.kind === 'jump' && isCrossing(fromDistance, toDistance, lipOf(feature))) {
      best = Math.max(best, JUMP_RISE_SHARE * speed)
    }
    if (feature.kind === 'crest' && isCrossing(fromDistance, toDistance, topOf(feature))) {
      best = Math.max(best, crestRise(speed))
    }
  }
  return best
}

function isCrossing(fromDistance, toDistance, point) {
  return fromDistance < point && point <= toDistance
}

function crestRise(speed) {
  if (speed <= CREST_MIN_SPEED) return 0
  return Math.min(CREST_MAX_RISE, CREST_RISE_PER_MS * (speed - CREST_MIN_SPEED))
}
