import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadChapters, loadLabs, readStory, root } from '../scripts/build-content'
import { buildMap } from '../src/content/map'
import { channels, criticalPath, emvReserve, evm, mapCorrect, mapCounts, orderMarks, pathDays, triangleLines, triangleVerdict } from '../src/labs/logic'
import { compute, FORMULAS } from '../src/room/formulas'
import { LABS } from '../src/labs/registry'

const chapters = loadChapters()
const L = loadLabs(chapters)
const story = readStory()

describe('النتائج الحسابية من السلايدات بالضبط', () => {
  it('شبكة البئر (ص77–78): المسارات 12 و16 و10، والحرج B–C–D بـ16 يومًا', () => {
    const { activities, paths } = L.critical
    expect(paths.map((p) => pathDays(p, activities))).toEqual([12, 16, 10])
    const cp = criticalPath(paths, activities)
    expect(cp.max).toBe(16)
    expect(paths[cp.index]).toEqual(['Start', 'B', 'C', 'D', 'Finish'])
  })

  it('PERT بمثال ص74 = 150', () => {
    const pert = FORMULAS.find((f) => f.id === 'pert')!
    expect(compute(pert.forms[0], pert.defaults!)).toBe(150)
  })

  it('القنوات: 8 ← 28 (ص117)، والمنزلق من 2 إلى 15', () => {
    expect(channels(8)).toBe(28)
    expect(channels(2)).toBe(1)
    expect(channels(15)).toBe(105)
  })

  it('EMV بمثال ص103 = 200,000', () => {
    expect(emvReserve(1000000, 0.6, 0.4)).toBeCloseTo(200000, 6)
    const f = FORMULAS.find((x) => x.id === 'emv')!
    expect(compute(f.forms[0], f.defaults!)).toBeCloseTo(200000, 6)
  })

  it('تدريب الجدار (ص92) بالحل المقترح في ch7: SV −100 متأخر، CV −60 متجاوز', () => {
    const r = evm(600, 500, 560)
    expect(r.sv).toBe(-100)
    expect(r.cv).toBe(-60)
    expect(r.spi).toBeCloseTo(0.83, 2)
    expect(r.cpi).toBeCloseTo(0.89, 2)
    expect(r.schedule).toBe('متأخر')
    expect(r.cost).toBe('متجاوز')
    expect(evm(100, 120, 90)).toMatchObject({ schedule: 'متقدم', cost: 'موفر' })
    expect(evm(100, 100, 100)).toMatchObject({ schedule: 'موافق للخطة', cost: 'موافق للخطة' })
  })

  it('الحل المقترح يُعرض كما في ch7 بسطر «ليس من السلايدات»', () => {
    expect(L.evm.solution.intro).toContain('الحل غير مكتوب في السلايدات')
    expect(L.evm.solution.lines.join(' ')).toContain('SV = 500 − 600')
    expect(L.evm.days).toHaveLength(3)
  })
})

describe('مثلث القيود (ص40)', () => {
  it('قيد واحد أو اثنان: فشل، والثلاثة: فشل مجمل أو مطلق', () => {
    expect(triangleVerdict([])).toBeNull()
    expect(triangleVerdict(['late'])).toBe('فشل')
    expect(triangleVerdict(['late', 'over'])).toBe('فشل')
    expect(triangleVerdict(['late', 'over', 'unhappy'])).toBe('فشل مجمل أو مطلق')
    expect(triangleLines(['over'])).toEqual([1])
    expect(triangleLines(['late', 'over', 'unhappy'])).toEqual([3])
    expect(L.triangle.lines[3]).toContain('فشل مجمل أو مطلق')
  })
})

describe('بيانات المعامل من المحتوى وSTORY.md', () => {
  it('منزلق الهياكل يملأ صفوف جدول ص26 الخمسة بخمس درجات', () => {
    expect(L.structures.rows).toHaveLength(5)
    expect(L.structures.head).toHaveLength(6)
  })

  it('فرز OPA/EEF والـWBS من STORY.md بنصهما', () => {
    expect(L.opaEef.items).toHaveLength(6)
    expect(L.opaEef.items.filter((x) => x.kind === 'OPA')).toHaveLength(3)
    for (const x of L.opaEef.items) expect(story).toContain(`«${x.text}» ← ${x.kind}`)
    expect(L.wbs.root).toBe('تطبيق الحجز')
    expect(L.wbs.branches.map((b) => b.name)).toEqual(['الحسابات', 'البحث', 'الحجز', 'الدفع', 'إدارة المشروع'])
    for (const b of L.wbs.branches) expect(story).toContain(`${b.name} (${b.packages.join('، ')})`)
  })

  it('مسار طلب التغيير: الخطوات السبع بترتيبها، ودورة البيانات Data ← Information ← Report', () => {
    expect(L.change.steps).toHaveLength(7)
    expect(L.change.steps[0]).toContain('فهم طلب التغيير')
    expect(L.change.flow).toEqual(['Work Performance Data', 'Work Performance Information', 'Work Performance Report'])
    expect(orderMarks(L.change.steps, L.change.steps).every(Boolean)).toBe(true)
    expect(orderMarks(L.change.steps, [...L.change.steps].reverse()).every(Boolean)).toBe(false)
  })

  it('املئي الخريطة: 47 عملية، والعداد 2 · 24 · 8 · 11 · 2', () => {
    const map = buildMap(chapters)
    const procs = map.areas.flatMap((a) => a.cells.flatMap((cell, col) => cell.map((p) => ({ key: `${p.code} ${p.name}`, col }))))
    expect(procs).toHaveLength(47)
    expect(new Set(procs.map((p) => p.key)).size).toBe(47) // 13.3 مكرر الرقم، والمفتاح بالاسم
    const full = mapCounts(procs, procs.map((p) => p.key))
    expect(full.map((c) => c.total)).toEqual([2, 24, 8, 11, 2])
    expect(full.every((c) => c.done === c.total)).toBe(true)
    const charter = procs.find((p) => p.key === '4.1 Develop Project Charter')!
    expect(mapCorrect(charter, 0)).toBe(true)
    expect(mapCorrect(charter, 1)).toBe(false)
  })

  it('مكونات الميزانية خمس من الأسفل للأعلى، وRACI جدول ص130 بأسمائه، والاستراتيجيات 4 + 4', () => {
    expect(L.budget.steps).toHaveLength(5)
    expect(L.budget.steps[0]).toContain('Activity Cost Estimates')
    expect(L.budget.steps[4]).toContain('Project Budget')
    expect(L.raci.head.slice(1)).toEqual(['Ann', 'Ben', 'Carlos', 'Dina', 'Ed'])
    expect(L.raci.rows.every((r) => r.slice(1).every((c) => ['R', 'A', 'C', 'I'].includes(c)))).toBe(true)
    expect(L.risk.threats).toHaveLength(4)
    expect(L.risk.opps).toHaveLength(4)
  })
})

describe('كل معامل جدول DESIGN.md موجود، وكل واحد ينتهي برابط قسمه', () => {
  it('أسماء الجدول وفصوله', () => {
    const design = readFileSync(join(root, 'DESIGN.md'), 'utf8')
    const rows = [...design.matchAll(/^\| \*\*(.+?)\*\* \| (\d+) \|/gm)].map((m) => ({ title: m[1], ch: Number(m[2]) }))
    expect(rows).toHaveLength(11)
    expect(LABS.map((l) => ({ title: l.title, ch: l.ch }))).toEqual(rows)
  })

  it('روابط «هذا اسمه في المنهج» على أقسام موجودة', () => {
    const all = [L.triangle, L.structures, L.opaEef, L.change, L.wbs, L.critical, L.evm, L.budget, L.raci, L.channels, L.risk].flatMap((x) => x.terms)
    for (const t of all) expect(chapters.find((c) => c.n === t.ch)!.sections.some((s) => s.id === t.id && s.num === t.num)).toBe(true)
  })
})
