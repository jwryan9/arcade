/** Game pixels the screen aims to be tall; the real height lands near it at a whole-number scale. */
export const TARGET_HEIGHT = 296

/**
 * @typedef {{ width: number, height: number, pixelRatio: number }} Viewport the window in CSS pixels, and its device
 * pixels per CSS pixel
 */

/**
 * The game is drawn small into `buffer`, then copied onto the page's `screen` canvas at a whole number of device
 * pixels per game pixel with no smoothing, so every game pixel is a crisp square. The sizes follow the window.
 * @param {HTMLCanvasElement} screen
 * @param {HTMLCanvasElement | OffscreenCanvas} buffer
 */
export function createDisplay(screen, buffer) {
  const screenContext = /** @type {CanvasRenderingContext2D} */ (screen.getContext('2d'))
  let fitted = null

  /**
   * Resizes both canvases when the window's size or pixel ratio has changed since the last fit.
   * @param {Viewport} viewport
   */
  function fit(viewport) {
    const key = `${viewport.width}x${viewport.height}@${viewport.pixelRatio}`
    if (key === fitted) return
    fitted = key
    const scale = Math.max(1, Math.round((viewport.height * viewport.pixelRatio) / TARGET_HEIGHT))
    buffer.width = Math.ceil((viewport.width * viewport.pixelRatio) / scale)
    buffer.height = Math.ceil((viewport.height * viewport.pixelRatio) / scale)
    screen.width = buffer.width * scale
    screen.height = buffer.height * scale
    screen.style.width = `${screen.width / viewport.pixelRatio}px`
    screen.style.height = `${screen.height / viewport.pixelRatio}px`
  }

  /** Copies the game screen up onto the page. */
  function present() {
    screenContext.imageSmoothingEnabled = false
    screenContext.drawImage(buffer, 0, 0, screen.width, screen.height)
  }

  return { fit, present }
}
