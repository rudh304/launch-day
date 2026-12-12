import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Blocks, IttoHide } from '../components/Blocks'
import { ChapterView, SecHeading, hasItto } from '../components/ChapterView'
import { Gantt } from '../components/Gantt'
import { Inline, RichText } from '../components/Inline'
import { Topbar } from '../components/Topbar'
import { getChapter } from '../content/data'
import type { IttoRow } from '../content/types'
import { items, secHref, secLabel } from '../room/data'
import { QuizRunner } from '../room/Quiz'
import type { Item } from '../room/types'
import { getMission } from '../story/data'
import { GATE_PASS, GATE_SIZE, MISSIONS, gatePassed, isOpen, pickGate, pickRecall } from '../story/gate'
import { passMission, setStudy, useStory } from '../story/store'
import type { Mission, Segment, ToolRef } from '../story/types'
import { IttoBar } from './ChapterPage'
import { LabFrame, labsFor } from '../labs/registry'
import { MissionIcon } from '../components/Icon'

// ترتيب المهمة في DESIGN.md: المعمل بين ملف المشروع والاعتماد الرسمي، إن وُجد للفصل
const ALL_STEPS = [
  { key: 'before', label: 'قبل أن تقرئي' },
  { key: 'story', label: 'الموقف' },
  { key: 'file', label: 'ملف المشروع' },
  { key: 'lab', label: 'المعمل' },
  { key: 'gate', label: 'الاعتماد الرسمي' },
] as const
type Step = (typeof ALL_STEPS)[number]['key']
const stepsFor = (ch: number) => ALL_STEPS.filter((s) => s.key !== 'lab' || labsFor(ch).length > 0)

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function MissionPage() {
  const { n: nParam, step: stepParam } = useParams()
  const n = Number(nParam)
  const m = getMission(n)
  const { passed, study } = useStory()
  const STEPS = stepsFor(m?.ch ?? 0)
  const step: Step = STEPS.some((s) => s.key === stepParam) ? (stepParam as Step) : 'before'
  const [hide, setHide] = useState<IttoRow | null>(null)

  useEffect(() => {
    if (m) document.title = `${m.heading} · يوم الإطلاق`
  }, [m])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step, n])

  if (!m) return <Blocked title="لا توجد مهمة بهذا الرقم" />
  if (!isOpen(n, passed, study))
    return (
      <Blocked title={m.heading}>
        <p>هذه المهمة تُفتح بعد اعتماد المهمة {n - 1}.</p>
        <div className="actions">
          <Link to={`/mission/${n - 1}`} className="btn">
            المهمة {n - 1}
          </Link>
          <button type="button" className="btn-text" onClick={() => setStudy(true)}>
            أبغى أذاكر بس
          </button>
        </div>
      </Blocked>
    )

  const chapter = getChapter(m.ch)!
  const idx = STEPS.findIndex((s) => s.key === step)
  const next = STEPS[idx + 1]

  return (
    <>
      <Topbar>
        <span className="topbar-title">المهمة {n}</span>
      </Topbar>
      {step === 'file' && hasItto(chapter) && <IttoBar hide={hide} setHide={setHide} />}
      <main className="page" id="main">
        <header className="mission-head">
          <p className="brand">
            <span className="diamond" aria-hidden="true" /> المهمة {n}
            {passed.includes(n) && <span className="mission-done"> · معتمدة ✓</span>}
          </p>
          <h1 className="ic-h">
            <MissionIcon n={n} size={22} />
            <span>{m.title}</span>
          </h1>
          <p className="muted">
            {chapter.kicker}: {chapter.title}
          </p>
        </header>
        <nav className="steps" aria-label="خطوات المهمة">
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.key} className={i === idx ? 'is-now' : i < idx ? 'is-past' : undefined}>
                <Link to={`/mission/${n}/${s.key}`} aria-current={i === idx ? 'step' : undefined}>
                  <span className="step-n">{i + 1}</span>
                  {s.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        {step === 'before' && <Before m={m} next={`/mission/${n}/story`} />}
        {step === 'story' && <Situation m={m} next={`/mission/${n}/file`} />}
        {step === 'file' && (
          <>
            <IttoHide.Provider value={hide}>
              <ChapterView chapter={chapter} />
            </IttoHide.Provider>
            <div className="actions step-next">
              <Link to={`/mission/${n}/${next.key}`} className="btn">
                {next.label} ←
              </Link>
            </div>
          </>
        )}
        {step === 'lab' && (
          <>
            {labsFor(m.ch).map((lab) => (
              <LabFrame key={lab.id} lab={lab} />
            ))}
            <div className="actions step-next">
              <Link to={`/mission/${n}/gate`} className="btn">
                الاعتماد الرسمي ←
              </Link>
            </div>
          </>
        )}
        {step === 'gate' && <Gate m={m} />}
      </main>
    </>
  )
}

export function Blocked({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <>
      <Topbar />
      <main className="page" id="main">
        <h1 className="page-h">{title}</h1>
        {children}
        <p>
          <Link to="/">الرئيسية</Link>
        </p>
      </main>
    </>
  )
}

// ---------- 1. قبل أن تقرئي: سؤالا استرجاع لا يُحسبان ----------
function Before({ m, next }: { m: Mission; next: string }) {
  const [round, setRound] = useState(0)
  const qs = useMemo(() => pickRecall(items, m.ch), [m.ch, round]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-label="قبل أن تقرئي">
      <p className="muted">سؤالان من الفصل قبل أن تقرئي، لا يُحسبان ولا يدخلان سجل القضايا.</p>
      <QuizRunner
        key={round}
        items={qs}
        record={false}
        onRestart={() => setRound(round + 1)}
        doneExtra={
          <Link to={next} className="btn-text">
            إلى الموقف ←
          </Link>
        }
      />
      <p>
        <Link to={next} className="btn-text">
          تخطّي إلى الموقف
        </Link>
      </p>
    </section>
  )
}

// ---------- 2. الموقف: مقاطع STORY.md واحدًا بعد الآخر، وكل مقطع ينتهي بشريط «الأداة» ----------
function Situation({ m, next }: { m: Mission; next: string }) {
  const [count, setCount] = useState(1)
  const lastRef = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (count > 1) lastRef.current?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }, [count])
  const done = count >= m.segments.length
  return (
    <section aria-label="الموقف">
      <p className="badge project-badge">مثال المشروع</p>
      <ol className="segments">
        {m.segments.slice(0, count).map((s, i) => (
          <li key={i} ref={i === count - 1 ? lastRef : undefined} className="segment">
            <p className="segment-text">
              <RichText text={s.text} />
            </p>
            <ToolStrip s={s} />
          </li>
        ))}
      </ol>
      <div className="actions step-next">
        {done ? (
          <Link to={next} className="btn">
            ملف المشروع ←
          </Link>
        ) : (
          <button type="button" className="btn" onClick={() => setCount(count + 1)}>
            ثم… ({count} من {m.segments.length})
          </button>
        )}
      </div>
    </section>
  )
}

// شريط «الأداة: …» كما في STORY.md، وكل قسم مذكور فيه يُفتح هنا
export function ToolStrip({ s }: { s: Pick<Segment, 'tool' | 'refs'> }) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <div className="tool-strip">
      <p className="tool-line">
        الأداة: <Inline text={s.tool} />
      </p>
      <div className="tool-btns">
        {s.refs.map((r) => (
          <button key={r.id} type="button" className="chip" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
            {open === r.id ? 'أغلقي' : 'افتحي'} {r.num}
          </button>
        ))}
      </div>
      {s.refs.map((r) => (open === r.id ? <ToolSection key={r.id} r={r} /> : null))}
    </div>
  )
}

function ToolSection({ r }: { r: ToolRef }) {
  const sec = getChapter(r.ch)!.sections.find((x) => x.id === r.id)!
  return (
    <section className={`tool-sec sec${sec.group ? ` g-${sec.group}` : ''}`} aria-label={`${sec.num} ${sec.title}`}>
      <SecHeading s={sec} />
      <Blocks blocks={sec.blocks} />
      <p className="sec-link">
        <Link to={`/ch/${r.ch}#${r.id}`}>← القسم في ملف المشروع</Link>
      </p>
    </section>
  )
}

// ---------- 4. الاعتماد الرسمي: 5 أسئلة، و4 تعتمد المهمة ----------
function Gate({ m }: { m: Mission }) {
  const [round, setRound] = useState<{ n: number; qs: Item[] } | null>(null)
  const start = (avoid: string[] = []) => setRound({ n: (round?.n ?? 0) + 1, qs: pickGate(items, m.ch, avoid) })

  if (!round)
    return (
      <section aria-label="الاعتماد الرسمي">
        <p>
          {GATE_SIZE} أسئلة عشوائية من الفصل{m.ch > 1 ? '، واحد منها من فصل سابق' : ''}. {GATE_PASS} إجابات صحيحة تعتمد المهمة، والمحاولات مفتوحة.
        </p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => start()}>
            ابدئي الاعتماد
          </button>
        </div>
      </section>
    )
  return (
    <QuizRunner
      key={round.n}
      items={round.qs}
      summary={(res) => <GateResult m={m} res={res} retry={() => start(round.qs.map((q) => q.id))} />}
    />
  )
}

function GateResult({ m, res, retry }: { m: Mission; res: { q: Item; ok: boolean }[]; retry: () => void }) {
  const navigate = useNavigate()
  const correct = res.filter((r) => r.ok).length
  const ok = gatePassed(correct)
  const { passed, study } = useStory()
  // الحالة قبل الاعتماد، ليمتلئ الشريط ويتحرك «أنتِ هنا» منها
  const [before] = useState(passed)
  const scoreRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (ok) passMission(m.n)
    scoreRef.current?.focus()
  }, [ok, m.n])

  if (!ok)
    return (
      <div className="summary gate-fail">
        <p className="score" ref={scoreRef} tabIndex={-1}>
          {correct} من {res.length}
        </p>
        <p>لم تُعتمد المهمة بعد: المطلوب {GATE_PASS} من {GATE_SIZE}. هذه أسباب الأخطاء، وكل واحدة برابط قسمها:</p>
        <ul className="gate-wrong" role="list">
          {res
            .filter((r) => !r.ok)
            .map(({ q }) => (
              <li key={q.id}>
                <p className="gw-q">
                  <Inline text={q.q} />
                </p>
                <p className="gw-why">
                  <Inline text={q.why} />
                </p>
                <Link to={secHref(q.sec)} className="small">
                  ← <Inline text={secLabel(q.sec)} />
                </Link>
              </li>
            ))}
        </ul>
        <div className="actions">
          <button type="button" className="btn" onClick={retry}>
            محاولة بأسئلة جديدة
          </button>
          <Link to={`/mission/${m.n}/file`} className="btn-text">
            ارجعي لملف المشروع
          </Link>
        </div>
      </div>
    )

  return (
    <div className="summary gate-pass" role="status">
      <p className="score">
        {correct} من {res.length}
      </p>
      <p className="gate-ok">✓ اعتُمدت المهمة {m.n}.</p>
      <Gantt passed={passed} study={study} prev={before.includes(m.n) ? undefined : before} />
      <div className="actions">
        <Link to={`/room/chapter/${m.ch}`} className="btn-text">
          قضايا الفصل في غرفة الاجتماعات
        </Link>
        <button type="button" className="btn" onClick={() => navigate(m.n < MISSIONS ? `/mission/${m.n + 1}` : '/launch')}>
          {m.n < MISSIONS ? 'المهمة التالية ←' : 'يوم الإطلاق ←'}
        </button>
      </div>
    </div>
  )
}
