import { Link } from 'react-router-dom'
import type { Chapter, Section } from '../content/types'
import { groupName } from '../content/data'
import { Blocks } from './Blocks'
import { Inline } from './Inline'
import { sectionItems } from '../room/data'

export function PageChip({ s }: { s: { pageLabel: string } }) {
  return <span className="page-chip">({s.pageLabel})</span>
}

// نقطة اللون واسم المجموعة معًا: اللون لا يحمل المعنى وحده
export function GroupTag({ s }: { s: Section }) {
  if (!s.group) return null
  return (
    <span className={`group-tag g-${s.group}`}>
      <span className="g-dot" aria-hidden="true" />
      {groupName(s.group)}
    </span>
  )
}

export function SectionToc({ chapter }: { chapter: Chapter }) {
  return (
    <ol className="toc">
      {chapter.sections.map((s) => (
        <li key={s.id} className={s.group ? `g-${s.group}` : undefined}>
          <Link to={`/ch/${chapter.n}#${s.id}`}>
            <span className="toc-num">{s.num}</span>
            <span className="toc-title">
              {s.group && <span className="g-dot" aria-hidden="true" />}
              <Inline text={s.title} />
            </span>
            <PageChip s={s} />
          </Link>
        </li>
      ))}
    </ol>
  )
}

// «اختبريني» أعلى القسم: أسئلته حسب page، ويختفي إن لم تكن له أسئلة
function QuizMe({ ch, s }: { ch: number; s: Section }) {
  const count = sectionItems(ch, s).length
  if (!count) return null
  return (
    <p className="quiz-me">
      <Link to={`/room/section/${ch}/${s.id}`} className="chip-link" aria-label={`اختبريني في ${s.num} (${count} سؤالًا)`}>
        اختبريني · {count}
      </Link>
    </p>
  )
}

export const hasItto = (chapter: Chapter) =>
  chapter.sections.some((s) => s.blocks.some((b) => b.t === 'itto'))

// محتوى الفصل كاملًا. يُرسم أيضًا في check:content لعدّ ما يظهر
export function ChapterView({ chapter }: { chapter: Chapter }) {
  return (
    <article className="chapter">
      <header className="chapter-head">
        <p className="chapter-kicker">
          {chapter.kicker} <PageChip s={chapter} />
        </p>
        <h1 data-c="h">{chapter.title}</h1>
        {chapter.titleEn && (
          <p className="en chapter-en" dir="ltr" lang="en">
            {chapter.titleEn}
          </p>
        )}
      </header>

      <nav aria-label={`أقسام الفصل ${chapter.n}`} className="chapter-toc">
        <h2 className="toc-h">أقسام الفصل</h2>
        <SectionToc chapter={chapter} />
      </nav>

      {chapter.intro.length > 0 && (
        <div className="chapter-intro">
          <Blocks blocks={chapter.intro} />
        </div>
      )}

      {chapter.sections.map((s) => (
        <section key={s.id} id={s.id} className={`sec${s.group ? ` g-${s.group}` : ''}`} aria-labelledby={`${s.id}-h`}>
          <QuizMe ch={chapter.n} s={s} />
          <h2 id={`${s.id}-h`} data-c="h">
            <span className="sec-num">{s.num}</span> <Inline text={s.title} /> <PageChip s={s} />
          </h2>
          {s.group && (
            <p className="sec-group">
              <GroupTag s={s} />
            </p>
          )}
          <Blocks blocks={s.blocks} />
        </section>
      ))}
    </article>
  )
}
