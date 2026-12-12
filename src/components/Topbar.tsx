import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { load, save } from '../storage'
import { setStudy, useStory } from '../story/store'

// ينقل التركيز إلى المحتوى الرئيسي (لوحة المفاتيح وقارئ الشاشة)
export function focusMain(target: 'main' | 'heading' = 'main') {
  const main = document.querySelector('main')
  if (!main) return
  const el = (target === 'heading' && main.querySelector<HTMLElement>('h1')) || main
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: target === 'heading' })
}

export const MODES = { journey: 'الرحلة كاملة', review: 'مراجعة سريعة' } as const
const HINTS = {
  journey: 'الرحلة كاملة: المهام بالترتيب مع القصة والمعامل، وكل مهمة تُفتح بعد اعتماد ما قبلها. تقدمكِ محفوظ.',
  review: 'مراجعة سريعة: كل الفصول مفتوحة بلا قصة ولا قفل. تقدمكِ محفوظ.',
}
const HINT_KEY = 'mode-hint-seen'
const HINT_MS = 4000

// مؤشر الوضع الحالي، والضغط عليه يبدّل بين الوضعين دون مسح التقدم.
// عند أول تبديل على الجهاز يظهر سطر يشرح الوضع ثم يختفي بعد 4 ثوانٍ
function ModeSwitch() {
  const { study } = useStory()
  const [hint, setHint] = useState<string | null>(null)
  useEffect(() => {
    if (!hint) return
    const id = setTimeout(() => setHint(null), HINT_MS)
    return () => clearTimeout(id)
  }, [hint])
  const now = study ? 'review' : 'journey'
  const other = study ? 'journey' : 'review'
  const toggle = () => {
    setStudy(!study)
    if (!load(HINT_KEY, false)) {
      save(HINT_KEY, true)
      setHint(HINTS[other])
    }
  }
  return (
    <>
      <button
        type="button"
        className={`mode-switch mode-${now}`}
        onClick={toggle}
        aria-label={`الوضع الحالي: ${MODES[now]}. اضغطي للتبديل إلى ${MODES[other]}`}
      >
        {MODES[now]}
      </button>
      <p className="mode-hint" role="status" aria-live="polite">
        {hint}
      </p>
    </>
  )
}

// شريط علوي ثابت: ملف المشروع وجدول (1-1) وغرفة الاجتماعات، مفتوحة دائمًا
export function Topbar({ children }: { children?: ReactNode }) {
  const { pathname } = useLocation()
  const skip = (e: MouseEvent) => {
    e.preventDefault()
    focusMain()
  }
  return (
    <div className="topbar">
      <a href="#main" className="skip-link" onClick={skip}>
        تخطّي إلى المحتوى
      </a>
      <div className="topbar-in">
        <Link to="/" className="topbar-brand" aria-label="يوم الإطلاق · الرئيسية">
          <span className="diamond" aria-hidden="true" />
        </Link>
        <nav className="topnav" aria-label="الأقسام الرئيسية">
          <NavLink to="/file" className={() => (pathname.startsWith('/file') || pathname.startsWith('/ch') ? 'active' : '')}>
            ملف المشروع
          </NavLink>
          <NavLink to="/map">جدول (1-1)</NavLink>
          <NavLink to="/room">غرفة الاجتماعات</NavLink>
        </nav>
        <span className="topbar-extra">
          {children}
          <ModeSwitch />
        </span>
      </div>
    </div>
  )
}
