import { useEffect, useRef } from 'react'
import { LESSONS } from '../shared/content/index.ts'
import { CASES } from '../shared/content/cases.ts'
import { CLUES } from '../shared/content/investigation.ts'
import { ROUNDS } from '../shared/content/reading.ts'
import { WORKSHOP } from '../shared/content/workshop.ts'
import { Header } from './components/Header.tsx'
import { AccountPage } from './pages/AccountPage.tsx'
import { CasePage } from './pages/CasePage.tsx'
import { ChallengesPage, DailyPage, InvestigationPage, RepairPage } from './pages/ChallengesPage.tsx'
import { GuessPage } from './pages/GuessPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { LessonPage } from './pages/LessonPage.tsx'
import { MemoPage } from './pages/MemoPage.tsx'
import { ProfilePage } from './pages/ProfilePage.tsx'
import { SandboxPage } from './pages/SandboxPage.tsx'
import { TrainPage } from './pages/TrainPage.tsx'
import { useRoute } from './router.ts'

export function App() {
  const route = useRoute()
  const [section, id, step] = route
  const path = route.join('/')
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)

  // Changer de page remonte en haut et prévient les lecteurs d'écran.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [path])

  const lesson = section === 'lecon' ? LESSONS.find((entry) => entry.lesson.id === id) : undefined
  const stepNumber = Number(step ?? 0)

  const within = (max: number) => Number.isInteger(stepNumber) && stepNumber >= 1 && stepNumber <= max

  let page = <HomePage />
  let title = 'SQL Trainer'
  if (lesson && Number.isInteger(stepNumber) && stepNumber >= 0 && stepNumber <= lesson.lesson.exercises.length) {
    page = <LessonPage key={path} line={lesson.line} lesson={lesson.lesson} step={stepNumber} />
    title = `${stepNumber ? lesson.lesson.exercises[stepNumber - 1].title : lesson.lesson.title} · SQL Trainer`
  } else if (section === 'defis') {
    title = 'Défis · SQL Trainer'
    if (id === 'jour') page = <DailyPage />
    else if (id === 'atelier' && within(WORKSHOP.length)) page = <RepairPage key={path} number={stepNumber} />
    else if (id === 'enquete' && within(CLUES.length)) page = <InvestigationPage number={stepNumber} />
    else if (id === 'affaire' && within(CASES.length)) page = <CasePage key={path} number={stepNumber} />
    else if (id === 'devine' && within(ROUNDS.length)) page = <GuessPage key={path} number={stepNumber} />
    else page = <ChallengesPage />
  } else if (section === 'memo') {
    page = <MemoPage />
    title = 'Aide-mémoire · SQL Trainer'
  } else if (section === 'voie-libre') {
    page = <SandboxPage />
    title = 'Voie libre · SQL Trainer'
  } else if (section === 'carnet') {
    page = <ProfilePage />
    title = 'Mon carnet · SQL Trainer'
  } else if (section === 'train') {
    page = <TrainPage />
    title = 'Ton train · SQL Trainer'
  } else if (section === 'compte') {
    page = <AccountPage />
    title = 'Compte · SQL Trainer'
  }

  useEffect(() => {
    document.title = title
  }, [title])

  return (
    <>
      <Header section={section ?? ''} />
      <main ref={main} tabIndex={-1}>
        {page}
      </main>
    </>
  )
}
