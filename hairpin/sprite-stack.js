/**
 * @typedef {HTMLCanvasElement | OffscreenCanvas} Slice
 * @typedef {{ x: number, y: number, angle: number, tilt: number }} Placement where the model's foot sits on screen,
 * its turn from pointing up the screen, and how much the camera's tilt squashes the ground
 * @typedef {{ canvas: HTMLCanvasElement | OffscreenCanvas, originX: number, originY: number }} Sprite a model drawn
 * ahead of time, with the point on it where the model's foot is
 */

/**
 * Draws a sliced model ground slice first, each slice turned, squashed for the tilt and lifted one pixel above the
 * slice under it.
 * @param {CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D} context
 * @param {Slice[]} slices
 * @param {Placement} placement
 */
export function drawStack(context, slices, { x, y, angle, tilt }) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  slices.forEach((slice, layer) => {
    context.setTransform(cos, tilt * sin, -sin, tilt * cos, Math.round(x), Math.round(y) - layer)
    context.drawImage(slice, -slice.width / 2, -slice.height / 2)
  })
  context.setTransform(1, 0, 0, 1, 0, 0)
}

/**
 * Draws a soft shadow on the ground under a model of a footprint `width` by `depth`, turned and squashed like it.
 * @param {CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D} context
 * @param {{ width: number, depth: number }} footprint
 * @param {Placement} placement
 * @param {string} color
 */
export function drawShadow(context, { width, depth }, { x, y, angle, tilt }, color) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  context.setTransform(cos, tilt * sin, -sin, tilt * cos, Math.round(x) + 1, Math.round(y) + 1)
  context.fillStyle = color
  context.beginPath()
  context.ellipse(0, 0, width / 2 + 1, depth / 2 + 1, 0, 0, Math.PI * 2)
  context.fill()
  context.setTransform(1, 0, 0, 1, 0, 0)
}

/**
 * Keeps each model drawn at a set number of angles, so scenery that turns with the camera is drawn once per angle and
 * then copied.
 * @param {import('./voxel.js').CanvasFactory} createCanvas
 * @param {number} angleSteps
 * @param {number} tilt
 */
export function createSpriteCache(createCanvas, angleSteps, tilt) {
  const sprites = new Map()

  /**
   * The model drawn at the cached angle nearest to `angle`.
   * @param {string} key names the model
   * @param {Slice[]} slices
   * @param {number} angle
   * @returns {Sprite}
   */
  function spriteFor(key, slices, angle) {
    const step = ((Math.round((angle / (Math.PI * 2)) * angleSteps) % angleSteps) + angleSteps) % angleSteps
    const cacheKey = `${key}:${step}`
    if (!sprites.has(cacheKey)) sprites.set(cacheKey, drawSprite(slices, (step / angleSteps) * Math.PI * 2))
    return sprites.get(cacheKey)
  }

  function drawSprite(slices, angle) {
    const span = Math.ceil(Math.hypot(slices[0].width, slices[0].height)) + 2
    const footHeight = Math.ceil(span * tilt)
    const canvas = createCanvas(span, footHeight + slices.length)
    const originX = span / 2
    const originY = slices.length + footHeight / 2
    const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'))
    context.imageSmoothingEnabled = false
    drawStack(context, slices, { x: originX, y: originY, angle, tilt })
    return { canvas, originX, originY }
  }

  return { spriteFor }
}
