import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { caseById, cases } from '../../room/data'
import { CaseStory, QuizRunner } from '../../room/Quiz'
import { useRoom } from '../../room/store'
import { RoomPage } from './RoomHub'

export function CasesList() {
  const { results } = useRoom()
  return (
    <RoomPage title="قضايا المشروع" lead="مواقف من مشروع التطبيق، وكل جزء منها سؤال من فصل.">
      <ul className="case-list" role="list">
        {cases.map((c) => {
          const done = c.parts.filter((p) => results[p.id]).length
          const ok = c.parts.filter((p) => results[p.id]?.ok).length
          return (
            <li key={c.id}>
              <Link to={`/room/cases/${c.id}`} className="corner">
                <span className="corner-name">{c.title}</span>
                <span className="corner-line">
                  {c.parts.length} أجزاء من الفصول {[...new Set(c.parts.map((p) => p.ch))].join('، ')}
                  {done > 0 && ` · آخر محاولة: ${ok} من ${c.parts.length}`}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </RoomPage>
  )
}

export function CasePlay() {
  const { id } = useParams()
  const c = caseById.get(id ?? '')
  const [n, setN] = useState(0)
  if (!c)
    return (
      <RoomPage title="قضية غير موجودة">
        <Link to="/room/cases">كل القضايا</Link>
      </RoomPage>
    )
  return (
    <RoomPage title={c.title}>
      <CaseStory caseId={c.id} withTitle={false} />
      <QuizRunner
        key={n}
        items={c.parts}
        showStory={false}
        onRestart={() => setN(n + 1)}
        doneExtra={
          <Link to="/room/cases" className="btn-text">
            كل القضايا
          </Link>
        }
      />
    </RoomPage>
  )
}
