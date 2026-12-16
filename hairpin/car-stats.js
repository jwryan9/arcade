import { DRIVES } from './cars.js'
import { clamp } from './math.js'

/** How many bars each stat is drawn with. */
export const STAT_BARS = 5

const DRIVE_NAMES = { fwd: 'Front-wheel drive', awd: 'Four-wheel drive', rwd: 'Rear-wheel drive' }
const SPEED_RANGE_KMH = [160, 192]
const GRIP_RANGE = [24, 30]
const SLIDE_RANGE = [DRIVES.fwd.yawGrip, DRIVES.rwd.yawGrip]

/**
 * How many bars of a stat a value earns, from 1 to `STAT_BARS`, across the range the cars cover.
 * @param {number} value
 * @param {number[]} range
 * @returns {number}
 */
function barsFor(value, [low, high]) {
  const bars = 1 + Math.round(((value - low) / (high - low)) * (STAT_BARS - 1))
  return clamp(bars, 1, STAT_BARS)
}

/**
 * The car's speed, grip and readiness to slide, each as a number of bars from 1 to `STAT_BARS`.
 * @param {import('./cars.js').Car} car
 * @returns {{ speed: number, grip: number, slide: number }}
 */
export function statsOf(car) {
  return {
    speed: barsFor(car.topSpeedKmh, SPEED_RANGE_KMH),
    grip: barsFor(car.grip, GRIP_RANGE),
    slide: barsFor(DRIVES[car.drive].yawGrip, SLIDE_RANGE),
  }
}

/**
 * @param {import('./cars.js').Car} car
 * @returns {string}
 */
export function driveNameOf(car) {
  return DRIVE_NAMES[car.drive]
}
