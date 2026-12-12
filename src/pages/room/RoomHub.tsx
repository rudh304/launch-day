import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { ResetProgress } from '../../components/ResetProgress'
import { chapters } from '../../content/data'
import { allAnswerable } from '../../room/data'
import { dayNumber, dueIds } from '../../room/engine'
import { useRoom } from '../../room/store'
import { Icon } from '../../components/Icon'
import type { IconName } from '../../data/icons'

// رأس صفحات الغرفة: رابط الغرفة ثم العنوان
export function RoomPage({ title, lead, icon, children }: { title: string; lead?: ReactNode; icon?: IconName; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · غرفة الاجتماعات`
  }, [title])
  return (
    <>
      <Topbar />
      <main className="page" id="main">
        <p className="crumb">
          <Link to="/room">غرفة الاجتماعات</Link>
        </p>
        <h1 className={`page-h${icon ? ' ic-h' : ''}`}>
          {icon && <Icon name={icon} size={22} />}
          <span>{title}</span>
        </h1>
        {lead && <p className="muted">{lead}</p>}
        {children}
      </main>
    </>
  )
}

const CORNERS: { to: string; name: string; line: string; icon?: IconName }[] = [
  { to: '/room/mixed', name: 'اختبار مخلوط', line: '10 أو 20 أو 40 سؤالًا من الفصول، مع فلتر الفصول والمستوى' },
  { to: '/room/traps', name: 'لا تخلطين', line: 'المتشابهات التي تختلط، وتحت كل قسم أسئلة صِلي وصح أو خطأ' },
  { to: '/room/cases', name: 'قضايا المشروع', line: 'مواقف من مشروع التطبيق، كل جزء منها من فصل' },
  { to: '/room/issues', name: 'سجل القضايا Issue Log', line: 'أسئلتكِ الخاطئة حتى تحليها', icon: 'ArrowCounterClockwise' },
  { to: '/room/opa', name: 'موجودات العمليات التنظيمية OPA', line: 'بطاقات تُقلب من جداول المقارنة وبطاقات ITTO', icon: 'Cards' },
  { to: '/room/formulas', name: 'المعادلات', line: 'معادلات المقرر بنصها، وزر «احسبي» لكل واحدة', icon: 'Calculator' },
  { to: '/room/labs', name: 'المعامل', line: 'تجربة بيدكِ: مهمة، ثم تصحيح فوري، ثم اسمها في المنهج', icon: 'Flask' },
  { to: '/room/night', name: 'ليلة الاختبار', line: 'الفخاخ، وما بقي في سجل القضايا، والتسلسلات، والمعادلات' },
]

// غرفة الاجتماعات (war room): مفتوحة دائمًا
export function RoomHub() {
  const { deck, results } = useRoom()
  const due = dueIds(deck, dayNumber()).length
  const open = Object.keys(deck).length
  useEffect(() => {
    document.title = 'غرفة الاجتماعات · يوم الإطلاق'
  }, [])

  return (
    <>
      <Topbar />
      <main className="page" id="main">
        <header className="index-head">
          <p className="brand">
            <span className="diamond" aria-hidden="true" /> war room
          </p>
          <h1 className="ic-h">
            <Icon name="ChatsCircle" size={22} />
            <span>غرفة الاجتماعات</span>
          </h1>
          <p className="muted">التدريب كله هنا: أسئلة المقرر ومراجعته.</p>
        </header>

        <ul className="corners" role="list">
          {CORNERS.map((c) => (
            <li key={c.to}>
              <Link to={c.to} className="corner">
                <span className="corner-name">
                  {c.icon && <Icon name={c.icon} />}
                  <bdi>{c.name}</bdi>
                  {c.to === '/room/issues' && open > 0 && (
                    <span className="corner-count">
                      {open} مفتوحة{due ? ` · ${due} مستحقة اليوم` : ''}
                    </span>
                  )}
                </span>
                <span className="corner-line">{c.line}</span>
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="group-h">تقدمكِ في الفصول</h2>
        <ul className="progress-list" role="list">
          {chapters.map((c) => {
            const qs = allAnswerable.filter((q) => q.ch === c.n)
            const done = qs.filter((q) => results[q.id])
            const ok = done.filter((q) => results[q.id].ok).length
            return (
              <li key={c.n}>
                <Link to={`/room/chapter/${c.n}`} className="pl-name">
                  <span className="pl-n">{c.n}</span> {c.title}
                </Link>
                <span className="pl-bar" aria-hidden="true">
                  <span style={{ width: `${(done.length / qs.length) * 100}%` }} />
                </span>
                <span className="pl-num">
                  {done.length} من {qs.length} · صحيحة {ok}
                </span>
              </li>
            )
          })}
        </ul>
        <p className="reset-row">
          <ResetProgress />
        </p>
      </main>
    </>
  )
}
