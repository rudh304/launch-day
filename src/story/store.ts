// حالة القصة: هل بدأت، و«أبغى أذاكر بس»، والمهام المعتمدة. في localStorage إن وُجد، وإلا في الذاكرة فقط
import { useSyncExternalStore } from 'react'
import { load, save } from '../storage'
import { MISSIONS } from './gate'

export interface StoryState {
  started: boolean
  study: boolean // «أبغى أذاكر بس»: كل شيء مفتوح بلا قفل
  passed: number[] // المهام المعتمدة
}

const DEFAULT: StoryState = { started: false, study: false, passed: [] }

function initial(): StoryState {
  const s = load<Partial<StoryState> | null>('story', null)
  if (!s || typeof s !== 'object') return DEFAULT
  const passed = Array.isArray(s.passed) ? s.passed.filter((n) => Number.isInteger(n) && n >= 1 && n <= MISSIONS) : []
  return { started: !!s.started, study: !!s.study, passed: [...new Set(passed)].sort((a, b) => a - b) }
}

let state: StoryState = typeof window === 'undefined' ? DEFAULT : initial()
const listeners = new Set<() => void>()

function set(next: StoryState) {
  state = next
  save('story', state)
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useStory = () => useSyncExternalStore(subscribe, () => state, () => DEFAULT)
export const getStory = () => state

export const startProject = () => set({ ...state, started: true, study: false })
export const setStudy = (study: boolean) => set({ ...state, study, started: state.started || study })
export const passMission = (n: number) => {
  if (!state.passed.includes(n)) set({ ...state, passed: [...state.passed, n].sort((a, b) => a - b) })
}
