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

// «ملاحظات بخط اليد»: سطر للبداية، وسطر لكل مهمة، وسطر للختام
export interface Notes {
  start: string
  missions: string[] // missions[n - 1]
  closing: string
}

export interface Story {
  notes: Notes
  intro: string[]
  introButtons: string[]
  introButtonNotes: string[] // سطر توضيح تحت كل زر
  missions: Mission[]
  closing: { heading: string; lines: string[]; tool: string; refs: ToolRef[]; button: string }
}
