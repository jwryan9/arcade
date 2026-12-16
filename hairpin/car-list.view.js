import { driveNameOf, STAT_BARS, statsOf } from './car-stats.js'
import { h } from './dom.view.js'
import { formatTime } from './timing.js'

export const PREVIEW_SIZE = 24

const STAT_NAMES = { speed: 'Speed', grip: 'Grip', slide: 'Slide' }

/**
 * Fills a list with one card per car: a canvas for its turning preview, its name, drive, stat bars and blurb, and its
 * best time on the chosen stage. Picking a card marks it and calls `onPick` with the car's id.
 * @param {HTMLElement} list
 * @param {object} options
 * @param {import('./cars.js').Car[]} options.cars
 * @param {string} options.selectedId
 * @param {(carId: string) => number | null} options.bestOf the car's best time on the chosen stage, in seconds
 * @param {(carId: string) => void} options.onPick
 * @returns {{ car: import('./cars.js').Car, canvas: HTMLCanvasElement }[]} the preview canvas of each car
 */
export function renderCarList(list, { cars, selectedId, bestOf, onPick }) {
  const cards = cars.map((car) => createCard(car, car.id === selectedId, bestOf(car.id)))
  cards.forEach(({ button }, index) => {
    button.addEventListener('click', () => {
      for (const other of cards) other.button.setAttribute('aria-pressed', String(other.button === button))
      onPick(cars[index].id)
    })
  })
  list.replaceChildren(...cards.map(({ button }) => h('li', {}, [button])))
  return cards.map(({ canvas }, index) => ({ car: cars[index], canvas }))
}

function createCard(car, isSelected, best) {
  const canvas = /** @type {HTMLCanvasElement} */ (h('canvas', { className: 'car-preview' }))
  canvas.width = PREVIEW_SIZE
  canvas.height = PREVIEW_SIZE
  const stats = Object.entries(statsOf(car)).map(([name, bars]) => createStat(STAT_NAMES[name], bars))
  const button = h('button', { className: 'car', attributes: { type: 'button', 'aria-pressed': String(isSelected) } }, [
    canvas,
    h('b', { text: car.name }),
    h('span', { className: 'drive', text: driveNameOf(car) }),
    h('span', { className: 'stats' }, stats.flat()),
    h('span', { className: 'blurb', text: car.blurb }),
    h('span', { className: 'drive', text: best === null ? 'No time here yet' : `Best here ${formatTime(best)}` }),
  ])
  return { button, canvas }
}

function createStat(name, bars) {
  const pips = Array.from({ length: STAT_BARS }, (_, index) => h('i', { className: index < bars ? 'on' : '' }))
  return [
    h('span', { text: name }),
    h('span', { className: 'pips' }, [
      ...pips,
      h('span', { className: 'visually-hidden', text: `${bars} of ${STAT_BARS}` }),
    ]),
  ]
}
