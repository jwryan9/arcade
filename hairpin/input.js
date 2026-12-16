/**
 * @typedef {{ held: Set<string> }} Keyboard the `KeyboardEvent.code` of every driving key held now, and the code of
 * every touch pad pressed now
 * @typedef {'reset' | 'pause'} Action
 */

/** The held code each touch pad stands for, in the same set as the keys. */
export const PAD_CODES = {
  throttle: 'PadThrottle',
  brake: 'PadBrake',
  left: 'PadLeft',
  right: 'PadRight',
  handbrake: 'PadHandbrake',
}

const DRIVING_KEYS = {
  throttle: ['ArrowUp', 'KeyW', PAD_CODES.throttle],
  brake: ['ArrowDown', 'KeyS', PAD_CODES.brake],
  left: ['ArrowLeft', 'KeyA', PAD_CODES.left],
  right: ['ArrowRight', 'KeyD', PAD_CODES.right],
  handbrake: ['Space', PAD_CODES.handbrake],
}

/** @type {Record<string, Action>} */
const ACTION_KEYS = { KeyR: 'reset', Escape: 'pause', KeyP: 'pause' }

const ALL_DRIVING_KEYS = Object.values(DRIVING_KEYS).flat()

/**
 * @returns {Keyboard}
 */
export function createKeyboard() {
  return { held: new Set() }
}

/**
 * The controls the held keys ask for.
 * @param {Keyboard} keyboard
 * @returns {import('./car-physics.js').Controls}
 */
export function toControls(keyboard) {
  const isHeld = (keys) => keys.some((key) => keyboard.held.has(key))
  const left = isHeld(DRIVING_KEYS.left) ? 1 : 0
  const right = isHeld(DRIVING_KEYS.right) ? 1 : 0
  return {
    throttle: isHeld(DRIVING_KEYS.throttle) ? 1 : 0,
    brake: isHeld(DRIVING_KEYS.brake) ? 1 : 0,
    steer: right - left,
    handbrake: isHeld(DRIVING_KEYS.handbrake),
  }
}

/**
 * Listens for the driving keys on a target (the window), and calls `onAction` once for each press of reset or pause.
 * While `isDriving` says so, keys the game uses do not scroll the page and are held; at other times they are left to
 * the page, so Space can press a button. Every key lets go when the window loses focus.
 * @param {Pick<EventTarget, 'addEventListener'>} target
 * @param {Keyboard} keyboard
 * @param {(action: Action) => void} onAction
 * @param {() => boolean} [isDriving]
 */
export function bindKeyboard(target, keyboard, onAction, isDriving = () => true) {
  target.addEventListener('keydown', (/** @type {KeyboardEvent} */ event) => {
    if (ALL_DRIVING_KEYS.includes(event.code)) {
      const isDrivingNow = isDriving()
      if (isDrivingNow || keyboard.held.has(event.code)) event.preventDefault()
      if (isDrivingNow) keyboard.held.add(event.code)
    }
    const action = ACTION_KEYS[event.code]
    if (action && !event.repeat) onAction(action)
  })
  target.addEventListener('keyup', (/** @type {KeyboardEvent} */ event) => keyboard.held.delete(event.code))
  target.addEventListener('blur', () => keyboard.held.clear())
}

const STEERING_PADS = ['left', 'right']

/**
 * Holds a driving control for as long as a finger is on its pad, and lets go when that finger lifts or is cancelled
 * anywhere on the `target` (the window). Several pads can be held at once, each by its own finger. A finger that
 * lands on a steering pad is not kept to it: it steers whichever steering pad it is over, so sliding from one to the
 * other switches steering, and sliding off both steers neither until it comes back. Gas, brake and handbrake stay
 * with the finger that landed on them.
 * @param {Record<keyof typeof PAD_CODES, Pick<HTMLElement, 'addEventListener' | 'setPointerCapture' | 'releasePointerCapture'>>} pads
 * @param {Keyboard} keyboard
 * @param {Pick<EventTarget, 'addEventListener'>} target
 */
export function bindPads(pads, keyboard, target) {
  /** @type {Map<number, string | null>} the pad each finger holds, or null for a steering finger over neither */
  const fingers = new Map()
  const isSteeringFinger = (pointerId) =>
    fingers.has(pointerId) && [null, ...STEERING_PADS].includes(fingers.get(pointerId))
  const settle = () => {
    const held = new Set(fingers.values())
    for (const [name, code] of Object.entries(PAD_CODES)) {
      if (held.has(name)) keyboard.held.add(code)
      else keyboard.held.delete(code)
    }
  }
  const moveFinger = (pointerId, padName) => {
    fingers.set(pointerId, padName)
    settle()
  }
  for (const [name, pad] of Object.entries(pads)) {
    const isSteering = STEERING_PADS.includes(name)
    pad.addEventListener('pointerdown', (/** @type {PointerEvent} */ event) => {
      event.preventDefault()
      if (isSteering) pad.releasePointerCapture(event.pointerId)
      else pad.setPointerCapture(event.pointerId)
      moveFinger(event.pointerId, name)
    })
    if (!isSteering) continue
    pad.addEventListener('pointerenter', (/** @type {PointerEvent} */ event) => {
      if (isSteeringFinger(event.pointerId)) moveFinger(event.pointerId, name)
    })
    pad.addEventListener('pointerleave', (/** @type {PointerEvent} */ event) => {
      if (fingers.get(event.pointerId) === name) moveFinger(event.pointerId, null)
    })
  }
  for (const type of ['pointerup', 'pointercancel']) {
    target.addEventListener(type, (/** @type {PointerEvent} */ event) => {
      fingers.delete(event.pointerId)
      settle()
    })
  }
}
