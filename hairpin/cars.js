/**
 * How a drive layout leans the handling. `yawGrip` is how far the nose can turn past the line the tyres hold (more
 * turns it into a slide sooner); `throttleUndersteer` is how much throttle takes from steering; `throttleSlide` is how
 * much throttle takes from sideways grip; `traction` multiplies the grip available to drive the car forward.
 * @typedef {object} DriveLayout
 * @property {number} yawGrip
 * @property {number} throttleUndersteer
 * @property {number} throttleSlide
 * @property {number} traction
 */

/** @type {Record<'fwd' | 'awd' | 'rwd', DriveLayout>} */
export const DRIVES = {
  fwd: { yawGrip: 1.15, throttleUndersteer: 0.3, throttleSlide: 0, traction: 1 },
  awd: { yawGrip: 1.35, throttleUndersteer: 0.1, throttleSlide: 0.08, traction: 1.2 },
  rwd: { yawGrip: 1.75, throttleUndersteer: 0, throttleSlide: 0.4, traction: 0.95 },
}

/**
 * A car's handling, in metres and seconds, and its paint.
 * @typedef {object} Car
 * @property {string} id
 * @property {string} name
 * @property {string} blurb
 * @property {'fwd' | 'awd' | 'rwd'} drive
 * @property {number} acceleration forward push from a standstill on full grip, m/s²
 * @property {number} topSpeedKmh the speed the engine can no longer push past
 * @property {number} brake m/s² on full grip
 * @property {number} grip sideways grip on tarmac, m/s²
 * @property {number} steerRate the fastest the wheel turns the car, radians a second, before speed and the turning circle
 *   take it down
 * @property {number} steerFalloffSpeed the speed in m/s at which the turn rate has halved
 * @property {number} yawResponse how quickly the turn follows the wheel, per second
 * @property {number} handbrakeGrip share of sideways grip left with the handbrake on
 * @property {number} radius collision radius, m
 * @property {{ body: string, trim: string, glass: string, tyre: string, lamp: string }} colors
 */

/** @type {Record<'midge' | 'badger' | 'kestrel', Car>} */
export const CARS = {
  midge: {
    id: 'midge',
    name: 'Midge',
    blurb: 'Light front-drive hatch. Forgiving and slowest.',
    drive: 'fwd',
    acceleration: 10.5,
    topSpeedKmh: 168,
    brake: 24,
    grip: 26,
    steerRate: 3,
    steerFalloffSpeed: 22,
    yawResponse: 9,
    handbrakeGrip: 0.7,
    radius: 1.5,
    colors: { body: '#2a9d8f', trim: '#f4ead5', glass: '#23313a', tyre: '#1b1b1b', lamp: '#fff3b0' },
  },
  badger: {
    id: 'badger',
    name: 'Badger',
    blurb: 'Heavy four-wheel drive. Grippy and stable.',
    drive: 'awd',
    acceleration: 9.6,
    topSpeedKmh: 178,
    brake: 26,
    grip: 30,
    steerRate: 2.6,
    steerFalloffSpeed: 24,
    yawResponse: 7,
    handbrakeGrip: 0.75,
    radius: 1.6,
    colors: { body: '#e4572e', trim: '#2b2b2b', glass: '#23313a', tyre: '#1b1b1b', lamp: '#fff3b0' },
  },
  kestrel: {
    id: 'kestrel',
    name: 'Kestrel',
    blurb: 'Rear-drive coupe. Fastest, and the tail wants out.',
    drive: 'rwd',
    acceleration: 12.4,
    topSpeedKmh: 192,
    brake: 25,
    grip: 27,
    steerRate: 3.1,
    steerFalloffSpeed: 21,
    yawResponse: 10,
    handbrakeGrip: 0.6,
    radius: 1.5,
    colors: { body: '#e9c46a', trim: '#1f3b2d', glass: '#23313a', tyre: '#1b1b1b', lamp: '#fff3b0' },
  },
}
