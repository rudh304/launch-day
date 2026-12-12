import { Fragment, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Inline } from '../components/Inline'
import raw from '../data/labs.json'
import type { LabsData, Term } from './prepare'

export const labsData = raw as unknown as LabsData

export const Mark = ({ ok }: { ok: boolean }) => (
  <span className={`mark-icon ${ok ? 'is-ok' : 'is-bad'}`} aria-label={ok ? 'صحيح' : 'خطأ'}>
    {ok ? '✓' : '✗'}
  </span>
)

// «مثال المشروع»: ما ليس من السلايدات (من STORY.md)
export function ProjectTag() {
  return <p className="badge project-badge">مثال المشروع</p>
}

// سطر الختام في كل معمل: «هذا اسمه في المنهج: …» برابط القسم
export function LabFooter({ terms }: { terms: Term[] }) {
  return (
    <p className="lab-footer">
      <span className="lab-footer-label">هذا اسمه في المنهج:</span>{' '}
      {terms.map((t, i) => (
        <Fragment key={t.id}>
          {i > 0 && '، '}
          <Link to={`/ch/${t.ch}#${t.id}`}>
            {t.num} <Inline text={t.title} />
          </Link>
        </Fragment>
      ))}
    </p>
  )
}

// ---------- سحب أو نقر: اختاري عنصرًا ثم انقري خانته، أو اسحبيه إليها ----------
export function usePlace<T extends string | number>(onPlace: (item: string, target: T) => void) {
  const [picked, setPicked] = useState<string | null>(null)
  const item = (id: string) => ({
    draggable: true,
    'aria-pressed': picked === id,
    onClick: () => setPicked(picked === id ? null : id),
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.setData('text/plain', id)
      setPicked(id)
    },
  })
  const drop = (t: T) => {
    if (picked !== null) {
      onPlace(picked, t)
      setPicked(null)
    }
  }
  const target = (t: T) => ({
    onClick: () => drop(t),
    // الأهداف التي ليست <button> (السلال) تعمل بلوحة المفاتيح أيضًا
    onKeyDown: (e: KeyboardEvent) => {
      if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        drop(t)
      }
    },
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      const id = e.dataTransfer.getData('text/plain')
      if (id) onPlace(id, t)
      setPicked(null)
    },
  })
  return { picked, item, target }
}

// سطر تصحيح فوري
export function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p className={`lab-verdict ${ok ? 'is-ok' : 'is-bad'}`} role="status">
      <Mark ok={ok} /> <span>{children}</span>
    </p>
  )
}

// ترتيب بالنقر (بديل السحب): انقري العناصر بالترتيب، والنقر على المرتّب يرجعه
export function TapOrder({
  correct,
  shuffled,
  render = (x) => <Inline text={x} />,
  onDone,
  label = 'ترتيبكِ',
}: {
  correct: string[]
  shuffled: string[]
  render?: (x: string) => ReactNode
  onDone?: (ok: boolean) => void
  label?: string
}) {
  const [seq, setSeq] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const marks = checked ? correct.map((x, i) => seq[i] === x) : null
  const pool = shuffled.filter((x) => !seq.includes(x))
  return (
    <div className="order">
      <ol className="order-slots" aria-label={label}>
        {correct.map((_, i) => (
          <li key={i} className={marks ? (marks[i] ? 'is-ok' : 'is-bad') : ''}>
            <span className="slot-n">{i + 1}</span>
            {seq[i] ? (
              <button type="button" className="slot-item" disabled={checked} onClick={() => setSeq(seq.filter((x) => x !== seq[i]))}>
                {marks && <Mark ok={marks[i]} />}
                {render(seq[i])}
              </button>
            ) : (
              <span className="slot-empty" aria-hidden="true">
                —
              </span>
            )}
          </li>
        ))}
      </ol>
      {!checked && (
        <div className="pool" role="group" aria-label="العناصر">
          {pool.map((x) => (
            <button key={x} type="button" className="pick" onClick={() => setSeq([...seq, x])}>
              {render(x)}
            </button>
          ))}
        </div>
      )}
      <div className="actions">
        {!checked ? (
          <button
            type="button"
            className="btn"
            disabled={seq.length < correct.length}
            onClick={() => {
              setChecked(true)
              onDone?.(correct.every((x, i) => seq[i] === x))
            }}
          >
            تحققي
          </button>
        ) : (
          <button
            type="button"
            className="btn-text"
            onClick={() => {
              setSeq([])
              setChecked(false)
            }}
          >
            من جديد
          </button>
        )}
      </div>
      {marks && (marks.every(Boolean) ? <Verdict ok>الترتيب صحيح.</Verdict> : <Verdict ok={false}>العناصر بالأحمر في غير مكانها.</Verdict>)}
    </div>
  )
}
