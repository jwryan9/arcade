/**
 * One stored time that counts toward the board.
 * @typedef {object} PostedTime
 * @property {string} owner the slug of the person who posted it, stamped by Elope
 * @property {string} name how the board shows that person
 * @property {string} stageId
 * @property {string} carId
 * @property {number} seconds
 * @property {number} postedAt milliseconds since the epoch, 0 when the document carries no usable stamp
 */

/**
 * @typedef {object} BoardRow
 * @property {number} rank 1 for the top
 * @property {string} name
 * @property {string} carId
 * @property {number} seconds
 * @property {boolean} isMe
 */

/**
 * @typedef {object} Board
 * @property {BoardRow[]} rows the top `BOARD_ROWS`
 * @property {{ rank: number, total: number } | null} outside the viewer's place among everyone on the board, when
 *   they have a time but are not in `rows`
 */

export const TIMES_COLLECTION = 'times'
export const RULES_VERSION = 2
export const BOARD_ROWS = 10

const KEY_PATTERN = /^[A-Za-z0-9._:-]{1,256}$/

/**
 * The key a person's time for a stage and car is stored under, so each person has one document per stage and car, or
 * `null` when the parts would not make a key the collection accepts.
 * @param {string} stageId
 * @param {string} carId
 * @param {string} owner
 * @returns {string | null}
 */
export function toTimeKey(stageId, carId, owner) {
  const key = `${RULES_VERSION}.${stageId}.${carId}.${owner}`
  return KEY_PATTERN.test(key) ? key : null
}

/**
 * The times that count among the documents a `watch` delivers: those stored under the key their own data and author
 * give, under the current rules, with a positive finite time on a known stage and car.
 * @param {{ data?: any, key?: unknown, author?: unknown, createdAt?: unknown, lastUpdatedAt?: unknown }[]} documents
 * @param {{ stageIds: string[], carIds: string[] }} known
 * @returns {PostedTime[]}
 */
export function toPostedTimes(documents, { stageIds, carIds }) {
  return documents.flatMap(({ data, key, author, createdAt, lastUpdatedAt }) => {
    const isCounted =
      typeof author === 'string' &&
      data?.rules === RULES_VERSION &&
      Number.isFinite(data.seconds) &&
      data.seconds > 0 &&
      stageIds.includes(data.stageId) &&
      carIds.includes(data.carId) &&
      key === toTimeKey(data.stageId, data.carId, author)
    if (!isCounted) return []
    const name = typeof data.name === 'string' && data.name !== '' ? data.name : author
    const postedAt = toTime(lastUpdatedAt ?? createdAt)
    return [{ owner: author, name, stageId: data.stageId, carId: data.carId, seconds: data.seconds, postedAt }]
  })
}

/**
 * The board for a stage: one row per person, with the car that gave their fastest time (or their time in the one car
 * the filter picks), fastest first, ties going to whoever posted first and then to the name.
 * @param {PostedTime[]} times
 * @param {{ stageId: string, carId: string | null, owner: string }} view `carId` is null for all cars
 * @returns {Board}
 */
export function toBoard(times, { stageId, carId, owner }) {
  const best = new Map()
  for (const time of times) {
    const isOnBoard = time.stageId === stageId && (carId === null || time.carId === carId)
    const held = best.get(time.owner)
    if (isOnBoard && (!held || byRank(time, held) < 0)) best.set(time.owner, time)
  }
  const ranked = [...best.values()].sort(byRank)
  const rows = ranked.slice(0, BOARD_ROWS).map((time, index) => toRow(time, index + 1, owner))
  const place = ranked.findIndex((time) => time.owner === owner) + 1
  const isOutside = place > BOARD_ROWS
  return { rows, outside: isOutside ? { rank: place, total: ranked.length } : null }
}

/**
 * The fastest time on a stage in any car, or null when nobody has one.
 * @param {PostedTime[]} times
 * @param {string} stageId
 * @returns {PostedTime | null}
 */
export function stageRecord(times, stageId) {
  return times.reduce(
    (record, time) => {
      const isFaster = time.stageId === stageId && (!record || byRank(time, record) < 0)
      return isFaster ? time : record
    },
    /** @type {PostedTime | null} */ (null),
  )
}

/**
 * Whether a finish is worth posting: the person has no time for that stage and car yet, or this one beats it.
 * @param {{ owner: string, times: PostedTime[] }} shared the viewer and the times posted so far
 * @param {{ stageId: string, carId: string, seconds: number }} finish
 * @returns {boolean}
 */
export function shouldPost({ owner, times }, { stageId, carId, seconds }) {
  const posted = times.find((time) => time.owner === owner && time.stageId === stageId && time.carId === carId)
  return !posted || seconds < posted.seconds
}

function toRow({ name, carId, seconds, owner }, rank, viewer) {
  return { rank, name, carId, seconds, isMe: owner === viewer }
}

function toTime(stamp) {
  const time = Date.parse(String(stamp))
  return Number.isNaN(time) ? 0 : time
}

function byRank(first, second) {
  return (
    first.seconds - second.seconds ||
    first.postedAt - second.postedAt ||
    first.name.localeCompare(second.name) ||
    first.owner.localeCompare(second.owner)
  )
}
