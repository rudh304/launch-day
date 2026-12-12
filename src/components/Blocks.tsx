import { createContext, useContext, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Block, IttoBlock, IttoRow, ListBlock, ListItem, NoteBlock, ParaBlock, TreeLineBlock } from '../content/types'
import { Inline, RichText, isLatin } from './Inline'
import { Table } from './Table'
import { Icon } from './Icon'

// أي صف من بطاقات ITTO مطموس في الفصل كله (زر «أخفي المخرجات»)
export const IttoHide = createContext<IttoRow | null>(null)

// data-c يستخدمه check:content لعدّ ما يظهر فعلًا في الصفحة
export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => (
        <BlockView key={i} b={b} />
      ))}
    </>
  )
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'p':
      return <Para b={b} />
    case 'list':
      if (b.variant === 'seq') return <SeqList b={b} />
      if (b.variant === 'tree') return <TreeList b={b} />
      return <List b={b} />
    case 'table':
      return <Table b={b} />
    case 'treeline':
      return <TreeLine b={b} />
    case 'itto':
      return <Itto b={b} />
    case 'note':
      return <Note b={b} />
  }
}

function SlideBadge() {
  return (
    <span className="badge slide-badge">
      <WarnIcon size={14} />
      ملاحظة على السلايد
    </span>
  )
}

function Para({ b }: { b: ParaBlock }) {
  if (b.slide)
    return (
      <p className="slide-note" data-c="slide">
        <SlideBadge />
        <RichText text={b.text} />
      </p>
    )
  return isLatin(b.text) ? (
    <p className="en" dir="ltr" lang="en">
      <Inline text={b.text} />
    </p>
  ) : (
    <p>
      <RichText text={b.text} />
    </p>
  )
}

function ItemText({ it }: { it: ListItem }) {
  if (it.slide)
    return (
      <span className="slide-note" data-c="slide">
        <SlideBadge />
        <RichText text={it.text} />
      </span>
    )
  return it.text ? <RichText text={it.text} /> : null
}

function List({ b }: { b: ListBlock }) {
  const Tag = b.ordered ? 'ol' : 'ul'
  return (
    <Tag className={`list${b.ordered ? ' ordered' : ''}${b.cont ? ' cont' : ''}`}>
      {b.items.map((it, i) => (
        <li key={i} data-c="item" className={it.slide ? 'slide-item' : undefined}>
          <span className="mark" aria-hidden={!b.ordered}>
            {b.ordered ? `${it.n}.` : ''}
          </span>
          <div className="item-body">
            <ItemText it={it} />
            <Blocks blocks={it.children} />
          </div>
        </li>
      ))}
    </Tag>
  )
}

// [تسلسل]: خط مرقم متصل
function SeqList({ b }: { b: ListBlock }) {
  return (
    <figure className="seq-wrap">
      {b.caption && (
        <figcaption>
          <Inline text={b.caption} />
        </figcaption>
      )}
      <ol className="seq">
        {b.items.map((it, i) => (
          <li key={i} data-c="item">
            <span className="dot">{it.n ?? i + 1}</span>
            <div className="item-body">
              <ItemText it={it} />
              <Blocks blocks={it.children} />
            </div>
          </li>
        ))}
      </ol>
    </figure>
  )
}

// إصلاح ** المقطوعة بعد تقسيم السطر عند الأسهم أو الشرطات
export function fixBold(s: string): string {
  const t = s.trim()
  if ((t.split('**').length - 1) % 2 === 0) return t
  if (t.startsWith('**')) return t.slice(2).trim()
  const i = t.lastIndexOf('**')
  return (t.slice(0, i) + t.slice(i + 2)).trim()
}

const arrows = (s: string) => s.split(/\s*←\s*/).map(fixBold)

// [شجرة] على قائمة: كل بند فرع، و«أب ← ابن · ابن ← حفيد» مستويات متداخلة، والقوائم الداخلية فروع أيضًا
function TreeList({ b }: { b: ListBlock }) {
  return (
    <figure className="tree">
      {b.caption && (
        <figcaption className="tree-root">
          <Inline text={b.caption} />
        </figcaption>
      )}
      <TreeBranches b={b} />
    </figure>
  )
}

function TreeBranches({ b }: { b: ListBlock }) {
  return (
    <ul className="branches">
      {b.items.map((it, i) => {
        const [head, ...levels] = arrows(it.text)
        return (
          <li key={i} className="branch" data-c="item">
            <span className="branch-label">
              <Inline text={head} />
            </span>
            {levels.length > 0 && <Leaves levels={levels} />}
            {it.children.map((c, j) => (c.t === 'list' ? <TreeBranches key={j} b={c} /> : <BlockView key={j} b={c} />))}
          </li>
        )
      })}
    </ul>
  )
}

// المستوى الأول أوراق يفصلها ·، والمستوى التالي يتدلى من آخر ورقة
function Leaves({ levels }: { levels: string[] }) {
  const [first, ...rest] = levels
  const leaves = first.split(/\s+·\s+/).map(fixBold)
  return (
    <ul className="leaves">
      {leaves.map((leaf, j) => (
        <li key={j}>
          <Inline text={leaf} />
          {j === leaves.length - 1 && rest.length > 0 && <Leaves levels={rest} />}
        </li>
      ))}
    </ul>
  )
}

// [شجرة] في سطر واحد
function TreeLine({ b }: { b: TreeLineBlock }) {
  const text = b.text
  // مسارات PDM: «Start → A → C · Start → B» تُقرأ من اليسار
  if (text.includes('→'))
    return (
      <figure className="tree paths">
        {text.split(/\s+·\s+/).map((p, i) => (
          <ol key={i} className="path" dir="ltr">
            {p.split(/\s*→\s*/).map((node, j) => (
              <li key={j}>
                <Inline text={fixBold(node)} />
              </li>
            ))}
          </ol>
        ))}
      </figure>
    )
  if (text.includes('←')) {
    let body = text
    let cap: string | undefined
    let tail: string | undefined
    const colon = body.indexOf(':')
    if (colon > 0 && colon < body.indexOf('←')) {
      cap = body.slice(0, colon + 1)
      body = body.slice(colon + 1)
    }
    const semi = body.indexOf('؛')
    if (semi > 0) {
      tail = body.slice(semi + 1).trim()
      body = body.slice(0, semi)
    }
    const levels = arrows(body)
    return (
      <figure className="tree chain">
        {cap && (
          <figcaption className="tree-root">
            <Inline text={cap} />
          </figcaption>
        )}
        <Chain levels={levels} />
        {tail && (
          <p className="tree-tail">
            <Inline text={tail} />
          </p>
        )}
      </figure>
    )
  }
  const colon = text.indexOf(':')
  if (colon > 0) {
    const leaves = text
      .slice(colon + 1)
      .replace(/\.\s*$/, '')
      .split(/\s+–\s+/)
      .map(fixBold)
    return (
      <figure className="tree">
        <figcaption className="tree-root">
          <Inline text={text.slice(0, colon + 1)} />
        </figcaption>
        <ul className="branches">
          {leaves.map((l, i) => (
            <li key={i} className="branch">
              <span className="branch-label">
                <Inline text={l} />
              </span>
            </li>
          ))}
        </ul>
      </figure>
    )
  }
  return (
    <figure className="tree">
      <p className="tree-root">
        <Inline text={text} />
      </p>
    </figure>
  )
}

function Chain({ levels }: { levels: string[] }) {
  const [head, ...rest] = levels
  return (
    <ul className="branches">
      <li className="branch">
        <span className="branch-label">
          <Inline text={head} />
        </span>
        {rest.length > 0 && <Chain levels={rest} />}
      </li>
    </ul>
  )
}

// ---------- بطاقة ITTO ----------
const ITTO_LABELS: [IttoRow, string, string][] = [
  ['in', 'المدخلات', 'Inputs'],
  ['tt', 'الأدوات والتقنيات', 'Tools & Techniques'],
  ['out', 'المخرجات', 'Outputs'],
]

export function Itto({ b }: { b: IttoBlock }) {
  const hide = useContext(IttoHide)
  // يُصفَّر الكشف كلما تغيّر الصف المطموس
  return <IttoCard key={hide ?? 'none'} b={b} hide={hide} />
}

function IttoCard({ b, hide }: { b: IttoBlock; hide: IttoRow | null }) {
  const [shown, setShown] = useState(false)
  return (
    <figure className="itto" data-c="itto" aria-label={`ITTO — ${b.name}`}>
      <figcaption className="itto-name">
        <span className="itto-tag">ITTO</span>
        <bdi dir="ltr" lang="en">
          {b.name}
        </bdi>
      </figcaption>
      <dl className="itto-rows">
        {ITTO_LABELS.map(([k, ar, en]) => {
          const hidden = hide === k && !shown
          return (
            <div key={k} className={`itto-row${hidden ? ' is-hidden' : ''}`} data-c="item">
              <dt>
                {ar} <bdi dir="ltr" lang="en" className="itto-en">{en}</bdi>
              </dt>
              <dd>
                <ol className="itto-els" dir="ltr" lang="en" aria-hidden={hidden || undefined}>
                  {b.rows[k].map((e, i) => (
                    <li key={i} data-c="itto-el">
                      {e}
                    </li>
                  ))}
                </ol>
                {hidden && (
                  <button type="button" className="reveal itto-reveal" onClick={() => setShown(true)}>
                    اكشفي {ar} ({b.rows[k].length})
                  </button>
                )}
              </dd>
            </div>
          )
        })}
      </dl>
    </figure>
  )
}

// ---------- الملاحظات ----------
function WarnIcon({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M12 3 2 21h20L12 3Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 10v5M12 18v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

// [فخ]: عنوان «لا تخلطين» بلون الخطأ ثم النص، بلا صندوق
export function TrapText({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <aside className="trap" aria-label="لا تخلطين">
      <p className="trap-h">
        <Icon name="Warning" />
        لا تخلطين
      </p>
      <p>
        <Inline text={text.replace(/^لا تخلطين:\s*/, '')} />
      </p>
      {children}
    </aside>
  )
}

function Note({ b }: { b: NoteBlock }) {
  const kids = b.children.length > 0 && <Blocks blocks={b.children} />
  if (b.kind === 'trap')
    return (
      <TrapText text={b.text} >
        {kids}
      </TrapText>
    )
  if (b.kind === 'link')
    return (
      <p className="xref">
        <Icon name="LinkSimple" className="note-ic" />
        <Inline text={b.text} />{' '}
        {b.target && (
          <Link to={b.target.href} className="xref-link">
            ← انتقلي إلى {b.target.label}
          </Link>
        )}
      </p>
    )
  return (
    <div className={`aside-note ${b.kind}`}>
      <p>
        <span className="badge">
          {b.kind === 'study' && <Icon name="NotePencil" size={16} className="note-ic" />}
          {b.kind === 'study' ? 'للتذكر · ليست من السلايدات' : 'سؤال نقاش'}
        </span>
        <Inline text={b.text} />
      </p>
      {kids}
    </div>
  )
}
