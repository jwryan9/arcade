import { TILT } from './camera.js'
import { drawShadow, drawStack } from './sprite-stack.js'
import { sliceModel } from './voxel.js'

/** Radians a second the preview car turns. */
export const PREVIEW_TURN_RATE = 0.9

const SHADOW = 'rgb(0 0 0 / 0.25)'

/**
 * A car's voxel model, turning on a small canvas the way it turns in the game.
 * @param {HTMLCanvasElement} canvas
 * @param {import('./voxel.js').VoxelModel} model
 * @param {import('./voxel.js').CanvasFactory} createCanvas
 * @returns {{ draw: (angle: number) => void }}
 */
export function createCarPreview(canvas, model, createCanvas) {
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'))
  const slices = sliceModel(model, createCanvas)
  const footprint = { width: model.width, depth: model.depth }

  /**
   * Clears the canvas and draws the car turned `angle` radians from pointing up.
   * @param {number} angle
   */
  function draw(angle) {
    const placement = { x: canvas.width / 2, y: (canvas.height + slices.length) / 2, angle, tilt: TILT }
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    drawShadow(context, footprint, placement, SHADOW)
    drawStack(context, slices, placement)
  }

  return { draw }
}
