import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { chapters } from '../content/data'
import { story, daysLabel } from '../story/data'
import { MISSIONS, currentMission, daysLeft, isOpen } from '../story/gate'
import { MissionIcon } from './Icon'

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

// مخطط جانت: 11 مهمة على خط زمني حتى يوم الإطلاق. prev: حالة قبل الاعتماد لتتحرك منها الأشرطة و«أنتِ هنا»
export function Gantt({ passed, study, prev }: { passed: number[]; study: boolean; prev?: number[] }) {
  const [shown, setShown] = useState(prev ?? passed)
  useEffect(() => {
    if (!prev) return setShown(passed)
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(passed)))
    return () => cancelAnimationFrame(id)
  }, [passed, prev])

  const cur = currentMission(shown)
  // موضع «أنتِ هنا» على الخط الزمني: بداية أول مهمة غير معتمدة، أو آخره إن اكتملت كلها
  const x = ((cur ?? MISSIONS + 1) - 1) / MISSIONS

  return (
    <figure className="gantt" aria-label="مخطط جانت: مهام المشروع حتى يوم الإطلاق">
      <p className="countdown" aria-live="polite">
        {daysLabel(daysLeft(shown))}
      </p>
      <div className="gantt-body" style={{ ['--x' as string]: x }}>
        <ol className="gantt-rows">
          {story.missions.map((m) => {
            const done = shown.includes(m.n)
            const open = isOpen(m.n, passed, study)
            const ch = chapters.find((c) => c.n === m.ch)!
            const label = (
              <>
                <span className="gr-n">{m.n}</span>
                <MissionIcon n={m.n} />
                <span className="gr-names">
                  <span className="gr-title">{m.title}</span>
                  <span className="gr-key">{ch.title}</span>
                </span>
                {!open && (
                  <span className="gr-lock" aria-label="مقفلة">
                    <LockIcon />
                  </span>
                )}
              </>
            )
            return (
              <li key={m.n} className={`gantt-row${done ? ' done' : ''}${m.n === cur ? ' now' : ''}${open ? '' : ' locked'}`}>
                {open ? (
                  <Link to={`/mission/${m.n}`} className="gr-label" aria-label={`${m.heading}${done ? ' · معتمدة' : ''}`}>
                    {label}
                  </Link>
                ) : (
                  <span className="gr-label" aria-disabled="true">
                    {label}
                  </span>
                )}
                <span className="gr-track" aria-hidden="true">
                  <span className="gr-bar" style={{ insetInlineStart: `${((m.n - 1) / MISSIONS) * 100}%`, width: `${100 / MISSIONS}%` }}>
                    <span className="gr-fill" style={{ width: done ? '100%' : '0%' }} />
                  </span>
                </span>
              </li>
            )
          })}
        </ol>
        {/* في النصف الثاني من الخط يُقلب الوسم إلى جهته الأخرى حتى لا يخرج عن الشاشة */}
        <span className={`gantt-now${x > 0.5 ? ' flip' : ''}`} aria-hidden="true">
          <span className="gantt-now-label">أنتِ هنا</span>
        </span>
      </div>
      <p className="gantt-launch">
        {study || passed.length === MISSIONS ? (
          <Link to="/launch">
            <span className="diamond" aria-hidden="true" /> يوم الإطلاق · إغلاق المشروع
          </Link>
        ) : (
          <>
            <span className="diamond" aria-hidden="true" /> يوم الإطلاق · إغلاق المشروع
          </>
        )}
      </p>
    </figure>
  )
}
