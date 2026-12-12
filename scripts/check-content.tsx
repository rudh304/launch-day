// npm run check:content
// يقارن ما في content/chN.md بما يظهر فعلًا في صفحة الفصل المرسومة بالمكونات نفسها، ويتأكد أن لكل سؤال page
// قسمًا في فصله، وأن جدول (1-1) كامل، وأن صفحات COVERAGE.md في أقسامها. يفشل عند أي نقص.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { CHAPTERS, checkFormulas, checkIcons, loadChapters, loadRoom, loadStory, readChapter, readStory, root } from './build-content'
import { FORMULAS } from '../src/room/formulas'
import { isSeparatorRow, sectionForPage, splitRow } from '../src/content/parse'
import { buildMap } from '../src/content/map'
import type { Chapter } from '../src/content/types'
import { ChapterView } from '../src/components/ChapterView'
import { PAGE_REF, stripPages } from '../src/content/pages'
import { LABS } from '../src/labs/registry'

const errors: string[] = []
const err = (m: string) => errors.push(m)
// تنبيه لا يفشل: تعارض للعرض على رغد، لا نقص في المحتوى
const warnings: string[] = []
const warn = (m: string) => warnings.push(m)

// ---------- العد من الملف (مستقل عن المحلل: سطرًا سطرًا) ----------
interface Counts {
  sections: number
  items: number
  rows: number
  itto: number
  ittoEls: number
  slide: number
}
const KEYS: (keyof Counts)[] = ['sections', 'items', 'rows', 'itto', 'ittoEls', 'slide']

const TAGS_RE = /\[(تسلسل|مقارنة|شجرة|فخ|مذاكرة|نقاش|رابط)\]/g
const ITTO_LINE = /^- \*\*(Inputs|Tools & Techniques|Outputs):\*\*\s*(.*)$/

function countSource(src: string): Counts & { tags: number } {
  const lines = src.replace(/\r/g, '').split('\n')
  const c = { sections: 0, items: 0, rows: 0, itto: 0, ittoEls: 0, slide: 0, tags: 0 }
  lines.forEach((line, i) => {
    c.tags += (line.match(TAGS_RE) ?? []).length
    if (/^## /.test(line)) c.sections += 1
    else if (/^\s*(-|\d+\.) /.test(line)) {
      c.items += 1
      const im = line.match(ITTO_LINE)
      if (im) c.ittoEls += im[2].split(/\s+·\s+/).length
      if (/^\s*- ⚠/.test(line)) c.slide += 1
    } else if (/^\s*\|/.test(line) && !isSeparatorRow(line) && !isSeparatorRow(lines[i + 1] ?? '')) c.rows += 1
    else if (/^⚠/.test(line.trim())) c.slide += 1
    if (/^\[شجرة\] ITTO — /.test(line)) c.itto += 1
  })
  return c
}

// ---------- العد من الصفحة المرسومة ----------
const render = (el: JSX.Element, at: string) => renderToStaticMarkup(<StaticRouter location={at}>{el}</StaticRouter>)
const countAttr = (html: string, v: string) => (html.match(new RegExp(`data-c="${v}"`, 'g')) ?? []).length

function countRendered(html: string): Counts {
  return {
    sections: countAttr(html, 'h') - 1, // ناقص عنوان الفصل
    items: countAttr(html, 'item'),
    rows: new Set([...html.matchAll(/data-row="([^"]+)"/g)].map((m) => m[1])).size,
    itto: countAttr(html, 'itto'),
    ittoEls: countAttr(html, 'itto-el'),
    slide: countAttr(html, 'slide'),
  }
}

// ---------- مطابقة النص: كل كلمة في الملف تظهر في الصفحة بعددها على الأقل ----------
const tokens = (s: string) => s.match(/[\p{L}\p{N}\p{M}]+/gu) ?? []
const bag = (words: string[]) => {
  const m = new Map<string, number>()
  for (const w of words) m.set(w, (m.get(w) ?? 0) + 1)
  return m
}
const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'")

function checkWords(n: number, src: string, html: string) {
  const srcText = src
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => !isSeparatorRow(l))
    // أرقام عناصر ITTO ترسمها القائمة المرقمة نفسها
    .map((l) => (ITTO_LINE.test(l) ? l.replace(/(^|·\s+|:\*\*\s*)\d+\.\s/g, '$1') : l))
    // أرقام الصفحات لا تظهر في الموقع
    .map(stripPages)
    .join('\n')
    .replace(TAGS_RE, ' ')
    .replace(/\*\*/g, '')
  // الوسوم السطرية لا تفصل الكلمات، والكتلية تفصلها
  const shown = bag(tokens(decode(html.replace(/<\/?(strong|em|bdi)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' '))))
  const missing: string[] = []
  for (const [w, k] of bag(tokens(srcText))) {
    const have = shown.get(w) ?? 0
    if (have < k) missing.push(`«${w}» ${have}/${k}`)
  }
  if (missing.length) err(`ف${n}: كلمات من الملف لا تظهر في الصفحة بعددها: ${missing.slice(0, 20).join('، ')}${missing.length > 20 ? ' …' : ''}`)
}

// ---------- أرقام الصفحات: للربط الداخلي فقط، ولا تظهر في أي نص معروض ----------
const textOf = (html: string) => decode(html.replace(/<\/?(strong|em|bdi)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' '))
function noPages(where: string, text: string) {
  const m = text.match(new RegExp(`.{0,25}${PAGE_REF.source}.{0,15}`, 'u'))
  if (m) err(`رقم صفحة ظاهر في ${where}: «${m[0].trim()}»`)
}
// نصوص ثابتة في الكود (بلا التعليقات وأنماط regex مثل \(ص92\))
function noPagesInSource(dir: string) {
  for (const f of readdirSync(dir)) {
    const path = join(dir, f)
    if (statSync(path).isDirectory()) {
      if (f !== 'data') noPagesInSource(path)
      continue
    }
    if (!/\.tsx$/.test(f)) continue // مكونات العرض، أما ملفات .ts فمنطق ورسائل بناء
    readFileSync(path, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        const code = line.replace(/\/\/.*$/, '').replace(/\{?\/\*.*?\*\/\}?/g, '').replace(/[\\]\(ص\d+/g, '')
        if (PAGE_REF.test(code)) err(`رقم صفحة في نص ثابت: src/${path.slice(join(root, 'src').length + 1)}:${i + 1}`)
      })
  }
}

// ---------- الأسئلة ----------
interface Q {
  id: string
  ch?: number
  page?: number
  type: string
  why?: string
  wrong?: (string | null)[]
  parts?: { id?: string; ch: number; page: number; why?: string; wrong?: (string | null)[] }[]
}

function checkQuestions(chapters: Chapter[]) {
  const qs = JSON.parse(readFileSync(join(root, 'content', 'questions.json'), 'utf8')) as Q[]
  let n = 0
  const one = (id: string, ch: number | undefined, page: number | undefined) => {
    n += 1
    if (!ch || !page) return err(`سؤال ${id}: بلا ch أو page`)
    if (!sectionForPage(chapters, page, ch)) err(`سؤال ${id}: ص${page} لا تقع في أي قسم من الفصل ${ch}`)
  }
  for (const q of qs) {
    if (q.type === 'case') (q.parts ?? []).forEach((p, i) => one(p.id ?? `${q.id}#${i + 1}`, p.ch, p.page))
    else one(q.id, q.ch, q.page)
    // كل ما يُعرض من السؤال (لا page): بلا رقم صفحة، وwhy شرح لا رقم صفحة فقط
    const shown = (o: object) => JSON.stringify(o, (k, v) => (k === 'page' || k === 'id' ? undefined : v))
    noPages(`السؤال ${q.id}`, shown(q))
    for (const x of q.type === 'case' ? (q.parts ?? []) : [q])
      if (!x.why || !stripPages(x.why).replace(/[s.،]/g, '')) err(`سؤال ${q.id}: why رقم صفحة فقط بلا شرح`)
  }
  return { questions: qs.length, refs: n }
}

// ---------- جدول (1-1) ----------
function checkMap(chapters: Chapter[]) {
  // من الملف مباشرة: صفوف القسم 3.5 وعملياتها لكل عمود
  const src = readChapter(3).replace(/\r/g, '').split('\n')
  const start = src.findIndex((l) => l.startsWith('## 3.5 '))
  const rows: string[][] = []
  for (let i = start + 1; i < src.length && !src[i].startsWith('## '); i++)
    if (/^\|/.test(src[i]) && !isSeparatorRow(src[i]) && !isSeparatorRow(src[i + 1] ?? '')) rows.push(splitRow(src[i]))
  const perCol = [0, 0, 0, 0, 0]
  for (const r of rows) r.slice(1).forEach((c, i) => (perCol[i] += c === '—' ? 0 : c.split(/\s+·\s+/).length))
  const total = perCol.reduce((a, b) => a + b, 0)
  if (rows.length !== 10) err(`جدول (1-1): ${rows.length} مجالات في الملف، والمتوقع 10`)
  if (perCol.join() !== '2,24,8,11,2') err(`جدول (1-1): أعداد المجموعات ${perCol.join(' · ')}، والمتوقع 2 · 24 · 8 · 11 · 2`)

  buildMap(chapters) // يفشل إن لم تجد عملية من المجالات 4–11 قسمها
  return { rows: rows.length, perCol, total }
}

// الصفحة تقرأ src/data/map.json الذي يكتبه build-content
async function renderMap(expected: { rows: number; total: number }) {
  const { MapView } = await import('../src/pages/MapPage')
  const html = render(<MapView />, '/map')
  const areas = countAttr(html, 'area')
  const procs = countAttr(html, 'proc')
  if (areas !== expected.rows) err(`جدول (1-1): ${areas} مجالًا في الموقع، والمتوقع ${expected.rows}`)
  if (procs !== expected.total) err(`جدول (1-1): ${procs} عملية في الموقع، والمتوقع ${expected.total}`)
  noPages('جدول (1-1)', textOf(html))
  return { areas, procs }
}

// ---------- COVERAGE.md ----------
// صفحات مذكورة في سطور [فخ] و[رابط] داخل القسم: إحالات وليست محتوى، فلا تُقارن بنطاق عنوانه
function citedPages(chN: number, num: string): Set<number> {
  const lines = readChapter(chN).replace(/\r/g, '').split('\n')
  const start = lines.findIndex((l) => l.startsWith(`## ${num} `))
  const pages = new Set<number>()
  for (let i = start + 1; i < lines.length && !lines[i].startsWith('## '); i++) {
    if (!/^\s*(- )?\[(فخ|رابط)\]/.test(lines[i])) continue
    for (const m of lines[i].matchAll(/ص(\d+)(?:[–-](\d+))?/g))
      for (let p = Number(m[1]); p <= Number(m[2] ?? m[1]); p++) pages.add(p)
  }
  return pages
}

function checkCoverage(chapters: Chapter[]) {
  const lines = readFileSync(join(root, 'content', 'COVERAGE.md'), 'utf8').replace(/\r/g, '').split('\n')
  const seen = new Set<number>()
  for (const line of lines) {
    const m = line.match(/^\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*$/)
    if (!m) continue
    const [page, chN, where] = [Number(m[1]), Number(m[2]), m[3]]
    seen.add(page)
    const ch = chapters.find((c) => c.n === chN)
    if (!ch) {
      err(`COVERAGE ص${page}: الفصل ${chN} غير موجود`)
      continue
    }
    for (const seg of where.split(' / ')) {
      const num = seg.match(/^(\d+\.\d+)\s/)?.[1]
      const sec = ch.sections.find((s) => s.num === num)
      if (!sec) err(`COVERAGE ص${page}: القسم «${seg}» غير موجود في الفصل ${chN}`)
      else if ((page < sec.pages[0] || page > sec.pages[1]) && !citedPages(chN, sec.num).has(page))
        warn(`COVERAGE ص${page}: مذكورة مع ${sec.num} وعنوانه (${sec.pageLabel})`)
    }
  }
  for (let p = 1; p <= 142; p++) if (!seen.has(p)) err(`COVERAGE: ص${p} بلا قسم`)
  return seen.size
}

// ---------- التشغيل ----------
const chapters = loadChapters()
const table: string[] = []
const total = { src: KEYS.map(() => 0), site: KEYS.map(() => 0) }

for (const ch of chapters) {
  const src = readChapter(ch.n)
  const s = countSource(src)
  const html = render(<ChapterView chapter={ch} />, `/ch/${ch.n}`)
  const r = countRendered(html)
  for (const k of KEYS) if (s[k] !== r[k]) err(`ف${ch.n}: ${k} في الملف ${s[k]} وفي الموقع ${r[k]}`)
  noPages(`صفحة الفصل ${ch.n}`, textOf(html))
  const leaked = html.match(TAGS_RE)
  if (leaked) err(`ف${ch.n}: وسوم ظاهرة في الصفحة: ${[...new Set(leaked)].join(' ')}`)
  checkWords(ch.n, src, html)
  KEYS.forEach((k, i) => {
    total.src[i] += s[k]
    total.site[i] += r[k]
  })
  const cell = (k: keyof Counts) => `${s[k]} / ${r[k]}${s[k] === r[k] ? ' ✓' : ' ✗'}`
  table.push(`| ${ch.n} | ${KEYS.map(cell).join(' | ')} | ${s.tags} |`)
}
const cellT = (i: number) => `${total.src[i]} / ${total.site[i]}${total.src[i] === total.site[i] ? ' ✓' : ' ✗'}`
table.push(`| المجموع | ${KEYS.map((_, i) => cellT(i)).join(' | ')} | |`)

const q = checkQuestions(chapters)
const mapSrc = checkMap(chapters)
const mapSite = await renderMap(mapSrc)
const cov = checkCoverage(chapters)
checkFormulas(chapters).forEach(err)
checkIcons(chapters).forEach(err)
noPagesInSource(join(root, 'src'))
for (const lab of LABS) noPages(`معمل ${lab.title}`, textOf(render(<lab.Component />, `/room/labs/${lab.id}`)))
// القصة: نصوصها حرفية من STORY.md، وكل «الأداة» على قسم موجود (loadStory يفشل إن لم يجده)
const story = loadStory(chapters)
const storySrc = readStory()
const storyTexts = [
  ...story.intro,
  ...story.introButtonNotes,
  ...story.missions.flatMap((m) => m.segments.flatMap((x) => [x.text, x.tool])),
  ...story.closing.lines,
  story.closing.tool,
  story.notes.start,
  ...story.notes.missions,
  story.notes.closing,
]
for (const t of storyTexts) if (!storySrc.includes(t)) err(`القصة: «${t.slice(0, 40)}…» ليس حرفيًا من STORY.md`)
storyTexts.forEach((t) => noPages('القصة', t))
const storyRefs = story.missions.reduce((a, m) => a + m.segments.reduce((b, x) => b + x.refs.length, 0), 0)
const room = loadRoom(chapters)
const ittoCards = room.cards.filter((c) => c.kind === 'itto').length
if (ittoCards !== total.src[KEYS.indexOf('itto')]) err(`بطاقات OPA: ${ittoCards} من ITTO، والمتوقع ${total.src[KEYS.indexOf('itto')]}`)
if (chapters.map((c) => c.n).join() !== CHAPTERS.join()) err('الفصول ليست بالترتيب 1 إلى 11')

console.log('\n(الملف / الموقع)')
console.log('| الفصل | أقسام | بنود | صفوف جداول | بطاقات ITTO | عناصر ITTO | أسطر ⚠ | وسوم |')
console.log('|---|---|---|---|---|---|---|---|')
table.forEach((l) => console.log(l))
console.log(
  `\nجدول (1-1): ${mapSrc.rows} / ${mapSite.areas} مجالات · ${mapSrc.total} / ${mapSite.procs} عملية (${mapSrc.perCol.join(' · ')})`,
)
console.log(`غرفة الاجتماعات: ${room.cards.length} بطاقة OPA (${ittoCards} ITTO) · ${FORMULAS.length} معادلة نصها حرفي من content/`)
console.log(`القصة: ${story.missions.length} مهمة · ${story.missions.reduce((a, m) => a + m.segments.length, 0)} مقطعًا · ${storyRefs} قسمًا في «الأداة» كلها موجودة`)
console.log(`الأسئلة: ${q.questions} سؤالًا، ${q.refs} مرجع صفحة (مع أجزاء القضايا)`)
console.log(`COVERAGE.md: ${cov} صفحة`)
console.log('أرقام الصفحات: لا تظهر في الفصول ولا جدول (1-1) ولا المعامل ولا القصة ولا الأسئلة ولا نصوص الكود · أيقونات icons.json كلها موجودة وأقسامها موجودة')

if (warnings.length) {
  console.log(`\n⚠ ${warnings.length} تنبيه (لا يُفشل الفحص):`)
  warnings.forEach((w) => console.log('  - ' + w))
}
if (errors.length) {
  console.error(`\n✗ ${errors.length} مشكلة:`)
  errors.forEach((e) => console.error('  - ' + e))
  process.exit(1)
}
console.log('\n✓ check:content نجح: كل الأقسام والبنود والصفوف وبطاقات ITTO والكلمات ظاهرة، وكل page له قسم.')
