// جدول (1-1) من القسم 3.5 نفسه: مجالات × مجموعات، وكل عملية برابط قسمها إن كان لمجالها فصل
import { sectionHref } from './parse'
import type { Block, Chapter, Group, TableBlock } from './types'

export interface MapProcess {
  code: string // «4.1»
  name: string // «Develop Project Charter»
  href?: string
}

export interface MapArea {
  num: number
  name: string
  hasChapter: boolean
  cells: MapProcess[][] // عمود لكل مجموعة
}

export interface MapData {
  sectionHref: string
  pageLabel: string
  groups: { key: Group; label: string }[]
  areas: MapArea[]
  notes: string[] // أسطر ⚠ تحت الجدول
}

const GROUP_KEYS: Group[] = ['init', 'plan', 'exec', 'mc', 'close']

const findTable = (blocks: Block[]): TableBlock | undefined => blocks.find((b): b is TableBlock => b.t === 'table')

export function buildMap(chapters: Chapter[]): MapData {
  const ch3 = chapters.find((c) => c.n === 3)!
  const sec = ch3.sections.find((s) => s.num === '3.5')
  if (!sec) throw new Error('جدول (1-1): القسم 3.5 غير موجود')
  const table = findTable(sec.blocks)
  if (!table || table.head.length !== 6) throw new Error('جدول (1-1): المتوقع جدول بستة أعمدة في القسم 3.5')

  const areas = table.rows.map((row) => {
    const am = row[0].replace(/\*\*/g, '').match(/^(\d+)\.\s+(.+)$/)
    if (!am) throw new Error(`جدول (1-1): مجال بلا رقم «${row[0]}»`)
    const num = Number(am[1])
    const ch = chapters.find((c) => c.n === num)
    const cells = row.slice(1).map((cell) =>
      cell === '—'
        ? []
        : cell.split(/\s+·\s+/).map((p) => {
            const pm = p.match(/^(\d+\.\d+)\s+(.+)$/)
            if (!pm) throw new Error(`جدول (1-1): عملية بلا رقم «${p}»`)
            const name = pm[2].trim()
            const proc: MapProcess = { code: pm[1], name }
            if (ch) {
              const s = ch.sections.find((x) => x.title.toLowerCase().includes(name.toLowerCase()))
              if (!s) throw new Error(`جدول (1-1): ${pm[1]} ${name} بلا قسم في الفصل ${num}`)
              proc.href = sectionHref(num, s)
            }
            return proc
          }),
    )
    return { num, name: am[2], hasChapter: !!ch, cells }
  })

  const notes: string[] = []
  for (const b of sec.blocks) if (b.t === 'list') for (const it of b.items) if (it.slide) notes.push(it.text)

  return {
    sectionHref: sectionHref(3, sec),
    pageLabel: sec.pageLabel,
    groups: table.head.slice(1).map((label, i) => ({ key: GROUP_KEYS[i], label })),
    areas,
    notes,
  }
}
