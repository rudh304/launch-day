import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getChapter } from '../content/data'
import type { IttoRow } from '../content/types'
import { ChapterView, hasItto } from '../components/ChapterView'
import { IttoHide } from '../components/Blocks'
import { Topbar } from '../components/Topbar'

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const HIDE: [IttoRow, string][] = [
  ['out', 'أخفي المخرجات'],
  ['in', 'أخفي المدخلات'],
  ['tt', 'أخفي الأدوات'],
]

// شريط «أخفي المخرجات» الثابت تحت الشريط العلوي (صفحة الفصل وخطوة ملف المشروع في المهمة)
export function IttoBar({ hide, setHide }: { hide: IttoRow | null; setHide: (r: IttoRow | null) => void }) {
  return (
    <div className="itto-bar" role="group" aria-label="اختبري نفسك في بطاقات ITTO">
      <div className="itto-bar-in">
        {HIDE.map(([k, label]) => (
          <button key={k} type="button" className="chip" aria-pressed={hide === k} onClick={() => setHide(hide === k ? null : k)}>
            {hide === k ? 'أظهري الكل' : label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ChapterPage() {
  const { ch } = useParams()
  const chapter = getChapter(Number(ch))
  const { hash } = useLocation()
  const [hide, setHide] = useState<IttoRow | null>(null)

  useEffect(() => {
    if (chapter) document.title = `${chapter.title} · ملف المشروع`
    setHide(null)
  }, [chapter])

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    const el = document.getElementById(decodeURIComponent(hash.slice(1)))
    el?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }, [hash, ch])

  if (!chapter)
    return (
      <>
        <Topbar />
        <main className="page" id="main">
          <p>لا يوجد فصل بهذا الرقم.</p>
          <Link to="/file">ارجعي للفهرس</Link>
        </main>
      </>
    )

  const prev = getChapter(chapter.n - 1)
  const next = getChapter(chapter.n + 1)

  return (
    <>
      <Topbar>
        <span className="topbar-title">الفصل {chapter.n}</span>
      </Topbar>
      {hasItto(chapter) && <IttoBar hide={hide} setHide={setHide} />}
      <main className="page reading" id="main">
        <IttoHide.Provider value={hide}>
          <ChapterView chapter={chapter} />
        </IttoHide.Provider>
        <nav className="chapter-nav" aria-label="التنقل بين الفصول">
          {prev ? (
            <Link to={`/ch/${prev.n}`} className="nav-prev">
              → الفصل {prev.n}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={`/ch/${next.n}`} className="nav-next">
              الفصل {next.n} ←
            </Link>
          ) : (
            <Link to="/map">جدول (1-1) ←</Link>
          )}
        </nav>
      </main>
    </>
  )
}
