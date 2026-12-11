// بنية المحتوى بعد تحليل content/ch1–ch11.md وقت البناء

export type NoteKind = 'trap' | 'study' | 'discuss' | 'link'

// مجموعات العمليات الخمس، ولكل واحدة لونها في DESIGN.md
export type Group = 'init' | 'plan' | 'exec' | 'mc' | 'close'

export interface ListItem {
  n?: number // رقم البند في القوائم المرقمة كما في الملف
  text: string
  slide?: boolean // سطر ⚠: «ملاحظة على السلايد»
  children: Block[]
}

export interface ListBlock {
  t: 'list'
  ordered: boolean
  items: ListItem[]
  variant?: 'seq' | 'tree'
  caption?: string
  cont?: boolean // تكملة قائمة متداخلة بعد جدول أو وسم
}

export interface TableBlock {
  t: 'table'
  id: string
  head: string[]
  rows: string[][]
  variant?: 'compare' | 'tree' | 'grid'
  caption?: string
}

// [شجرة] في سطر واحد: مستويات يفصلها ← (أو مسارات بـ → من اليسار)
export interface TreeLineBlock {
  t: 'treeline'
  text: string
}

export type IttoRow = 'in' | 'tt' | 'out'

// [شجرة] ITTO — اسم العملية
export interface IttoBlock {
  t: 'itto'
  name: string
  rows: Record<IttoRow, string[]>
}

export interface NoteBlock {
  t: 'note'
  kind: NoteKind
  text: string
  children: Block[] // قائمة تتبع الملاحظة إن انتهى نصها بنقطتين
  target?: { href: string; label: string } // لـ[رابط]
}

export interface ParaBlock {
  t: 'p'
  text: string
  slide?: boolean
}

export type Block = ParaBlock | ListBlock | TableBlock | TreeLineBlock | IttoBlock | NoteBlock

export interface Section {
  id: string
  num: string
  title: string
  group?: Group
  pages: [number, number]
  pageLabel: string // «ص4–6» كما في الملف
  blocks: Block[]
}

export interface Chapter {
  n: number
  kicker: string // «الفصل الأول»
  title: string
  titleEn?: string
  pageLabel: string
  intro: Block[]
  sections: Section[]
}
