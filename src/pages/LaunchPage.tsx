import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Gantt } from '../components/Gantt'
import { RichText } from '../components/Inline'
import { Topbar } from '../components/Topbar'
import { story } from '../story/data'
import { MISSIONS } from '../story/gate'
import { useStory } from '../story/store'
import { Blocked, ToolStrip } from './MissionPage'
import { MissionIcon } from '../components/Icon'

// الختام · يوم الإطلاق: نصوص STORY.md حرفيًا، و«الأداة» إغلاق المشروع أو المرحلة (4.9)
export function LaunchPage() {
  const { passed, study } = useStory()
  const c = story.closing
  useEffect(() => {
    document.title = 'يوم الإطلاق · إغلاق المشروع'
  }, [])

  if (!study && passed.length < MISSIONS)
    return (
      <Blocked title={c.heading}>
        <p>
          يُفتح بعد اعتماد المهام كلها ({passed.length} من {MISSIONS}).
        </p>
      </Blocked>
    )

  return (
    <>
      <Topbar />
      <main className="page launch" id="main">
        <header className="mission-head">
          <p className="launch-diamond" aria-hidden="true">
            <span className="diamond" />
          </p>
          <h1 className="ic-h">
            <MissionIcon n="closing" size={22} />
            <span>{c.heading}</span>
          </h1>
        </header>
        <p className="hand-note">{story.notes.closing}</p>
        <section aria-label="الختام">
          <p className="badge project-badge">مثال المشروع</p>
          {c.lines.map((l, i) => (
            <p key={i} className="segment-text">
              <RichText text={l} />
            </p>
          ))}
          <ToolStrip s={c} />
        </section>
        <Gantt passed={passed} study={study} />
        <div className="actions">
          <Link to="/room/issues" className="btn">
            {c.button}
          </Link>
        </div>
      </main>
    </>
  )
}
