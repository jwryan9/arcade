import { speedOf } from './car-physics.js'
import {
  countdownLabel,
  isPenaltyShown,
  isSurfaceLabelShown,
  PENALTY_SECONDS,
  progressOf,
  stageTimeOf,
} from './race.js'
import { SURFACES } from './surfaces.js'
import { formatTime } from './timing.js'
import { toKmh } from './units.js'

/**
 * @typedef {object} HudElements
 * @property {HTMLElement} time
 * @property {HTMLElement} penalty the short "+3 s" shown beside the time after a penalty
 * @property {HTMLElement} speed
 * @property {HTMLElement} surface the road surface's name, shown for a moment after it changes
 * @property {HTMLElement} progress the bar's fill, sized by its width
 * @property {HTMLElement} countdown
 * @property {HTMLElement} split the card that shows a split time and its gap to the best run
 * @property {HTMLElement} splitTime
 * @property {HTMLElement} splitGap
 * @property {HTMLElement} warning the line that says the car is about to be put back on the road
 * @property {HTMLElement} note the pace note card
 * @property {HTMLElement} noteGrade
 * @property {HTMLElement} noteArrow
 * @property {HTMLElement} noteCall
 */

/**
 * A corner the co-driver is calling.
 * @typedef {object} PaceNote
 * @property {string} call the words, such as "left 4"
 * @property {'left' | 'right'} direction
 * @property {1 | 2 | 3 | 4 | 5 | 6 | 'hairpin'} grade
 */

const ARROWS = { left: '\u2190', right: '\u2192' }

/**
 * Shows the stage time with a short note after a penalty, the car's speed in km/h, how far along the stage the car is, the countdown, and the pace note
 * card while there is a note to show, and a warning in the last seconds before an automatic reset.
 * @param {HudElements} elements
 * @param {import('./race.js').Race} race
 * @param {import('./track.js').Track} track
 * @param {PaceNote | null} [note]
 * @param {number | null} [resetCountdown] whole seconds before the automatic reset, or null for none
 * @param {import('./splits.js').SplitView | null} [split] the split to show for a moment, or null for none
 */
export function updateHud(elements, race, track, note = null, resetCountdown = null, split = null) {
  const label = countdownLabel(race)
  elements.time.textContent = formatTime(stageTimeOf(race))
  elements.penalty.hidden = !isPenaltyShown(race)
  elements.penalty.textContent = `+${PENALTY_SECONDS} s`
  elements.speed.textContent = String(Math.round(toKmh(speedOf(race.car))))
  elements.progress.style.width = `${(progressOf(race, track) * 100).toFixed(1)}%`
  elements.countdown.textContent = label
  elements.countdown.hidden = label === ''
  showSurface(elements, race)
  showNote(elements, note)
  showWarning(elements, resetCountdown)
  showSplit(elements, split)
}

function showSurface(elements, race) {
  const isShown = isSurfaceLabelShown(race)
  elements.surface.hidden = !isShown
  elements.surface.textContent = isShown ? SURFACES[race.roadSurface].name : ''
}

function showNote(elements, note) {
  elements.note.hidden = note === null
  if (note === null) return
  elements.note.dataset.direction = note.direction
  elements.noteGrade.textContent = note.grade === 'hairpin' ? 'H' : String(note.grade)
  elements.noteArrow.textContent = ARROWS[note.direction]
  elements.noteCall.textContent = note.call
}

function showWarning(elements, resetCountdown) {
  elements.warning.hidden = resetCountdown === null
  if (resetCountdown === null) return
  elements.warning.textContent = `Back to the road in ${resetCountdown}`
}

function showSplit(elements, split) {
  elements.split.hidden = split === null
  if (split === null) return
  elements.splitTime.textContent = `${split.label} ${split.time}`
  elements.splitGap.hidden = split.gap === null
  elements.splitGap.textContent = split.gap ?? ''
  elements.splitGap.dataset.lead = split.lead ?? ''
}
