// نص التذييل من قسم «التذييل» في DESIGN.md (وقت البناء)، فلا يُنسخ داخل المكونات

export interface Footer {
  verse: [string, string]
  poet: string
  dua: string
  name: string
  x: string
  linkedin: string
}

export function parseFooter(design: string): Footer {
  const start = design.indexOf('## التذييل')
  if (start < 0) throw new Error('DESIGN.md: قسم «التذييل» غير موجود')
  const body = design.slice(start, design.indexOf('\n## ', start + 5))
  const quotes = [...body.matchAll(/^>\s*(.+)$/gm)].map((m) => m[1].trim())
  const said = [...body.matchAll(/«([^»]+)»/g)].map((m) => m[1])
  const x = body.match(/X \((https:\/\/x\.com\/[^)\s]+)\)/)?.[1]
  const linkedin = body.match(/LinkedIn \((https:\/\/www\.linkedin\.com\/[^)\s]+)\)/)?.[1]
  const poet = quotes[2]?.replace(/^—\s*/, '')
  if (quotes.length !== 3 || said.length !== 2 || !x || !linkedin || !poet) throw new Error('DESIGN.md: قسم «التذييل» ناقص')
  return { verse: [quotes[0], quotes[1]], poet, dua: said[0], name: said[1], x, linkedin }
}
