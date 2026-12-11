// محلل ماركداون content/chN.md. يعمل وقت البناء فقط (scripts/build-content.ts).
// أي سطر لا يعرف نوعه يوقف البناء بدل أن يُسقط محتوى بصمت.
import type { Block, Chapter, Group, IttoBlock, IttoRow, ListBlock, ListItem, NoteBlock, NoteKind, Section, TableBlock } from './types'

const TAG_RE = /^\[(تسلسل|مقارنة|شجرة|فخ|مذاكرة|نقاش|رابط)\]\s*(.*)$/
const NOTE_KINDS: Record<string, NoteKind> = { 'فخ': 'trap', 'مذاكرة': 'study', 'نقاش': 'discuss', 'رابط': 'link' }
const PAGES_RE = /\s*\(ص(\d+)(?:[–-](\d+))?\)\s*$/
const ITTO_RE = /^ITTO\s+—\s+(.+?):?$/
const ITTO_ROWS: Record<string, IttoRow> = { 'Inputs': 'in', 'Tools & Techniques': 'tt', 'Outputs': 'out' }

const GROUP_WORDS: [string, Group][] = [
  ['مرحلة الاستهلال', 'init'],
  ['مرحلة التخطيط', 'plan'],
  ['مرحلة التنفيذ', 'exec'],
  ['مرحلة المراقبة والتحكم', 'mc'],
  ['مرحلة الإغلاق', 'close'],
]
export const groupOf = (title: string): Group | undefined => GROUP_WORDS.find(([w]) => title.includes(w))?.[1]

export const isSeparatorRow = (line: string) => /^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/.test(line)

export function splitRow(line: string): string[] {
  const s = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return s.split('|').map((c) => c.trim())
}

// الذيل الإنجليزي من العنوان: أطول لاحقة بلا حروف عربية تبدأ بحرف لاتيني
export function splitEnglish(title: string): { ar: string; en?: string } {
  const m = title.match(/^(.*[؀-ۿ][^A-Za-z؀-ۿ]*?)\s+([A-Za-z][^؀-ۿ]*)$/)
  return m ? { ar: m[1].trim(), en: m[2].trim() } : { ar: title }
}

const SLIDE_RE = /^⚠\s*/

interface Frame {
  indent: number
  list: ListBlock
}

export function parseChapter(n: number, src: string): Chapter {
  const lines = src.replace(/\r/g, '').split('\n')
  let ln = 0
  const fail = (msg: string): never => {
    throw new Error(`ch${n}.md:${ln + 1}: ${msg}\n  ${lines[ln]}`)
  }

  const head = lines[0].match(/^# (الفصل [^:]+):\s*(.*)$/)
  if (!head) fail('السطر الأول ليس عنوان الفصل «# الفصل …: …»')
  const hp = head![2].match(PAGES_RE)
  if (!hp) fail('عنوان الفصل بلا (ص)')
  const t = splitEnglish(head![2].replace(PAGES_RE, ''))
  const chapter: Chapter = {
    n,
    kicker: head![1].trim(),
    title: t.ar,
    titleEn: t.en,
    pageLabel: hp![0].trim().slice(1, -1),
    intro: [],
    sections: [],
  }

  let root: Block[] = chapter.intro
  let stack: Frame[] = []
  let table: TableBlock | null = null
  let tableHeadPending = false
  let blank = false
  let pending: { variant: 'seq' | 'compare' | 'tree'; caption?: string } | null = null
  let itto: IttoBlock | null = null
  let noteHost: NoteBlock | null = null // ملاحظة تنتهي بـ«:» وتتبعها قائمة
  let tableCount = 0

  const lastItem = (): ListItem => {
    const f = stack[stack.length - 1]
    return f.list.items[f.list.items.length - 1]
  }
  const takePending = (b: ListBlock | TableBlock) => {
    if (!pending) return
    if (b.t === 'list' && pending.variant === 'compare') fail('[مقارنة] على قائمة')
    if (b.t === 'table' && pending.variant === 'seq') fail('[تسلسل] على جدول')
    b.variant = pending.variant as never
    if (pending.caption) b.caption = pending.caption
    pending = null
  }
  // الحاوية لسطر ليس بندًا: داخل آخر بند إن كان أعمق منه، وإلا في جسم القسم
  const containerFor = (indent: number): Block[] => {
    if (indent === 0) {
      stack = []
      return root
    }
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop()
    return stack.length ? lastItem().children : root
  }
  const closeTable = () => {
    if (!table) return
    if (tableHeadPending) fail('جدول بلا صفوف')
    if (!table.variant && table.head.length >= 6 && table.rows.every((r) => r.slice(1).every((c) => c.length <= 3)))
      table.variant = 'grid'
    table = null
  }
  const push = (into: Block[], b: Block) => {
    if (pending && b.t !== 'list' && b.t !== 'table') fail('وسم بلا قائمة أو جدول بعده')
    into.push(b)
  }

  const tagBlock = (name: string, rest: string): Block | null => {
    if (NOTE_KINDS[name]) {
      if (!rest) fail(`[${name}] بلا نص`)
      return { t: 'note', kind: NOTE_KINDS[name], text: rest, children: [] } as NoteBlock
    }
    if (name === 'شجرة') {
      const im = rest.match(ITTO_RE)
      if (im) {
        itto = { t: 'itto', name: im[1].trim(), rows: { in: [], tt: [], out: [] } }
        return itto
      }
      if (rest) return { t: 'treeline', text: rest }
      pending = { variant: 'tree' }
      return null
    }
    pending = { variant: name === 'تسلسل' ? 'seq' : 'compare', caption: rest || undefined }
    return null
  }

  // بند في بطاقة ITTO: «- **Inputs:** 1. … · 2. …»
  const ittoLine = (body: string) => {
    const m = body.match(/^- \*\*(Inputs|Tools & Techniques|Outputs):\*\*\s*(.+)$/)
    if (!m) fail('بطاقة ITTO ناقصة: المتوقع Inputs ثم Tools & Techniques ثم Outputs')
    const key = ITTO_ROWS[m![1]]
    const order: IttoRow[] = ['in', 'tt', 'out']
    const expected = order.find((k) => itto!.rows[k].length === 0)
    if (key !== expected) fail(`ترتيب صفوف ITTO: المتوقع ${expected}`)
    const els = m![2].split(/\s+·\s+/)
    els.forEach((e, i) => {
      const em = e.match(/^(\d+)\.\s+(.+)$/)
      if (!em || Number(em[1]) !== i + 1) fail(`ترقيم عناصر ITTO: «${e}»`)
      itto!.rows[key].push(em![2].trim())
    })
    if (key === 'out') itto = null
  }

  for (ln = 1; ln < lines.length; ln++) {
    const line = lines[ln]
    if (!line.trim()) {
      blank = true
      closeTable()
      continue
    }
    const indent = line.match(/^ */)![0].length
    const body = line.trim()

    if (itto) {
      ittoLine(body)
      continue
    }

    // جدول
    if (body.startsWith('|')) {
      noteHost = null
      if (table) {
        if (tableHeadPending) {
          if (!isSeparatorRow(line)) fail('جدول بلا سطر فاصل بعد الرأس')
          tableHeadPending = false
          continue
        }
        const cells = splitRow(line)
        if (cells.length !== (table as TableBlock).head.length) fail(`عدد الخلايا ${cells.length} لا يطابق الرأس ${(table as TableBlock).head.length}`)
        ;(table as TableBlock).rows.push(cells)
        continue
      }
      const tb: TableBlock = { t: 'table', id: `c${n}t${++tableCount}`, head: splitRow(line), rows: [] }
      table = tb
      tableHeadPending = true
      takePending(tb)
      // جدول ملاصق لبند (بلا سطر فارغ) يتبع البند
      const into = stack.length && !blank ? lastItem().children : containerFor(0)
      into.push(tb)
      blank = false
      continue
    }
    closeTable()

    // عنوان قسم
    const h = body.match(/^(#{1,3}) (.*)$/)
    if (h && indent === 0) {
      if (h[1] !== '##') fail('عنوان بغير ## داخل الفصل')
      if (pending) fail('وسم بلا هدف قبل العنوان')
      stack = []
      noteHost = null
      let title = h[2].trim()
      const pm = title.match(PAGES_RE)
      if (!pm) fail('عنوان بلا (ص)')
      const pages: [number, number] = [Number(pm![1]), Number(pm![2] ?? pm![1])]
      title = title.replace(PAGES_RE, '')
      const nm = title.match(/^(\d+\.\d+)\s+(.*)$/)
      if (!nm) fail('عنوان قسم بلا رقم')
      if (!nm![1].startsWith(`${n}.`)) fail(`رقم القسم لا يبدأ بـ${n}.`)
      const sec: Section = {
        id: `s-${nm![1].replace('.', '-')}`,
        num: nm![1],
        title: nm![2],
        group: groupOf(nm![2]),
        pages,
        pageLabel: pm![0].trim().slice(1, -1),
        blocks: [],
      }
      if (chapter.sections.some((s) => s.id === sec.id)) fail(`معرّف قسم مكرر ${sec.id}`)
      chapter.sections.push(sec)
      root = sec.blocks
      blank = false
      continue
    }

    // بند قائمة
    const li = line.match(/^( *)(-|\d+\.) (.*)$/)
    if (li) {
      const ordered = li[2] !== '-'
      if (blank && indent === 0) stack = [] // سطر فارغ ثم بند جديد = قائمة جديدة
      while (stack.length && stack[stack.length - 1].indent > indent) stack.pop()
      let top = stack[stack.length - 1]
      if (top && top.indent === indent && top.list.ordered !== ordered) {
        stack.pop()
        top = stack[stack.length - 1]
      }
      if (!top || top.indent !== indent) {
        const host: NoteBlock | null = !stack.length ? noteHost : null
        const list: ListBlock = { t: 'list', ordered, items: [] }
        // بند متداخل قطعه جدول أو وسم في العمود الأول: يكمل في مكانه بإزاحته
        if (indent > 0 && !stack.length && !host) list.cont = true
        takePending(list)
        const into = stack.length ? lastItem().children : host ? host.children : root
        into.push(list)
        stack.push({ indent, list })
        top = stack[stack.length - 1]
      }
      const item: ListItem = { text: li[3].trim(), children: [] }
      if (ordered) item.n = parseInt(li[2], 10)
      if (SLIDE_RE.test(item.text)) {
        item.slide = true
        item.text = item.text.replace(SLIDE_RE, '')
      }
      const tm = item.text.match(TAG_RE)
      if (tm) {
        const b = tagBlock(tm[1], tm[2].trim())
        if (!b || b.t === 'itto') fail('وسم بنية داخل بند')
        item.text = ''
        item.children.push(b!)
      }
      top.list.items.push(item)
      blank = false
      continue
    }

    // وسم في سطر مستقل
    const tm = body.match(TAG_RE)
    if (tm) {
      const into = containerFor(indent)
      if (pending) fail('وسمان متتاليان بلا هدف')
      const b = tagBlock(tm[1], tm[2].trim())
      if (b) push(into, b)
      noteHost = b && b.t === 'note' && b.text.endsWith(':') ? b : null
      blank = false
      continue
    }

    // فقرة
    noteHost = null
    const slide = SLIDE_RE.test(body)
    push(containerFor(indent), slide ? { t: 'p', text: body.replace(SLIDE_RE, ''), slide } : { t: 'p', text: body })
    blank = false
  }
  closeTable()
  if (pending) fail('وسم في آخر الملف بلا هدف')
  if (itto) fail('بطاقة ITTO لم تكتمل في آخر الملف')
  return chapter
}

// أول قسم (بترتيب الفصول ثم الأقسام) يحتوي الصفحة
export function sectionForPage(chapters: Chapter[], page: number, ch?: number): { ch: Chapter; sec: Section } | null {
  for (const c of chapters) {
    if (ch && c.n !== ch) continue
    for (const s of c.sections) if (page >= s.pages[0] && page <= s.pages[1]) return { ch: c, sec: s }
  }
  return null
}

export const plain = (s: string) => s.replace(/\*\*/g, '')

// اسم القسم بلا «مرحلة …:» ولا «عملية» ولا الذيل الإنجليزي: «جمع المتطلبات»
export const coreName = (title: string) =>
  splitEnglish(plain(title).replace(/^مرحلة [^:]+:\s*/, '').replace(/^عملية\s+/, '')).ar.trim()

const ORDINALS = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر']
export const chapterWord = (text: string): number | undefined => {
  // «الحادي عشر» قبل «الأول…» حتى لا يلتبس
  for (let i = ORDINALS.length - 1; i >= 0; i--) if (text.includes(`الفصل ${ORDINALS[i]}`)) return i + 1
  return undefined
}

export const sectionHref = (ch: number, sec?: Section) => (sec ? `/ch/${ch}#${sec.id}` : `/ch/${ch}`)

// يحل هدف كل [رابط]: اسم قسم مذكور في النص، ثم الصفحة، ثم «الفصل …»
export function resolveLinks(chapters: Chapter[]) {
  const resolve = (text: string) => {
    const pg = text.match(/ص(\d+)/)
    const byPage = pg ? sectionForPage(chapters, Number(pg[1])) : null
    const chN = chapterWord(text) ?? byPage?.ch.n
    const pool = chN ? chapters.filter((c) => c.n === chN) : chapters
    for (const c of pool)
      for (const s of c.sections) {
        const core = coreName(s.title)
        if (core.length > 4 && text.includes(core)) return { ch: c, sec: s as Section | undefined }
      }
    if (byPage) return byPage
    const c = chN ? chapters.find((x) => x.n === chN) : undefined
    return c ? { ch: c, sec: undefined } : null
  }
  const visit = (blocks: Block[]) => {
    for (const b of blocks) {
      if (b.t === 'list') b.items.forEach((it) => visit(it.children))
      if (b.t !== 'note') continue
      visit(b.children)
      if (b.kind !== 'link') continue
      const hit = resolve(b.text)
      if (!hit) throw new Error(`[رابط] بلا قسم يمكن الوصول إليه: ${b.text}`)
      b.target = {
        href: sectionHref(hit.ch.n, hit.sec),
        label: hit.sec ? `${hit.sec.num} ${coreName(hit.sec.title)}` : `الفصل ${hit.ch.n}: ${hit.ch.title}`,
      }
    }
  }
  for (const c of chapters) {
    visit(c.intro)
    c.sections.forEach((s) => visit(s.blocks))
  }
}
