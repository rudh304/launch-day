import { useState } from 'react'
import type { TableBlock } from '../content/types'
import { Inline, plain } from './Inline'

// الجدول العريض أو الطويل الخلايا يصير على الشاشة الضيقة صفوفًا متتالية، وكل خلية تحمل اسم عمودها (CSS)، دون حذف عمود
const isWide = (b: TableBlock) =>
  b.head.length > 3 || (b.head.length === 3 && b.rows.some((r) => r.some((c) => plain(c).length > 40)))

export function Table({ b }: { b: TableBlock }) {
  const compare = b.variant === 'compare'
  const grid = b.variant === 'grid'
  const [hidden, setHidden] = useState<number | null>(null)
  const [shown, setShown] = useState<Set<string>>(new Set())

  const toggle = (c: number) => {
    setHidden(hidden === c ? null : c)
    setShown(new Set())
  }

  return (
    <figure className={`table-wrap${compare ? ' compare' : ''}`}>
      {b.caption && (
        <figcaption>
          <Inline text={b.caption} />
        </figcaption>
      )}
      {compare && (
        <div className="colbar" role="group" aria-label="إخفاء عمود لاختبار نفسك">
          <span className="colbar-label">اختبري نفسك: أخفي عمودًا</span>
          {b.head.map((h, c) => (
            <button key={c} type="button" className="chip" aria-pressed={hidden === c} onClick={() => toggle(c)}>
              {hidden === c ? 'أظهري' : 'أخفي'} «{plain(h)}»
            </button>
          ))}
        </div>
      )}
      {/* جدول RACI إنجليزي كما في السلايد، فيُعرض من اليسار بترتيب أعمدته */}
      <table className={`tbl${grid ? ' grid' : isWide(b) ? ' wide' : ''}`} dir={grid ? 'ltr' : undefined}>
        <thead>
          <tr>
            {b.head.map((h, c) => (
              <th key={c} scope="col">
                <Inline text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {b.rows.map((row, r) => (
            <tr key={r} data-row={`${b.id}:${r}`}>
              {row.map((cell, c) => {
                const key = `${r}:${c}`
                const isHidden = hidden === c && !shown.has(key)
                const label = plain(b.head[c])
                return (
                  <td key={c} data-label={label} className={c === 0 ? 'lead' : undefined}>
                    {isHidden ? (
                      <button
                        type="button"
                        className="reveal"
                        aria-label={`اكشفي: ${label}`}
                        onClick={() => setShown(new Set(shown).add(key))}
                      >
                        اكشفي
                      </button>
                    ) : (
                      <Inline text={cell} />
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
