/**
 * Wraps an angle in radians into the range above -π and up to π.
 * @param {number} angle
 * @returns {number}
 */
export function wrapAngle(angle) {
  const turned = (angle + Math.PI) % (2 * Math.PI)
  const positive = turned < 0 ? turned + 2 * Math.PI : turned
  return positive === 0 ? Math.PI : positive - Math.PI
}

/**
 * The shortest turn from one angle to another, in radians: positive turns clockwise on screen.
 * @param {number} from
 * @param {number} to
 * @returns {number}
 */
export function angleDifference(from, to) {
  return wrapAngle(to - from)
}

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

/**
 * @param {number} from
 * @param {number} to
 * @param {number} amount 0 gives `from`, 1 gives `to`
 * @returns {number}
 */
export function lerp(from, to, amount) {
  return from + (to - from) * amount
}

/**
 * An angle part of the way from one angle to another, turning the short way round.
 * @param {number} from
 * @param {number} to
 * @param {number} amount 0 gives `from`, 1 gives `to`
 * @returns {number}
 */
export function lerpAngle(from, to, amount) {
  return from + angleDifference(from, to) * amount
}

/**
 * The unit vector a heading points along. Heading 0 points up the screen (toward negative y) and headings grow
 * clockwise, so a heading of π/2 points right.
 * @param {number} heading
 * @returns {{ x: number, y: number }}
 */
export function toDirection(heading) {
  return { x: Math.sin(heading), y: -Math.cos(heading) }
}

/**
 * A seeded generator of numbers from 0 up to but not including 1. The same seed always gives the same sequence.
 * @param {number} seed
 * @returns {() => number}
 */
export function createRandom(seed) {
  let state = seed | 0
  return () => {
    state = (state + 0x9e3779b9) | 0
    let mixed = state ^ (state >>> 16)
    mixed = Math.imul(mixed, 0x21f0aaad)
    mixed ^= mixed >>> 15
    mixed = Math.imul(mixed, 0x735a2d97)
    mixed ^= mixed >>> 15
    return (mixed >>> 0) / 4294967296
  }
}

/**
 * A repeatable number from 0 up to but not including 1 for a whole-number grid cell and a seed, for textures that must
 * match across chunk edges.
 * @param {number} x
 * @param {number} y
 * @param {number} seed
 * @returns {number}
 */
export function hashCell(x, y, seed) {
  let mixed = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(seed | 0, 0x3c6ef372)
  mixed ^= mixed >>> 15
  mixed = Math.imul(mixed, 0x2c1b3c6d)
  mixed ^= mixed >>> 12
  mixed = Math.imul(mixed, 0x297a2d39)
  mixed ^= mixed >>> 15
  return (mixed >>> 0) / 4294967296
}
