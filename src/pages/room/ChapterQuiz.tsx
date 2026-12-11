import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getChapter } from '../../content/data'
import { allAnswerable } from '../../room/data'
import { shuffle } from '../../room/engine'
import { QuizRunner } from '../../room/Quiz'
import { useRoom } from '../../room/store'
import { RoomPage } from './RoomHub'

// «قضايا الفصل»: كل أسئلة الفصل، وأخطاؤه المفتوحة في سجل القضايا أولًا
export function ChapterQuiz() {
  const { ch } = useParams()
  const n = Number(ch)
  const chapter = getChapter(n)
  const { deck } = useRoom()
  const [round, setRound] = useState(0)

  // يُحسب الترتيب عند بدء الجولة فقط، حتى لا يتغير أثناء الإجابة
  const items = useMemo(() => {
    const own = allAnswerable.filter((q) => q.ch === n)
    const open = own.filter((q) => deck[q.id]).sort((a, b) => deck[a.id].box - deck[b.id].box || deck[a.id].due - deck[b.id].due)
    return [...open, ...shuffle(own.filter((q) => !deck[q.id]))]
  }, [n, round]) // eslint-disable-line react-hooks/exhaustive-deps
  const openCount = items.filter((q) => deck[q.id]).length

  if (!chapter)
    return (
      <RoomPage title="فصل غير موجود">
        <Link to="/room">غرفة الاجتماعات</Link>
      </RoomPage>
    )
  return (
    <RoomPage
      title={`قضايا الفصل ${n}`}
      lead={`${chapter.title}: كل أسئلة الفصل (${items.length})${openCount ? `، وأول ${openCount} منها أخطاؤكِ المفتوحة في سجل القضايا` : ''}.`}
    >
      <QuizRunner
        key={round}
        items={items}
        onRestart={() => setRound(round + 1)}
        doneExtra={
          <Link to={`/room/issues?ch=${n}`} className="btn-text">
            سجل القضايا للفصل {n}
          </Link>
        }
      />
    </RoomPage>
  )
}
