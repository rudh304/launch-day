import { useState } from 'react'
import { Link } from 'react-router-dom'
import { TrapText } from '../../components/Blocks'
import { Inline } from '../../components/Inline'
import { chapters } from '../../content/data'
import { findSection, secHref, secLabel, sectionItems, traps } from '../../room/data'
import { QuizRunner } from '../../room/Quiz'
import type { Trap } from '../../room/types'
import { RoomPage } from './RoomHub'

// الفخاخ مجمعة حسب القسم
function groupBySection(list: Trap[]) {
  const groups: { key: string; traps: Trap[] }[] = []
  for (const t of list) {
    const key = `${t.sec.ch}:${t.sec.id}`
    const g = groups.find((x) => x.key === key)
    if (g) g.traps.push(t)
    else groups.push({ key, traps: [t] })
  }
  return groups
}

// تحت كل قسم أسئلة match وtf المرتبطة به
function SectionPractice({ ch, id }: { ch: number; id: string }) {
  const sec = findSection(ch, id)
  const practice = sec ? sectionItems(ch, sec).filter((q) => q.type === 'match' || q.type === 'tf') : []
  const [open, setOpen] = useState(false)
  const [n, setN] = useState(0)
  if (!practice.length) return null
  return (
    <div className="practice">
      <button type="button" className="chip" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'أغلقي التدريب' : `تدربي: ${practice.length} من صِلي وصح أو خطأ`}
      </button>
      {open && <QuizRunner key={n} items={practice} onRestart={() => setN(n + 1)} />}
    </div>
  )
}

export function TrapsList({ list = traps, practice = true }: { list?: Trap[]; practice?: boolean }) {
  return (
    <>
      {chapters.map((c) => {
        const groups = groupBySection(list.filter((t) => t.sec.ch === c.n))
        if (!groups.length) return null
        return (
          <section key={c.n} className="trap-chapter">
            <h2 className="group-h">
              الفصل {c.n}: {c.title}
            </h2>
            {groups.map((g) => {
              const s = g.traps[0].sec
              return (
                <div key={g.key} className={`trap-group${s.group ? ` g-${s.group}` : ''}`}>
                  <p className="trap-sec">
                    <Link to={secHref(s)}>
                      <Inline text={secLabel(s)} /> <span className="page-chip">({s.pageLabel})</span>
                    </Link>
                  </p>
                  {g.traps.map((t, i) => (
                    <TrapText key={i} text={t.text} />
                  ))}
                  {practice && <SectionPractice ch={s.ch} id={s.id} />}
                </div>
              )
            })}
          </section>
        )
      })}
    </>
  )
}

export function Traps() {
  return (
    <RoomPage title="لا تخلطين" lead="كل «لا تخلطين» من ملف المشروع، وتحت كل قسم أسئلة صِلي وصح أو خطأ المرتبطة به.">
      <TrapsList />
    </RoomPage>
  )
}
