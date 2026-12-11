// منطق القصة الخالص: الاعتماد الرسمي، وأسئلة «قبل أن تقرئي»، والعد التنازلي، والقفل. مختبر في tests/
import { shuffle, type Rng } from '../room/engine'
import type { Item } from '../room/types'

export const GATE_SIZE = 5
export const GATE_PASS = 4
export const COUNTDOWN_START = 44 // من 44 إلى 0، وينقص مع كل مهمة معتمدة
export const MISSIONS = 11

// يأخذ n من pool، ويفضّل ما ليس في avoid (أسئلة المحاولة السابقة) ثم يكمل منها إن لم يكفِ
function take<T extends { id: string }>(pool: T[], n: number, avoid: Set<string>, rng: Rng): T[] {
  const fresh = shuffle(
    pool.filter((q) => !avoid.has(q.id)),
    rng,
  )
  const used = shuffle(
    pool.filter((q) => avoid.has(q.id)),
    rng,
  )
  return [...fresh, ...used].slice(0, n)
}

// 5 أسئلة عشوائية من الفصل، ومن الفصل الثاني واحد منها من فصل سابق
export function pickGate(items: Item[], ch: number, avoid: string[] = [], rng: Rng = Math.random): Item[] {
  const skip = new Set(avoid)
  const own = items.filter((q) => q.ch === ch)
  const earlier = items.filter((q) => q.ch < ch)
  const picked = ch === 1 ? take(own, GATE_SIZE, skip, rng) : [...take(own, GATE_SIZE - 1, skip, rng), ...take(earlier, 1, skip, rng)]
  if (picked.length !== GATE_SIZE) throw new Error(`الاعتماد الرسمي للفصل ${ch}: الأسئلة لا تكفي`)
  return shuffle(picked, rng)
}

export const gatePassed = (correct: number) => correct >= GATE_PASS

// «قبل أن تقرئي»: سؤالا استرجاع من بنك الفصل بمستوى 1 أو 2، لا يُحسبان
export function pickRecall(items: Item[], ch: number, rng: Rng = Math.random): Item[] {
  return shuffle(
    items.filter((q) => q.ch === ch && (q.l === 1 || q.l === 2)),
    rng,
  ).slice(0, 2)
}

export const daysLeft = (passed: number[]) => Math.max(0, COUNTDOWN_START - (COUNTDOWN_START / MISSIONS) * passed.length)

// «أنتِ هنا»: أول مهمة غير معتمدة (أو null إن اكتملت كلها)
export const currentMission = (passed: number[]) => {
  for (let n = 1; n <= MISSIONS; n++) if (!passed.includes(n)) return n
  return null
}

// القفل على القصة فقط: المهمة مفتوحة إن اعتُمدت التي قبلها، أو في «أبغى أذاكر بس»
export const isOpen = (n: number, passed: number[], study: boolean) => study || n === 1 || passed.includes(n - 1)
