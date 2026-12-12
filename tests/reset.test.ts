import { describe, expect, it } from 'vitest'
import { clearSiteStorage } from '../src/reset'
import { PREFIX } from '../src/storage'

// تخزين وهمي بواجهة Storage
function fakeStorage(init: Record<string, string>) {
  const m = new Map(Object.entries(init))
  return {
    get length() {
      return m.size
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    removeItem: (k: string) => void m.delete(k),
    keys: () => [...m.keys()].sort(),
  }
}

describe('تصفير التقدم', () => {
  it('يمسح مفاتيح الموقع فقط (launch-day:) من التخزينين، ولا يمس مفاتيح غيره', () => {
    expect(PREFIX).toBe('launch-day:')
    const local = fakeStorage({
      'launch-day:room': '{"deck":{},"results":{}}',
      'launch-day:other': '1',
      'bi-order:kitchen': '{"deck":{}}',
      'rasin-night:done:v1': '[1]',
      'launch-day': 'بلا نقطتين: ليس مفتاح الموقع',
      'other:launch-day:x': 'يحتوي الاسم لكنه لا يبدأ به',
      theme: 'dark',
    })
    const session = fakeStorage({ 'launch-day:temp': '1', 'session-other': '2' })
    clearSiteStorage([local, session])
    expect(local.keys()).toEqual(['bi-order:kitchen', 'launch-day', 'other:launch-day:x', 'rasin-night:done:v1', 'theme'])
    expect(session.keys()).toEqual(['session-other'])
  })

  it('لا ينهار إن كانت قراءة localStorage نفسها ترمي (متصفح يمنع التخزين)', () => {
    const boom = () => {
      throw new Error('SecurityError')
    }
    Object.defineProperty(globalThis, 'localStorage', { get: boom, configurable: true })
    Object.defineProperty(globalThis, 'sessionStorage', { get: boom, configurable: true })
    try {
      expect(() => clearSiteStorage()).not.toThrow()
    } finally {
      delete (globalThis as Record<string, unknown>).localStorage
      delete (globalThis as Record<string, unknown>).sessionStorage
    }
  })

  it('لا ينهار إن كان التخزين غير متاح', () => {
    const broken = {
      get length(): number {
        throw new Error('blocked')
      },
      key: () => null,
      removeItem: () => {},
    }
    expect(() => clearSiteStorage([broken, undefined])).not.toThrow()
  })
})
