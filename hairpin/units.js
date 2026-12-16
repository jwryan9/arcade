/**
 * The world is measured in metres and seconds. The game screen draws this many pixels for each metre, so one voxel
 * of a model is a third of a metre.
 */
export const PX_PER_METRE = 3

/**
 * @param {number} metresPerSecond
 * @returns {number}
 */
export function toKmh(metresPerSecond) {
  return metresPerSecond * 3.6
}

/**
 * @param {number} kmh
 * @returns {number}
 */
export function fromKmh(kmh) {
  return kmh / 3.6
}
