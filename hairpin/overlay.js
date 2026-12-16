/**
 * @typedef {object} OverlayElements
 * @property {HTMLElement} pause
 * @property {HTMLElement} resume the pause card's first button
 */

/**
 * Shows the pause card while the run is paused, and hands the keyboard to its Resume button when it appears.
 * @param {OverlayElements} elements
 * @param {import('./race.js').Race} race
 */
export function updateOverlay(elements, race) {
  const wasHidden = elements.pause.hidden
  elements.pause.hidden = !race.isPaused
  if (wasHidden && race.isPaused) elements.resume.focus()
}
