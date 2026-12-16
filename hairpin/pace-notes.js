import { RADIUS_BY_GRADE } from './track.js'

/**
 * A corner call: where the corner starts, how it bends, and the words the co-driver says. A note for two corners
 * close together carries the first corner's direction, grade and `long`, and its `call` reads "<first> into <second>".
 * @typedef {object} PaceNote
 * @property {number} distance metres along the road where the corner starts
 * @property {'left' | 'right'} direction
 * @property {1 | 2 | 3 | 4 | 5 | 6 | 'hairpin'} grade
 * @property {boolean} long
 * @property {string} call
 */

/** A corner turning at least this many degrees is called long. Hairpins are never called long. */
export const LONG_ANGLE_DEGREES = 100

/** Two corners closer than this many metres of straight between them are read as one call joined with "into". */
export const INTO_MAX_GAP = 30

/** A note is called when the car would reach it within this many seconds. */
export const LEAD_SECONDS = 2.5

/** The least distance ahead, in metres, a note is called from, so a slow car still gets its warning. */
export const MIN_LEAD_DISTANCE = 30

/**
 * Turns a built road's corners into pace notes, in road order.
 * @param {import('./track.js').Track} track
 * @returns {PaceNote[]}
 */
export function buildPaceNotes(track) {
  const corners = track.turns.map(toCorner)
  const notes = []
  for (let index = 0; index < corners.length; index += 1) {
    const corner = corners[index]
    const following = corners[index + 1]
    const isFollowedClosely = following !== undefined && following.distance - corner.endDistance < INTO_MAX_GAP
    notes.push(toNote(corner, isFollowedClosely ? `${corner.call} into ${following.call}` : corner.call))
    if (isFollowedClosely) index += 1
  }
  return notes
}

function toCorner(turn) {
  const long = isLong(turn)
  return {
    distance: turn.startDistance,
    endDistance: turn.endDistance,
    direction: turn.direction,
    grade: turn.grade,
    long,
    call: `${turn.direction} ${turn.grade}${long ? ' long' : ''}`,
  }
}

function isLong(turn) {
  if (turn.grade === 'hairpin') return false
  const degrees = ((turn.endDistance - turn.startDistance) / RADIUS_BY_GRADE[turn.grade]) * (180 / Math.PI)
  return degrees >= LONG_ANGLE_DEGREES
}

function toNote({ distance, direction, grade, long }, call) {
  return { distance, direction, grade, long, call }
}

/**
 * The next note to call, or null. A note is due while the car is still before it and would reach it within the lead
 * time. Each note is called once: pass the index of the last note called, or -1. When the car has moved back behind
 * the last note called (a reset), notes ahead of it are called again.
 * @param {PaceNote[]} notes
 * @param {number} distance metres along the road the car has reached
 * @param {number} speed metres per second
 * @param {number} lastCalledIndex
 * @returns {{ index: number, note: PaceNote } | null}
 */
export function dueNote(notes, distance, speed, lastCalledIndex) {
  const lead = Math.max(speed * LEAD_SECONDS, MIN_LEAD_DISTANCE)
  const hasMovedBack = lastCalledIndex >= 0 && distance < notes[lastCalledIndex].distance - lead
  for (let index = hasMovedBack ? 0 : lastCalledIndex + 1; index < notes.length; index += 1) {
    const note = notes[index]
    if (note.distance - distance > lead) return null
    if (note.distance > distance) return { index, note }
  }
  return null
}
