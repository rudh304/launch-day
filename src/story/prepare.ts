// محلل STORY.md. يعمل وقت البناء فقط، وأي سطر غير متوقع أو قسم غير موجود في content/ يوقف البناء.
import { chapterWord } from '../content/parse'
import type { Chapter } from '../content/types'
import type { Mission, Story, ToolRef } from './types'

const NUMS_RE = /\((\d+\.\d+(?:،\s*\d+\.\d+)*)\)/g

// أرقام الأقسام في سطر «الأداة»، مثل (1.2) أو (2.11، 2.12)، وكلها يجب أن تكون في ملف المشروع
export function toolRefs(line: string, chapters: Chapter[], where: string): ToolRef[] {
  const refs: ToolRef[] = []
  for (const m of line.matchAll(NUMS_RE))
    for (const num of m[1].split(/،\s*/)) {
      const ch = chapters.find((c) => c.n === Number(num.split('.')[0]))
      const s = ch?.sections.find((x) => x.num === num)
      if (!ch || !s) throw new Error(`STORY.md ${where}: القسم ${num} غير موجود في content/`)
      refs.push({ ch: ch.n, id: s.id, num, title: s.title, pageLabel: s.pageLabel })
    }
  if (!refs.length) throw new Error(`STORY.md ${where}: سطر «الأداة» بلا رقم قسم`)
  return refs
}

const quoted = (s: string) => [...s.matchAll(/«([^»]+)»/g)].map((m) => m[1])

export function parseStory(src: string, chapters: Chapter[]): Story {
  const lines = src.replace(/\r/g, '').split('\n')
  const story: Story = { notes: { start: '', missions: [], closing: '' }, intro: [], introButtons: [], introButtonNotes: [], missions: [], closing: { heading: '', lines: [], tool: '', refs: [], button: '' } }
  let part: 'head' | 'intro' | 'mission' | 'closing' | 'notes' | 'appendix' = 'head'
  let mission: Mission | null = null

  lines.forEach((line, i) => {
    const at = `سطر ${i + 1}`
    const t = line.trim()
    if (!t) return
    const h = t.match(/^## (.*)$/)
    if (h) {
      const head = h[1]
      if (head === 'البداية') part = 'intro'
      else if (head.startsWith('المهمة ')) {
        const m = head.match(/^المهمة (\d+) · (.+?) \((الفصل [^)]+)\)$/)
        if (!m) throw new Error(`STORY.md ${at}: عنوان مهمة غير مفهوم «${head}»`)
        const ch = chapterWord(m[3])
        if (!ch) throw new Error(`STORY.md ${at}: فصل غير معروف «${m[3]}»`)
        mission = { n: Number(m[1]), heading: `المهمة ${m[1]} · ${m[2]}`, title: m[2], ch, segments: [] }
        story.missions.push(mission)
        part = 'mission'
      } else if (head.startsWith('الختام')) {
        story.closing.heading = head
        part = 'closing'
      } else if (head.startsWith('ملاحظات بخط اليد')) part = 'notes'
      else part = 'appendix'
      return
    }
    if (part === 'intro') {
      if (t.startsWith('> ')) story.intro.push(t.slice(2))
      else if (t.startsWith('أزرار:')) story.introButtons = quoted(t)
      else if (t.startsWith('توضيح الأزرار:')) story.introButtonNotes = quoted(t)
      else throw new Error(`STORY.md ${at}: سطر غير متوقع في البداية`)
    } else if (part === 'mission') {
      const seg = t.match(/^\d+\.\s+(.+)$/)
      const tool = t.match(/^الأداة:\s*(.+)$/)
      if (seg) mission!.segments.push({ text: seg[1], tool: '', refs: [] })
      else if (tool) {
        const s = mission!.segments[mission!.segments.length - 1]
        if (!s || s.tool) throw new Error(`STORY.md ${at}: «الأداة» بلا مقطع قبلها`)
        s.tool = tool[1]
        s.refs = toolRefs(tool[1], chapters, at)
      } else throw new Error(`STORY.md ${at}: سطر غير متوقع في المهمة ${mission!.n}`)
    } else if (part === 'notes') {
      const m = t.match(/^- (البداية|الختام|المهمة (\d+)): «(.+)»$/)
      if (!m) throw new Error(`STORY.md ${at}: سطر ملاحظة غير مفهوم`)
      if (m[1] === 'البداية') story.notes.start = m[3]
      else if (m[1] === 'الختام') story.notes.closing = m[3]
      else story.notes.missions[Number(m[2]) - 1] = m[3]
    } else if (part === 'closing') {
      const q = t.replace(/^>\s*/, '')
      const tool = q.match(/^الأداة:\s*(.+)$/)
      if (tool) {
        story.closing.tool = tool[1]
        story.closing.refs = toolRefs(tool[1], chapters, at)
      } else if (q.startsWith('زر:')) story.closing.button = quoted(q)[0] ?? ''
      else story.closing.lines.push(q)
    }
  })

  story.missions.forEach((m, k) => {
    if (m.n !== k + 1) throw new Error(`STORY.md: المهام ليست بالترتيب (المهمة ${m.n} في الموضع ${k + 1})`)
    if (m.ch !== m.n) throw new Error(`STORY.md: المهمة ${m.n} على الفصل ${m.ch}`)
    if (!m.segments.length || m.segments.some((s) => !s.tool)) throw new Error(`STORY.md: مقطع بلا «الأداة» في المهمة ${m.n}`)
  })
  if (story.missions.length !== chapters.length) throw new Error(`STORY.md: ${story.missions.length} مهمة والفصول ${chapters.length}`)
  if (story.introButtons.length !== 2) throw new Error('STORY.md: البداية بلا زرين')
  if (story.introButtonNotes.length !== 2) throw new Error('STORY.md: البداية بلا سطري توضيح للزرين')
  if (!story.closing.tool || !story.closing.button) throw new Error('STORY.md: الختام ناقص')
  const { notes } = story
  if (!notes.start || !notes.closing || story.missions.some((m) => !notes.missions[m.n - 1]))
    throw new Error('STORY.md: «ملاحظات بخط اليد» ناقصة (البداية وكل مهمة والختام)')
  return story
}
