import raw from '../data/story.json'
import type { Story } from './types'

export const story = raw as unknown as Story
export const getMission = (n: number) => story.missions.find((m) => m.n === n)

// «[n] يومًا على فتح الحجز»: 3–10 بـ«أيام»
export const daysLabel = (n: number) => (n === 0 ? '0 · يوم الإطلاق' : `${n} ${n >= 3 && n <= 10 ? 'أيام' : 'يومًا'} على فتح الحجز`)
