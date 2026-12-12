import { useMemo, useState } from 'react'
import { Blocks } from '../components/Blocks'
import { Inline, plain } from '../components/Inline'
import { map } from '../content/data'
import { FORMULAS } from '../room/formulas'
import { shuffle } from '../room/engine'
import { FormulaView } from '../pages/room/Formulas'
import { load, save } from '../storage'
import { CONSTRAINTS, channels, criticalPath, evm, mapCorrect, mapCounts, pathDays, triangleLines, triangleVerdict, type Constraint, type MapProc } from './logic'
import { LabFooter, Mark, ProjectTag, TapOrder, Verdict, labsData as L, usePlace } from './parts'

const fmt = (x: number) => (Number.isFinite(x) ? Number(x.toFixed(2)).toString() : '—')
const strip = (s: string) => s.replace(/^←\s*/, '')

// ---------- 1 · مثلث القيود ----------
const C_LABELS: Record<Constraint, string> = { late: 'تأخر', over: 'تجاوز الميزانية', unhappy: 'عدم رضا المستفيد' }

export function TriangleLab() {
  const [on, setOn] = useState<Constraint[]>([])
  const verdict = triangleVerdict(on)
  return (
    <>
      <p className="lab-task">شغّلي ما حدث في المشروع، وانظري الحكم:</p>
      <div className="chips switches" role="group" aria-label="القيود">
        {CONSTRAINTS.map((c) => (
          <button
            key={c}
            type="button"
            className="chip"
            aria-pressed={on.includes(c)}
            onClick={() => setOn(on.includes(c) ? on.filter((x) => x !== c) : [...on, c])}
          >
            {C_LABELS[c]}
          </button>
        ))}
      </div>
      <div className="lab-out" aria-live="polite">
        {verdict ? (
          <>
            <p className={`lab-big${on.length === 3 ? ' is-bad' : ''}`}>{verdict}</p>
            {triangleLines(on).map((i) => (
              <p key={i} className="lab-quote">
                <Inline text={L.triangle.lines[i]} />
              </p>
            ))}
          </>
        ) : (
          <p className="muted">لا قيد مُخلّ به بعد.</p>
        )}
      </div>
      <LabFooter terms={L.triangle.terms} />
    </>
  )
}

// ---------- 2 · منزلق الهياكل ثم فرز OPA/EEF ----------
export function StructuresLab() {
  const [k, setK] = useState(0)
  const { head, rows } = L.structures
  return (
    <>
      <p className="lab-task">حرّكي المنزلق من الإجرائي إلى المشاريعي، وتابعي صفوف جدول الفروقات بين أنواع الهياكل:</p>
      <label className="slider">
        <span className="slider-name">
          <Inline text={head[k + 1]} />
        </span>
        <input type="range" min={0} max={4} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} aria-valuetext={plain(head[k + 1])} />
        <span className="slider-ends" aria-hidden="true">
          <span>
            <Inline text={head[1]} />
          </span>
          <span>
            <Inline text={head[5]} />
          </span>
        </span>
      </label>
      <dl className="lab-rows" aria-live="polite">
        {rows.map((r) => (
          <div key={r[0]}>
            <dt>
              <Inline text={r[0]} />
            </dt>
            <dd>
              <Inline text={r[k + 1]} />
            </dd>
          </div>
        ))}
      </dl>
      <LabFooter terms={L.structures.terms} />
      <h3 className="lab-sub">فرز OPA وEEF</h3>
      <SortOpa />
    </>
  )
}

function SortOpa() {
  const items = useMemo(() => shuffle(L.opaEef.items), [])
  const [placed, setPlaced] = useState<Record<string, 'OPA' | 'EEF'>>({})
  const [last, setLast] = useState<{ text: string; ok: boolean } | null>(null)
  const place = usePlace<'OPA' | 'EEF'>((text, bin) => {
    const it = items.find((x) => x.text === text)!
    const ok = it.kind === bin
    setLast({ text, ok })
    if (ok) setPlaced({ ...placed, [text]: bin })
  })
  const pool = items.filter((x) => !placed[x.text])
  return (
    <>
      <ProjectTag />
      <p className="lab-task">انقري بندًا ثم انقري سلّته (أو اسحبيه إليها):</p>
      <div className="pool" role="group" aria-label="البنود">
        {pool.map((x) => (
          <button key={x.text} type="button" className="pick" {...place.item(x.text)}>
            {x.text}
          </button>
        ))}
      </div>
      <div className="bins">
        {(['OPA', 'EEF'] as const).map((bin) => (
          <div key={bin} className="bin" {...place.target(bin)} role="button" tabIndex={0} aria-label={`ضعي في ${bin}`}>
            <p className="bin-h">{bin === 'OPA' ? 'OPA موجودات العمليات التنظيمية' : 'EEF العوامل البيئية للمنظمة'}</p>
            <ul>
              {items
                .filter((x) => placed[x.text] === bin)
                .map((x) => (
                  <li key={x.text}>
                    <Mark ok /> {x.text}
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      {last && (
        <Verdict ok={last.ok}>
          {last.ok ? `«${last.text}» في مكانها.` : `«${last.text}» ليست هنا، جرّبي السلة الأخرى.`}
        </Verdict>
      )}
      {pool.length === 0 && <Verdict ok>فرزتِ البنود الستة.</Verdict>}
      <LabFooter terms={L.opaEef.terms} />
    </>
  )
}

// ---------- 3 · املئي الخريطة (جدول 1-1) ----------
const MAP_PROCS: (MapProc & { code: string; name: string; area: string })[] = map.areas.flatMap((a) =>
  a.cells.flatMap((cell, col) => cell.map((p) => ({ key: `${p.code} ${p.name}`, code: p.code, name: p.name, col, area: `${a.num}. ${a.name}` }))),
)

export function MapLab() {
  // خلايا الجدول المكتشفة تُحفظ (CLAUDE.md)
  const [placed, setPlacedState] = useState<string[]>(() => {
    const v = load<string[]>('map-lab', [])
    return Array.isArray(v) ? v.filter((k) => MAP_PROCS.some((p) => p.key === k)) : []
  })
  const setPlaced = (v: string[]) => {
    setPlacedState(v)
    save('map-lab', v)
  }
  const order = useMemo(() => shuffle(MAP_PROCS.map((p) => p.key)), [])
  const [last, setLast] = useState<{ key: string; ok: boolean } | null>(null)
  const place = usePlace<number>((key, col) => {
    const p = MAP_PROCS.find((x) => x.key === key)!
    const ok = mapCorrect(p, col)
    setLast({ key, ok })
    if (ok) setPlaced([...placed, key])
  })
  const pool = order.filter((k) => !placed.includes(k)).slice(0, 6)
  const counts = mapCounts(MAP_PROCS, placed)
  const pickedProc = MAP_PROCS.find((p) => p.key === place.picked)

  return (
    <>
      <p className="lab-task">انقري عملية ثم انقري مجموعتها (أو اسحبيها إليها). العدّاد: 2 · 24 · 8 · 11 · 2.</p>
      <p className="lab-big map-counter" aria-live="polite">
        <bdi dir="ltr">{counts.map((c) => c.done).join(' · ')}</bdi> <span className="muted">من</span>{' '}
        <bdi dir="ltr">{counts.map((c) => c.total).join(' · ')}</bdi>
      </p>
      <div className="pool" role="group" aria-label="عمليات">
        {pool.map((k) => (
          <button key={k} type="button" className="pick" dir="ltr" {...place.item(k)}>
            {k}
          </button>
        ))}
      </div>
      {pickedProc && <p className="muted small">المجال: {pickedProc.area}</p>}
      <div className="group-targets">
        {map.groups.map((g, col) => (
          <button key={g.key} type="button" className={`group-target g-${g.key}`} {...place.target(col)}>
            <span className="g-dot" aria-hidden="true" />
            {g.label.replace(/\s+[A-Za-z].*$/, '')}
            <span className="map-count">
              {counts[col].done}/{counts[col].total}
            </span>
          </button>
        ))}
      </div>
      {last && (
        <Verdict ok={last.ok}>
          <bdi dir="ltr">{last.key}</bdi> {last.ok ? 'في خانتها.' : 'ليست في هذه المجموعة.'}
        </Verdict>
      )}
      {placed.length === MAP_PROCS.length && <Verdict ok>اكتملت الخريطة: {MAP_PROCS.length} عملية.</Verdict>}
      <details className="lab-placed">
        <summary>ما وضعتِه حتى الآن ({placed.length})</summary>
        {map.groups.map((g, col) => (
          <p key={g.key} className={`g-${g.key} placed-col`}>
            <strong>{g.label}:</strong>{' '}
            <bdi dir="ltr">
              {MAP_PROCS.filter((p) => p.col === col && placed.includes(p.key))
                .map((p) => p.code)
                .join(' · ') || '—'}
            </bdi>
          </p>
        ))}
      </details>
      {placed.length > 0 && (
        <p>
          <button type="button" className="btn-text" onClick={() => setPlaced([])}>
            ابدئي الخريطة من جديد
          </button>
        </p>
      )}
      <LabFooter terms={[{ ch: 3, id: 's-3-5', num: '3.5', title: 'جدول (1-1): مجموعات العمليات × المجالات المعرفية' }]} />
    </>
  )
}

// ---------- 4 · مسار طلب التغيير ----------
export function ChangeLab() {
  const steps = L.change.steps
  const shuffled = useMemo(() => shuffle(steps), [steps])
  const flowShuffled = useMemo(() => shuffle(L.change.flow), [])
  const [picks, setPicks] = useState<Record<string, string>>({})
  return (
    <>
      <p className="lab-task">وصلكِ طلب تغيير. رتبي الخطوات السبع كما في القسم 4.8:</p>
      <TapOrder correct={steps} shuffled={shuffled} render={(x) => <Inline text={x} />} />
      <h3 className="lab-sub">Crashing أم Fast Track؟</h3>
      <p className="lab-task">من الخطوة 3: لكل خيار اسمه.</p>
      <ul className="lab-choices" role="list">
        {L.change.options.map((o) => {
          const pick = picks[o.text]
          return (
            <li key={o.text}>
              <p>«{o.text}»</p>
              <div className="chips">
                {L.change.options.map((x) => (
                  <button
                    key={x.name}
                    type="button"
                    className="chip"
                    dir="ltr"
                    aria-pressed={pick === x.name}
                    onClick={() => setPicks({ ...picks, [o.text]: x.name })}
                  >
                    {x.name}
                  </button>
                ))}
              </div>
              {pick && <Verdict ok={pick === o.name}>{pick === o.name ? 'صحيح.' : `هذا ${o.name}.`}</Verdict>}
            </li>
          )
        })}
      </ul>
      <h3 className="lab-sub">Data ← Information ← Reports</h3>
      <p className="lab-task">رتبي مخرجات دورة بيانات الأداء من التنفيذ إلى التقارير:</p>
      <TapOrder correct={L.change.flow} shuffled={flowShuffled} render={(x) => <bdi dir="ltr">{x}</bdi>} />
      <LabFooter terms={L.change.terms} />
    </>
  )
}

// ---------- 5 · ابني WBS ----------
export function WbsLab() {
  const { root, branches } = L.wbs
  const pkgs = useMemo(() => shuffle(branches.flatMap((b) => b.packages.map((p) => ({ p, b: b.name })))), [branches])
  const [placed, setPlaced] = useState<string[]>([])
  const [last, setLast] = useState<{ p: string; ok: boolean } | null>(null)
  const place = usePlace<string>((p, b) => {
    const ok = pkgs.find((x) => x.p === p)!.b === b
    setLast({ p, ok })
    if (ok) setPlaced([...placed, p])
  })
  const pool = pkgs.filter((x) => !placed.includes(x.p))
  return (
    <>
      <ProjectTag />
      <p className="lab-task">قسّمي «{root}» حتى حزم العمل: انقري جزءًا ثم انقري فرعه (أو اسحبيه إليه).</p>
      <div className="pool" role="group" aria-label="حزم العمل">
        {pool.map((x) => (
          <button key={x.p} type="button" className="pick" {...place.item(x.p)}>
            {x.p}
          </button>
        ))}
      </div>
      <figure className="tree wbs-lab">
        <figcaption className="tree-root">{root}</figcaption>
        <ul className="branches">
          {branches.map((b) => (
            <li key={b.name} className="branch">
              <button type="button" className="branch-target" {...place.target(b.name)}>
                {b.name}
              </button>
              <ul className="leaves">
                {b.packages
                  .filter((p) => placed.includes(p))
                  .map((p) => (
                    <li key={p}>{p}</li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      </figure>
      {last && <Verdict ok={last.ok}>{last.ok ? `«${last.p}» في فرعها.` : `«${last.p}» ليست من هذا الفرع.`}</Verdict>}
      {pool.length === 0 && <Verdict ok>وصلتِ إلى حزم العمل Work Package: أصغر مستوى في WBS.</Verdict>}
      <h3 className="lab-sub">مثال السلايد</h3>
      <Blocks blocks={[L.wbs.slideTree]} />
      <LabFooter terms={L.wbs.terms} />
    </>
  )
}

// ---------- 6 · المسار الحرج ثم PERT ----------
export function CriticalLab() {
  const { activities, paths } = L.critical
  const [seen, setSeen] = useState<number[]>([])
  const cp = criticalPath(paths, activities)
  const all = seen.length === paths.length
  return (
    <>
      <p className="lab-task">شبكة حفر البئر. انقري كل مسار لتُجمع مدته:</p>
      <table className="tbl lab-acts">
        <thead>
          <tr>
            <th>الرمز</th>
            <th>النشاط</th>
            <th>المدة</th>
          </tr>
        </thead>
        <tbody>
          {activities.map((a) => (
            <tr key={a.code}>
              <td dir="ltr">{a.code}</td>
              <td>{a.name}</td>
              <td>{a.days ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="paths-lab" role="list">
        {paths.map((p, i) => {
          const shown = seen.includes(i)
          const crit = all && i === cp.index
          return (
            <li key={i} className={crit ? 'is-crit' : undefined}>
              <button type="button" className="path-btn" aria-pressed={shown} onClick={() => !shown && setSeen([...seen, i])}>
                <span dir="ltr" className="path-nodes">
                  {p.join(' – ')}
                </span>
                {shown && (
                  <span className="path-sum">
                    <bdi dir="ltr">{p.filter((c) => activities.find((a) => a.code === c)?.days != null).map((c) => activities.find((a) => a.code === c)!.days).join(' + ')}</bdi> ={' '}
                    <strong>{pathDays(p, activities)} يوم</strong>
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      {all && (
        <Verdict ok>
          الأطول <bdi dir="ltr">{paths[cp.index].join(' – ')}</bdi>: {cp.max} يومًا. هذا المسار الحرج، ولا يمكن إنجاز المشروع بأقل منه.
        </Verdict>
      )}
      <h3 className="lab-sub">حاسبة PERT (مثال السلايد)</h3>
      <FormulaView f={FORMULAS.find((f) => f.id === 'pert')!} />
      <LabFooter terms={L.critical.terms} />
    </>
  )
}

// ---------- 7 · لوحة القيمة المكتسبة ----------
export function EvmLab() {
  const [day, setDay] = useState(3)
  const [v, setV] = useState({ PV: '', EV: '', AC: '' })
  const [res, setRes] = useState<ReturnType<typeof evm> | null>(null)
  const [sol, setSol] = useState(false)
  const n = (s: string) => (s.trim() === '' ? NaN : Number(s))
  return (
    <>
      <p className="lab-task">تدريب الجدار:</p>
      <p className="lab-quote" dir="ltr" lang="en">
        <Inline text={L.evm.task.replace(/^\*\*تدريب 1 \(ص92\):\*\*\s*/, '')} />
      </p>
      <div className="chips" role="tablist" aria-label="اليوم">
        {L.evm.days.map((d, i) => (
          <button key={i} type="button" role="tab" className="chip" aria-selected={day === i + 1} aria-pressed={day === i + 1} onClick={() => setDay(i + 1)}>
            اليوم {i + 1}
          </button>
        ))}
      </div>
      <p className="lab-quote" dir="ltr" lang="en">
        <Inline text={L.evm.days[day - 1]} />
      </p>
      <p className="lab-quote" dir="ltr" lang="en">
        <Inline text={L.evm.question} />
      </p>
      <form
        className="calc-form"
        onSubmit={(e) => {
          e.preventDefault()
          setRes(evm(n(v.PV), n(v.EV), n(v.AC)))
        }}
      >
        {(['PV', 'EV', 'AC'] as const).map((k) => (
          <label key={k} className="calc-in">
            <span dir="ltr">{k}</span>
            <input type="text" inputMode="decimal" dir="ltr" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
          </label>
        ))}
        <button type="submit" className="btn">
          احسبي
        </button>
      </form>
      {res &&
        (Number.isFinite(res.sv) && Number.isFinite(res.cv) ? (
          <dl className="evm-out" aria-live="polite">
            <div>
              <dt dir="ltr">SV = EV – PV</dt>
              <dd>
                <bdi dir="ltr">{fmt(res.sv)}</bdi> · {res.schedule}
              </dd>
            </div>
            <div>
              <dt dir="ltr">CV = EV – AC</dt>
              <dd>
                <bdi dir="ltr">{fmt(res.cv)}</bdi> · {res.cost}
              </dd>
            </div>
            <div>
              <dt dir="ltr">SPI = EV / PV</dt>
              <dd>
                <bdi dir="ltr">{fmt(res.spi)}</bdi>
              </dd>
            </div>
            <div>
              <dt dir="ltr">CPI = EV / AC</dt>
              <dd>
                <bdi dir="ltr">{fmt(res.cpi)}</bdi>
              </dd>
            </div>
          </dl>
        ) : (
          <p className="calc-out is-bad">أدخلي PV وEV وAC أرقامًا.</p>
        ))}
      <p>
        <button type="button" className="btn-text" aria-expanded={sol} onClick={() => setSol(!sol)}>
          {sol ? 'أخفي الحل المقترح' : 'اعرضي الحل المقترح'}
        </button>
      </p>
      {sol && (
        <div className="aside-note study">
          <p>
            <span className="badge">حل مقترح، ليس من السلايدات</span>
            <Inline text={L.evm.solution.intro} />
          </p>
          <ul className="plain-ul">
            {L.evm.solution.lines.map((l, i) => (
              <li key={i}>
                <Inline text={l} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <LabFooter terms={L.evm.terms} />
    </>
  )
}

// ---------- 7 · مكونات الميزانية ----------
export function BudgetLab() {
  const steps = L.budget.steps.map(strip)
  const shuffled = useMemo(() => shuffle(steps), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [done, setDone] = useState(false)
  return (
    <>
      <p className="lab-task">ابني الميزانية من الأسفل للأعلى (شكل Project Budget Components): انقري المكونات بالترتيب، الأول هو القاعدة.</p>
      <TapOrder correct={steps} shuffled={shuffled} label="من الأسفل للأعلى" onDone={setDone} />
      {done && (
        <figure className="budget-stack" aria-label="مكونات الميزانية من الأسفل للأعلى">
          {[...steps].reverse().map((s, i) => (
            <div key={i} className="cube">
              <Inline text={s} />
            </div>
          ))}
          <figcaption>
            <Inline text={L.budget.caption} />
          </figcaption>
        </figure>
      )}
      <LabFooter terms={L.budget.terms} />
    </>
  )
}

// ---------- 9 · RACI ----------
export function RaciLab() {
  const { head, rows, legend } = L.raci
  const cells = useMemo(() => rows.flatMap((r, i) => r.slice(1).map((_, j) => [i, j + 1] as const)), [rows])
  const [order] = useState(() => shuffle(cells))
  const [k, setK] = useState(0)
  const [pick, setPick] = useState<string | null>(null)
  const [score, setScore] = useState({ ok: 0, all: 0 })
  const [r, c] = order[k % order.length]
  const right = rows[r][c]
  const answer = (x: string) => {
    if (pick) return
    setPick(x)
    setScore({ ok: score.ok + (x === right ? 1 : 0), all: score.all + 1 })
  }
  return (
    <>
      <p className="lab-task">جدول RACI في السلايد بأسمائه. أي حرف خلف الخانة المخفية؟</p>
      <table className="tbl grid raci-lab" dir="ltr">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h.replace('RACI Chart — ', '')}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className={i === r && j === c ? 'raci-hole' : undefined}>
                  {i === r && j === c ? (pick ? <strong className={pick === right ? 'is-ok' : 'is-bad'}>{right}</strong> : '?') : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        الخانة: <bdi dir="ltr">{rows[r][0]}</bdi> · <bdi dir="ltr">{head[c]}</bdi>
      </p>
      <div className="chips" role="group" aria-label="الحرف">
        {legend.map(([l, meaning]) => {
          const letter = plain(l)[0]
          return (
            <button key={letter} type="button" className="chip" aria-pressed={pick === letter} disabled={!!pick} onClick={() => answer(letter)}>
              <bdi dir="ltr">{letter}</bdi>&nbsp;· <Inline text={meaning} />
            </button>
          )
        })}
      </div>
      {pick && (
        <>
          <Verdict ok={pick === right}>{pick === right ? 'صحيح.' : `الحرف ${right}.`}</Verdict>
          <div className="actions">
            <button
              type="button"
              className="btn"
              onClick={() => {
                setK(k + 1)
                setPick(null)
              }}
            >
              خانة أخرى
            </button>
            <span className="muted">
              {score.ok} من {score.all}
            </span>
          </div>
        </>
      )}
      <LabFooter terms={L.raci.terms} />
    </>
  )
}

// ---------- 10 · حاسبة القنوات ----------
export function ChannelsLab() {
  const [n, setN] = useState(8)
  return (
    <>
      <p className="lab-task">حرّكي عدد المعنيين n (ومعهم مدير المشروع):</p>
      <label className="slider">
        <span className="slider-name">n = {n}</span>
        <input type="range" min={2} max={15} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} aria-valuetext={`${n}`} />
      </label>
      <p className="lab-big" aria-live="polite">
        <bdi dir="ltr">
          {n} × {n - 1} / 2 = {channels(n)}
        </bdi>{' '}
        قناة
      </p>
      <p className="lab-task">مثال السلايد:</p>
      {L.channels.lines.map((l, i) => (
        <p key={i} className="lab-quote">
          <Inline text={l} />
        </p>
      ))}
      <LabFooter terms={L.channels.terms} />
    </>
  )
}

// ---------- 11 · سجل المخاطر ثم EMV ----------
export function RiskLab() {
  const { threats, opps, heads } = L.risk
  const cards = useMemo(
    () => shuffle([...threats.map((t) => ({ ...t, side: 0 })), ...opps.map((t) => ({ ...t, side: 1 }))]),
    [threats, opps],
  )
  const names = useMemo(() => [...new Set([...threats, ...opps].map((t) => t.name))], [threats, opps])
  const [picks, setPicks] = useState<Record<string, string>>({})
  const done = cards.filter((c) => picks[c.example]).length
  const ok = cards.filter((c) => picks[c.example] === c.name).length
  return (
    <>
      <p className="lab-task">ثمانية أمثلة من السلايدات. لكل خطر أو فرصة استراتيجيته:</p>
      <ol className="risk-cards">
        {cards.map((c) => {
          const pick = picks[c.example]
          return (
            <li key={c.example}>
              <p className="risk-side">
                <Inline text={heads[c.side]} />
              </p>
              <p>
                <Inline text={c.example} />
              </p>
              <div className="chips">
                {names.map((nm) => (
                  <button
                    key={nm}
                    type="button"
                    className="chip"
                    aria-pressed={pick === nm}
                    disabled={!!pick}
                    onClick={() => setPicks({ ...picks, [c.example]: nm })}
                  >
                    <Inline text={nm} />
                  </button>
                ))}
              </div>
              {pick && (
                <Verdict ok={pick === c.name}>
                  {pick === c.name ? 'صحيح.' : <>الاستراتيجية: <Inline text={c.name} /></>}
                </Verdict>
              )}
            </li>
          )
        })}
      </ol>
      {done === cards.length && (
        <p className="lab-big">
          {ok} من {cards.length}
        </p>
      )}
      <h3 className="lab-sub">حاسبة EMV (مثال السلايد)</h3>
      <FormulaView f={FORMULAS.find((f) => f.id === 'emv')!} />
      <LabFooter terms={L.risk.terms} />
    </>
  )
}
