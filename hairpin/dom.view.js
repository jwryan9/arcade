const MEDAL_NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' }

/**
 * Builds an element. `text` becomes its text content, never markup.
 * @param {string} tag
 * @param {{ className?: string, text?: string, attributes?: Record<string, string> }} [options]
 * @param {(Node | string)[]} [children]
 * @returns {HTMLElement}
 */
export function h(tag, { className, text, attributes = {} } = {}, children = []) {
  const element = document.createElement(tag)
  if (className) element.className = className
  if (text !== undefined) element.textContent = text
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  element.append(...children)
  return element
}

/**
 * Shows a medal on an ink-stamp element, or "No medal" when there is none.
 * @param {HTMLElement} element
 * @param {'gold' | 'silver' | 'bronze' | null} medal
 */
export function fillStamp(element, medal) {
  element.dataset.medal = medal ?? 'none'
  element.textContent = medal ? MEDAL_NAMES[medal] : 'No medal'
}

/**
 * A new ink stamp showing a medal.
 * @param {'gold' | 'silver' | 'bronze' | null} medal
 * @returns {HTMLElement}
 */
export function createStamp(medal) {
  const stamp = h('span', { className: 'stamp' })
  fillStamp(stamp, medal)
  return stamp
}
