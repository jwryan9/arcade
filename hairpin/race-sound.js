import { isAirborne, speedOf } from './car-physics.js'
import { toDirection } from './math.js'
import { surfaceUnder } from './surfaces.js'

/** Sideways speed, in metres per second, at which the tyres are sounding a full slide. */
export const FULL_SLIDE_SPEED = 6

/**
 * What the car sounds like at this moment of a run: how fast it goes, how hard the throttle is held, how far it is
 * sliding from 0 to 1, and the skid pitch and volume of the surface under it.
 * @param {import('./race.js').Race} race
 * @param {import('./car-physics.js').Controls} controls
 * @param {import('./stages.js').Stage} stage
 * @returns {{ speed: number, throttle: number, slide: number, skidHertz: number, skidVolume: number }}
 */
export function soundOf(race, controls, stage) {
  const { vx, vy, heading } = race.car
  const along = toDirection(heading)
  const { skidHertz, skidVolume } = surfaceUnder(race.roadSurface ?? stage.surface, race.isOnRoad)
  const sideways = Math.abs(vx * -along.y + vy * along.x)
  return {
    speed: speedOf(race.car),
    throttle: race.phase === 'finished' ? 0 : controls.throttle,
    slide: isAirborne(race.car) ? 0 : Math.min(1, sideways / FULL_SLIDE_SPEED),
    skidHertz,
    skidVolume,
  }
}
