import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CHAPTER_NS } from '../../content/data'
import { items, LEVELS } from '../../room/data'
import { pick } from '../../room/engine'
import { QuizRunner } from '../../room/Quiz'
import type { Item } from '../../room/types'
import { RoomPage } from './RoomHub'

const COUNTS = [10, 20, 40]

function toggle(list: number[], v: number) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v].sort((a, b) => a - b)
}

// أسئلة مخلوطة بين الفصول. أجزاء القضايا لها ركنها
export function MixedQuiz() {
  const [params] = useSearchParams()
  const [count, setCount] = useState(() => (COUNTS.includes(Number(params.get('n'))) ? Number(params.get('n')) : 10))
  const [chs, setChs] = useState(CHAPTER_NS)
  const [levels, setLevels] = useState([1, 2, 3, 4])
  const [round, setRound] = useState<Item[] | null>(null)
  const [n, setN] = useState(0)

  const pool = useMemo(() => items.filter((q) => chs.includes(q.ch) && levels.includes(q.l ?? 0)), [chs, levels])
  const start = () => {
    setRound(pick(pool, count))
    setN(n + 1)
  }

  return (
    <RoomPage title="اختبار مخلوط">
      {round ? (
        <QuizRunner
          key={n}
          items={round}
          onRestart={start}
          doneExtra={
            <button type="button" className="btn-text" onClick={() => setRound(null)}>
              غيّري الإعدادات
            </button>
          }
        />
      ) : (
        <div className="setup">
          <fieldset>
            <legend>عدد الأسئلة</legend>
            <div className="chips">
              {COUNTS.map((c) => (
                <button key={c} type="button" className="chip" aria-pressed={count === c} onClick={() => setCount(c)}>
                  {c}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>الفصول</legend>
            <div className="chips">
              <button
                type="button"
                className="chip"
                aria-pressed={chs.length === CHAPTER_NS.length}
                onClick={() => setChs(chs.length === CHAPTER_NS.length ? [] : CHAPTER_NS)}
              >
                الكل
              </button>
              {CHAPTER_NS.map((c) => (
                <button key={c} type="button" className="chip" aria-pressed={chs.includes(c)} onClick={() => setChs(toggle(chs, c))}>
                  {c}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>المستوى</legend>
            <div className="chips">
              {[1, 2, 3, 4].map((l) => (
                <button key={l} type="button" className="chip" aria-pressed={levels.includes(l)} onClick={() => setLevels(toggle(levels, l))}>
                  {l} · {LEVELS[l]}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="muted">
            {pool.length} سؤالًا تطابق اختياركِ
            {pool.length < count && pool.length > 0 ? `، فستأتي كلها (${pool.length})` : ''}.
          </p>
          <div className="actions">
            <button type="button" className="btn" disabled={!pool.length} onClick={start}>
              ابدئي
            </button>
          </div>
        </div>
      )}
    </RoomPage>
  )
}
