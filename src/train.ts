import { useMemo, useState } from 'react'
import { parseTrain, type Train } from '../shared/train.ts'
import { useGame } from './game.tsx'
import { readJson, writeJson } from './storage.ts'

export interface TrainChoice {
  paint?: string
  engine?: string
  coach?: string
  name?: string
}

/** Le train choisi, limité à ce que le niveau actuel débloque. */
export function useTrain(): { train: Train; update: (change: TrainChoice) => void } {
  const { level } = useGame()
  const [choice, setChoice] = useState(() => readJson('train'))
  const train = useMemo(() => parseTrain(choice, level.number), [choice, level.number])
  const update = (change: TrainChoice) => {
    const next = { paint: train.paint.id, engine: train.engine, coach: train.coach, name: train.name, ...change }
    writeJson('train', next)
    setChoice(next)
  }
  return { train, update }
}
