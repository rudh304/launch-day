// تجهيز غرفة الاجتماعات وقت البناء من content/. لا نص جديد: كل ما هنا منقول.
import { sectionForPage } from '../content/parse'
import type { Block, Chapter, IttoBlock, IttoRow, Section, TableBlock } from '../content/types'
import type { Case, Item, Mcq, ReviewCard, SecRef, Trap } from './types'

export const ref = (c: Chapter, s: Section): SecRef => ({
  ch: c.n,
  id: s.id,
  num: s.num,
  title: s.title,
  pageLabel: s.pageLabel,
  group: s.group,
})

export function secFor(chapters: Chapter[], ch: number, page: number, id: string): SecRef {
  const hit = sectionForPage(chapters, page, ch)
  if (!hit) throw new Error(`سؤال ${id}: ص${page} لا تقع في أي قسم من الفصل ${ch}`)
  return ref(hit.ch, hit.sec)
}

type Raw = Record<string, unknown> & { id: string; type: string }

function checkMcq(r: Raw) {
  const options = r.options as string[]
  if (r.answer !== 0) throw new Error(`سؤال ${r.id}: الصحيح ليس أول خيار`)
  if (new Set(options).size !== options.length) throw new Error(`سؤال ${r.id}: خيارات مكررة`)
  for (const k of Object.keys((r.wrong as Record<string, string>) ?? {}))
    if (!options.slice(1).includes(k)) throw new Error(`سؤال ${r.id}: «${k}» في wrong ليس خيارًا خاطئًا`)
}

export function prepareQuestions(raw: Raw[], chapters: Chapter[]) {
  const items: Item[] = []
  const cases: Case[] = []
  const ids = new Set<string>()
  const once = (id: string) => {
    if (ids.has(id)) throw new Error(`معرّف سؤال مكرر ${id}`)
    ids.add(id)
  }
  for (const r of raw) {
    once(r.id)
    if (r.type === 'case') {
      const parts = (r.parts as Raw[]).map((p) => {
        once(p.id)
        if (p.type !== 'mcq') throw new Error(`قضية ${r.id}: الجزء ${p.id} ليس mcq`)
        checkMcq(p)
        return { ...p, caseId: r.id, sec: secFor(chapters, p.ch as number, p.page as number, p.id) } as unknown as Mcq
      })
      cases.push({ id: r.id, type: 'case', title: r.title as string, story: r.story as string, parts })
      continue
    }
    if (!['mcq', 'tf', 'order', 'match'].includes(r.type)) throw new Error(`سؤال ${r.id}: نوع غير معروف ${r.type}`)
    if (r.type === 'mcq') checkMcq(r)
    if (r.type === 'tf' && typeof r.answer !== 'boolean') throw new Error(`سؤال ${r.id}: answer ليس صح أو خطأ`)
    items.push({ ...r, sec: secFor(chapters, r.ch as number, r.page as number, r.id) } as unknown as Item)
  }
  return { items, cases }
}

export function walk(blocks: Block[], fn: (b: Block) => void) {
  for (const b of blocks) {
    fn(b)
    if (b.t === 'list') b.items.forEach((it) => walk(it.children, fn))
    if (b.t === 'note') walk(b.children, fn)
  }
}

export function collectTraps(chapters: Chapter[]): Trap[] {
  const out: Trap[] = []
  for (const c of chapters)
    for (const s of c.sections) walk(s.blocks, (b) => b.t === 'note' && b.kind === 'trap' && out.push({ text: b.text, sec: ref(c, s) }))
  return out
}

// ---------- بطاقات OPA ----------
const isBlank = (s: string) => !s || s === '—' || s === '-'
const hasLatin = (s: string) => /[A-Za-z]/.test(s)

// جدول بعمودين كل منهما مفهوم (مثل «العمليات Operations | المشروع Project»): بطاقة لكل عمود
export const isColumnTable = (t: TableBlock) => t.head.length === 2 && t.head.every(hasLatin)

// جدول يتكرر نصفه (تهديدات | مثال | فرص | مثال): يُقسم نصفين حتى لا يُقرن صف من هنا بصف من هناك
export function tableHalves(t: TableBlock): number[][] {
  const n = t.head.length
  if (n % 2 === 0 && n >= 4) {
    const h = n / 2
    if (t.head.slice(1, h).every((x, i) => x === t.head[h + 1 + i]))
      return [Array.from({ length: h }, (_, i) => i), Array.from({ length: h }, (_, i) => h + i)]
  }
  return [t.head.map((_, i) => i)]
}

function compareCards(t: TableBlock, sec: SecRef, out: ReviewCard[]) {
  if (isColumnTable(t)) {
    t.head.forEach((h, c) =>
      out.push({ id: `${t.id}-c${c}`, kind: 'compare', front: h, back: t.rows.filter((r) => !isBlank(r[c])).map((r) => ({ text: r[c] })), sec }),
    )
    return
  }
  tableHalves(t).forEach((cols, half) =>
    t.rows.forEach((r, k) => {
      const [first, ...rest] = cols
      // صف بلا ظهر (مثل «الدكتاتورية» ومعناها «—») لا يصلح بطاقة
      if (isBlank(r[first]) || rest.every((c) => isBlank(r[c]))) return
      out.push({
        id: `${t.id}-h${half}r${k}`,
        kind: 'compare',
        front: r[first],
        back: rest.filter((c) => !isBlank(r[c])).map((c) => ({ label: t.head[c], text: r[c] })),
        sec,
      })
    }),
  )
}

const ITTO_BACK: [IttoRow, string][] = [
  ['in', 'المدخلات Inputs'],
  ['tt', 'الأدوات والتقنيات Tools & Techniques'],
  ['out', 'المخرجات Outputs'],
]

function ittoCard(b: IttoBlock, sec: SecRef): ReviewCard {
  return {
    id: `itto-${sec.id}-${b.name.replace(/\W+/g, '-')}`,
    kind: 'itto',
    front: b.name,
    frontEn: true,
    back: ITTO_BACK.map(([row, label]) => ({ label, list: b.rows[row], row })),
    sec,
  }
}

export function buildCards(chapters: Chapter[]): ReviewCard[] {
  const out: ReviewCard[] = []
  for (const c of chapters)
    for (const s of c.sections)
      walk(s.blocks, (b) => {
        if (b.t === 'table' && b.variant === 'compare') compareCards(b, ref(c, s), out)
        if (b.t === 'itto') out.push(ittoCard(b, ref(c, s)))
      })
  return out
}
