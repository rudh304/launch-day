import { describe, expect, it } from 'vitest'
import { compute, FORMULAS, RULES, verdictOf } from '../src/room/formulas'

const f = (id: string) => FORMULAS.find((x) => x.id === id)!
const calc = (id: string, v: Record<string, number>, form = 0) => compute(f(id).forms[form], v)

// «احسبي» يعطي نتائج الأمثلة المحلولة في content/ بالأرقام نفسها
describe('المعادلات تعطي نتائج أمثلة السلايدات', () => {
  it('PERT بمثال ص74: (200 + 4×150 + 100) / 6 = 150', () => {
    expect(calc('pert', f('pert').defaults!)).toBe(150)
  })

  it('قنوات الاتصال بمثال ص117: 8 ← 28', () => {
    expect(calc('channels', f('channels').defaults!)).toBe(28)
  })

  it('EMV بمثال ص103: 600,000 − 400,000 = 200,000', () => {
    const d = f('emv').defaults!
    expect(f('emv').forms[0].steps!(d)).toEqual([
      ['تقدير التهديد', 600000],
      ['تقدير الفرصة', 400000],
    ])
    expect(calc('emv', d)).toBeCloseTo(200000, 6)
  })

  it('تدريب الجدار ص92 (الحل في ch7): SV −100 وCV −60، والمؤشران أقل من 1، والحكم «قصور وتخلف»', () => {
    const v = { EV: 500, PV: 600, AC: 560 }
    expect(calc('sv', v)).toBe(-100)
    expect(calc('cv', v)).toBe(-60)
    expect(calc('spi', v)).toBeCloseTo(0.83, 2)
    expect(calc('cpi', v)).toBeCloseTo(0.89, 2)
    expect(verdictOf('variance', -100)).toBe(RULES.bad)
    expect(verdictOf('index', 500 / 600)).toBe(RULES.bad)
  })

  it('قواعد ص92: الموجب وأكبر من 1 تقدم، والصفر والواحد موافق للخطة', () => {
    expect(verdictOf('variance', 20)).toBe(RULES.good)
    expect(verdictOf('index', 1.2)).toBe(RULES.good)
    expect(verdictOf('variance', 0)).toBe(RULES.even)
    expect(verdictOf('index', 1)).toBe(RULES.even)
  })

  it('صيغ EAC وETC وVAC وTCPI بنص المعادلة نفسه', () => {
    const v = { AC: 560, BAC: 800, EV: 500, CPI: 500 / 560, SPI: 500 / 600, ETC: 300, EAC: 896 }
    expect(calc('eac', v, 0)).toBe(560 + (800 - 500))
    expect(calc('eac', v, 1)).toBeCloseTo(800 / (500 / 560), 9)
    expect(calc('eac', v, 2)).toBeCloseTo(560 + (800 - 500) / ((500 / 560) * (500 / 600)), 9)
    expect(calc('eac', v, 3)).toBe(860)
    expect(calc('etc', v, 0)).toBe(896 - 560)
    expect(compute(f('etc').forms[1], v)).toBeNull() // ETC = Reestimate: لا تُحسب
    expect(calc('vac', v)).toBe(800 - 896)
    expect(calc('tcpi', v, 0)).toBeCloseTo(300 / 240, 9)
    expect(calc('tcpi', v, 1)).toBeCloseTo(300 / 336, 9)
  })

  it('Total Float بالقاعدتين، والانحراف المعياري (P−O)/6', () => {
    expect(calc('float', { LF: 16, EF: 12 }, 0)).toBe(4)
    expect(calc('float', { LS: 4, ES: 0 }, 1)).toBe(4)
    expect(calc('sd', { P: 200, O: 100 })).toBeCloseTo(100 / 6, 9)
  })

  it('مدخل ناقص أو قسمة على صفر: لا نتيجة', () => {
    expect(calc('sv', { EV: 1 })).toBeNull()
    expect(calc('spi', { EV: 1, PV: 0 })).toBeNull()
  })
})
