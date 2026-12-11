import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Inline } from '../../components/Inline'
import { CHAPTER_NS } from '../../content/data'
import { cards, secHref, secLabel } from '../../room/data'
import { shuffle } from '../../room/engine'
import type { ReviewCard } from '../../room/types'
import { RoomPage } from './RoomHub'

type Kind = 'all' | 'compare' | 'itto'

function Back({ card }: { card: ReviewCard }) {
  return (
    <div className="flash-back">
      {card.back.map((b, i) => (
        <div key={i} className={b.row ? 'itto-row' : undefined}>
          {b.label && (
            <p className="fb-label">
              <Inline text={b.label} />
            </p>
          )}
          {b.text && (
            <p>
              <Inline text={b.text} />
            </p>
          )}
          {b.list && (
            <ol className="itto-els" dir="ltr" lang="en">
              {b.list.map((x, j) => (
                <li key={j}>{x}</li>
              ))}
            </ol>
          )}
        </div>
      ))}
      <p className="sec-link">
        <Link to={secHref(card.sec)}>
          ← <Inline text={secLabel(card.sec)} /> <span className="page-chip">({card.sec.pageLabel})</span>
        </Link>
      </p>
    </div>
  )
}

// موجودات العمليات التنظيمية OPA: بطاقات نص تُقلب، بلا صندوق
export function Opa() {
  const [ch, setCh] = useState<number | null>(null)
  const [kind, setKind] = useState<Kind>('all')
  const [order, setOrder] = useState(() => cards.map((_, i) => i))
  const [pos, setPos] = useState(0)
  const [flipped, setFlipped] = useState(false)

  const deck = useMemo(
    () => order.map((i) => cards[i]).filter((c) => (ch === null || c.sec.ch === ch) && (kind === 'all' || c.kind === kind)),
    [order, ch, kind],
  )
  const card = deck[Math.min(pos, deck.length - 1)]
  const reset = () => {
    setPos(0)
    setFlipped(false)
  }
  const go = (p: number) => {
    setPos((p + deck.length) % deck.length)
    setFlipped(false)
  }

  return (
    <RoomPage title="موجودات العمليات التنظيمية OPA" lead="بطاقات من جداول المقارنة وبطاقات ITTO في ملف المشروع، بنصها.">
      <div className="chips" role="group" aria-label="نوع البطاقة">
        {(
          [
            ['all', 'الكل'],
            ['compare', 'المقارنات'],
            ['itto', 'ITTO'],
          ] as [Kind, string][]
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            className="chip"
            aria-pressed={kind === k}
            onClick={() => {
              setKind(k)
              reset()
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="chips" role="group" aria-label="الفصل">
        {[null, ...CHAPTER_NS].map((c) => (
          <button
            key={String(c)}
            type="button"
            className="chip"
            aria-pressed={ch === c}
            onClick={() => {
              setCh(c)
              reset()
            }}
          >
            {c === null ? 'كل الفصول' : c}
          </button>
        ))}
      </div>

      {card ? (
        <div className={`flash${card.sec.group ? ` g-${card.sec.group}` : ''}`} aria-live="polite">
          <p className="flash-count">
            {pos + 1} / {deck.length} · الفصل {card.sec.ch} · {card.kind === 'itto' ? 'ITTO' : 'مقارنة'}
          </p>
          <p className="flash-front">
            {card.frontEn ? (
              <bdi dir="ltr" lang="en">
                {card.front}
              </bdi>
            ) : (
              <Inline text={card.front} />
            )}
          </p>
          {flipped ? (
            <Back card={card} />
          ) : (
            <p className="muted flash-hint">{card.kind === 'itto' ? 'تذكّري المدخلات والأدوات والمخرجات، ثم اقلبي.' : 'تذكّري، ثم اقلبي.'}</p>
          )}
          <div className="actions">
            <button type="button" className="btn" onClick={() => setFlipped(!flipped)}>
              {flipped ? 'الوجه' : 'اقلبي'}
            </button>
            <button type="button" className="chip" onClick={() => go(pos - 1)}>
              → السابقة
            </button>
            <button type="button" className="chip" onClick={() => go(pos + 1)}>
              التالية ←
            </button>
            <button
              type="button"
              className="btn-text"
              onClick={() => {
                setOrder(shuffle(order))
                reset()
              }}
            >
              اخلطي
            </button>
          </div>
        </div>
      ) : (
        <p className="muted">لا بطاقات بهذا الاختيار.</p>
      )}
    </RoomPage>
  )
}
