import { RULES_VERSION } from './leaderboard.js'

/**
 * @typedef {object} Choice
 * @property {string} stageId
 * @property {string} carId
 *
 * @typedef {object} Settings
 * @property {boolean} sound
 * @property {boolean} voice
 * @property {boolean} ghost
 *
 * @typedef {object} TimeRecord
 * @property {boolean} isNewBest
 * @property {number | null} previousBest seconds, or null when the car had no time on the stage
 */

/**
 * The stage times, in seconds, at which a run crossed each split.
 * @typedef {number[]} SplitTimes
 */

/**
 * Reads and writes this browser's local storage under the site's own prefix. Storage that is missing or refuses a read
 * or write behaves as empty.
 * @param {() => Storage} getStorage
 * @param {string} pathname the page path, from which the prefix comes
 */
export function createStorage(getStorage, pathname) {
  const prefix = toStoragePrefix(pathname)

  function readStored(name) {
    try {
      return JSON.parse(getStorage().getItem(`${prefix}${name}`))
    } catch {
      return null
    }
  }

  function writeStored(name, value) {
    try {
      getStorage().setItem(`${prefix}${name}`, JSON.stringify(value))
    } catch {}
  }

  return { readStored, writeStored }
}

function toStoragePrefix(pathname) {
  const [owner = 'local', slug = 'hairpin'] = pathname.split('/').filter(Boolean)
  return `${owner}/${slug}/`
}

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)
const isTime = (value) => Number.isFinite(value) && value > 0
const isSplitTimes = (value) => Array.isArray(value) && value.length > 0 && value.every(isTime)
const isSample = (value) => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite)
const isGhost = (value) =>
  isRecord(value) &&
  value.version === RULES_VERSION &&
  Array.isArray(value.samples) &&
  value.samples.length > 0 &&
  value.samples.every(isSample)

/**
 * The player's personal bests, best-run ghosts and split times per stage and car, the last stage and car chosen, and
 * the settings, kept in `store`. Anything stored that is not the right shape is ignored, and so is a ghost recorded under other
 * rules than the current `RULES_VERSION`.
 * @param {ReturnType<typeof createStorage>} store
 */
export function createProfile(store) {
  function readByStageAndCar(name, isValid) {
    const stored = store.readStored(name)
    if (!isRecord(stored)) return {}
    return Object.fromEntries(
      Object.entries(stored)
        .filter(([, byCar]) => isRecord(byCar))
        .map(([stageId, byCar]) => [
          stageId,
          Object.fromEntries(Object.entries(byCar).filter(([, value]) => isValid(value))),
        ]),
    )
  }

  const readBests = () => readByStageAndCar('bests', isTime)
  const readGhosts = () => readByStageAndCar('ghosts', isGhost)
  const readSplits = () => readByStageAndCar('splits', isSplitTimes)

  /**
   * The best time a car has on a stage, in seconds, or null.
   * @param {string} stageId
   * @param {string} carId
   * @returns {number | null}
   */
  function bestOf(stageId, carId) {
    return readBests()[stageId]?.[carId] ?? null
  }

  /**
   * The fastest time any car has on a stage, and the car that set it, or null.
   * @param {string} stageId
   * @returns {{ seconds: number, carId: string } | null}
   */
  function bestOnStage(stageId) {
    const times = Object.entries(readBests()[stageId] ?? {})
    if (times.length === 0) return null
    const [carId, seconds] = times.sort((first, second) => first[1] - second[1])[0]
    return { seconds, carId }
  }

  /**
   * The recording of the run behind the car's best time on a stage, or null when there is none or it was recorded
   * under other rules.
   * @param {string} stageId
   * @param {string} carId
   * @returns {import('./ghost.js').GhostSample[] | null}
   */
  function ghostOf(stageId, carId) {
    return readGhosts()[stageId]?.[carId]?.samples ?? null
  }

  /**
   * The split times of the car's best run on a stage, or null when that run has none.
   * @param {string} stageId
   * @param {string} carId
   * @returns {SplitTimes | null}
   */
  function splitsOf(stageId, carId) {
    return readSplits()[stageId]?.[carId] ?? null
  }

  /**
   * Keeps a time when it is the car's first on the stage or beats its best, together with the recording and the split
   * times of the run, so the time, the ghost and the splits always come from the same run.
   * @param {string} stageId
   * @param {string} carId
   * @param {number} seconds
   * @param {import('./ghost.js').GhostSample[]} ghost the recording of the run
   * @param {SplitTimes} splits
   * @returns {TimeRecord}
   */
  function recordTime(stageId, carId, seconds, ghost, splits) {
    const bests = readBests()
    const previousBest = bests[stageId]?.[carId] ?? null
    const isNewBest = previousBest === null || seconds < previousBest
    if (isNewBest) {
      const ghosts = readGhosts()
      const allSplits = readSplits()
      store.writeStored('ghosts', {
        ...ghosts,
        [stageId]: { ...ghosts[stageId], [carId]: { version: RULES_VERSION, samples: ghost } },
      })
      store.writeStored('splits', { ...allSplits, [stageId]: { ...allSplits[stageId], [carId]: splits } })
      store.writeStored('bests', { ...bests, [stageId]: { ...bests[stageId], [carId]: seconds } })
    }
    return { isNewBest, previousBest }
  }

  /**
   * @returns {Choice | null}
   */
  function choice() {
    const stored = store.readStored('choice')
    const isChoice = isRecord(stored) && typeof stored.stageId === 'string' && typeof stored.carId === 'string'
    return isChoice ? { stageId: stored.stageId, carId: stored.carId } : null
  }

  /**
   * @param {Choice} chosen
   */
  function saveChoice({ stageId, carId }) {
    store.writeStored('choice', { stageId, carId })
  }

  /**
   * @returns {Settings}
   */
  function settings() {
    const stored = store.readStored('settings')
    const read = (name) => (isRecord(stored) && typeof stored[name] === 'boolean' ? stored[name] : true)
    return { sound: read('sound'), voice: read('voice'), ghost: read('ghost') }
  }

  /**
   * @param {Settings} given
   */
  function saveSettings({ sound, voice, ghost }) {
    store.writeStored('settings', { sound, voice, ghost })
  }

  return { bestOf, bestOnStage, ghostOf, splitsOf, recordTime, choice, saveChoice, settings, saveSettings }
}
