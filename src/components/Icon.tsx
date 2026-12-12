// أيقونات Phosphor بنمط duotone بلون الحبر الثانوي، للعرض فقط (DESIGN.md «الأيقونات»)
import { ICONS, MISSION_ICONS, SECTION_ICONS, type IconName } from '../data/icons'

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  const C = ICONS[name]
  return <C size={size} weight="duotone" className={`ic${className ? ` ${className}` : ''}`} aria-hidden="true" />
}

// بجانب عنوان القسم في ملف المشروع: 22px
export function SectionIcon({ num }: { num: string }) {
  const name = SECTION_ICONS[num]
  return name ? <Icon name={name} size={22} className="sec-ic" /> : null
}

// لكل مهمة في مخطط جانت وصفحة المهمة والختام
export function MissionIcon({ n, size = 20 }: { n: number | 'closing'; size?: number }) {
  const name = MISSION_ICONS[String(n)]
  return name ? <Icon name={name} size={size} className="mission-ic" /> : null
}
