import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Inline } from '../../components/Inline'
import { byId, secHref, secLabel } from '../../room/data'
import { BOX_DAYS, dayNumber, dueIds, shuffle, STREAK_TO_LEAVE } from '../../room/engine'
import { QuizRunner } from '../../room/Quiz'
import { useRoom } from '../../room/store'
import type { Item } from '../../room/types'
import { RoomPage } from './RoomHub'

const dueLabel = (due: number, today: number) => {
  const d = due - today
  return d <= 0 ? 'مستحقة اليوم' : d === 1 ? 'بعد يوم' : `بعد ${d} أيام`
}

// سجل القضايا Issue Log (9.9): تكرار متباعد بصناديق Leitner
export function IssueLog() {
  const { deck } = useRoom()
  const today = dayNumber()
  const [round, setRound] = useState<Item[] | null>(null)
  const [n, setN] = useState(0)

  const [params] = useSearchParams()
  const ch = Number(params.get('ch')) || null // «قضايا الفصل» بعد الاعتماد الرسمي
  const inScope = (id: string) => byId.has(id) && (ch === null || byId.get(id)!.ch === ch)
  const ids = Object.keys(deck).filter(inScope)
  const due = dueIds(deck, today).filter(inScope)
  const start = () => {
    setRound(shuffle(due.flatMap((id) => byId.get(id) ?? [])))
    setN(n + 1)
  }

  return (
    <RoomPage
      title="سجل القضايا Issue Log"
      icon="ArrowCounterClockwise"
      lead={`كل سؤال تخطئين فيه يدخل الصندوق 1. الصناديق 1 و2 و3 تُستحق بعد ${BOX_DAYS.join(' و')} أيام، و${STREAK_TO_LEAVE} إجابات صحيحة متتالية تُغلق القضية.`}
    >
      {ch !== null && (
        <p className="chips">
          <span className="chip-link">قضايا الفصل {ch}</span>
          <Link to="/room/issues" className="btn-text">
            كل الفصول
          </Link>
        </p>
      )}
      {round ? (
        <QuizRunner
          key={n}
          items={round}
          doneExtra={
            <button type="button" className="btn-text" onClick={() => setRound(null)}>
              ارجعي للسجل
            </button>
          }
        />
      ) : ids.length === 0 ? (
        <p>{ch !== null ? `لا قضايا مفتوحة من الفصل ${ch}. ` : 'السجل فاضي الآن. '}أي سؤال تخطئين فيه في أي تدريب يدخل هنا تلقائيًا.</p>
      ) : (
        <>
          <dl className="boxes">
            {[1, 2, 3].map((b) => (
              <div key={b}>
                <dt>الصندوق {b}</dt>
                <dd>{ids.filter((id) => deck[id].box === b).length}</dd>
              </div>
            ))}
          </dl>
          <div className="actions">
            <button type="button" className="btn" disabled={!due.length} onClick={start}>
              {due.length ? `راجعي المستحق اليوم (${due.length})` : 'لا شيء مستحق اليوم'}
            </button>
          </div>
          <ul className="issue-list" role="list">
            {ids
              .sort((a, b) => deck[a].due - deck[b].due)
              .map((id) => {
                const q = byId.get(id)!
                const c = deck[id]
                return (
                  <li key={id}>
                    <p className="issue-q">
                      <Inline text={q.q} />
                    </p>
                    <p className="issue-meta">
                      الصندوق {c.box} · {dueLabel(c.due, today)} · صحيحة متتالية {c.streak} من {STREAK_TO_LEAVE} ·{' '}
                      <Link to={secHref(q.sec)}>
                        <Inline text={secLabel(q.sec)} />
                      </Link>
                    </p>
                  </li>
                )
              })}
          </ul>
        </>
      )}
    </RoomPage>
  )
}
