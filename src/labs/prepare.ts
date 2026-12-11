// بيانات المعامل وقت البناء: كل رقم ونص من content/ أو من STORY.md (ما ليس من السلايدات)، ويفشل البناء إن لم يُوجد.
import { coreName } from '../content/parse'
import type { Block, Chapter, ListBlock, Section, TableBlock } from '../content/types'
import { walk } from '../room/prepare'

export interface Term {
  ch: number
  id: string
  num: string
  title: string // الاسم بلا «مرحلة …: عملية» ولا الإنجليزي
}

export interface LabsData {
  triangle: { lines: string[]; terms: Term[] } // أسطر ص40: تأخر، تجاوز، عدم رضا، الثلاثة
  structures: { head: string[]; rows: string[][]; terms: Term[] }
  opaEef: { items: { text: string; kind: 'OPA' | 'EEF' }[]; terms: Term[] }
  change: { steps: string[]; options: { text: string; name: string }[]; flow: string[]; terms: Term[] }
  wbs: { root: string; branches: { name: string; packages: string[] }[]; slideTree: ListBlock; terms: Term[] }
  critical: { activities: { code: string; name: string; days: number | null }[]; paths: string[][]; terms: Term[] }
  evm: { task: string; days: string[]; question: string; solution: { intro: string; lines: string[] }; terms: Term[] }
  budget: { caption: string; steps: string[]; terms: Term[] }
  raci: { head: string[]; rows: string[][]; legend: string[][]; terms: Term[] }
  channels: { lines: string[]; terms: Term[] }
  risk: { threats: { name: string; example: string }[]; opps: { name: string; example: string }[]; heads: string[]; terms: Term[] }
}

const plain = (s: string) => s.replace(/\*\*/g, '')

export function prepareLabs(chapters: Chapter[], storySrc: string): LabsData {
  const sec = (num: string): Section => {
    const ch = chapters.find((c) => c.n === Number(num.split('.')[0]))
    const s = ch?.sections.find((x) => x.num === num)
    if (!s) throw new Error(`المعامل: القسم ${num} غير موجود`)
    return s
  }
  const term = (num: string): Term => {
    const s = sec(num)
    return { ch: Number(num.split('.')[0]), id: s.id, num, title: coreName(s.title) }
  }
  const blocks = (num: string, pred: (b: Block) => boolean): Block[] => {
    const out: Block[] = []
    walk(sec(num).blocks, (b) => pred(b) && out.push(b))
    return out
  }
  const one = <T extends Block>(num: string, pred: (b: Block) => boolean, what: string): T => {
    const hit = blocks(num, pred)
    if (hit.length !== 1) throw new Error(`المعامل: ${what} في ${num} (${hit.length})`)
    return hit[0] as T
  }
  const items = (num: string, pred: (b: ListBlock) => boolean): string[] => {
    const out: string[] = []
    walk(sec(num).blocks, (b) => {
      if (b.t === 'list' && pred(b)) b.items.forEach((it) => out.push(it.text))
    })
    return out
  }
  const must = (src: string, t: string, where: string) => {
    if (!plain(src).includes(plain(t))) throw new Error(`المعامل: «${t}» غير موجود حرفيًا في ${where}`)
    return t
  }
  const chSrc = (n: number) => JSON.stringify(chapters.find((c) => c.n === n))

  // 1 · مثلث القيود (ص40): أسطر «فهو فشل» و«فشل مجمل أو مطلق»
  const fail = items('1.3', () => true).filter((t) => t.startsWith('إذا ') && /فهو فشل|فشل مجمل/.test(t))
  if (fail.length !== 4) throw new Error('المعامل: أسطر الفشل الأربعة في 1.3')

  // 2 · منزلق الهياكل: جدول ص26
  const structTable = one<TableBlock>('2.4', (b) => b.t === 'table' && b.head.length === 6, 'جدول الفروق')

  // فرز OPA/EEF من STORY.md
  const sortLine = storySrc.split('\n').find((l) => l.includes('فرز OPA/EEF:'))
  if (!sortLine) throw new Error('STORY.md: سطر «فرز OPA/EEF» غير موجود')
  const opaItems = [...sortLine.matchAll(/«([^»]+)»\s*←\s*(OPA|EEF)/g)].map((m) => ({ text: m[1], kind: m[2] as 'OPA' | 'EEF' }))
  if (opaItems.length !== 6) throw new Error('STORY.md: فرز OPA/EEF ليس ستة بنود')

  // 4 · مسار طلب التغيير: الخطوات السبع (ص59–60)، وخيارا الخطوة 3، ودورة البيانات (ص58)
  const steps = (one<ListBlock>('4.8', (b) => b.t === 'list' && b.variant === 'seq', 'الخطوات السبع') as ListBlock).items.map((i) => i.text)
  if (steps.length !== 7) throw new Error('المعامل: الخطوات ليست سبعًا')
  const ch4 = chSrc(4)
  const options = [
    { text: must(ch4, 'يضيف موارد جديدة للمشروع', 'ch4'), name: must(ch4, 'Crashing', 'ch4') },
    { text: must(ch4, 'بضغط الجدول الزمني وتنفيذ بعض الأنشطة بالتزامن مع بعضها', 'ch4'), name: must(ch4, 'Fast Track', 'ch4') },
  ]
  const flow = ['Work Performance Data', 'Work Performance Information', 'Work Performance Report'].map((t) => must(ch4, t, 'ch4'))

  // 5 · WBS التطبيق من STORY.md، ومثال السلايد ص21
  const wbsLine = storySrc.split('\n').find((l) => l.includes('WBS التطبيق (للمعمل):'))
  if (!wbsLine) throw new Error('STORY.md: سطر «WBS التطبيق» غير موجود')
  const wm = wbsLine.match(/:\s*(.+?)\s*←\s*(.+)$/)!
  const branches = wm[2].split(/\s+·\s+/).map((b) => {
    const bm = b.trim().replace(/\.$/, '').match(/^(.+?)\s*\((.+)\)$/)
    if (!bm) throw new Error(`STORY.md: فرع WBS غير مفهوم «${b}»`)
    return { name: bm[1], packages: bm[2].split(/،\s*/) }
  })
  const slideTree = one<ListBlock>('5.5', (b) => b.t === 'list' && b.variant === 'tree', 'شجرة ص21')

  // 6 · المسار الحرج: جدول البئر (ص77–78) ومساراته الثلاثة من الحل
  const wellTable = one<TableBlock>('6.7', (b) => b.t === 'table' && b.head.length === 3 && b.head[0] === 'الرمز', 'جدول البئر')
  const activities = wellTable.rows.map((r) => ({ code: r[0], name: r[1], days: /^\d+$/.test(r[2]) ? Number(r[2]) : null }))
  const paths = items('6.7', (b) => b.variant === 'seq').map((t) => {
    const m = t.match(/^([A-Za-z –-]+):/)
    if (!m) throw new Error(`المعامل: مسار غير مفهوم «${t}»`)
    return m[1].split(/\s*[–-]\s*/).map((x) => x.trim())
  })
  if (paths.length !== 3) throw new Error('المعامل: مسارات البئر ليست ثلاثة')

  // 7 · تدريب الجدار (ص92) والحل المقترح كما في ch7
  let evm: LabsData['evm'] | null = null
  walk(sec('7.5').blocks, (b) => {
    if (b.t !== 'list') return
    for (const it of b.items) {
      if (!it.text.includes('تدريب 1 (ص92)')) continue
      const sub = it.children.find((c): c is ListBlock => c.t === 'list')!
      const lines = sub.items.map((x) => x.text)
      evm = { task: it.text, days: lines.filter((l) => /^\*\*Day\d/.test(l)), question: lines.find((l) => l.includes('Where we are now'))!, solution: { intro: '', lines: [] }, terms: [] }
    }
  })
  if (!evm) throw new Error('المعامل: تدريب الجدار غير موجود في 7.5')
  const note = one<Block>('7.5', (b) => b.t === 'note' && b.kind === 'study' && b.text.includes('الحل غير مكتوب'), 'الحل المقترح')
  if (note.t !== 'note') throw new Error('unreachable')
  const evmData = evm as LabsData['evm']
  evmData.solution = { intro: note.text, lines: note.children.flatMap((c) => (c.t === 'list' ? c.items.map((i) => i.text) : [])) }
  evmData.terms = [term('7.5')]

  // 7 · مكونات الميزانية (ص87)
  const budgetList = one<ListBlock>('7.4', (b) => b.t === 'list' && b.variant === 'seq', 'مكونات الميزانية')

  // 9 · RACI (ص130)
  const raciTable = one<TableBlock>('9.6', (b) => b.t === 'table' && b.variant === 'grid', 'جدول RACI')
  const raciLegend = one<TableBlock>('9.6', (b) => b.t === 'table' && b.head[0] === 'الحرف', 'معاني الحروف')

  // 10 · القنوات (ص117)
  const channelLines = items('10.2', () => true).filter((t) => t.includes('3 + 5 = 8') || t.includes('8 × 7'))
  if (channelLines.length !== 2) throw new Error('المعامل: مثال القنوات ص117')

  // 11 · الاستراتيجيات وأمثلتها (ص104–105)
  const riskTable = one<TableBlock>('11.6', (b) => b.t === 'table' && b.head.length === 4, 'جدول الاستراتيجيات')
  const threats = riskTable.rows.map((r) => ({ name: r[0], example: r[1] }))
  const opps = riskTable.rows.map((r) => ({ name: r[2], example: r[3] }))

  return {
    triangle: { lines: fail, terms: [term('1.3')] },
    structures: { head: structTable.head, rows: structTable.rows, terms: [term('2.4')] },
    opaEef: { items: opaItems, terms: [term('2.10'), term('2.11'), term('2.12')] },
    change: { steps, options, flow, terms: [term('4.8'), term('4.7')] },
    wbs: { root: wm[1].trim(), branches, slideTree, terms: [term('5.5')] },
    critical: { activities, paths, terms: [term('6.7'), term('6.6')] },
    evm: evmData,
    budget: { caption: budgetList.caption ?? '', steps: budgetList.items.map((i) => i.text), terms: [term('7.4')] },
    raci: { head: raciTable.head, rows: raciTable.rows, legend: raciLegend.rows, terms: [term('9.6')] },
    channels: { lines: channelLines, terms: [term('10.2')] },
    risk: { threats, opps, heads: [riskTable.head[0], riskTable.head[2]], terms: [term('11.6'), term('11.5')] },
  }
}
