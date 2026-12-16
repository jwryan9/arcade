import { RULES_VERSION, shouldPost, TIMES_COLLECTION, toPostedTimes, toTimeKey } from './leaderboard.js'

/**
 * What the page knows of the shared times once Elope has delivered them.
 * @typedef {object} SharedSnapshot
 * @property {string} owner the viewer's slug
 * @property {import('./leaderboard.js').PostedTime[]} times
 */

/**
 * The shared times, kept in an Elope collection. Every failure leaves them unavailable or drops the one post, silently:
 * off Elope the game looks as it always did.
 * @param {object} options
 * @param {() => Promise<any>} options.loadSdk imports the Elope SDK; it rejects where there is no SDK
 * @param {string[]} options.stageIds
 * @param {string[]} options.carIds
 * @param {() => void} options.onChange called after each delivery from Elope
 */
export function createSharedTimes({ loadSdk, stageIds, carIds, onChange }) {
  let times = null
  let sdk = null
  let person = null

  /**
   * Connects to Elope and starts watching the times. Never rejects.
   * @returns {Promise<void>}
   */
  async function start() {
    try {
      sdk = await loadSdk()
      person = await sdk.me()
      await sdk.collection(TIMES_COLLECTION).watch(
        (documents) => {
          times = toPostedTimes(documents, { stageIds, carIds })
          onChange()
        },
        { where: { rules: RULES_VERSION } },
      )
    } catch {}
  }

  /**
   * The times and the viewer, or null until Elope has delivered them.
   * @returns {SharedSnapshot | null}
   */
  function snapshot() {
    return times && { owner: person.owner, times }
  }

  /**
   * Stores a finish when it is the person's first for the stage and car or beats their posted time. Never rejects.
   * @param {string} stageId
   * @param {string} carId
   * @param {number} seconds
   * @returns {Promise<void>}
   */
  async function post(stageId, carId, seconds) {
    const shared = snapshot()
    const key = shared && toTimeKey(stageId, carId, shared.owner)
    if (!key || !shouldPost(shared, { stageId, carId, seconds })) return
    const name = person.name ?? person.owner
    try {
      await sdk.collection(TIMES_COLLECTION).set(key, { rules: RULES_VERSION, stageId, carId, seconds, name })
    } catch {}
  }

  return { start, snapshot, post }
}
