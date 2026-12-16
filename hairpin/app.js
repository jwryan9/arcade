import { createAudio } from './audio.js'
import { blendCamera, followCar } from './camera.js'
import { renderCarList } from './car-list.view.js'
import { blendCar, speedOf } from './car-physics.js'
import { createCarPreview, PREVIEW_TURN_RATE } from './car-preview.js'
import { CARS } from './cars.js'
import { carModelFor, STAGE_CHOICES } from './catalog.js'
import { createCoDriver } from './co-driver.js'
import { createDisplay } from './display.js'
import { ghostPoseAt, recordGhost } from './ghost.js'
import { createGround } from './ground.js'
import { updateHud } from './hud.js'
import { bindKeyboard, bindPads, createKeyboard, toControls } from './input.js'
import { stageRecord, toBoard } from './leaderboard.js'
import { createBoardView } from './leaderboard.view.js'
import { createLoop } from './loop.js'
import { lerp } from './math.js'
import { updateOverlay } from './overlay.js'
import { buildPaceNotes, dueNote } from './pace-notes.js'
import {
  countdownLabel,
  createRace,
  finishDistanceOf,
  penalise,
  resetToRoad,
  START_LINE_DISTANCE,
  splashOf,
  stageTimeOf,
  stepRace,
  togglePause,
} from './race.js'
import { soundOf } from './race-sound.js'
import { createRenderer } from './renderer.js'
import { showResult } from './results.view.js'
import { indexScenery, placeScenery } from './scenery.js'
import { showScreen } from './screens.view.js'
import { createSharedTimes } from './shared-times.js'
import { describeSplit, nextSplit } from './splits.js'
import { renderStageList } from './stage-list.view.js'
import { createProfile, createStorage } from './storage.js'
import { createStuckWatch, isStuck, isWarning, resetCountdownOf, stepStuckWatch } from './stuck.js'
import { medalFor, toMedalTargets } from './timing.js'
import { buildTrack } from './track.js'

const SCENERY_CELL_METRES = 32
const FINISH_BEAT_SECONDS = 1.5
const NOTE_SECONDS = 4
const SPLIT_SECONDS = 3
const RESTING_PREVIEW_ANGLE = 0.6

const byId = (id) => document.getElementById(id)
const createCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

const profile = createProfile(createStorage(() => localStorage, location.pathname))
const cars = Object.values(CARS)
const entries = STAGE_CHOICES.map((stage) => {
  const track = buildTrack(stage.segments, stage.roadWidth)
  return { stage, track, targets: toMedalTargets(track.length, stage.referenceSpeedsKmh) }
})
const stored = profile.choice()
let selected = {
  entry: entries.find((entry) => entry.stage.id === stored?.stageId) ?? entries[0],
  car: cars.find((car) => car.id === stored?.carId) ?? cars[0],
}
let settings = profile.settings()

const screens = {
  title: byId('title'),
  stages: byId('stages'),
  cars: byId('cars'),
  race: byId('game'),
  results: byId('results'),
}
const buffer = createCanvas(1, 1)
const display = createDisplay(/** @type {HTMLCanvasElement} */ (byId('screen')), buffer)
const hud = {
  time: byId('hud-time'),
  penalty: byId('hud-penalty'),
  speed: byId('hud-speed'),
  surface: byId('hud-surface'),
  progress: byId('hud-progress'),
  countdown: byId('countdown'),
  split: byId('hud-split'),
  splitTime: byId('hud-split-time'),
  splitGap: byId('hud-split-gap'),
  warning: byId('warning'),
  note: byId('note'),
  noteGrade: byId('note-grade'),
  noteArrow: byId('note-arrow'),
  noteCall: byId('note-call'),
}
const overlay = { pause: byId('pause'), resume: byId('resume') }
const resultElements = {
  stage: byId('result-stage'),
  car: byId('result-car'),
  time: byId('result-time'),
  delta: byId('result-delta'),
  penalty: byId('result-penalty'),
  medal: byId('result-medal'),
  gold: byId('result-gold'),
  silver: byId('result-silver'),
  bronze: byId('result-bronze'),
}
const boardView = createBoardView(
  { section: byId('board'), filters: byId('board-filters'), rows: byId('board-rows'), you: byId('board-you') },
  {
    cars: cars.map(({ id, name }) => ({ id, name })),
    onFilter: (carId) => {
      boardCarId = carId
      renderBoard()
    },
  },
)
const keyboard = createKeyboard()
const audio = createAudio({ createContext: 'AudioContext' in window ? () => new AudioContext() : undefined })
const coDriver = createCoDriver({
  synth: window.speechSynthesis,
  createUtterance: (text) => new SpeechSynthesisUtterance(text),
})

let screen = 'title'
let boardCarId = null
const sharedTimes = createSharedTimes({
  loadSdk: () => import('/sdk/v1/elope-client.js'),
  stageIds: entries.map((entry) => entry.stage.id),
  carIds: cars.map((car) => car.id),
  onChange: () => {
    if (screen === 'stages') renderStages()
    if (screen === 'results') renderBoard()
  },
})
let run = null
let previews = []
let previewAngle = 0

/**
 * The pace note to show on the HUD card at this moment of the run: the last one called, for a few seconds of racing
 * time, or null for none.
 * @param {import('./race.js').Race} race
 * @returns {import('./hud.js').PaceNote | null}
 */
const noteFor = (race) => (run.note && race.clock < run.noteUntil ? run.note : null)

const splitFor = (race) => (run.split && race.clock < run.splitUntil ? run.split : null)

function show(name) {
  screen = name
  showScreen(screens, name)
}

function saveSelection() {
  profile.saveChoice({ stageId: selected.entry.stage.id, carId: selected.car.id })
}

function leaveRun() {
  audio.stop()
  coDriver.cancel()
  run = null
}

const carNameOf = (carId) => cars.find((car) => car.id === carId)?.name ?? carId

function renderBoard() {
  const shared = sharedTimes.snapshot()
  const board =
    shared && toBoard(shared.times, { stageId: selected.entry.stage.id, carId: boardCarId, owner: shared.owner })
  boardView.render({ board, carId: boardCarId })
}

function renderStages() {
  const shared = sharedTimes.snapshot()
  const withBest = entries.map((entry) => {
    const best = profile.bestOnStage(entry.stage.id)
    const record = shared && stageRecord(shared.times, entry.stage.id)
    return {
      ...entry,
      best: best && { seconds: best.seconds, carName: carNameOf(best.carId) },
      record: record && { seconds: record.seconds, name: record.name, carName: carNameOf(record.carId) },
    }
  })
  renderStageList(byId('stage-list'), {
    entries: withBest,
    selectedId: selected.entry.stage.id,
    onPick: (stageId) => {
      selected = { ...selected, entry: entries.find((entry) => entry.stage.id === stageId) }
      saveSelection()
    },
  })
}

function openStages() {
  leaveRun()
  renderStages()
  show('stages')
}

function openCars() {
  leaveRun()
  const { stage } = selected.entry
  byId('cars-sub').textContent =
    `${stage.name}, ${stage.surface}. Every car can win gold; they just get there differently.`
  const rendered = renderCarList(byId('car-list'), {
    cars,
    selectedId: selected.car.id,
    bestOf: (carId) => profile.bestOf(stage.id, carId),
    onPick: (carId) => {
      selected = { ...selected, car: cars.find((car) => car.id === carId) }
      saveSelection()
    },
  })
  previews = rendered.map(({ car, canvas }) => createCarPreview(canvas, carModelFor(car), createCanvas))
  show('cars')
}

function startRun() {
  saveSelection()
  const { entry, car } = selected
  const { stage, track } = entry
  const scenery = indexScenery(placeScenery(track, stage), SCENERY_CELL_METRES)
  const race = createRace(track)
  const camera = { x: race.car.x, y: race.car.y, angle: race.car.heading }
  run = {
    entry,
    car,
    world: { track, stage, car, scenery },
    race,
    stuck: createStuckWatch(race.distance),
    camera,
    previousCar: race.car,
    previousCamera: camera,
    previousClock: race.clock,
    recording: [],
    ghost: profile.ghostOf(stage.id, car.id),
    finishedFor: 0,
    notes: buildPaceNotes(track),
    lastCalledIndex: -1,
    note: null,
    noteUntil: 0,
    splits: [],
    bestSplits: profile.splitsOf(stage.id, car.id),
    split: null,
    splitUntil: 0,
    lastCountdownLabel: '',
    renderer: createRenderer({
      context: buffer.getContext('2d'),
      createCanvas,
      stage,
      track,
      ground: createGround({
        track,
        stage,
        seed: stage.seed,
        lineDistances: [START_LINE_DISTANCE, finishDistanceOf(track)],
        createCanvas,
      }),
      scenery,
      carModel: carModelFor(car),
    }),
  }
  byId('screen').setAttribute('aria-label', `${stage.name} stage, seen from above the car`)
  byId('pause-sub').textContent = `${stage.name}, ${car.name}`
  audio.start()
  coDriver.cancel()
  show('race')
}

const isPausable = (race) => race.phase !== 'finished' && !race.isPaused

function togglePauseRun() {
  run.race = togglePause(run.race)
  if (run.race.isPaused) {
    audio.suspend()
    coDriver.cancel()
  } else audio.start()
}

function resetRun() {
  run.race = resetToRoad(run.race, run.world.track)
  run.previousCar = run.race.car
  run.stuck = createStuckWatch(run.race.distance)
}

function penalisedResetRun() {
  if (!isWarning(run.stuck)) run.race = penalise(run.race)
  resetRun()
}

function finishRun() {
  const { entry, car, race } = run
  const seconds = stageTimeOf(race)
  showResult(resultElements, {
    stageName: entry.stage.name,
    carName: car.name,
    seconds,
    penalty: { seconds: race.penalty, count: race.penaltyCount },
    medal: medalFor(seconds, entry.targets),
    targets: entry.targets,
    record: profile.recordTime(entry.stage.id, car.id, seconds, run.recording, run.splits),
  })
  sharedTimes.post(entry.stage.id, car.id, seconds)
  boardCarId = null
  renderBoard()
  audio.stop()
  run = null
  show('results')
}

function callPaceNotes() {
  const { race } = run
  if (race.phase !== 'running' || race.isPaused) return
  const due = dueNote(run.notes, race.distance, speedOf(race.car), run.lastCalledIndex)
  if (!due) return
  run.lastCalledIndex = due.index
  run.note = due.note
  run.noteUntil = race.clock + NOTE_SECONDS
  coDriver.call(due.note)
}

function reachSplit() {
  const seconds = nextSplit(run.splits, run.race, run.world.track)
  if (seconds === null) return
  const split = describeSplit(run.splits.length, seconds, run.bestSplits)
  run.splits = [...run.splits, seconds]
  run.split = split
  run.splitUntil = run.race.clock + SPLIT_SECONDS
  audio.splitChime(split.lead !== 'behind')
}

function playSounds(wasFinished) {
  const { race } = run
  if (race.isPaused) return
  const label = countdownLabel(race)
  if (label !== '' && label !== run.lastCountdownLabel) audio.countdownBeep(label === 'GO')
  run.lastCountdownLabel = label
  if (race.phase === 'finished' && !wasFinished) {
    audio.finishChime()
    coDriver.cancel()
  }
}

function stepRun(seconds) {
  const wasFinished = run.race.phase === 'finished'
  run.previousCar = run.race.car
  run.previousCamera = run.camera
  run.previousClock = run.race.clock
  run.race = stepRace(run.race, toControls(keyboard), run.world, seconds)
  run.recording = recordGhost(run.recording, run.race)
  run.stuck = stepStuckWatch(run.stuck, run.race, seconds)
  if (isStuck(run.stuck)) resetRun()
  run.camera = followCar(run.camera, run.race.car, seconds)
  callPaceNotes()
  reachSplit()
  playSounds(wasFinished)
  if (run.race.phase !== 'finished') return
  run.finishedFor += seconds
  if (run.finishedFor >= FINISH_BEAT_SECONDS) finishRun()
}

function ghostFor(share) {
  if (!settings.ghost || !run.ghost) return null
  return ghostPoseAt(run.ghost, lerp(run.previousClock, run.race.clock, share))
}

function drawRun(share) {
  display.fit({ width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio })
  run.renderer.drawFrame(
    blendCamera(run.previousCamera, run.camera, share),
    { ...blendCar(run.previousCar, run.race.car, share), splash: splashOf(run.race) },
    ghostFor(share),
  )
  display.present()
  if (!run.race.isPaused) audio.update(soundOf(run.race, toControls(keyboard), run.entry.stage))
  updateHud(hud, run.race, run.world.track, noteFor(run.race), resetCountdownOf(run.stuck), splitFor(run.race))
  updateOverlay(overlay, run.race)
}

function drawPreviews() {
  const angle = prefersReducedMotion.matches ? RESTING_PREVIEW_ANGLE : previewAngle
  for (const preview of previews) preview.draw(angle)
}

const ACTIONS = {
  title: () => show('title'),
  stages: openStages,
  cars: openCars,
  start: startRun,
  resume: togglePauseRun,
}
for (const button of document.querySelectorAll('[data-action]')) {
  button.addEventListener('click', () => ACTIONS[/** @type {HTMLElement} */ (button).dataset.action]())
}

const toggles = /** @type {HTMLInputElement[]} */ ([...document.querySelectorAll('input[data-setting]')])
const applySettings = () => {
  audio.setEnabled(settings.sound)
  coDriver.setEnabled(settings.voice)
}
const syncToggles = () => {
  for (const toggle of toggles) toggle.checked = settings[toggle.dataset.setting]
}
for (const toggle of toggles) {
  toggle.addEventListener('change', () => {
    settings = { ...settings, [toggle.dataset.setting]: toggle.checked }
    profile.saveSettings(settings)
    syncToggles()
    applySettings()
  })
}

const KEY_ACTIONS = { race: { reset: penalisedResetRun, pause: togglePauseRun }, results: { reset: startRun } }
bindKeyboard(
  window,
  keyboard,
  (action) => KEY_ACTIONS[screen]?.[action]?.(),
  () => screen === 'race' && !run.race.isPaused,
)
bindPads(
  {
    left: byId('pad-left'),
    right: byId('pad-right'),
    throttle: byId('pad-throttle'),
    brake: byId('pad-brake'),
    handbrake: byId('pad-handbrake'),
  },
  keyboard,
  window,
)

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'race' && isPausable(run.race)) togglePauseRun()
})

syncToggles()
applySettings()
show('title')
sharedTimes.start()
createLoop({
  requestFrame: (callback) => requestAnimationFrame(callback),
  step: (seconds) => {
    previewAngle += seconds * PREVIEW_TURN_RATE
    if (screen === 'race') stepRun(seconds)
  },
  draw: (share) => {
    if (screen === 'cars') drawPreviews()
    if (screen === 'race') drawRun(share)
  },
}).start()
