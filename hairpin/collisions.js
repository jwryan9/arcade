import { clamp } from './math.js'

/**
 * Something solid the car can hit: a circle (a tree trunk or a rock), or a box turned to an angle (a crate or a wall).
 * @typedef {{ shape: 'circle', x: number, y: number, radius: number }
 *   | { shape: 'box', x: number, y: number, halfWidth: number, halfDepth: number, angle: number }} Obstacle
 */

/** Share of the speed the car keeps after a hit. */
export const SPEED_KEPT = 0.3

const BOUNCE = 0.35

/**
 * Pushes the car out of every obstacle it overlaps, bounces it off, and takes most of its speed. Returns the same
 * state when it hits nothing.
 * @param {import('./car-physics.js').CarState} state
 * @param {number} radius the car's collision radius
 * @param {Obstacle[]} obstacles
 * @returns {import('./car-physics.js').CarState}
 */
export function collide(state, radius, obstacles) {
  let next = state
  for (const obstacle of obstacles) {
    const contact = findContact(next, radius, obstacle)
    if (contact) next = bounceOff(next, contact)
  }
  return next
}

function findContact(state, radius, obstacle) {
  const nearest = obstacle.shape === 'circle' ? { x: obstacle.x, y: obstacle.y } : nearestOnBox(state, obstacle)
  const reach = obstacle.shape === 'circle' ? radius + obstacle.radius : radius
  const dx = state.x - nearest.x
  const dy = state.y - nearest.y
  const distance = Math.hypot(dx, dy)
  if (distance >= reach) return null
  if (distance === 0) return { normalX: 0, normalY: 1, depth: reach }
  return { normalX: dx / distance, normalY: dy / distance, depth: reach - distance }
}

function nearestOnBox(state, box) {
  const cos = Math.cos(box.angle)
  const sin = Math.sin(box.angle)
  const dx = state.x - box.x
  const dy = state.y - box.y
  const across = clamp(dx * cos + dy * sin, -box.halfWidth, box.halfWidth)
  const along = clamp(-dx * sin + dy * cos, -box.halfDepth, box.halfDepth)
  return { x: box.x + across * cos - along * sin, y: box.y + across * sin + along * cos }
}

function bounceOff(state, { normalX, normalY, depth }) {
  const pushedOut = { ...state, x: state.x + normalX * depth, y: state.y + normalY * depth }
  const into = state.vx * normalX + state.vy * normalY
  if (into >= 0) return pushedOut
  const rebound = (1 + BOUNCE) * into
  return {
    ...pushedOut,
    vx: (state.vx - rebound * normalX) * SPEED_KEPT,
    vy: (state.vy - rebound * normalY) * SPEED_KEPT,
    yawRate: state.yawRate * SPEED_KEPT,
  }
}
