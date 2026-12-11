import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { map } from '../content/data'
import type { MapArea, MapProcess } from '../content/map'
import { GroupKey } from './Home'
import { Topbar } from '../components/Topbar'
import { useStory } from '../story/store'

// data-c يُعدّ في الشبكة فقط (التبويبات نسخة ثانية للجوال)
function Proc({ p, dim, counted }: { p: MapProcess; dim: boolean; counted?: boolean }) {
  const inner = (
    <>
      <span className="proc-code">{p.code}</span>{' '}
      <bdi dir="ltr" lang="en">
        {p.name}
      </bdi>
    </>
  )
  return (
    <li data-c={counted ? 'proc' : undefined} className="proc">
      {p.href && !dim ? (
        <Link to={p.href} className="proc-link">
          {inner}
        </Link>
      ) : (
        <span className="proc-link">{inner}</span>
      )}
    </li>
  )
}

function AreaName({ a }: { a: MapArea }) {
  return (
    <>
      <bdi dir="ltr" lang="en">
        <span className="area-num">{a.num}.</span> {a.name}
      </bdi>
      {!a.hasChapter && <span className="area-note">في الجدول فقط، بلا فصل</span>}
    </>
  )
}

const count = (col: number) => map.areas.reduce((n, a) => n + a.cells[col].length, 0)

// تبويب الجوال: الاسم العربي من رأس العمود («الاستهلال Initiating» ← «الاستهلال»)
const shortLabel = (label: string) => label.replace(/\s+[A-Za-z].*$/, '')

// جدول (1-1) من القسم 3.5: شبكة على الشاشة العريضة، وتبويبات للمجموعات على الجوال
export function MapView() {
  const [tab, setTab] = useState(0)
  const { passed, study } = useStory()
  // في وضع القصة: مجال فصل لم يُعتمد بعد باهت، وفي «أبغى أذاكر بس» كامل
  const faded = (a: MapArea) => a.hasChapter && !study && !passed.includes(a.num)
  const total = map.groups.reduce((n, _, i) => n + count(i), 0)

  return (
    <>
      <div className="map-grid" role="table" aria-label="جدول (1-1): مجموعات العمليات × المجالات المعرفية">
        <div role="row" className="map-row map-head">
          <span role="columnheader" className="map-corner">
            المجال المعرفي
          </span>
          {map.groups.map((g, i) => (
            <span role="columnheader" key={g.key} className={`map-gh g-${g.key}`}>
              <span className="g-dot" aria-hidden="true" />
              {g.label} <span className="map-count">({count(i)})</span>
            </span>
          ))}
        </div>
        {map.areas.map((a) => (
          <div role="row" key={a.num} className={`map-row${a.hasChapter ? '' : ' dim'}${faded(a) ? ' faded' : ''}`} data-c="area">
            <span role="rowheader" className="map-area">
              <AreaName a={a} />
            </span>
            {a.cells.map((cell, i) => (
              <span role="cell" key={i} className={`map-cell g-${map.groups[i].key}`}>
                {cell.length ? (
                  <ul className="procs">
                    {cell.map((p) => (
                      <Proc key={p.code + p.name} p={p} dim={!a.hasChapter} counted />
                    ))}
                  </ul>
                ) : (
                  <span className="map-empty" aria-label="لا عمليات">
                    —
                  </span>
                )}
              </span>
            ))}
          </div>
        ))}
      </div>

      <div className="map-tabs">
        <div role="tablist" aria-label="مجموعات العمليات" className="tablist">
          {map.groups.map((g, i) => (
            <button
              key={g.key}
              type="button"
              role="tab"
              id={`tab-${g.key}`}
              aria-controls={`panel-${g.key}`}
              aria-selected={tab === i}
              tabIndex={tab === i ? 0 : -1}
              className={`tab g-${g.key}`}
              onClick={() => setTab(i)}
              onKeyDown={(e) => {
                const d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0
                if (!d) return
                const n = (tab + d + map.groups.length) % map.groups.length
                setTab(n)
                document.getElementById(`tab-${map.groups[n].key}`)?.focus()
              }}
            >
              <span className="tab-name">
                <span className="g-dot" aria-hidden="true" />
                {shortLabel(g.label)}
              </span>
              <span className="map-count">{count(i)}</span>
            </button>
          ))}
        </div>
        {map.groups.map((g, i) => (
          <div
            key={g.key}
            role="tabpanel"
            id={`panel-${g.key}`}
            aria-labelledby={`tab-${g.key}`}
            hidden={tab !== i}
            className={`tabpanel g-${g.key}`}
          >
            <p className="tab-title">
              {shortLabel(g.label)} <bdi dir="ltr" lang="en">{g.label.slice(shortLabel(g.label).length).trim()}</bdi> · {count(i)} عمليات
            </p>
            <ul className="tab-areas">
              {map.areas.map((a) => (
                <li key={a.num} className={a.hasChapter ? (faded(a) ? 'faded' : undefined) : 'dim'}>
                  <p className="map-area">
                    <AreaName a={a} />
                  </p>
                  {a.cells[i].length ? (
                    <ul className="procs">
                      {a.cells[i].map((p) => (
                        <Proc key={p.code + p.name} p={p} dim={!a.hasChapter} />
                      ))}
                    </ul>
                  ) : (
                    <p className="map-empty">— لا عمليات في هذه المجموعة</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="map-total muted">المجموع {total} عملية</p>
      {map.notes.map((n, i) => (
        <p key={i} className="slide-note" data-c="slide">
          <span className="badge slide-badge">⚠ ملاحظة على السلايد</span>
          {n.replace(/\*\*/g, '')}
        </p>
      ))}
    </>
  )
}

export function MapPage() {
  useEffect(() => {
    document.title = 'جدول (1-1) · يوم الإطلاق'
  }, [])
  return (
    <>
      <Topbar />
      <main className="page wide-page" id="main">
        <header className="index-head">
          <p className="brand">
            <span className="diamond" aria-hidden="true" /> الخريطة الكبرى
          </p>
          <h1>جدول (1-1)</h1>
          <p className="muted">
            مجموعات العمليات × المجالات المعرفية، من <Link to={map.sectionHref}>القسم 3.5</Link> ({map.pageLabel}). انقري أي عملية
            لتفتحي قسمها.
          </p>
          <GroupKey />
        </header>
        <MapView />
      </main>
    </>
  )
}
