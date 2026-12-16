import { buildBadgerModel, buildKestrelModel, buildMidgeModel } from './models.js'
import { FROSTLINE, HARBOUR_RUN, PINE_RIDGE } from './stages.js'

/** The stages the stage cards offer, in order. */
export const STAGE_CHOICES = [PINE_RIDGE, FROSTLINE, HARBOUR_RUN]

const MODEL_BUILDERS = { midge: buildMidgeModel, badger: buildBadgerModel, kestrel: buildKestrelModel }

/**
 * The voxel model a car is drawn with, in the car's own colors.
 * @param {import('./cars.js').Car} car
 * @returns {import('./voxel.js').VoxelModel}
 */
export function carModelFor(car) {
  return MODEL_BUILDERS[car.id](car.colors)
}
