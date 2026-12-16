import { progressOf, stageTimeOf } from './race.js'
import { formatTime } from './timing.js'

/**
 * How far along the stage each split is, as a share of the road to the finish.
 */
export const SPLIT_SHARES = [0.25, 0.5, 0.75]

/**
 * A split as the HUD shows it. `gap` and `lead` are null when there is no best run to compare with.
 * @typedef {object} SplitView
 * @property {string} label such as "Split 1"
 * @property {string} time the stage time at the split
 * @property {string | null} gap seconds against the best run, with a sign, such as "-0.41"
 * @property {'ahead' | 'behind' | 'even' | null} lead
 */

const GAP_SIGNS = { ahead: '-', behind: '+', even: '' }

/**
 * The stage time at the next split when the car has just reached it, or null. A split counts the first time the
 * car reaches it, so a reset that moves the car back does not give it again.
 * @param {number[]} splits the stage times at the splits already reached
 * @param {import('./race.js').Race} race
 * @param {import('./track.js').Track} track
 * @returns {number | null} seconds
 */
export function nextSplit(splits, race, track) {
  const share = SPLIT_SHARES[splits.length]
  if (share === undefined || progressOf(race, track) < share) return null
  return stageTimeOf(race)
}

function leadOf(hundredths) {
  if (hundredths < 0) return 'ahead'
  if (hundredths > 0) return 'behind'
  return 'even'
}

/**
 * What the HUD says about a split reached: its time, and the gap to the best run's time at the same split.
 * @param {number} index which split, counting from 0
 * @param {number} seconds the stage time at the split
 * @param {number[] | null} bestSplits the split times of the best run, or null for none
 * @returns {SplitView}
 */
export function describeSplit(index, seconds, bestSplits) {
  const label = `Split ${index + 1}`
  const time = formatTime(seconds)
  const best = bestSplits?.[index]
  if (best === undefined) return { label, time, gap: null, lead: null }
  const hundredths = Math.round((seconds - best) * 100)
  const lead = leadOf(hundredths)
  return { label, time, gap: `${GAP_SIGNS[lead]}${(Math.abs(hundredths) / 100).toFixed(2)}`, lead }
}
