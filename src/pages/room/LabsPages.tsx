import { Link, useParams } from 'react-router-dom'
import { getChapter } from '../../content/data'
import { LABS, LabFrame, labById } from '../../labs/registry'
import { RoomPage } from './RoomHub'

// المعامل في غرفة الاجتماعات (وكل واحد داخل مهمته أيضًا)
export function LabsList() {
  return (
    <RoomPage title="المعامل" icon="Flask" lead="تفاعل يُفهِم: مهمة، ثم تصحيح فوري، ثم اسمه في المنهج.">
      <ul className="corners" role="list">
        {LABS.map((l) => (
          <li key={l.id}>
            <Link to={`/room/labs/${l.id}`} className="corner">
              <span className="corner-name">{l.title}</span>
              <span className="corner-line">
                الفصل {l.ch}: {getChapter(l.ch)!.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </RoomPage>
  )
}

export function LabPage() {
  const { id } = useParams()
  const lab = labById(id ?? '')
  if (!lab)
    return (
      <RoomPage title="معمل غير موجود">
        <Link to="/room/labs">كل المعامل</Link>
      </RoomPage>
    )
  return (
    <RoomPage title={`معمل · ${lab.title}`} icon="Flask" lead={`الفصل ${lab.ch}: ${getChapter(lab.ch)!.title}`}>
      <LabFrame lab={lab} heading="h1" />
      <p>
        <Link to={`/mission/${lab.ch}/lab`} className="btn-text">
          المعمل داخل المهمة {lab.ch}
        </Link>
      </p>
    </RoomPage>
  )
}
