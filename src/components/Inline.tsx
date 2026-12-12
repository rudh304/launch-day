import { Fragment, type ReactNode } from 'react'
import { stripPages } from '../content/pages'

// مقطع إنجليزي داخل سطر عربي يُعزل باتجاه يساري حتى لا تقفز علامة الاستفهام والنقاط لطرفه الآخر،
// وكذلك رموز WBS مثل «2-1» (المستوى ثم العنصر) لتُقرأ من اليسار كما في السلايد
const LATIN_RUN = /[A-Za-z$][A-Za-z0-9 .,'’&$%/\-:+=#()×]*[A-Za-z0-9%#)](?:\?)?|[A-Za-z]|\d+-\d+/g

// المصطلح الإنجليزي (ما فيه حرف لاتيني) بلون ثانوي، والرموز مثل «2-1» تُعزل فقط
function withLatin(text: string, key = 0): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(LATIN_RUN)) {
    const i = m.index!
    if (i > last) out.push(text.slice(last, i))
    out.push(
      <bdi key={`${key}-${i}`} dir="ltr" className={/[A-Za-z]/.test(m[0]) ? 'term' : undefined}>
        {m[0]}
      </bdi>,
    )
    last = i + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

// معادلة: «SV = EV – PV» و«TCPI = (BAC − EV) / (BAC − AC)» و«n×(n−1)/2» بخط أحادي
export const FORMULA_RUN = /[A-Z]{2,}\s*=\s*[A-Za-z0-9([][A-Za-z0-9 .+\-−–×÷/()[\]]*[A-Za-z0-9)\]](?![A-Za-z0-9.])(?!\s*[؀-ۿ])|n×\(n−1\)\/2/g

function withFormulas(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(FORMULA_RUN)) {
    const i = m.index!
    if (i > last) out.push(...withLatin(text.slice(last, i), i))
    out.push(
      <bdi key={`f${i}`} dir="ltr" className="eq">
        {m[0]}
      </bdi>,
    )
    last = i + m[0].length
  }
  if (last < text.length) out.push(...withLatin(text.slice(last), last + 1))
  return out
}

const isFormula = (s: string) => {
  const t = s.trim()
  return [...t.matchAll(FORMULA_RUN)].some((m) => m[0] === t)
}

// *مائل* داخل الجزء غير الغامق
function italic(text: string, run: (p: string) => ReactNode) {
  return text.split(/\*([^*]+)\*/).map((p, i) => (i % 2 ? <em key={i}>{run(p)}</em> : <Fragment key={i}>{run(p)}</Fragment>))
}

// ** للغامق، كما في ملفات المحتوى. الغامق الذي هو معادلة كاملة بلا قلم تحديد
function bold(text: string, run: (p: string) => ReactNode) {
  return text
    .split('**')
    .map((p, i) =>
      i % 2 ? (
        <strong key={i} className={isFormula(p) ? 'f' : undefined}>
          {run(p)}
        </strong>
      ) : (
        <Fragment key={i}>{italic(p, run)}</Fragment>
      ),
    )
}

// نص سطري بلا آيات (الآيات والأحاديث تمر عبر RichText). أرقام الصفحات لا تظهر
export function Inline({ text: raw }: { text: string }) {
  const text = stripPages(raw)
  if (isLatin(text)) return <bdi dir="ltr">{bold(text, (p) => (isFormula(p) ? withFormulas(p) : p))}</bdi>
  return <>{bold(text, withFormulas)}</>
}

// للتسميات (أزرار الأعمدة وdata-label): بلا غامق ولا أرقام صفحات
export const plain = (s: string) => stripPages(s).replace(/\*\*/g, '')

// سطر بلا حروف عربية = سطر إنجليزي يُعرض من اليسار
export const isLatin = (s: string) => !/[؀-ۿ]/.test(s) && /[A-Za-z]/.test(s)

// ---------- الآيات والأحاديث ----------
export interface Seg {
  kind: 'text' | 'inline' | 'block'
  text: string
  cite?: string
}

const QUOTE_RE = /﴿[^﴾]*﴾|«[^»]*»/g
const CITE_RE = /^\s*\([^()]*(?:\([^()]*\)[^()]*)*\)/

// آية ﴿…﴾ دائمًا، و«…» حديثٌ إن سبقه ﷺ ثم نقطتان قريبًا
const isSacred = (q: string, before: string) =>
  q.startsWith('﴿') || (/ﷺ/.test(before.slice(-50)) && /:\s*$/.test(before))

// الجملة الكاملة وحدها (بعد «:» وينتهي بعدها السطر أو الجملة) تُفصل في الوسط، وما كان جزءًا من جملة يبقى داخلها
export function splitSacred(text: string): Seg[] {
  const segs: Seg[] = []
  let last = 0
  for (const m of text.matchAll(QUOTE_RE)) {
    const i = m.index!
    if (i < last) continue
    const before = text.slice(0, i)
    if (!isSacred(m[0], before)) continue
    let end = i + m[0].length
    const cm = text.slice(end).match(CITE_RE)
    const cite = cm ? cm[0].trim() : undefined
    if (cm) end += cm[0].length
    const after = text.slice(end)
    const stop = after.match(/^\s*\.+(?=\s|$)|^\s*$/)
    const standalone = /:\s*$/.test(text.slice(last, i)) && !!stop
    if (i > last) segs.push({ kind: 'text', text: text.slice(last, i) })
    if (standalone) {
      segs.push({ kind: 'block', text: m[0], cite })
      end += stop![0].length
    } else {
      segs.push({ kind: 'inline', text: m[0] })
      if (cite) segs.push({ kind: 'text', text: ' ' + cite })
    }
    last = end
  }
  if (last < text.length) segs.push({ kind: 'text', text: text.slice(last) })
  return segs
}

// نص بند أو فقرة: الآيات والأحاديث بخط Amiri، والجملة الكاملة منها في سطر مستقل في الوسط
export function RichText({ text: raw }: { text: string }) {
  const text = stripPages(raw)
  const segs = splitSacred(text)
  if (segs.length === 1 && segs[0].kind === 'text') return <Inline text={text} />
  return (
    <>
      {segs.map((s, i) =>
        s.kind === 'text' ? (
          <Inline key={i} text={s.text} />
        ) : s.kind === 'inline' ? (
          <span key={i} className="sacred">
            {s.text}
          </span>
        ) : (
          <span key={i} className="sacred-block">
            <span className="sacred">{s.text}</span>
            {s.cite && <span className="sacred-cite">{s.cite}</span>}
          </span>
        ),
      )}
    </>
  )
}
