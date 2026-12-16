import {
  createCarState,
  isAirborne,
  launchCar,
  speedOf,
  stepAirborne,
  stepCar,
  velocityAlongHeading,
} from './car-physics.js'
import { collide } from './collisions.js'
import { clamp } from './math.js'
import { launchRiseAt, roadSurfaceAt } from './road-features.js'
import { sceneryNear } from './scenery.js'
import { surfaceUnder } from './surfaces.js'
import { followRoadPosition, isOnRoad, pointAt } from './track.js'

/**
 * The stage, car and scenery a run is driven in.
 * @typedef {object} World
 * @property {import('./track.js').Track} track
 * @property {import('./stages.js').Stage} stage
 * @property {import('./cars.js').Car} car
 * @property {import('./scenery.js').SceneryIndex} scenery
 */

/**
 * One run down a stage. The clock counts only steps the car is racing, so a pause or a hidden tab costs nothing.
 * @typedef {object} Race
 * @property {'countdown' | 'running' | 'finished'} phase
 * @property {boolean} isPaused
 * @property {number} countdown seconds left before the start
 * @property {number} clock seconds since the start
 * @property {number} penalty seconds added to the stage time by manual resets
 * @property {number} penaltyCount how many manual resets were penalised
 * @property {number | null} penalisedAt the clock when the last penalty was given, or null for none yet
 * @property {import('./car-physics.js').CarState} car
 * @property {number} roadIndex the centerline point the car is nearest
 * @property {number} distance metres along the road
 * @property {boolean} isOnRoad
 * @property {'tarmac' | 'gravel' | 'snow' | 'water' | null} roadSurface the road's surface where the car is, or null
 * before the first running step
 * @property {number | null} surfaceChangedAt the clock when the road surface last changed under the car, or null for
 * not yet
 */

/** Metres along the road where the car waits for the start. */
export const START_DISTANCE = 10

/** Metres along the road of the painted start line, just ahead of the car. */
export const START_LINE_DISTANCE = 14

/** Seconds counted down before the start. */
export const COUNTDOWN_SECONDS = 3

/** Seconds a manual reset adds to the stage time. */
export const PENALTY_SECONDS = 3

const PENALTY_SHOWN_SECONDS = 1.5
const SURFACE_LABEL_SECONDS = 2
const SPLASH_FULL_SPEED = 20

const FINISH_RUNOFF = 30
const GO_SECONDS = 1
const OBSTACLE_REACH = 4
const COASTING = { throttle: 0, brake: 0, steer: 0, handbrake: true }

/**
 * Metres along the road of the finish line.
 * @param {import('./track.js').Track} track
 * @returns {number}
 */
export function finishDistanceOf(track) {
  return track.length - FINISH_RUNOFF
}

/**
 * A run waiting on the countdown, with the car on the start.
 * @param {import('./track.js').Track} track
 * @returns {Race}
 */
export function createRace(track) {
  const start = pointAt(track, START_DISTANCE)
  return {
    phase: 'countdown',
    isPaused: false,
    countdown: COUNTDOWN_SECONDS,
    clock: 0,
    penalty: 0,
    penaltyCount: 0,
    penalisedAt: null,
    car: createCarState(start.x, start.y, start.heading),
    roadIndex: track.points.indexOf(start),
    distance: start.distance,
    isOnRoad: true,
    roadSurface: null,
    surfaceChangedAt: null,
  }
}

/**
 * Whether the race is under way and not paused, so its clock and car are moving.
 * @param {Race} race
 * @returns {boolean}
 */
export function isRunning(race) {
  return race.phase === 'running' && !race.isPaused
}

/**
 * Moves the run on by one step: the countdown, then the driven car and the clock, then the car rolling to a stop
 * past the finish.
 * @param {Race} race
 * @param {import('./car-physics.js').Controls} controls
 * @param {World} world
 * @param {number} dt seconds
 * @returns {Race}
 */
export function stepRace(race, controls, world, dt) {
  if (race.isPaused) return race
  if (race.phase === 'countdown') return countDown(race, dt)
  if (race.phase === 'finished') return driveCar(race, COASTING, world, dt)
  const driven = driveCar({ ...race, clock: race.clock + dt }, controls, world, dt)
  const hasFinished = driven.distance >= finishDistanceOf(world.track)
  return hasFinished ? { ...driven, phase: 'finished' } : driven
}

function countDown(race, dt) {
  const countdown = race.countdown - dt
  return countdown > 0 ? { ...race, countdown } : { ...race, countdown: 0, phase: 'running' }
}

function driveCar(race, controls, world, dt) {
  const { track, stage, car, scenery } = world
  const wasAirborne = isAirborne(race.car)
  const moved = wasAirborne
    ? stepAirborne(race.car, dt)
    : stepCar(race.car, controls, car, surfaceUnder(race.roadSurface ?? stage.surface, race.isOnRoad), dt)
  const obstacles = sceneryNear(scenery, moved.x, moved.y, OBSTACLE_REACH).flatMap((piece) => piece.obstacle ?? [])
  const hit = collide(moved, car.radius, obstacles)
  const position = followRoadPosition(track, hit.x, hit.y, race.roadIndex)
  const isOnRoadNow = isOnRoad(track, position)
  const rise =
    wasAirborne || !isOnRoadNow
      ? 0
      : launchRiseAt(stage, race.distance, position.distance, velocityAlongHeading(hit).forward)
  const roadSurface = roadSurfaceAt(stage, position.distance)
  const hasSurfaceChanged = race.roadSurface !== null && roadSurface !== race.roadSurface
  return {
    ...race,
    car: rise > 0 ? launchCar(hit, rise) : hit,
    roadIndex: position.index,
    distance: position.distance,
    isOnRoad: isOnRoadNow,
    roadSurface,
    surfaceChangedAt: hasSurfaceChanged ? race.clock : race.surfaceChangedAt,
  }
}

/**
 * Puts the car back on the road at rest, at the centerline point it is nearest, facing down the road. The clock keeps
 * running. Only a running race can reset.
 * @param {Race} race
 * @param {import('./track.js').Track} track
 * @returns {Race}
 */
export function resetToRoad(race, track) {
  if (!isRunning(race)) return race
  const point = track.points[race.roadIndex]
  return {
    ...race,
    car: createCarState(point.x, point.y, point.heading),
    distance: point.distance,
    isOnRoad: true,
  }
}

/**
 * Adds the penalty seconds to a running race, leaving the clock alone. Any other race is returned as it is.
 * @param {Race} race
 * @returns {Race}
 */
export function penalise(race) {
  if (!isRunning(race)) return race
  return {
    ...race,
    penalty: race.penalty + PENALTY_SECONDS,
    penaltyCount: race.penaltyCount + 1,
    penalisedAt: race.clock,
  }
}

/**
 * The stage time: the clock plus the penalties.
 * @param {Race} race
 * @returns {number} seconds
 */
export function stageTimeOf(race) {
  return race.clock + race.penalty
}

/**
 * Whether the latest penalty was given a moment ago, so the HUD still points it out.
 * @param {Race} race
 * @returns {boolean}
 */
export function isPenaltyShown(race) {
  return race.penalisedAt !== null && race.clock - race.penalisedAt < PENALTY_SHOWN_SECONDS
}

/**
 * Whether the road surface changed a moment ago, so the HUD still names it.
 * @param {Race} race
 * @returns {boolean}
 */
export function isSurfaceLabelShown(race) {
  return race.surfaceChangedAt !== null && race.clock - race.surfaceChangedAt < SURFACE_LABEL_SECONDS
}

/**
 * How much water the car throws up, from 0 to 1: none unless it is on the ground on a water crossing, then more the
 * faster it goes.
 * @param {Race} race
 * @returns {number}
 */
export function splashOf(race) {
  const isSplashing = race.roadSurface === 'water' && race.isOnRoad && !isAirborne(race.car)
  return isSplashing ? Math.min(1, speedOf(race.car) / SPLASH_FULL_SPEED) : 0
}

/**
 * Pauses a run, or carries it on. A finished run cannot pause.
 * @param {Race} race
 * @returns {Race}
 */
export function togglePause(race) {
  if (race.phase === 'finished') return race
  return { ...race, isPaused: !race.isPaused }
}

/**
 * What the countdown shows: 3, 2 and 1 before the start, GO for a moment after it, and nothing otherwise.
 * @param {Race} race
 * @returns {string}
 */
export function countdownLabel(race) {
  if (race.phase === 'countdown') return String(Math.ceil(race.countdown))
  if (race.phase === 'running' && race.clock < GO_SECONDS) return 'GO'
  return ''
}

/**
 * How much of the road to the finish is behind the car, from 0 to 1.
 * @param {Race} race
 * @param {import('./track.js').Track} track
 * @returns {number}
 */
export function progressOf(race, track) {
  return clamp(race.distance / finishDistanceOf(track), 0, 1)
}
