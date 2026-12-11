// القصة بعد تحليل STORY.md وقت البناء. كل نص هنا حرفي من الملف.

export interface ToolRef {
  ch: number
  id: string // معرّف القسم في ملف المشروع
  num: string
  title: string
  pageLabel: string
}

export interface Segment {
  text: string // نص الموقف كما هو
  tool: string // سطر «الأداة: …» كما هو (بلا «الأداة: »)
  refs: ToolRef[] // الأقسام المذكورة في السطر بأرقامها
}

export interface Mission {
  n: number // رقم المهمة = رقم الفصل
  heading: string // «المهمة 1 · هل هذا مشروع؟»
  title: string // «هل هذا مشروع؟»
  ch: number
  segments: Segment[]
}

export interface Story {
  intro: string[]
  introButtons: string[]
  missions: Mission[]
  closing: { heading: string; lines: string[]; tool: string; refs: ToolRef[]; button: string }
}
