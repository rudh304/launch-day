import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Inline, isLatin } from '../../components/Inline'
import { getChapter } from '../../content/data'
import { compute, FORMULAS, verdictOf, type Form, type Formula } from '../../room/formulas'
import { RoomPage } from './RoomHub'

const fmt = (x: number) => (Number.isInteger(x) ? x.toLocaleString('en-US') : Number(x.toFixed(4)).toLocaleString('en-US', { maximumFractionDigits: 4 }))

const Txt = ({ t }: { t: string }) =>
  isLatin(t) ? (
    <bdi dir="ltr" lang="en">
      {t}
    </bdi>
  ) : (
    <Inline text={t} />
  )

function Calc({ f, form }: { f: Formula; form: Form }) {
  const init = Object.fromEntries(form.inputs.map((i) => [i.key, f.defaults?.[i.key]?.toString() ?? '']))
  const [vals, setVals] = useState<Record<string, string>>(init)
  const [result, setResult] = useState<number | null | undefined>(undefined)
  const nums = Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, v.trim() === '' ? NaN : Number(v)]))

  return (
    <div className="calc">
      <p className="formula-text" dir={isLatin(form.text) ? 'ltr' : undefined}>
        <Txt t={form.text} />
      </p>
      {form.calc && (
        <form
          className="calc-form"
          onSubmit={(e) => {
            e.preventDefault()
            setResult(compute(form, nums))
          }}
        >
          {form.inputs.map((i) => (
            <label key={i.key} className="calc-in">
              <span>
                <Txt t={i.label} />
              </span>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={vals[i.key]}
                onChange={(e) => {
                  setVals({ ...vals, [i.key]: e.target.value })
                  setResult(undefined)
                }}
              />
            </label>
          ))}
          <button type="submit" className="btn">
            احسبي
          </button>
        </form>
      )}
      {result === null && <p className="calc-out is-bad">أدخلي كل القيم أرقامًا (والقسمة على صفر لا تصح).</p>}
      {typeof result === 'number' && (
        <div className="calc-out" role="status">
          {form.steps?.(nums).map(([label, v]) => (
            <p key={label}>
              {label}: <bdi dir="ltr">{fmt(v)}</bdi>
            </p>
          ))}
          <p className="calc-result">
            <Txt t={form.text.includes(' = ') ? form.text.split(' = ')[0] : form.steps ? form.text : 'النتيجة'} /> = <bdi dir="ltr">{fmt(result)}</bdi>
          </p>
          {form.verdict && <p className="calc-verdict">حسب قواعد ص92: {verdictOf(form.verdict, result)}</p>}
        </div>
      )}
    </div>
  )
}

export function FormulaView({ f }: { f: Formula }) {
  const ch = getChapter(f.ch)!
  const sec = ch.sections.find((s) => s.num === f.sec)!
  return (
    <section className={`formula${sec.group ? ` g-${sec.group}` : ''}`} id={`f-${f.id}`}>
      <h2 className="formula-name">
        <Txt t={f.name} />
      </h2>
      <p className="formula-src">
        <Link to={`/ch/${f.ch}#${sec.id}`}>
          الفصل {f.ch} · {sec.num} <span className="page-chip">({sec.pageLabel})</span>
        </Link>
      </p>
      {f.lines && (
        <ul className="formula-lines" role="list">
          {f.lines.map((l, i) => (
            <li key={i} dir={isLatin(l) ? 'ltr' : undefined}>
              <Txt t={l} />
            </li>
          ))}
        </ul>
      )}
      {f.example && (
        <p className="formula-example">
          مثال السلايد: <bdi>{f.example}</bdi>
        </p>
      )}
      {f.forms.map((form) => (
        <Calc key={form.text} f={f} form={form} />
      ))}
    </section>
  )
}

export function FormulaList() {
  return (
    <>
      <nav className="formula-toc" aria-label="المعادلات">
        {FORMULAS.map((f) => (
          <a key={f.id} href={`#f-${f.id}`} className="chip">
            {f.short}
          </a>
        ))}
      </nav>
      {FORMULAS.map((f) => (
        <FormulaView key={f.id} f={f} />
      ))}
    </>
  )
}

export function Formulas() {
  return (
    <RoomPage title="المعادلات" lead="كل معادلة بنصها من ملف المشروع، وزر «احسبي» يحسب بها نفسها. القيم الجاهزة من أمثلة السلايدات.">
      <FormulaList />
    </RoomPage>
  )
}
