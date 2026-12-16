import { fromKmh } from './units.js'

/**
 * @typedef {{ gold: number, silver: number, bronze: number }} MedalTargets seconds to beat for each medal
 */

/**
 * A stage time as minutes, seconds and hundredths, like `1:07.42`.
 * @param {number} seconds
 * @returns {string}
 */
export function formatTime(seconds) {
  const hundredths = Math.floor(seconds * 100 + 1e-6)
  const minutes = Math.floor(hundredths / 6000)
  const wholeSeconds = Math.floor(hundredths / 100) % 60
  const fraction = hundredths % 100
  return `${minutes}:${String(wholeSeconds).padStart(2, '0')}.${String(fraction).padStart(2, '0')}`
}

/**
 * The time to beat for each medal: the time it takes to cover the road at each reference speed.
 * @param {number} trackLength metres
 * @param {{ gold: number, silver: number, bronze: number }} referenceSpeedsKmh
 * @returns {MedalTargets}
 */
export function toMedalTargets(trackLength, referenceSpeedsKmh) {
  return {
    gold: trackLength / fromKmh(referenceSpeedsKmh.gold),
    silver: trackLength / fromKmh(referenceSpeedsKmh.silver),
    bronze: trackLength / fromKmh(referenceSpeedsKmh.bronze),
  }
}

/**
 * The best medal a time earns, or null when it beats none of the targets. Matching a target earns it.
 * @param {number} seconds
 * @param {MedalTargets} targets
 * @returns {'gold' | 'silver' | 'bronze' | null}
 */
export function medalFor(seconds, targets) {
  if (seconds <= targets.gold) return 'gold'
  if (seconds <= targets.silver) return 'silver'
  if (seconds <= targets.bronze) return 'bronze'
  return null
}
