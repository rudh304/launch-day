import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Inline } from '../../components/Inline'
import { findSection, sectionItems } from '../../room/data'
import { QuizRunner } from '../../room/Quiz'
import { RoomPage } from './RoomHub'

// «اختبريني»: أسئلة قسم واحد من ملف المشروع
export function SectionQuiz() {
  const { ch, sec } = useParams()
  const n = Number(ch)
  const s = findSection(n, sec ?? '')
  const [round, setRound] = useState(0)
  if (!s)
    return (
      <RoomPage title="قسم غير موجود">
        <Link to="/file">ملف المشروع</Link>
      </RoomPage>
    )
  const items = sectionItems(n, s)
  return (
    <RoomPage title={`اختبريني · ${s.num}`}>
      <p className={`sec-of${s.group ? ` g-${s.group}` : ''}`}>
        <Link to={`/ch/${n}#${s.id}`}>
          <Inline text={s.title} /> <span className="page-chip">({s.pageLabel})</span>
        </Link>
      </p>
      <QuizRunner
        key={round}
        items={items}
        onRestart={() => setRound(round + 1)}
        doneExtra={
          <Link to={`/ch/${n}#${s.id}`} className="btn-text">
            ارجعي للقسم
          </Link>
        }
      />
    </RoomPage>
  )
}
