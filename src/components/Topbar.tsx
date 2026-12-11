import type { MouseEvent, ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'

// ينقل التركيز إلى المحتوى الرئيسي (لوحة المفاتيح وقارئ الشاشة)
export function focusMain(target: 'main' | 'heading' = 'main') {
  const main = document.querySelector('main')
  if (!main) return
  const el = (target === 'heading' && main.querySelector<HTMLElement>('h1')) || main
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: target === 'heading' })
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
        <span className="topbar-extra">{children}</span>
      </div>
    </div>
  )
}
