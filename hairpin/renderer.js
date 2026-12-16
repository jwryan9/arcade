import { groundTransform, TILT, viewReach, worldToScreen } from './camera.js'
import { CHUNK_PIXELS } from './ground.js'
import { buildFeatureModels, buildSceneryModels } from './models.js'
import { sceneryNear } from './scenery.js'
import { drawSplash } from './splash.js'
import { createSpriteCache, drawShadow, drawStack } from './sprite-stack.js'
import { pointAt } from './track.js'
import { PX_PER_METRE } from './units.js'
import { sliceModel } from './voxel.js'

/**
 * @typedef {object} RendererSetup
 * @property {CanvasRenderingContext2D} context the game screen
 * @property {import('./voxel.js').CanvasFactory} createCanvas
 * @property {import('./stages.js').Stage} stage
 * @property {import('./track.js').Track} track
 * @property {{ chunkAt: (column: number, row: number) => CanvasImageSource }} ground
 * @property {import('./scenery.js').SceneryIndex} scenery
 * @property {import('./voxel.js').VoxelModel} carModel
 */

const ANGLE_STEPS = 72
const SCREEN_MARGIN = 24
const SHADOW_SHARE = 0.75
const GHOST_ALPHA = 0.45
const LIFT_PIXELS = 14
const LIFT_CURVE = 0.6
const SHADOW_SHRINK_PER_LIFT_PIXEL = 0.012
const SMALLEST_SHADOW_SHARE = 0.55

/**
 * Draws frames of the stage: the ground, the crests and jump ramps on it, then every shadow, then the scenery, the car
 * and the translucent ghost car, if there is one, from the back of the screen to the front. The ghost casts no shadow
 * and is drawn under the car it overlaps. A car in the air is drawn lifted off its shadow, which shrinks as it rises; the lift grows faster at first than with height, so even a crest's small hop shows clearly;
 * a car with a `splash` throws up spray.
 * @param {RendererSetup} setup
 * @returns {{ drawFrame: (camera: import('./camera.js').Camera, car: Pick<import('./car-physics.js').CarState, 'x' | 'y' | 'heading'> & { height?: number, splash?: number }, ghost?: import('./ghost.js').GhostPose | null) => void }}
 */
export function createRenderer({ context, createCanvas, stage, track, ground, scenery, carModel }) {
  const sceneryModels = buildSceneryModels(stage.palette)
  const scenerySlices = Object.fromEntries(
    Object.entries(sceneryModels).map(([kind, models]) => [
      kind,
      models.map((model) => sliceModel(model, createCanvas)),
    ]),
  )
  const featurePieces = buildFeatureModels(stage).map(({ feature, model }) => ({
    key: `${feature.kind}:${feature.at}`,
    point: pointAt(track, feature.at + feature.length / 2),
    halfLength: feature.length / 2,
    slices: sliceModel(model, createCanvas),
  }))
  const carSlices = sliceModel(carModel, createCanvas)
  const sprites = createSpriteCache(createCanvas, ANGLE_STEPS, TILT)
  let frameCount = 0

  function drawFrame(camera, car, ghost = null) {
    const view = { width: context.canvas.width, height: context.canvas.height }
    context.imageSmoothingEnabled = false
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.fillStyle = stage.palette.sky
    context.fillRect(0, 0, view.width, view.height)
    drawGround(camera, view)
    drawFeatures(camera, view)
    frameCount += 1
    const shadowed = [...visiblePieces(camera, view), toCarDrawable(camera, view, car)]
    for (const drawable of shadowed) drawShadow(context, drawable.footprint, drawable.placement, stage.palette.shadow)
    const drawables = ghost ? [toGhostDrawable(camera, view, ghost), ...shadowed] : shadowed
    drawables.sort((first, second) => first.placement.y - second.placement.y)
    for (const drawable of drawables) drawable.draw()
  }

  function drawGround(camera, view) {
    const reach = viewReach(view) * PX_PER_METRE
    const centerX = camera.x * PX_PER_METRE
    const centerY = camera.y * PX_PER_METRE
    context.setTransform(...groundTransform(camera, view))
    for (
      let row = Math.floor((centerY - reach) / CHUNK_PIXELS);
      row <= Math.floor((centerY + reach) / CHUNK_PIXELS);
      row += 1
    ) {
      for (
        let column = Math.floor((centerX - reach) / CHUNK_PIXELS);
        column <= Math.floor((centerX + reach) / CHUNK_PIXELS);
        column += 1
      ) {
        context.drawImage(ground.chunkAt(column, row), column * CHUNK_PIXELS, row * CHUNK_PIXELS)
      }
    }
    context.setTransform(1, 0, 0, 1, 0, 0)
  }

  function drawFeatures(camera, view) {
    const reach = viewReach(view)
    for (const { key, point, halfLength, slices } of featurePieces) {
      if (Math.hypot(point.x - camera.x, point.y - camera.y) > reach + halfLength) continue
      const screen = worldToScreen(camera, view, point.x, point.y)
      const sprite = sprites.spriteFor(key, slices, point.heading - camera.angle)
      context.drawImage(sprite.canvas, Math.round(screen.x - sprite.originX), Math.round(screen.y - sprite.originY))
    }
  }

  function visiblePieces(camera, view) {
    return sceneryNear(scenery, camera.x, camera.y, viewReach(view))
      .map((piece) => toPieceDrawable(camera, view, piece))
      .filter(({ placement }) => isOnScreen(placement, view))
  }

  function toPieceDrawable(camera, view, piece) {
    const model = sceneryModels[piece.kind][piece.variant]
    const slices = scenerySlices[piece.kind][piece.variant]
    const screen = worldToScreen(camera, view, piece.x, piece.y)
    const placement = { x: screen.x, y: screen.y, angle: piece.angle - camera.angle, tilt: TILT }
    const footprint = { width: model.width * SHADOW_SHARE, depth: model.depth * SHADOW_SHARE }
    const draw = () => {
      const sprite = sprites.spriteFor(`${piece.kind}:${piece.variant}`, slices, placement.angle)
      context.drawImage(sprite.canvas, Math.round(screen.x - sprite.originX), Math.round(screen.y - sprite.originY))
    }
    return { placement, footprint, draw }
  }

  function toCarDrawable(camera, view, car) {
    const screen = worldToScreen(camera, view, car.x, car.y)
    const placement = { x: screen.x, y: screen.y, angle: car.heading - camera.angle, tilt: TILT }
    const { height = 0, splash = 0 } = car
    const lift = LIFT_PIXELS * height ** LIFT_CURVE
    const shadowShare = Math.max(SMALLEST_SHADOW_SHARE, 1 - SHADOW_SHRINK_PER_LIFT_PIXEL * lift)
    const footprint = { width: carModel.width * shadowShare, depth: carModel.depth * shadowShare }
    const lifted = { ...placement, y: placement.y - lift }
    const draw = () => {
      drawStack(context, carSlices, lifted)
      drawSplash(context, placement, splash, frameCount)
    }
    return { placement, footprint, draw }
  }

  function toGhostDrawable(camera, view, ghost) {
    const screen = worldToScreen(camera, view, ghost.x, ghost.y)
    const placement = { x: screen.x, y: screen.y, angle: ghost.heading - camera.angle, tilt: TILT }
    const draw = () => {
      const sprite = sprites.spriteFor('ghost', carSlices, placement.angle)
      context.globalAlpha = GHOST_ALPHA
      context.drawImage(sprite.canvas, Math.round(screen.x - sprite.originX), Math.round(screen.y - sprite.originY))
      context.globalAlpha = 1
    }
    return { placement, draw }
  }

  return { drawFrame }
}

function isOnScreen(placement, view) {
  return (
    placement.x > -SCREEN_MARGIN &&
    placement.x < view.width + SCREEN_MARGIN &&
    placement.y > -SCREEN_MARGIN &&
    placement.y < view.height + SCREEN_MARGIN * 2
  )
}
