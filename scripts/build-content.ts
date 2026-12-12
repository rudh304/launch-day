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

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const chapters = loadChapters()
    const map = buildMap(chapters)
    const fe = checkFormulas(chapters)
    if (fe.length) throw new Error(fe.join('\n'))
    const room = loadRoom(chapters)
    mkdirSync(join(root, 'src', 'data'), { recursive: true })
    writeFileSync(join(root, 'src', 'data', 'chapters.json'), JSON.stringify(chapters))
    writeFileSync(join(root, 'src', 'data', 'map.json'), JSON.stringify(map))
    writeFileSync(join(root, 'src', 'data', 'room.json'), JSON.stringify(room))
    const story = loadStory(chapters)
    writeFileSync(join(root, 'src', 'data', 'story.json'), JSON.stringify(story))
    writeFileSync(join(root, 'src', 'data', 'labs.json'), JSON.stringify(loadLabs(chapters)))
    writeFileSync(join(root, 'src', 'data', 'footer.json'), JSON.stringify(loadFooter()))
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
