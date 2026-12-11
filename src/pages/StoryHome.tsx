import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Gantt } from '../components/Gantt'
import { RichText } from '../components/Inline'
import { Topbar } from '../components/Topbar'
import { story, getMission } from '../story/data'
import { currentMission } from '../story/gate'
import { setStudy, startProject, useStory } from '../story/store'
import { GroupKey } from './Home'

// الرئيسية: مخطط جانت هو الخريطة. قبل البدء نص «البداية» من STORY.md بزريه
export function StoryHome() {
  const { started, study, passed } = useStory()
  const navigate = useNavigate()
  const cur = currentMission(passed)
  const [startLabel, studyLabel] = story.introButtons
  useEffect(() => {
    document.title = 'يوم الإطلاق · مراجعة تفاعلية لمقرر إدارة مشروع نظم المعلومات'
  }, [])

  const goStudy = () => {
    setStudy(true)
    navigate('/file')
  }

  return (
    <>
      <Topbar />
      <main className="page" id="main">
        <header className="index-head home-head">
          <h1>
            <span className="diamond" aria-hidden="true" /> يوم الإطلاق
          </h1>
          <p className="muted">مراجعة تفاعلية لمقرر إدارة مشروع نظم المعلومات</p>
        </header>

        {!started ? (
          <section className="opening" aria-label="البداية">
            <p className="badge project-badge">مثال المشروع</p>
            <p className="hand-note">{story.notes.start}</p>
            {story.intro.map((l, i) => (
              <p key={i} className="opening-line">
                <RichText text={l} />
              </p>
            ))}
            <div className="actions">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  startProject()
                  navigate('/mission/1')
                }}
              >
                {startLabel}
              </button>
              <button type="button" className="btn-text" onClick={goStudy}>
                {studyLabel}
              </button>
            </div>
          </section>
        ) : (
          <section className="resume" aria-label="المهمة الحالية">
            <p className="hand-label">{cur ? getMission(cur)!.heading : story.closing.heading}</p>
            <p className="hand-note">{cur ? story.notes.missions[cur - 1] : story.notes.closing}</p>
            <div className="actions">
              {!study && (
                <Link to={cur ? `/mission/${cur}` : '/launch'} className="btn">
                  كمّلي المشروع
                </Link>
              )}
              {study ? (
                <>
                  <span className="study-on">وضع المذاكرة: كل شيء مفتوح</span>
                  <button type="button" className="btn-text" onClick={() => setStudy(false)}>
                    ارجعي للقصة
                  </button>
                </>
              ) : (
                <button type="button" className="btn-text" onClick={goStudy}>
                  {studyLabel}
                </button>
              )}
            </div>
          </section>
        )}

        <Gantt passed={passed} study={study} />
        <GroupKey />
      </main>
    </>
  )
}
