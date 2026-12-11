import raw from '../data/story.json'
import type { Story } from './types'

export const story = raw as unknown as Story
export const getMission = (n: number) => story.missions.find((m) => m.n === n)

// المهام المبنية حتى الآن (الباقي «قريبًا» حتى تعتمد رغد المهمة 1)
export const BUILT = [1]
export const isBuilt = (n: number) => BUILT.includes(n)

// «[n] يومًا على فتح الحجز»: 3–10 بـ«أيام»
export const daysLabel = (n: number) => `${n} ${n >= 3 && n <= 10 ? 'أيام' : 'يومًا'} على فتح الحجز`
