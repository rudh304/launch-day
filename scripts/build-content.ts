// يحوّل content/ إلى بيانات في src/data/ قبل التشغيل والبناء
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseChapter, resolveLinks } from '../src/content/parse'
import { buildMap } from '../src/content/map'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..')
export const CHAPTERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

export const readChapter = (n: number) => readFileSync(join(root, 'content', `ch${n}.md`), 'utf8')

export function loadChapters() {
  const chapters = CHAPTERS.map((n) => parseChapter(n, readChapter(n)))
  resolveLinks(chapters)
  return chapters
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const chapters = loadChapters()
    const map = buildMap(chapters)
    mkdirSync(join(root, 'src', 'data'), { recursive: true })
    writeFileSync(join(root, 'src', 'data', 'chapters.json'), JSON.stringify(chapters))
    writeFileSync(join(root, 'src', 'data', 'map.json'), JSON.stringify(map))
    const secs = chapters.reduce((a, c) => a + c.sections.length, 0)
    console.log(`content: ${chapters.length} فصلًا · ${secs} قسمًا · جدول (1-1) ${map.areas.length} مجالات ← src/data/`)
  } catch (e) {
    console.error((e as Error).message)
    process.exit(1)
  }
}
