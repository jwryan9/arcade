import { hashCell } from './math.js'

const MAX_DROPLETS = 20
const DROPLET_SIZE = 2
const DROPLET_COLORS = ['#ffffff', '#cfe9f6', '#ffffff', '#9fd0e8']
const SIDE_REACH = 3
const SIDE_SCATTER = 4
const FRONT_REACH = -4
const LENGTH_SCATTER = 11
const MAX_DROPLET_RISE = 6
const WAKE_COLOR = '#d9ecf5'
const WAKE_STEPS = 4
const WAKE_START = 7
const WAKE_STEP_LENGTH = 3
const WAKE_FIRST_SPREAD = 2
const WAKE_STEP_SPREAD = 1.3

/**
 * Draws the spray a car kicks up in water: white and pale blue droplets, 2 by 2 pixels each, thrown up beside and
 * behind the wheels, and a short wake of the same pixels spreading out behind. The droplets move from one frame to the
 * next because their places come from the frame number. Nothing is drawn when `splash` is 0.
 * @param {CanvasRenderingContext2D} context
 * @param {import('./sprite-stack.js').Placement} placement where the car's foot sits on screen and how it is turned
 * @param {number} splash from 0 (none) to 1 (full)
 * @param {number} frame a number that changes each frame
 */
export function drawSplash(context, placement, splash, frame) {
  if (splash <= 0) return
  const toScreen = screenPointOf(placement)
  const droplets = Math.ceil(splash * MAX_DROPLETS)
  for (let index = 0; index < droplets; index += 1) drawDroplet(context, toScreen, index, frame)
  const wakeSteps = Math.ceil(splash * WAKE_STEPS)
  for (let step = 0; step < wakeSteps; step += 1) drawWake(context, toScreen, step)
}

function screenPointOf({ x, y, angle, tilt }) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return (across, back) => ({ x: x + cos * across - sin * back, y: y + tilt * (sin * across + cos * back) })
}

function drawDroplet(context, toScreen, index, frame) {
  const side = index % 2 === 0 ? -1 : 1
  const across = side * (SIDE_REACH + hashCell(index, frame, 11) * SIDE_SCATTER)
  const back = FRONT_REACH + hashCell(index, frame, 12) * LENGTH_SCATTER
  const rise = hashCell(index, frame, 13) * MAX_DROPLET_RISE
  const color = DROPLET_COLORS[Math.floor(hashCell(index, frame, 14) * DROPLET_COLORS.length)]
  const point = toScreen(across, back)
  context.fillStyle = color
  context.fillRect(Math.round(point.x), Math.round(point.y - rise), DROPLET_SIZE, DROPLET_SIZE)
}

function drawWake(context, toScreen, step) {
  const back = WAKE_START + step * WAKE_STEP_LENGTH
  const spread = WAKE_FIRST_SPREAD + step * WAKE_STEP_SPREAD
  context.fillStyle = WAKE_COLOR
  for (const side of [-1, 1]) {
    const point = toScreen(side * spread, back)
    context.fillRect(Math.round(point.x), Math.round(point.y), DROPLET_SIZE, DROPLET_SIZE)
  }
}
