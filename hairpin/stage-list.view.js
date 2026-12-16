import { createStamp, h } from './dom.view.js'
import { formatTime, medalFor } from './timing.js'

/**
 * A stage on offer, with what its card shows about it.
 * @typedef {object} StageEntry
 * @property {import('./stages.js').Stage} stage
 * @property {import('./track.js').Track} track
 * @property {import('./timing.js').MedalTargets} targets
 * @property {{ seconds: number, carName: string } | null} best the fastest time on the stage, and the car that set it
 * @property {{ seconds: number, name: string, carName: string } | null} [record] the shared stage record, when the
 *   shared times are available
 */

/**
 * Fills a list with one card per stage: its name, surface, length, the medal targets, and the personal best with its
 * medal, and the stage record when there is one. Picking a card marks it and calls `onPick` with the stage's id. A card
 * that had keyboard focus keeps it when the list is drawn again.
 * @param {HTMLElement} list
 * @param {{ entries: StageEntry[], selectedId: string, onPick: (stageId: string) => void }} options
 */
export function renderStageList(list, { entries, selectedId, onPick }) {
  const buttons = entries.map((entry) => createCard(entry, entry.stage.id === selectedId))
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button))
      onPick(entries[index].stage.id)
    })
  })
  const focused = [...list.querySelectorAll('button')].indexOf(
    /** @type {HTMLButtonElement} */ (document.activeElement),
  )
  list.replaceChildren(...buttons.map((button) => h('li', {}, [button])))
  buttons[focused]?.focus()
}

/**
 * @param {StageEntry} entry
 * @param {boolean} isSelected
 */
function createCard({ stage, track, targets, best, record }, isSelected) {
  const surface = stage.surface[0].toUpperCase() + stage.surface.slice(1)
  const goal = `Gold ${formatTime(targets.gold)} · Silver ${formatTime(targets.silver)} · Bronze ${formatTime(targets.bronze)}`
  const time = best
    ? h('span', { className: 'time' }, [formatTime(best.seconds), h('small', { text: best.carName })])
    : h('span', { className: 'time none', text: 'Not run' })
  return h('button', { className: 'leg', attributes: { type: 'button', 'aria-pressed': String(isSelected) } }, [
    h('span', {}, [
      h('b', { text: stage.name }),
      h('small', { text: `${surface}, ${(track.length / 1000).toFixed(1)} km` }),
      h('small', { className: 'goal', text: goal }),
      ...(record ? [h('small', { className: 'record', text: describeRecord(record) })] : []),
    ]),
    time,
    h('span', {}, best ? [createStamp(medalFor(best.seconds, targets))] : []),
  ])
}

function describeRecord({ seconds, name, carName }) {
  return `Record ${formatTime(seconds)} · ${name} · ${carName}`
}
