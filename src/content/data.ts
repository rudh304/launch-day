import raw from '../data/chapters.json'
import mapRaw from '../data/map.json'
import type { MapData } from './map'
import type { Chapter, Group } from './types'

export const chapters = raw as unknown as Chapter[]
export const map = mapRaw as unknown as MapData

export const getChapter = (n: number) => chapters.find((c) => c.n === n)

// أسماء المجموعات الخمس للمفتاح والشارات (مع اللون دائمًا اسم المجموعة)
export const GROUPS: { key: Group; ar: string; en: string }[] = [
  { key: 'init', ar: 'الاستهلال', en: 'Initiating' },
  { key: 'plan', ar: 'التخطيط', en: 'Planning' },
  { key: 'exec', ar: 'التنفيذ', en: 'Executing' },
  { key: 'mc', ar: 'المراقبة والتحكم', en: 'Monitoring & Controlling' },
  { key: 'close', ar: 'الإغلاق', en: 'Closing' },
]
export const groupName = (g: Group) => GROUPS.find((x) => x.key === g)!.ar

export const CHAPTER_NS = chapters.map((c) => c.n)
