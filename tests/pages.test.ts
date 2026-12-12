import { describe, expect, it } from 'vitest'
import { PAGE_REF, stripPages } from '../src/content/pages'

describe('أرقام الصفحات لا تظهر', () => {
  it('تحذف (صNN) والمدى والغامق وصNN: وما في آخر الأقواس', () => {
    expect(stripPages('- **تدريب (ص44):** خبر')).toBe('- **تدريب:** خبر')
    expect(stripPages('[رابط] أدوار PMO في الفصل الأول (ص42–43).')).toBe('[رابط] أدوار PMO في الفصل الأول.')
    expect(stripPages('- **(ص53)** ذكرت إحدى الدراسات')).toBe('- ذكرت إحدى الدراسات')
    expect(stripPages('- ⚠ **ص100:** إطار')).toBe('- ⚠ إطار')
    expect(stripPages('في جمع المتطلبات (الفصل الخامس، ص15–16).')).toBe('في جمع المتطلبات (الفصل الخامس).')
    expect(stripPages('ص98 وص101.')).toBe('.')
  })
  it('لا تمس الأرقام التي ليست صفحات', () => {
    expect(stripPages('ناقص 28 يومًا')).toBe('ناقص 28 يومًا')
    expect(stripPages('8 × 7 مقسومًا على 2 = 28 قناة')).toBe('8 × 7 مقسومًا على 2 = 28 قناة')
    expect(PAGE_REF.test('نص 5')).toBe(false)
    expect(PAGE_REF.test('(ص5)')).toBe(true)
  })
})
