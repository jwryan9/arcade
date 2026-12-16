import { lerp, lerpAngle } from './math.js'
import { PX_PER_METRE } from './units.js'

/**
 * @typedef {{ x: number, y: number, angle: number }} Camera where the camera looks, in metres, and which way is up
 * on screen
 * @typedef {{ width: number, height: number }} View the game screen, in game pixels
 */

/** How much the camera's tilt squashes the ground up and down the screen. */
export const TILT = 0.78

const ANCHOR_HEIGHT = 0.68
const POSITION_RESPONSE = 7
const ROTATION_RESPONSE = 4

/**
 * Moves the camera part of the way toward the car and turns it part of the way toward the car's heading, so it trails
 * a little behind the car's moves.
 * @param {Camera} camera
 * @param {import('./car-physics.js').CarState} car
 * @param {number} dt seconds
 * @returns {Camera}
 */
export function followCar(camera, car, dt) {
  const move = 1 - Math.exp(-POSITION_RESPONSE * dt)
  const turn = 1 - Math.exp(-ROTATION_RESPONSE * dt)
  return {
    x: lerp(camera.x, car.x, move),
    y: lerp(camera.y, car.y, move),
    angle: lerpAngle(camera.angle, car.heading, turn),
  }
}

/**
 * The camera part of the way from where it was to where it is, for drawing between two physics steps.
 * @param {Camera} before
 * @param {Camera} after
 * @param {number} share 0 gives `before`, 1 gives `after`
 * @returns {Camera}
 */
export function blendCamera(before, after, share) {
  return {
    x: lerp(before.x, after.x, share),
    y: lerp(before.y, after.y, share),
    angle: lerpAngle(before.angle, after.angle, share),
  }
}

/**
 * The screen point the camera looks at: centered across, low on the screen, so more road shows ahead of the car.
 * @param {View} view
 * @returns {{ x: number, y: number }}
 */
export function anchorOf(view) {
  return { x: Math.round(view.width / 2), y: Math.round(view.height * ANCHOR_HEIGHT) }
}

/**
 * Where a world point in metres lands on screen.
 * @param {Camera} camera
 * @param {View} view
 * @param {number} x
 * @param {number} y
 * @returns {{ x: number, y: number }}
 */
export function worldToScreen(camera, view, x, y) {
  const [a, b, c, d, e, f] = groundTransform(camera, view)
  const pixelX = x * PX_PER_METRE
  const pixelY = y * PX_PER_METRE
  return { x: a * pixelX + c * pixelY + e, y: b * pixelX + d * pixelY + f }
}

/**
 * The canvas transform, in `setTransform` order, that draws world pixels (metres times `PX_PER_METRE`) onto the
 * screen: turned so the camera's angle points up, squashed for the tilt, and anchored.
 * @param {Camera} camera
 * @param {View} view
 * @returns {[number, number, number, number, number, number]}
 */
export function groundTransform(camera, view) {
  const cos = Math.cos(camera.angle)
  const sin = Math.sin(camera.angle)
  const anchor = anchorOf(view)
  const pixelX = camera.x * PX_PER_METRE
  const pixelY = camera.y * PX_PER_METRE
  return [
    cos,
    -TILT * sin,
    sin,
    TILT * cos,
    anchor.x - (cos * pixelX + sin * pixelY),
    anchor.y - TILT * (-sin * pixelX + cos * pixelY),
  ]
}

/**
 * Metres from the camera's point to the furthest corner of the screen, so anything further away is off screen.
 * @param {View} view
 * @returns {number}
 */
export function viewReach(view) {
  const anchor = anchorOf(view)
  const across = Math.max(anchor.x, view.width - anchor.x)
  const upDown = Math.max(anchor.y, view.height - anchor.y) / TILT
  return Math.hypot(across, upDown) / PX_PER_METRE
}
