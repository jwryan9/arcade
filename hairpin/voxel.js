/**
 * A box of colored voxels. `x` runs across (left to right), `y` from the front to the back, `z` from the ground up.
 * @typedef {object} VoxelModel
 * @property {number} width
 * @property {number} depth
 * @property {number} height
 * @property {(string | null)[]} voxels one color or null for each cell, x fastest, then y, then z
 */

/**
 * @typedef {(width: number, height: number) => HTMLCanvasElement | OffscreenCanvas} CanvasFactory
 */

const LOWEST_SHADE = 0.72
const TOP_FACE_SHADE = 1.1

/**
 * An empty model.
 * @param {number} width
 * @param {number} depth
 * @param {number} height
 * @returns {VoxelModel}
 */
export function createModel(width, depth, height) {
  return { width, depth, height, voxels: Array.from({ length: width * depth * height }, () => null) }
}

/**
 * Colors one voxel, or clears it with null. Cells outside the model are ignored.
 * @param {VoxelModel} model
 * @param {[number, number, number]} cell x, y and z
 * @param {string | null} color
 */
export function setVoxel(model, [x, y, z], color) {
  if (isInsideModel(model, x, y, z)) model.voxels[indexOf(model, x, y, z)] = color
}

/**
 * The color of one voxel, or null when it is empty or outside the model.
 * @param {VoxelModel} model
 * @param {[number, number, number]} cell
 * @returns {string | null}
 */
export function getVoxel(model, [x, y, z]) {
  return isInsideModel(model, x, y, z) ? model.voxels[indexOf(model, x, y, z)] : null
}

/**
 * Colors every voxel in a box, both corners included.
 * @param {VoxelModel} model
 * @param {[number, number, number]} from
 * @param {[number, number, number]} to
 * @param {string | null} color
 */
export function fillBox(model, from, to, color) {
  for (let z = from[2]; z <= to[2]; z += 1) {
    for (let y = from[1]; y <= to[1]; y += 1) {
      for (let x = from[0]; x <= to[0]; x += 1) setVoxel(model, [x, y, z], color)
    }
  }
}

function isInsideModel(model, x, y, z) {
  return x >= 0 && x < model.width && y >= 0 && y < model.depth && z >= 0 && z < model.height
}

function indexOf(model, x, y, z) {
  return x + y * model.width + z * model.width * model.depth
}

/**
 * Cuts a model into one canvas per layer, ground first. Lower layers are darker, and a voxel with nothing on top of it
 * is lighter, so the stacked slices read as lit from above.
 * @param {VoxelModel} model
 * @param {CanvasFactory} createCanvas
 * @returns {(HTMLCanvasElement | OffscreenCanvas)[]}
 */
export function sliceModel(model, createCanvas) {
  return Array.from({ length: model.height }, (_, z) => drawSlice(model, z, createCanvas(model.width, model.depth)))
}

function drawSlice(model, z, canvas) {
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'))
  const layerShade = LOWEST_SHADE + ((1 - LOWEST_SHADE) * z) / Math.max(1, model.height - 1)
  for (let y = 0; y < model.depth; y += 1) {
    for (let x = 0; x < model.width; x += 1) {
      const color = getVoxel(model, [x, y, z])
      if (color === null) continue
      const isTopFace = getVoxel(model, [x, y, z + 1]) === null
      context.fillStyle = shadeColor(color, isTopFace ? layerShade * TOP_FACE_SHADE : layerShade)
      context.fillRect(x, y, 1, 1)
    }
  }
  return canvas
}

/**
 * A `#rrggbb` color with each channel multiplied by `factor`, kept within 0 to 255.
 * @param {string} color
 * @param {number} factor
 * @returns {string}
 */
export function shadeColor(color, factor) {
  const channels = [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16))
  const shaded = channels.map((channel) => Math.min(255, Math.round(channel * factor)))
  return `#${shaded.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}
