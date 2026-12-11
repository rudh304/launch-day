import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { GROUPS, chapters } from '../content/data'
import { PageChip, SectionToc } from '../components/ChapterView'
import { Topbar } from '../components/Topbar'

export function GroupKey() {
  return (
    <ul className="group-key" aria-label="ألوان مجموعات العمليات">
      {GROUPS.map((g) => (
        <li key={g.key} className={`g-${g.key}`}>
          <span className="g-dot" aria-hidden="true" />
          {g.ar}
        </li>
      ))}
    </ul>
  )
}

// ملف المشروع: فهرس الفصول 1–11، وفي كل فصل أقسامه مع (ص)
export function Home() {
  useEffect(() => {
    document.title = 'يوم الإطلاق · مراجعة تفاعلية لمقرر إدارة مشروع نظم المعلومات'
  }, [])
  return (
    <>
      <Topbar />
      <main className="page" id="main">
        <header className="index-head">
          <p className="brand">
            <span className="diamond" aria-hidden="true" /> يوم الإطلاق
          </p>
          <h1>ملف المشروع</h1>
          <p className="muted">محتوى الفصول كاملًا، وكل قسم برقم صفحته في السلايدات.</p>
          <p className="muted small">كل عملية بلون مجموعتها:</p>
          <GroupKey />
          <p>
            <Link to="/map" className="chip-link">
              جدول (1-1) · الخريطة الكبرى ←
            </Link>
          </p>
        </header>

        <ol className="chapters">
          {chapters.map((c) => (
            <li key={c.n} className="chapter-entry">
              <Link to={`/ch/${c.n}`} className="chapter-link">
                <span className="chapter-n">{c.n}</span>
                <span className="chapter-names">
                  <span className="chapter-title">{c.title}</span>
                  {c.titleEn && (
                    <span className="chapter-en" dir="ltr" lang="en">
                      {c.titleEn}
                    </span>
                  )}
                  <PageChip s={c} />
                </span>
              </Link>
              <details className="chapter-sections">
                <summary>أقسام الفصل ({c.sections.length})</summary>
                <SectionToc chapter={c} />
              </details>
            </li>
          ))}
        </ol>
      </main>
    </>
  )
}
