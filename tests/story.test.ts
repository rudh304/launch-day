import { describe, expect, it } from 'vitest'
import { loadChapters, loadRoom, loadStory, readStory } from '../scripts/build-content'
import { daysLabel } from '../src/story/data'
import { COUNTDOWN_START, GATE_PASS, GATE_SIZE, currentMission, daysLeft, gatePassed, isOpen, pickGate, pickRecall } from '../src/story/gate'

const chapters = loadChapters()
const story = loadStory(chapters)
const { items } = loadRoom(chapters)
const src = readStory()

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

describe('نصوص القصة حرفية من STORY.md', () => {
  it('11 مهمة بالترتيب، كل مهمة على فصلها', () => {
    expect(story.missions.map((m) => m.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(story.missions.every((m) => m.ch === m.n)).toBe(true)
  })

  it('كل نص (البداية والمقاطع والأدوات والختام) موجود في الملف كما هو', () => {
    const texts = [
      ...story.intro,
      ...story.introButtons,
      ...story.missions.flatMap((m) => [m.title, ...m.segments.flatMap((s) => [s.text, s.tool])]),
      story.closing.heading,
      ...story.closing.lines,
      story.closing.tool,
      story.closing.button,
      story.notes.start,
      ...story.notes.missions,
      story.notes.closing,
    ]
    for (const t of texts) expect(src.includes(t), t).toBe(true)
  })

  it('كل شريط «الأداة» يفتح قسمًا موجودًا برقمه المذكور', () => {
    const m1 = story.missions[0]
    expect(m1.segments.map((s) => s.refs.map((r) => r.num))).toEqual([['1.2', '1.7'], ['1.4'], ['1.3'], ['1.6']])
    for (const m of story.missions)
      for (const s of m.segments)
        for (const r of s.refs) {
          const sec = chapters.find((c) => c.n === r.ch)!.sections.find((x) => x.id === r.id)!
          expect(sec.num).toBe(r.num)
          expect(s.tool).toContain(`${r.num}`)
        }
  })
})

describe('الاعتماد الرسمي', () => {
  it('الفصل الأول: 5 أسئلة كلها من الفصل، بلا تكرار', () => {
    for (let k = 0; k < 20; k++) {
      const qs = pickGate(items, 1, [], seeded(k + 1))
      expect(qs).toHaveLength(GATE_SIZE)
      expect(new Set(qs.map((q) => q.id)).size).toBe(GATE_SIZE)
      expect(qs.every((q) => q.ch === 1)).toBe(true)
    }
  })

  it('من الفصل الثاني: 4 من الفصل وواحد من فصل سابق', () => {
    for (let ch = 2; ch <= 11; ch++) {
      const qs = pickGate(items, ch, [], seeded(ch))
      expect(qs).toHaveLength(GATE_SIZE)
      expect(qs.filter((q) => q.ch === ch)).toHaveLength(GATE_SIZE - 1)
      expect(qs.filter((q) => q.ch < ch)).toHaveLength(1)
    }
  })

  it('المحاولة الجديدة بأسئلة جديدة ما دامت تكفي', () => {
    const first = pickGate(items, 1, [], seeded(3))
    const second = pickGate(items, 1, first.map((q) => q.id), seeded(4))
    expect(second.some((q) => first.some((f) => f.id === q.id))).toBe(false)
  })

  it('4 من 5 تعتمد المهمة، و3 لا', () => {
    expect(GATE_PASS).toBe(4)
    expect(gatePassed(4)).toBe(true)
    expect(gatePassed(5)).toBe(true)
    expect(gatePassed(3)).toBe(false)
  })

  it('«قبل أن تقرئي»: سؤالان من الفصل بمستوى 1 أو 2', () => {
    const qs = pickRecall(items, 1, seeded(9))
    expect(qs).toHaveLength(2)
    expect(qs.every((q) => q.ch === 1 && (q.l === 1 || q.l === 2))).toBe(true)
  })
})

describe('العد التنازلي و«أنتِ هنا» والقفل', () => {
  it('من 44 إلى 0، وينقص مع كل مهمة معتمدة', () => {
    expect(daysLeft([])).toBe(COUNTDOWN_START)
    expect(daysLeft([1])).toBe(40)
    expect(daysLeft([1, 2, 3])).toBe(32)
    expect(daysLeft([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])).toBe(0)
  })

  it('ملاحظة بخط اليد للبداية ولكل مهمة وللختام', () => {
    expect(story.notes.start).toBeTruthy()
    expect(story.notes.missions).toHaveLength(11)
    expect(story.notes.missions.every(Boolean)).toBe(true)
    expect(story.notes.closing).toBeTruthy()
  })

  it('نص العد: «أيام» من 3 إلى 10، و0 يوم الإطلاق', () => {
    expect(daysLabel(44)).toBe('44 يومًا على فتح الحجز')
    expect(daysLabel(8)).toBe('8 أيام على فتح الحجز')
    expect(daysLabel(0)).toBe('0 · يوم الإطلاق')
  })

  it('«أنتِ هنا» عند أول مهمة غير معتمدة', () => {
    expect(currentMission([])).toBe(1)
    expect(currentMission([1])).toBe(2)
    expect(currentMission([1, 2, 4])).toBe(3)
    expect(currentMission([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])).toBeNull()
  })

  it('القفل على القصة فقط، و«أبغى أذاكر بس» يفتح كل شيء', () => {
    expect(isOpen(1, [], false)).toBe(true)
    expect(isOpen(2, [], false)).toBe(false)
    expect(isOpen(2, [1], false)).toBe(true)
    expect(isOpen(11, [], true)).toBe(true)
  })
})
