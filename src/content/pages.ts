// أرقام صفحات السلايدات للربط الداخلي فقط (page وpages)، ولا تظهر للمستخدمة.
// ص ملاصقة لرقم وقبلها ما ليس حرفًا: «(ص44)»، «**ص100:**»، «ص12–13». أما «ناقص 28» فليست رقم صفحة.
const ONE = String.raw`ص\d+(?:\s*[–-]\s*\d+)?`
const P = String.raw`${ONE}(?:\s*و${ONE})*` // «ص98 وص101»
const NOT_LETTER = String.raw`(?<![\p{L}\p{M}])`

const RULES: [RegExp, string][] = [
  // **(ص53)** أو **ص100:** في أول السطر: تُحذف مع الغامق
  [new RegExp(String.raw`\*\*\(${P}\):?\*\*\s*`, 'gu'), ''],
  [new RegExp(String.raw`\*\*${NOT_LETTER}${P}:\*\*\s*`, 'gu'), ''],
  // (الفصل الخامس، ص15–16) ← (الفصل الخامس)
  [new RegExp(String.raw`،\s*${P}(?=\))`, 'gu'), ''],
  // (ص44) و(ص98 وص101)
  [new RegExp(String.raw`\s*\(${P}\)`, 'gu'), ''],
  // ص90 وسط الجملة، وصNN: في أولها
  [new RegExp(String.raw`(^|\s)${P}:\s*`, 'gu'), '$1'],
  [new RegExp(String.raw`\s*${NOT_LETTER}${P}`, 'gu'), ''],
]

export function stripPages(text: string): string {
  let s = text
  for (const [re, to] of RULES) s = s.replace(re, to)
  return s
}

// للفحص: هل بقي رقم صفحة في نص معروض
export const PAGE_REF = new RegExp(NOT_LETTER + ONE, 'u')
