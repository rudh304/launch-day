// التقدم: سجل القضايا (Leitner) وآخر نتيجة لكل سؤال. في localStorage إن وُجد، وإلا في الذاكرة فقط
import { useSyncExternalStore } from 'react'
import { load, save } from '../storage'
import { dayNumber, record, type Deck } from './engine'

export interface RoomState {
  deck: Deck
  results: Record<string, { ok: boolean; at: number }>
}

const DEFAULT: RoomState = { deck: {}, results: {} }

function initial(): RoomState {
  const s = load<Partial<RoomState> | null>('room', null)
  if (!s || typeof s !== 'object') return DEFAULT
  return { deck: s.deck && typeof s.deck === 'object' ? s.deck : {}, results: s.results && typeof s.results === 'object' ? s.results : {} }
}

let state: RoomState = typeof window === 'undefined' ? DEFAULT : initial()
const listeners = new Set<() => void>()

function set(next: RoomState) {
  state = next
  save('room', state)
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useRoom = () => useSyncExternalStore(subscribe, () => state, () => DEFAULT)

export function recordAnswer(id: string, ok: boolean) {
  set({
    deck: record(state.deck, id, ok, dayNumber()),
    results: { ...state.results, [id]: { ok, at: Date.now() } },
  })
}
