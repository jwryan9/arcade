import { h } from './dom.view.js'
import { formatTime } from './timing.js'

/**
 * @typedef {object} BoardElements
 * @property {HTMLElement} section the whole board, hidden when there is no board
 * @property {HTMLElement} filters
 * @property {HTMLElement} rows
 * @property {HTMLElement} you
 */

const ALL_CARS = { id: null, label: 'All' }

/**
 * The results screen's board, with a button for All and one for each car. The buttons are made once, so keyboard focus
 * stays on a button while it is pressed and while new times arrive.
 * @param {BoardElements} elements
 * @param {{ cars: { id: string, name: string }[], onFilter: (carId: string | null) => void }} options
 */
export function createBoardView(elements, { cars, onFilter }) {
  const carNames = new Map(cars.map(({ id, name }) => [id, name]))
  const filters = [ALL_CARS, ...cars.map(({ id, name }) => ({ id, label: name }))]
  const chips = filters.map(({ id, label }) => {
    const button = h('button', {
      className: 'chip',
      text: label,
      attributes: { type: 'button', 'aria-pressed': 'false' },
    })
    button.addEventListener('click', () => onFilter(id))
    return { id, button }
  })
  elements.filters.replaceChildren(...chips.map(({ button }) => button))

  /**
   * Shows the board for the filter, or hides the whole section when there is no board.
   * @param {{ board: import('./leaderboard.js').Board | null, carId: string | null }} view
   */
  function render({ board, carId }) {
    elements.section.hidden = board === null
    if (board === null) return
    for (const { id, button } of chips) button.setAttribute('aria-pressed', String(id === carId))
    elements.rows.replaceChildren(...(board.rows.length === 0 ? [createEmpty()] : board.rows.map(createRow)))
    elements.you.hidden = board.outside === null
    elements.you.textContent = board.outside ? `You're ${toOrdinal(board.outside.rank)} of ${board.outside.total}` : ''
  }

  function createRow({ rank, name, carId, seconds, isMe }) {
    return h('li', { className: 'board-row', attributes: { 'aria-current': String(isMe) } }, [
      h('span', { className: 'board-rank', text: String(rank) }),
      h('span', { className: 'board-name', text: name }),
      h('span', { className: 'board-car', text: carNames.get(carId) ?? carId }),
      h('span', { className: 'board-time', text: formatTime(seconds) }),
    ])
  }

  return { render }
}

function createEmpty() {
  return h('li', { className: 'board-empty', text: 'No times yet' })
}

/**
 * A place as an ordinal, like 1st, 12th or 23rd.
 * @param {number} place
 * @returns {string}
 */
export function toOrdinal(place) {
  const isTeen = place % 100 >= 11 && place % 100 <= 13
  const suffix = isTeen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[place % 10] ?? 'th')
  return `${place}${suffix}`
}
