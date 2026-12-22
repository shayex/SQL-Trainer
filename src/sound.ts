import { readJson, writeJson } from './storage.ts'

export const soundEnabled = () => readJson('sound') === true
export const setSound = (on: boolean) => writeJson('sound', on)

let context: AudioContext | null = null

/** Le « clac-clac » d'un composteur, fabriqué sur place : aucun fichier à télécharger. */
export function playPunch(delay = 0): void {
  try {
    context ??= new AudioContext()
    void context.resume()
    for (const [offset, pitch] of [[0, 1900], [0.09, 1200]]) {
      const start = context.currentTime + delay + offset
      const noise = context.createBufferSource()
      const buffer = context.createBuffer(1, context.sampleRate * 0.05, context.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4
      noise.buffer = buffer
      const filter = context.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = pitch
      const gain = context.createGain()
      gain.gain.value = 0.7
      noise.connect(filter).connect(gain).connect(context.destination)
      noise.start(start)
    }
  } catch {
    // Pas de son disponible : l'animation suffit.
  }
}
