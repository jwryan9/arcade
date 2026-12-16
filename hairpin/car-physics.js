import { DRIVES } from './cars.js'
import { clamp, lerp, lerpAngle, toDirection } from './math.js'
import { fromKmh } from './units.js'

/**
 * Where the car is and how it moves, in metres, radians and seconds.
 * @typedef {object} CarState
 * @property {number} x
 * @property {number} y
 * @property {number} heading
 * @property {number} vx
 * @property {number} vy
 * @property {number} yawRate radians a second, positive turning right
 * @property {number} height metres above the ground, 0 on it
 * @property {number} rise vertical speed in m/s, positive going up
 */

/**
 * What the driver asks for. Throttle and brake run from 0 to 1, steer from -1 (left) to 1 (right).
 * @typedef {object} Controls
 * @property {number} throttle
 * @property {number} brake
 * @property {number} steer
 * @property {boolean} handbrake
 */

const CREEP_SPEED = 3
const MIN_TURN_RADIUS = 5.5
const SLOWEST_GRIP_SPEED = 4
const REVERSE_ACCELERATION = 6
const REVERSE_TOP_SPEED = 7
const STOPPED_SPEED = 0.5
const HANDBRAKE_DRAG = 3
const HANDBRAKE_YAW = 2.4
const HANDBRAKE_YAW_GRIP = 3.0
const HANDBRAKE_CARRY = 0.7
/** Speed in m/s up to which the handbrake's extra rotation is at full strength. */
export const HANDBRAKE_FADE_FULL_SPEED = 17
/** Speed in m/s from which the handbrake's extra rotation is at its weakest. */
export const HANDBRAKE_FADE_LOW_SPEED = 36
/** Share of its extra rotation the handbrake keeps at and above `HANDBRAKE_FADE_LOW_SPEED`. */
export const HANDBRAKE_FADE_MIN = 0.35
const SLIDE_SCRUB = 0.18
const SURFACE_YAW_EXPONENT = 0.7
const GRAVITY = 9.8
const LAUNCH_HEIGHT = 0.001
const LANDING_SIDEWAYS_KEPT = 0.4
const LANDING_YAW_KEPT = 0.3

/**
 * A car at rest at a point, facing along a heading.
 * @param {number} x
 * @param {number} y
 * @param {number} heading
 * @returns {CarState}
 */
export function createCarState(x, y, heading) {
  return { x, y, heading, vx: 0, vy: 0, yawRate: 0, height: 0, rise: 0 }
}

/**
 * The car's speed in m/s, whichever way it moves.
 * @param {CarState} state
 * @returns {number}
 */
export function speedOf(state) {
  return Math.hypot(state.vx, state.vy)
}

/**
 * The car's velocity split along its heading and across it, in m/s: `forward` positive toward the nose and `sideways`
 * positive toward its right.
 * @param {CarState} state
 * @returns {{ forward: number, sideways: number }}
 */
export function velocityAlongHeading(state) {
  const along = toDirection(state.heading)
  return {
    forward: state.vx * along.x + state.vy * along.y,
    sideways: state.vx * -along.y + state.vy * along.x,
  }
}

/**
 * Whether the car is off the ground.
 * @param {CarState} state
 * @returns {boolean}
 */
export function isAirborne(state) {
  return state.height > 0
}

/**
 * Sends the car off the ground, rising at `rise` m/s.
 * @param {CarState} state
 * @param {number} rise
 * @returns {CarState}
 */
export function launchCar(state, rise) {
  return { ...state, rise, height: LAUNCH_HEIGHT }
}

/**
 * Where the car is drawn between two physics steps: its place, height and heading part of the way from where it was to
 * where it is.
 * @param {CarState} before
 * @param {CarState} after
 * @param {number} share 0 gives `before`, 1 gives `after`
 * @returns {{ x: number, y: number, heading: number, height: number }}
 */
export function blendCar(before, after, share) {
  return {
    x: lerp(before.x, after.x, share),
    y: lerp(before.y, after.y, share),
    heading: lerpAngle(before.heading, after.heading, share),
    height: lerp(before.height, after.height, share),
  }
}

/**
 * Moves the car on by one step: steering turns the car body, then the tyres pull the velocity toward where the car
 * points, as far as the surface's grip allows. What grip cannot pull round becomes a slide. Steering alone never turns
 * tighter than a real car's turning circle, so the car stays calm at low speed. With the handbrake held, the nose can
 * swing round faster than that, and most of its turn also carries the velocity round with it.
 * @param {CarState} state
 * @param {Controls} controls
 * @param {import('./cars.js').Car} car
 * @param {import('./surfaces.js').Surface} surface
 * @param {number} dt seconds
 * @returns {CarState}
 */
export function stepCar(state, controls, car, surface, dt) {
  const yawRate = nextYawRate(state, controls, car, surface, dt)
  const heading = state.heading + yawRate * dt
  const along = toDirection(heading)
  const moving = carriedVelocity(state, controls, yawRate, dt)
  const forward = moving.vx * along.x + moving.vy * along.y
  const lateral = moving.vx * -along.y + moving.vy * along.x
  const nextLateral = towardZero(lateral, sideGrip(controls, car, surface) * dt)
  const nextForward = nextForwardSpeed(forward, Math.abs(lateral), controls, car, surface, dt)
  const vx = along.x * nextForward - along.y * nextLateral
  const vy = along.y * nextForward + along.x * nextLateral
  return { x: state.x + vx * dt, y: state.y + vy * dt, heading, vx, vy, yawRate, height: 0, rise: 0 }
}

/**
 * Moves an airborne car on by one step: no steering, throttle, braking or grip. It flies on at the velocity and turn
 * rate it left the ground with while gravity pulls its rise down. On landing, most of the sideways part of its velocity
 * and its turn are lost, so landing straight costs nothing and landing turned costs speed.
 * @param {CarState} state
 * @param {number} dt seconds
 * @returns {CarState}
 */
export function stepAirborne(state, dt) {
  const rise = state.rise - GRAVITY * dt
  const height = state.height + ((state.rise + rise) / 2) * dt
  const flying = {
    ...state,
    x: state.x + state.vx * dt,
    y: state.y + state.vy * dt,
    heading: state.heading + state.yawRate * dt,
    height,
    rise,
  }
  return height > 0 ? flying : landed(flying)
}

function landed(state) {
  const along = toDirection(state.heading)
  const { forward, sideways: arriving } = velocityAlongHeading(state)
  const sideways = arriving * LANDING_SIDEWAYS_KEPT
  return {
    ...state,
    vx: along.x * forward - along.y * sideways,
    vy: along.y * forward + along.x * sideways,
    yawRate: state.yawRate * LANDING_YAW_KEPT,
    height: 0,
    rise: 0,
  }
}

function carriedVelocity(state, controls, yawRate, dt) {
  if (!controls.handbrake) return state
  const turn = HANDBRAKE_CARRY * yawRate * dt
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  return { vx: state.vx * cos - state.vy * sin, vy: state.vx * sin + state.vy * cos }
}

function nextYawRate(state, controls, car, surface, dt) {
  const along = toDirection(state.heading)
  const forward = state.vx * along.x + state.vy * along.y
  const speed = speedOf(state)
  const rolling = Math.min(1, Math.abs(forward) / CREEP_SPEED)
  const handbrakeKick = controls.handbrake ? HANDBRAKE_YAW * rolling * handbrakeFade(speed) : 0
  const reach = wheelReach(car, speed) + handbrakeKick
  const limit = yawLimit(controls, car, surface, speed)
  const target = Math.sign(forward) * clamp(controls.steer * reach, -limit, limit)
  return lerp(state.yawRate, target, Math.min(1, car.yawResponse * dt))
}

function handbrakeFade(speed) {
  const fadeShare = clamp(
    (speed - HANDBRAKE_FADE_FULL_SPEED) / (HANDBRAKE_FADE_LOW_SPEED - HANDBRAKE_FADE_FULL_SPEED),
    0,
    1,
  )
  return lerp(1, HANDBRAKE_FADE_MIN, fadeShare)
}

function wheelReach(car, speed) {
  return Math.min(car.steerRate / (1 + speed / car.steerFalloffSpeed), speed / MIN_TURN_RADIUS)
}

function yawLimit(controls, car, surface, speed) {
  const drive = DRIVES[car.drive]
  const surfaceGrip = surface.lateralGrip ** SURFACE_YAW_EXPONENT
  const grip = car.grip * surfaceGrip * (1 - drive.throttleUndersteer * controls.throttle)
  const limit = (drive.yawGrip * grip) / Math.max(speed, SLOWEST_GRIP_SPEED)
  return controls.handbrake ? limit * (1 + (HANDBRAKE_YAW_GRIP - 1) * handbrakeFade(speed)) : limit
}

function sideGrip(controls, car, surface) {
  const drive = DRIVES[car.drive]
  const grip = car.grip * surface.lateralGrip * (1 - drive.throttleSlide * controls.throttle)
  return controls.handbrake ? grip * car.handbrakeGrip : grip
}

function nextForwardSpeed(forward, slide, controls, car, surface, dt) {
  const isReversing = controls.brake > 0 && forward <= STOPPED_SPEED
  const push = isReversing ? reversePush(forward, controls, surface) : drivePush(forward, controls, car, surface)
  const braking = isReversing ? 0 : controls.brake * car.brake * surface.traction
  const handbrake = controls.handbrake ? HANDBRAKE_DRAG : 0
  const slowing = braking + handbrake + surface.rollingDrag * Math.abs(forward) + SLIDE_SCRUB * slide
  return towardZero(forward + push * dt, slowing * dt)
}

function drivePush(forward, controls, car, surface) {
  const topSpeed = fromKmh(car.topSpeedKmh)
  const engine = forward <= 0 ? car.acceleration : car.acceleration * Math.max(0, 1 - (forward / topSpeed) ** 2)
  const tyres = car.acceleration * surface.traction * DRIVES[car.drive].traction
  return controls.throttle * Math.min(engine, tyres)
}

function reversePush(forward, controls, surface) {
  if (forward <= -REVERSE_TOP_SPEED) return 0
  return -REVERSE_ACCELERATION * controls.brake * surface.traction
}

function towardZero(value, amount) {
  if (value > 0) return Math.max(0, value - amount)
  return Math.min(0, value + amount)
}
