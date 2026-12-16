import { fillStamp } from './dom.view.js'
import { formatTime } from './timing.js'

/**
 * @typedef {object} ResultElements
 * @property {HTMLElement} stage
 * @property {HTMLElement} car
 * @property {HTMLElement} time
 * @property {HTMLElement} delta
 * @property {HTMLElement} penalty
 * @property {HTMLElement} medal
 * @property {HTMLElement} gold
 * @property {HTMLElement} silver
 * @property {HTMLElement} bronze
 */

/**
 * @typedef {object} Result
 * @property {string} stageName
 * @property {string} carName
 * @property {number} seconds the stage time, penalties included
 * @property {{ seconds: number, count: number }} penalty
 * @property {'gold' | 'silver' | 'bronze' | null} medal
 * @property {import('./timing.js').MedalTargets} targets
 * @property {import('./storage.js').TimeRecord} record
 */

/**
 * Fills the results card: the time, the reset penalties if there were any, the medal stamp, whether it is a new personal best, and the times to beat.
 * @param {ResultElements} elements
 * @param {Result} result
 */
export function showResult(elements, { stageName, carName, seconds, penalty, medal, targets, record }) {
  elements.stage.textContent = stageName
  elements.car.textContent = carName
  elements.time.textContent = formatTime(seconds)
  elements.delta.textContent = describeRecord(record, seconds, carName)
  elements.penalty.hidden = penalty.count === 0
  elements.penalty.textContent = describePenalty(penalty)
  elements.delta.dataset.newBest = String(record.isNewBest)
  fillStamp(elements.medal, medal)
  elements.gold.textContent = formatTime(targets.gold)
  elements.silver.textContent = formatTime(targets.silver)
  elements.bronze.textContent = formatTime(targets.bronze)
}

function describeRecord({ isNewBest, previousBest }, seconds, carName) {
  if (previousBest === null) return `First time on this stage in the ${carName}`
  if (isNewBest) return `New best, ${(previousBest - seconds).toFixed(2)} s faster than ${formatTime(previousBest)}`
  return `${(seconds - previousBest).toFixed(2)} s off your best of ${formatTime(previousBest)}`
}

function describePenalty({ seconds, count }) {
  if (count === 0) return ''
  return `Includes ${seconds} s of reset penalties (${count} ${count === 1 ? 'reset' : 'resets'})`
}
