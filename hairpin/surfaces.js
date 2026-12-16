/**
 * How a surface treats the tyres. Grip and traction multiply the car's own figures.
 * @typedef {object} Surface
 * @property {string} name
 * @property {number} lateralGrip share of the car's cornering grip the surface gives
 * @property {number} traction share of the car's drive and braking the surface can take
 * @property {number} rollingDrag speed lost each second, as a share of the speed
 * @property {number} dust how much the wheels throw up, from 0 (none) to 1
 * @property {number} skidHertz pitch of the tyre noise in a slide
 * @property {number} skidVolume how loud a full slide is
 */

/** @type {Record<'tarmac' | 'gravel' | 'snow' | 'water' | 'verge', Surface>} */
export const SURFACES = {
  tarmac: {
    name: 'Tarmac',
    lateralGrip: 1,
    traction: 1,
    rollingDrag: 0.025,
    dust: 0,
    skidHertz: 2600,
    skidVolume: 0.1,
  },
  gravel: {
    name: 'Gravel',
    lateralGrip: 0.5,
    traction: 0.78,
    rollingDrag: 0.035,
    dust: 0.6,
    skidHertz: 1100,
    skidVolume: 0.08,
  },
  snow: {
    name: 'Snow',
    lateralGrip: 0.25,
    traction: 0.58,
    rollingDrag: 0.07,
    dust: 0.85,
    skidHertz: 700,
    skidVolume: 0.04,
  },
  water: {
    name: 'Water',
    lateralGrip: 0.4,
    traction: 0.6,
    rollingDrag: 0.3,
    dust: 0.3,
    skidHertz: 400,
    skidVolume: 0.05,
  },
  verge: {
    name: 'Verge',
    lateralGrip: 0.4,
    traction: 0.55,
    rollingDrag: 0.25,
    dust: 0.4,
    skidHertz: 500,
    skidVolume: 0.06,
  },
}

/**
 * The surface under the car: the road's surface on the road, and the verge (grass or a snow bank) off it.
 * @param {'tarmac' | 'gravel' | 'snow' | 'water'} roadSurface
 * @param {boolean} isOnRoad
 * @returns {Surface}
 */
export function surfaceUnder(roadSurface, isOnRoad) {
  return isOnRoad ? SURFACES[roadSurface] : SURFACES.verge
}
