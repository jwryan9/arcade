import { clamp } from './math.js'

/** Speed in metres per second where each gear tops out. The engine pitch climbs through a gear, then drops. */
export const GEAR_TOP_SPEEDS = [14, 26, 38, 50, 62]

const CHIME_HERTZ = [523.25, 659.25, 783.99, 1046.5]
const SPLIT_AHEAD_HERTZ = [783.99, 1046.5]
const SPLIT_BEHIND_HERTZ = [523.25, 392]
const IDLE_REVS = 0.15
const THROTTLE_REVS = 0.1
const IDLE_HERTZ = 40
const REDLINE_HERTZ = 150
const SMOOTHING_SECONDS = 0.06
const MASTER_VOLUME = 0.5

/**
 * Where the engine sits at a speed: revs from 0 (idle) to 1 (redline), given the gear that speed is in.
 * @param {number} speed metres per second
 * @param {number} throttle from 0 to 1
 * @returns {number}
 */
function toRevs(speed, throttle) {
  const gear = GEAR_TOP_SPEEDS.findIndex((topSpeed) => speed < topSpeed)
  const index = gear === -1 ? GEAR_TOP_SPEEDS.length - 1 : gear
  const bottom = index === 0 ? 0 : GEAR_TOP_SPEEDS[index - 1]
  const share = clamp((speed - bottom) / (GEAR_TOP_SPEEDS[index] - bottom), 0, 1)
  return Math.min(1, IDLE_REVS + (1 - IDLE_REVS - THROTTLE_REVS) * share + THROTTLE_REVS * throttle)
}

function fillWithNoise(buffer) {
  const samples = buffer.getChannelData(0)
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1
}

/**
 * The car's sounds, made with WebAudio only. Every method does nothing until `start` has made a context, and while
 * sound is switched off.
 * @param {{ createContext?: () => AudioContext }} browser
 * @returns {{
 *   start: () => void,
 *   update: (car: { speed: number, throttle: number, slide: number, skidHertz: number, skidVolume: number }) => void,
 *   countdownBeep: (isFinal: boolean) => void,
 *   finishChime: () => void,
 *   splitChime: (isAhead: boolean) => void,
 *   setEnabled: (isOn: boolean) => void,
 *   suspend: () => void,
 *   stop: () => void,
 * }}
 */
export function createAudio({ createContext }) {
  let isEnabled = true
  let sound = null

  function start() {
    if (sound) return void sound.context.resume()
    const context = createContext?.()
    if (!context) return
    sound = buildSound(context, masterVolume())
  }

  function masterVolume() {
    return isEnabled ? MASTER_VOLUME : 0
  }

  function applyEnabled() {
    sound?.master.gain.setTargetAtTime(masterVolume(), sound.context.currentTime, SMOOTHING_SECONDS)
  }

  function update({ speed, throttle, slide, skidHertz, skidVolume }) {
    if (!sound) return
    const now = sound.context.currentTime
    const revs = toRevs(Math.abs(speed), clamp(throttle, 0, 1))
    const hertz = IDLE_HERTZ + revs * (REDLINE_HERTZ - IDLE_HERTZ)
    sound.engineBody.frequency.setTargetAtTime(hertz, now, SMOOTHING_SECONDS)
    sound.engineSub.frequency.setTargetAtTime(hertz / 2, now, SMOOTHING_SECONDS)
    sound.engineFilter.frequency.setTargetAtTime(hertz * 4, now, SMOOTHING_SECONDS)
    sound.engineGain.gain.setTargetAtTime(0.03 + 0.05 * clamp(throttle, 0, 1) + 0.02 * revs, now, SMOOTHING_SECONDS)
    sound.skidFilter.frequency.setTargetAtTime(skidHertz, now, SMOOTHING_SECONDS)
    sound.skidGain.gain.setTargetAtTime(skidVolume * clamp(slide, 0, 1), now, SMOOTHING_SECONDS)
  }

  function playTone(hertz, seconds, delay = 0) {
    if (!sound || !isEnabled) return
    const { context, master } = sound
    const begin = context.currentTime + delay
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.frequency.value = hertz
    gain.gain.setValueAtTime(0, begin)
    gain.gain.linearRampToValueAtTime(0.25, begin + 0.01)
    gain.gain.linearRampToValueAtTime(0, begin + seconds)
    oscillator.connect(gain)
    gain.connect(master)
    oscillator.start(begin)
    oscillator.stop(begin + seconds + 0.02)
  }

  function countdownBeep(isFinal) {
    if (isFinal) playTone(880, 0.5)
    else playTone(440, 0.15)
  }

  function finishChime() {
    for (const [step, hertz] of CHIME_HERTZ.entries()) playTone(hertz, 0.3, step * 0.12)
  }

  function splitChime(isAhead) {
    for (const [step, hertz] of (isAhead ? SPLIT_AHEAD_HERTZ : SPLIT_BEHIND_HERTZ).entries()) {
      playTone(hertz, 0.12, step * 0.08)
    }
  }

  function setEnabled(isOn) {
    isEnabled = isOn
    applyEnabled()
  }

  function suspend() {
    sound?.context.suspend()
  }

  function stop() {
    if (!sound) return
    for (const source of sound.sources) source.stop()
    sound.context.close()
    sound = null
  }

  return { start, update, countdownBeep, finishChime, splitChime, setEnabled, suspend, stop }
}

function buildSound(context, masterVolume) {
  const master = context.createGain()
  master.gain.value = masterVolume
  master.connect(context.destination)

  const engineBody = context.createOscillator()
  engineBody.type = 'sawtooth'
  const engineSub = context.createOscillator()
  engineSub.type = 'triangle'
  const engineFilter = context.createBiquadFilter()
  engineFilter.type = 'lowpass'
  const engineGain = context.createGain()
  engineGain.gain.value = 0
  engineBody.connect(engineFilter)
  engineSub.connect(engineFilter)
  engineFilter.connect(engineGain)
  engineGain.connect(master)

  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
  fillWithNoise(noise)
  const skidSource = context.createBufferSource()
  skidSource.buffer = noise
  skidSource.loop = true
  const skidFilter = context.createBiquadFilter()
  skidFilter.type = 'bandpass'
  const skidGain = context.createGain()
  skidGain.gain.value = 0
  skidSource.connect(skidFilter)
  skidFilter.connect(skidGain)
  skidGain.connect(master)

  const sources = [engineBody, engineSub, skidSource]
  for (const source of sources) source.start()
  return { context, master, engineBody, engineSub, engineFilter, engineGain, skidFilter, skidGain, sources }
}
