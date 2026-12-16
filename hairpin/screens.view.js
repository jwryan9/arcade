/**
 * Shows one screen and hides the rest. A screen that holds a `data-autofocus` element hands it the focus, so the
 * keyboard starts where the player would expect.
 * @param {Record<string, HTMLElement>} screens
 * @param {string} name
 */
export function showScreen(screens, name) {
  for (const [screenName, screen] of Object.entries(screens)) screen.hidden = screenName !== name
  const target = /** @type {HTMLElement | null} */ (screens[name].querySelector('[data-autofocus]'))
  target?.focus()
}
