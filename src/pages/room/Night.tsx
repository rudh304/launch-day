import { useState } from 'react'
import { byId, items } from '../../room/data'
import { shuffle } from '../../room/engine'
import { QuizRunner } from '../../room/Quiz'
import { useRoom } from '../../room/store'
import type { Item } from '../../room/types'
import { FormulaList } from './Formulas'
import { RoomPage } from './RoomHub'
import { TrapsList } from './Traps'

type Part = 'traps' | 'issues' | 'orders' | 'formulas'

// ليلة الاختبار: الفخاخ + سجل القضايا المتبقي (كله، مستحقًا أو لا) + التسلسلات (order) + المعادلات
export function Night() {
  const { deck } = useRoom()
  const [part, setPart] = useState<Part>('traps')
  const [round, setRound] = useState<Item[]>([])
  const [n, setN] = useState(0)

  const remaining = Object.keys(deck).flatMap((id) => byId.get(id) ?? [])
  const orders = items.filter((q) => q.type === 'order')
  const open = (p: Part) => {
    setPart(p)
    setRound(p === 'issues' ? shuffle(remaining) : p === 'orders' ? shuffle(orders) : [])
    setN(n + 1)
  }

  const tabs: { p: Part; label: string }[] = [
    { p: 'traps', label: 'الفخاخ' },
    { p: 'issues', label: `سجل القضايا (${remaining.length})` },
    { p: 'orders', label: `التسلسلات (${orders.length})` },
    { p: 'formulas', label: 'المعادلات' },
  ]

  return (
    <RoomPage title="ليلة الاختبار">
      <div className="chips" role="tablist" aria-label="أجزاء ليلة الاختبار">
        {tabs.map((t) => (
          <button key={t.p} type="button" role="tab" className="chip" aria-selected={part === t.p} aria-pressed={part === t.p} onClick={() => open(t.p)}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="night-panel">
        {part === 'traps' && <TrapsList practice={false} />}
        {part === 'issues' &&
          (remaining.length ? <QuizRunner key={n} items={round} onRestart={() => open('issues')} /> : <p>لا قضايا متبقية في السجل.</p>)}
        {part === 'orders' && <QuizRunner key={n} items={round} onRestart={() => open('orders')} />}
        {part === 'formulas' && <FormulaList />}
      </div>
    </RoomPage>
  )
}
