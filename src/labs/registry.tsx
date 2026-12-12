import type { ComponentType } from 'react'
import { Icon } from '../components/Icon'
import { BudgetLab, ChangeLab, ChannelsLab, CriticalLab, EvmLab, MapLab, RaciLab, RiskLab, StructuresLab, TriangleLab, WbsLab } from './Labs'

export interface LabDef {
  id: string
  title: string // اسمه في جدول «المعامل» في DESIGN.md
  ch: number
  Component: ComponentType
}

// جدول «المعامل» في DESIGN.md بترتيبه
export const LABS: LabDef[] = [
  { id: 'triangle', title: 'مثلث القيود', ch: 1, Component: TriangleLab },
  { id: 'structures', title: 'منزلق الهياكل', ch: 2, Component: StructuresLab },
  { id: 'map', title: 'املئي الخريطة', ch: 3, Component: MapLab },
  { id: 'change', title: 'مسار طلب التغيير', ch: 4, Component: ChangeLab },
  { id: 'wbs', title: 'ابني WBS', ch: 5, Component: WbsLab },
  { id: 'critical', title: 'المسار الحرج', ch: 6, Component: CriticalLab },
  { id: 'evm', title: 'لوحة القيمة المكتسبة', ch: 7, Component: EvmLab },
  { id: 'budget', title: 'مكونات الميزانية', ch: 7, Component: BudgetLab },
  { id: 'raci', title: 'RACI', ch: 9, Component: RaciLab },
  { id: 'channels', title: 'حاسبة القنوات', ch: 10, Component: ChannelsLab },
  { id: 'risk', title: 'سجل المخاطر', ch: 11, Component: RiskLab },
]

export const labsFor = (ch: number) => LABS.filter((l) => l.ch === ch)
export const labById = (id: string) => LABS.find((l) => l.id === id)

// إطار المعمل (بلا صندوق): العنوان ثم المعمل
export function LabFrame({ lab, heading = 'h2' }: { lab: LabDef; heading?: 'h1' | 'h2' }) {
  const H = heading
  return (
    <section className="lab" aria-labelledby={heading !== 'h1' ? `lab-${lab.id}` : undefined}>
      {heading !== 'h1' && (
        <H id={`lab-${lab.id}`} className="lab-h ic-h">
          <Icon name="Flask" size={22} />
          <span>معمل · {lab.title}</span>
        </H>
      )}
      <lab.Component />
    </section>
  )
}
