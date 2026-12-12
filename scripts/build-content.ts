// يحوّل content/ إلى بيانات في src/data/ قبل التشغيل والبناء
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseChapter, resolveLinks } from '../src/content/parse'
import { buildMap } from '../src/content/map'
import { buildCards, collectTraps, prepareQuestions } from '../src/room/prepare'
import { FORMULAS, literals } from '../src/room/formulas'
import { parseStory } from '../src/story/prepare'
import { prepareLabs } from '../src/labs/prepare'
import { parseFooter } from '../src/story/footer'
import type { Chapter } from '../src/content/types'
import { existsSync } from 'node:fs'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..')
export const CHAPTERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

export const readChapter = (n: number) => readFileSync(join(root, 'content', `ch${n}.md`), 'utf8')

export function loadChapters() {
  const chapters = CHAPTERS.map((n) => parseChapter(n, readChapter(n)))
  resolveLinks(chapters)
  return chapters
}

export const loadQuestions = () => JSON.parse(readFileSync(join(root, 'content', 'questions.json'), 'utf8'))

export function loadRoom(chapters = loadChapters()) {
  return { ...prepareQuestions(loadQuestions(), chapters), traps: collectTraps(chapters), cards: buildCards(chapters) }
}

// نهايات الأسطر موحدة (git على ويندوز قد يُخرج الملفات بـCRLF)
export const readStory = () => readFileSync(join(root, 'STORY.md'), 'utf8').replace(/\r/g, '')
export const loadStory = (chapters = loadChapters()) => parseStory(readStory(), chapters)
export const loadFooter = () => parseFooter(readFileSync(join(root, 'DESIGN.md'), 'utf8').replace(/\r/g, ''))
export const loadLabs = (chapters = loadChapters()) => prepareLabs(chapters, readStory())

// كل معادلة واسمها ومدخلاتها نصوص حرفية من فصلها، وقسمها موجود
export function checkFormulas(chapters: Chapter[]): string[] {
  const errs: string[] = []
  for (const f of FORMULAS) {
    const src = readChapter(f.ch).replace(/\*\*/g, '')
    for (const t of literals(f)) if (!src.includes(t)) errs.push(`معادلة ${f.id}: النص «${t}» غير موجود حرفيًا في ch${f.ch}.md`)
    if (!chapters.find((c) => c.n === f.ch)?.sections.some((s) => s.num === f.sec)) errs.push(`معادلة ${f.id}: القسم ${f.sec} غير موجود`)
  }
  return errs
}

// أيقونات الواجهة (DESIGN.md «الأيقونات»)، وأيقونات content/icons.json للأقسام والمهام
export const UI_ICONS = ['Warning', 'LinkSimple', 'NotePencil', 'Flask', 'ChatsCircle', 'ArrowCounterClockwise', 'Cards', 'Calculator'] as const
interface IconsFile {
  sections: Record<string, Record<string, string>>
  missions: Record<string, string>
}
export const loadIcons = () => JSON.parse(readFileSync(join(root, 'content', 'icons.json'), 'utf8')) as IconsFile

// كل اسم موجود في المكتبة، وكل مفتاح في sections له قسم في فصله
export function checkIcons(chapters: Chapter[], icons = loadIcons()): string[] {
  const errs: string[] = []
  for (const [ch, secs] of Object.entries(icons.sections))
    for (const num of Object.keys(secs)) {
      const c = chapters.find((x) => String(x.n) === ch)
      if (!c?.sections.some((s) => s.num === num)) errs.push(`icons.json: القسم ${num} غير موجود في الفصل ${ch}`)
    }
  for (const k of Object.keys(icons.missions))
    if (k !== 'closing' && !(Number(k) >= 1 && Number(k) <= CHAPTERS.length)) errs.push(`icons.json: مهمة غير معروفة «${k}»`)
  for (const name of iconNames(icons)) if (!existsSync(join(root, 'node_modules/@phosphor-icons/react/dist/csr', `${name}.mjs`))) errs.push(`icons.json: الأيقونة «${name}» غير موجودة في @phosphor-icons/react`)
  return errs
}

const iconNames = (icons: IconsFile) =>
  [...new Set([...Object.values(icons.sections).flatMap((s) => Object.values(s)), ...Object.values(icons.missions), ...UI_ICONS])].sort()

// وحدة مولَّدة تستورد الأيقونات المستعملة فقط (لا المكتبة كلها)
function iconsModule(icons: IconsFile) {
  const names = iconNames(icons)
  const sections = Object.fromEntries(Object.values(icons.sections).flatMap((s) => Object.entries(s)))
  return `// مولَّد من content/icons.json بـ scripts/build-content.ts، لا تعدّله
import { ${names.join(', ')} } from '@phosphor-icons/react'

export const ICONS = { ${names.join(', ')} }
export type IconName = keyof typeof ICONS
export const SECTION_ICONS: Record<string, IconName> = ${JSON.stringify(sections)}
export const MISSION_ICONS: Record<string, IconName> = ${JSON.stringify(icons.missions)}
`
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const chapters = loadChapters()
    const map = buildMap(chapters)
    const fe = checkFormulas(chapters)
    if (fe.length) throw new Error(fe.join('\n'))
    const room = loadRoom(chapters)
    const icons = loadIcons()
    const ie = checkIcons(chapters, icons)
    if (ie.length) throw new Error(ie.join('\n'))
    mkdirSync(join(root, 'src', 'data'), { recursive: true })
    writeFileSync(join(root, 'src', 'data', 'chapters.json'), JSON.stringify(chapters))
    writeFileSync(join(root, 'src', 'data', 'map.json'), JSON.stringify(map))
    writeFileSync(join(root, 'src', 'data', 'room.json'), JSON.stringify(room))
    const story = loadStory(chapters)
    writeFileSync(join(root, 'src', 'data', 'story.json'), JSON.stringify(story))
    writeFileSync(join(root, 'src', 'data', 'labs.json'), JSON.stringify(loadLabs(chapters)))
    writeFileSync(join(root, 'src', 'data', 'footer.json'), JSON.stringify(loadFooter()))
    writeFileSync(join(root, 'src', 'data', 'icons.ts'), iconsModule(icons))
    const secs = chapters.reduce((a, c) => a + c.sections.length, 0)
    console.log(`content: ${chapters.length} فصلًا · ${secs} قسمًا · جدول (1-1) ${map.areas.length} مجالات ← src/data/`)
    console.log(
      `room: ${room.items.length} سؤالًا + ${room.cases.length} قضايا · ${room.traps.length} فخًا · ${room.cards.length} بطاقة · ${FORMULAS.length} معادلة`,
    )
  } catch (e) {
    console.error((e as Error).message)
    process.exit(1)
  }
}
