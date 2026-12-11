import { describe, expect, it } from 'vitest'
import { checkFormulas, loadChapters, loadQuestions, loadRoom } from '../scripts/build-content'
import { sectionForPage } from '../src/content/parse'
import { BOX_DAYS, dueIds, grade, matchChoices, matchRows, mcqOptions, orderItems, pick, record, shuffle, type Deck } from '../src/room/engine'
import { walk } from '../src/room/prepare'
import type { Match, Mcq, Order, Tf } from '../src/room/types'

const chapters = loadChapters()
const room = loadRoom(chapters)
const mcqs = room.items.filter((q): q is Mcq => q.type === 'mcq')
const orders = room.items.filter((q): q is Order => q.type === 'order')
const matches = room.items.filter((q): q is Match => q.type === 'match')
const tfs = room.items.filter((q): q is Tf => q.type === 'tf')
const parts = room.cases.flatMap((c) => c.parts)

// مولد عشوائي ثابت البذرة لنتائج قابلة للتكرار
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

describe('الأسئلة كلها من content/questions.json', () => {
  it('الأنواع الخمسة موجودة، وكل عنصر في الملف وصل', () => {
    const raw = loadQuestions() as { type: string }[]
    expect(new Set(raw.map((q) => q.type))).toEqual(new Set(['mcq', 'tf', 'order', 'match', 'case']))
    expect(room.items.length + room.cases.length).toBe(raw.length)
    expect([mcqs, tfs, orders, matches, room.cases].every((l) => l.length > 0)).toBe(true)
  })
})

describe('الخلط', () => {
  it('shuffle يحافظ على العناصر نفسها', () => {
    const a = [1, 2, 3, 4, 5, 6]
    expect(shuffle(a, seeded(1)).sort()).toEqual(a)
  })

  it('خيارات mcq (ومنها أجزاء القضايا) مخلوطة: كلها موجودة، ولا تُعرض بترتيب الملف، والصحيح لا يبقى أولًا', () => {
    const rng = seeded(7)
    let firstIsCorrect = 0
    for (const q of [...mcqs, ...parts]) {
      const shown = mcqOptions(q, rng)
      expect([...shown].sort()).toEqual([...q.options].sort())
      expect(shown).not.toEqual(q.options)
      if (shown[0] === q.options[0]) firstIsCorrect++
    }
    expect(firstIsCorrect / (mcqs.length + parts.length)).toBeLessThan(0.5)
  })

  it('عناصر order مخلوطة ولا تُعرض بالترتيب الصحيح', () => {
    const rng = seeded(3)
    for (const q of orders) {
      const shown = orderItems(q, rng)
      expect([...shown].sort()).toEqual([...q.items].sort())
      expect(shown).not.toEqual(q.items)
    }
  })

  it('اختيارات match بلا تكرار وتغطي كل الأطراف اليمنى', () => {
    for (const q of matches) {
      const ch = matchChoices(q, seeded(5))
      expect(new Set(ch).size).toBe(ch.length)
      expect(new Set(ch)).toEqual(new Set(q.pairs.map((p) => p[1])))
    }
  })

  it('الاختبار المخلوط يأخذ من فصول مختلفة', () => {
    const mixed = pick(room.items, 20, seeded(11))
    expect(mixed).toHaveLength(20)
    expect(new Set(mixed.map((q) => q.ch)).size).toBeGreaterThan(3)
  })
})

describe('تصحيح الأنواع الخمسة', () => {
  it('mcq: الخيار الأول في الملف صحيح وغيره خطأ', () => {
    for (const q of mcqs) {
      expect(grade(q, { type: 'mcq', choice: q.options[0] })).toBe(true)
      for (const o of q.options.slice(1)) expect(grade(q, { type: 'mcq', choice: o })).toBe(false)
    }
  })

  it('tf: answer صحيح وعكسه خطأ', () => {
    for (const q of tfs) {
      expect(grade(q, { type: 'tf', value: q.answer })).toBe(true)
      expect(grade(q, { type: 'tf', value: !q.answer })).toBe(false)
    }
  })

  it('order: الترتيب المخزن صحيح، وأي تبديل خطأ، والناقص خطأ', () => {
    for (const q of orders) {
      expect(grade(q, { type: 'order', seq: q.items })).toBe(true)
      const swapped = [q.items[1], q.items[0], ...q.items.slice(2)]
      expect(grade(q, { type: 'order', seq: swapped })).toBe(false)
      expect(grade(q, { type: 'order', seq: q.items.slice(0, -1) })).toBe(false)
    }
  })

  it('match: كل الصفوف بأطرافها صحيحة، وصف واحد خاطئ يُخطئ السؤال', () => {
    for (const q of matches) {
      const right = q.pairs.map((p) => p[1])
      expect(grade(q, { type: 'match', picks: right })).toBe(true)
      const other = right.find((r) => r !== right[0])!
      const bad = [other, ...right.slice(1)]
      expect(matchRows(q, bad)[0]).toBe(false)
      expect(grade(q, { type: 'match', picks: bad })).toBe(false)
      expect(grade(q, { type: 'match', picks: right.map(() => null) })).toBe(false)
    }
  })

  it('match: التطابق نصي، فالطرف المكرر يصلح لكل صفوفه', () => {
    const dup = matches.filter((q) => new Set(q.pairs.map((p) => p[1])).size < q.pairs.length)
    expect(dup.length).toBeGreaterThan(0)
    for (const q of dup) {
      // صفان لهما الطرف نفسه: تبديلهما لا يغير شيئًا
      const picks = q.pairs.map((p) => p[1])
      const i = picks.findIndex((r, k) => picks.indexOf(r) !== k)
      const j = picks.indexOf(picks[i])
      ;[picks[i], picks[j]] = [picks[j], picks[i]]
      expect(grade(q, { type: 'match', picks })).toBe(true)
    }
  })

  it('case: كل جزء mcq يُصحح بخياره الأول', () => {
    expect(room.cases.length).toBeGreaterThan(0)
    for (const c of room.cases)
      for (const p of c.parts) {
        expect(p.caseId).toBe(c.id)
        expect(grade(p, { type: 'mcq', choice: p.options[0] })).toBe(true)
        expect(grade(p, { type: 'mcq', choice: p.options[1] })).toBe(false)
      }
  })

  it('نوع إجابة لا يطابق السؤال يرمي خطأ', () => {
    expect(() => grade(tfs[0], { type: 'mcq', choice: 'x' })).toThrow()
  })
})

describe('سجل القضايا (Leitner)', () => {
  const T = 1000

  it('الخطأ يُدخل السؤال الصندوق 1 مستحقًا اليوم، والصحيح من البداية لا يدخل', () => {
    let deck: Deck = {}
    deck = record(deck, 'a', true, T)
    expect(deck.a).toBeUndefined()
    deck = record(deck, 'a', false, T)
    expect(deck.a).toEqual({ box: 1, due: T, streak: 0 })
    expect(dueIds(deck, T)).toEqual(['a'])
  })

  it('يتنقل بين الصناديق بعد 0/1/3 أيام، ويخرج بعد ثلاث صحيحة متتالية', () => {
    expect(BOX_DAYS).toEqual([0, 1, 3])
    let deck = record({}, 'a', false, T)
    deck = record(deck, 'a', true, T)
    expect(deck.a).toEqual({ box: 2, due: T + 1, streak: 1 })
    expect(dueIds(deck, T)).toEqual([])
    expect(dueIds(deck, T + 1)).toEqual(['a'])
    deck = record(deck, 'a', true, T + 1)
    expect(deck.a).toEqual({ box: 3, due: T + 4, streak: 2 })
    deck = record(deck, 'a', true, T + 4)
    expect(deck.a).toBeUndefined()
  })

  it('خطأ في الوسط يعيده للصندوق 1 ويصفر العدّ', () => {
    let deck = record({}, 'a', false, T)
    deck = record(deck, 'a', true, T)
    deck = record(deck, 'a', true, T + 1)
    deck = record(deck, 'a', false, T + 4)
    expect(deck.a).toEqual({ box: 1, due: T + 4, streak: 0 })
    deck = record(deck, 'a', true, T + 4)
    deck = record(deck, 'a', true, T + 5)
    expect(deck.a).toBeDefined()
    deck = record(deck, 'a', true, T + 8)
    expect(deck.a).toBeUndefined()
  })

  it('لا يغير السجل الأصلي (قيمة جديدة)', () => {
    const deck = record({}, 'a', false, T)
    const next = record(deck, 'b', false, T)
    expect(Object.keys(deck)).toEqual(['a'])
    expect(Object.keys(next).sort()).toEqual(['a', 'b'])
  })
})

describe('page كل سؤال يطابق قسمًا من فصله', () => {
  it('كل سؤال وكل جزء قضية', () => {
    for (const q of [...room.items, ...parts]) {
      const hit = sectionForPage(chapters, q.page, q.ch)
      expect(hit, `${q.id} ص${q.page}`).not.toBeNull()
      expect(q.sec.ch).toBe(q.ch)
      expect(q.sec.id).toBe(hit!.sec.id)
      const s = chapters.find((c) => c.n === q.ch)!.sections.find((x) => x.id === q.sec.id)!
      expect(q.page).toBeGreaterThanOrEqual(s.pages[0])
      expect(q.page).toBeLessThanOrEqual(s.pages[1])
    }
  })
})

describe('بطاقات OPA', () => {
  it('لكل بطاقة ITTO في المحتوى بطاقة بصفوفها الثلاثة كما هي', () => {
    let n = 0
    for (const c of chapters)
      for (const s of c.sections)
        walk(s.blocks, (b) => {
          if (b.t !== 'itto') return
          n++
          const card = room.cards.find((x) => x.kind === 'itto' && x.front === b.name && x.sec.id === s.id)
          expect(card, b.name).toBeDefined()
          expect(card!.back.map((x) => x.list)).toEqual([b.rows.in, b.rows.tt, b.rows.out])
        })
    expect(n).toBe(39)
  })

  it('كل خلية في جداول [مقارنة] (غير «—») تظهر في بطاقة من قسمها', () => {
    for (const c of chapters)
      for (const s of c.sections)
        walk(s.blocks, (b) => {
          if (b.t !== 'table' || b.variant !== 'compare') return
          const texts = new Set(
            room.cards.filter((x) => x.sec.id === s.id && x.sec.ch === c.n).flatMap((x) => [x.front, ...x.back.map((y) => y.text ?? '')]),
          )
          for (const row of b.rows)
            for (const cell of row) {
              if (cell === '—') continue
              // الصف الذي لا ظهر له (الدكتاتورية) لا يصير بطاقة
              if (row.slice(1).every((x) => x === '—')) continue
              expect(texts.has(cell), `${s.num}: ${cell}`).toBe(true)
            }
        })
  })
})

describe('المعادلات حرفية من content/', () => {
  it('كل نص معادلة واسمها ومدخلاتها موجود حرفيًا في فصله', () => {
    expect(checkFormulas(chapters)).toEqual([])
  })
})
