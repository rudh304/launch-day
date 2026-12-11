// منطق المعامل الخالص (بلا واجهة)، مختبر في tests/labs.test.ts
import type { LabsData } from './prepare'

// ---------- مثلث القيود (ص40) ----------
export type Constraint = 'late' | 'over' | 'unhappy'
export const CONSTRAINTS: Constraint[] = ['late', 'over', 'unhappy']

// يعيد أرقام أسطر ص40 التي تنطبق: سطر لكل قيد مُخلّ به، وإن أُخلّ بالثلاثة فسطر «فشل مجمل أو مطلق» وحده
export function triangleLines(on: Constraint[]): number[] {
  if (on.length === 3) return [3]
  return CONSTRAINTS.map((c, i) => (on.includes(c) ? i : -1)).filter((i) => i >= 0)
}
export const triangleVerdict = (on: Constraint[]) => (on.length === 0 ? null : on.length === 3 ? 'فشل مجمل أو مطلق' : 'فشل')

// ---------- المسار الحرج (ص77–78) ----------
export function pathDays(path: string[], activities: LabsData['critical']['activities']): number {
  return path.reduce((sum, code) => {
    const a = activities.find((x) => x.code === code)
    if (!a) throw new Error(`نشاط غير موجود ${code}`)
    return sum + (a.days ?? 0)
  }, 0)
}
export function criticalPath(paths: string[][], activities: LabsData['critical']['activities']) {
  const days = paths.map((p) => pathDays(p, activities))
  const max = Math.max(...days)
  return { days, index: days.indexOf(max), max }
}

// ---------- لوحة القيمة المكتسبة (ص90–92) ----------
export function evm(pv: number, ev: number, ac: number) {
  const sv = ev - pv
  const cv = ev - ac
  return {
    sv,
    cv,
    spi: pv ? ev / pv : NaN,
    cpi: ac ? ev / ac : NaN,
    // الحكم بقواعد ص92: سالب متأخر/متجاوز، موجب متقدم/موفر، صفر موافق للخطة
    schedule: sv < 0 ? 'متأخر' : sv > 0 ? 'متقدم' : 'موافق للخطة',
    cost: cv < 0 ? 'متجاوز' : cv > 0 ? 'موفر' : 'موافق للخطة',
  }
}

// ---------- حاسبة القنوات (ص116–117) ----------
export const channels = (n: number) => (n * (n - 1)) / 2

// ---------- EMV (ص103): المبلغ × احتمال التهديد − المبلغ × احتمال الفرصة ----------
export const emvReserve = (amount: number, pThreat: number, pOpp: number) => amount * pThreat - amount * pOpp

// ---------- الترتيب بالنقر: موضع بموضع ----------
export const orderMarks = (correct: string[], seq: string[]) => correct.map((x, i) => seq[i] === x)

// ---------- RACI: الحرف الصحيح للخلية ----------
export const raciAnswer = (rows: string[][], r: number, c: number) => rows[r][c]

// ---------- جدول (1-1): هل العملية في هذه المجموعة؟ ----------
export interface MapProc {
  key: string // «4.1 Develop Project Charter» (13.3 مكرر الرقم، فالمفتاح بالاسم)
  col: number
}
export const mapCorrect = (p: MapProc, col: number) => p.col === col
export const mapCounts = (procs: MapProc[], placed: string[], cols = 5) =>
  Array.from({ length: cols }, (_, c) => ({
    total: procs.filter((p) => p.col === c).length,
    done: procs.filter((p) => p.col === c && placed.includes(p.key)).length,
  }))
