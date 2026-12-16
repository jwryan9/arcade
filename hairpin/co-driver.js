/** Speech rate: a little over normal, so the call is done before the corner. */
export const SPEECH_RATE = 1.15

const GRADE_WORDS = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six' }

/**
 * Reads pace notes aloud with the browser's speech synthesis. Does nothing without a synth. A call that arrives while
 * another is speaking or queued replaces it, so the calls never lag behind the car. Grades are spoken as words, so a
 * call of "right 4" is read "right four".
 * @param {{ synth?: SpeechSynthesis, createUtterance: (text: string) => SpeechSynthesisUtterance }} browser
 * @returns {{ call: (note: { call: string }) => void, setEnabled: (isOn: boolean) => void, cancel: () => void }}
 */
export function createCoDriver({ synth, createUtterance }) {
  let isEnabled = true

  function cancel() {
    synth?.cancel()
  }

  function call(note) {
    if (!synth || !isEnabled) return
    if (synth.speaking || synth.pending) synth.cancel()
    const utterance = createUtterance(note.call.replace(/\d/g, (digit) => GRADE_WORDS[digit]))
    const voice = pickEnglishVoice(synth)
    utterance.rate = SPEECH_RATE
    utterance.lang = voice?.lang ?? 'en-US'
    if (voice) utterance.voice = voice
    synth.speak(utterance)
  }

  function setEnabled(isOn) {
    isEnabled = isOn
    if (!isOn) cancel()
  }

  return { call, setEnabled, cancel }
}

function pickEnglishVoice(synth) {
  return synth.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('en'))
}
