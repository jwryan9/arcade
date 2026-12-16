/** Seconds in one physics step: 120 steps a second. */
export const STEP_SECONDS = 1 / 120

const LONGEST_FRAME_SECONDS = 0.25

/**
 * Runs the game on animation frames: each frame pays for as many fixed physics steps as the time since the last frame
 * covers, then draws once with how far the clock has moved toward the next step, from 0 up to but not including 1. A
 * long gap, such as a tab coming back from the background, pays for a quarter second at most.
 * @param {object} hooks
 * @param {(callback: (time: number) => void) => number} hooks.requestFrame
 * @param {(seconds: number) => void} hooks.step
 * @param {(share: number) => void} hooks.draw
 * @returns {{ start: () => void }}
 */
export function createLoop({ requestFrame, step, draw }) {
  let lastTime = null
  let owed = 0

  function frame(time) {
    owed += lastTime === null ? 0 : Math.min(LONGEST_FRAME_SECONDS, (time - lastTime) / 1000)
    lastTime = time
    while (owed >= STEP_SECONDS) {
      step(STEP_SECONDS)
      owed -= STEP_SECONDS
    }
    draw(owed / STEP_SECONDS)
    requestFrame(frame)
  }

  return { start: () => requestFrame(frame) }
}
