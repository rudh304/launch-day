// معادلات المقرر. كل نص هنا منقول حرفيًا من content/ (بلا **)، ويفشل البناء إن لم يُوجد في فصله (literals)،
// و«احسبي» يحسب بالمعادلة نفسها. القيم الجاهزة من أمثلة السلايدات فقط.

export interface Input {
  key: string
  label: string
}

export interface Form {
  text: string // المعادلة كما في الملف
  inputs: Input[]
  calc?: (v: Record<string, number>) => number // بلا calc: لا تُحسب (ETC = Reestimate)
  steps?: (v: Record<string, number>) => [string, number][] // خطوات وسيطة كما في مثال السلايد
  verdict?: 'variance' | 'index' // حكم ص92
}

export interface Formula {
  id: string
  short: string // اسم مختصر لفهرس الصفحة
  ch: number
  sec: string // رقم القسم
  name: string
  lines?: string[] // نص المحتوى كما هو (قوائم EAC، وأسطر مثال EMV، والقاعدة)
  forms: Form[]
  defaults?: Record<string, number>
  example?: string // المثال المحلول في السلايد
}

// جدول قواعد ص92
export const RULES = {
  bad: 'قصور وتخلف سواء بالتكلفة أو بالجدول الزمني',
  good: 'أداء جيد وتقدم سواء بالتكلفة أو بالجدول الزمني',
  even: 'الأداء موافق تمامًا للخطة / تطابق المؤشر مع الخطة',
}

export function verdictOf(kind: 'variance' | 'index', x: number): string {
  const pivot = kind === 'variance' ? 0 : 1
  const d = Math.round((x - pivot) * 1e9) / 1e9
  return d < 0 ? RULES.bad : d > 0 ? RULES.good : RULES.even
}

const EV = { key: 'EV', label: 'EV' }
const PV = { key: 'PV', label: 'PV' }
const AC = { key: 'AC', label: 'AC' }
const BAC = { key: 'BAC', label: 'BAC' }
const CPI = { key: 'CPI', label: 'CPI' }
const SPI = { key: 'SPI', label: 'SPI' }
const EAC = { key: 'EAC', label: 'EAC' }

export const FORMULAS: Formula[] = [
  {
    id: 'pert',
    short: 'PERT',
    ch: 6,
    sec: '6.6',
    name: 'التقدير بالنقاط الثلاث Three-Point Estimating',
    forms: [
      {
        text: '(تقدير متشائم + (تقدير الأغلبية × 4) + تقدير متفائل) / 6',
        inputs: [
          { key: 'P', label: 'تقدير متشائم' },
          { key: 'M', label: 'تقدير الأغلبية' },
          { key: 'O', label: 'تقدير متفائل' },
        ],
        calc: (v) => (v.P + v.M * 4 + v.O) / 6,
      },
    ],
    defaults: { P: 200, M: 150, O: 100 },
    example: '(200 + (4×150) + 100) ÷ 6 = 150 يومًا',
  },
  {
    id: 'sd',
    short: 'الانحراف المعياري',
    ch: 6,
    sec: '6.6',
    name: 'الانحراف المعياري للنشاط Standard Deviation Activity',
    lines: ['حيث P هو التقدير المتشائم وO هو التقدير المتفائل'],
    forms: [
      {
        text: '(P−O)/6',
        inputs: [
          { key: 'P', label: 'P' },
          { key: 'O', label: 'O' },
        ],
        calc: (v) => (v.P - v.O) / 6,
      },
    ],
  },
  {
    id: 'float',
    short: 'Total Float',
    ch: 6,
    sec: '6.7',
    name: 'Total Float',
    lines: ['والقاعدة في حسابه هي: النهاية المتأخرة – النهاية المبكرة، أو البداية المتأخرة – البداية المبكرة لكل نشاط'],
    forms: [
      {
        text: 'النهاية المتأخرة – النهاية المبكرة',
        inputs: [
          { key: 'LF', label: 'النهاية المتأخرة' },
          { key: 'EF', label: 'النهاية المبكرة' },
        ],
        calc: (v) => v.LF - v.EF,
      },
      {
        text: 'البداية المتأخرة – البداية المبكرة',
        inputs: [
          { key: 'LS', label: 'البداية المتأخرة' },
          { key: 'ES', label: 'البداية المبكرة' },
        ],
        calc: (v) => v.LS - v.ES,
      },
    ],
  },
  {
    id: 'sv',
    short: 'SV',
    ch: 7,
    sec: '7.5',
    name: 'الاختلاف في الجدول الزمني schedule variance – SV',
    forms: [{ text: 'SV = EV – PV', inputs: [EV, PV], calc: (v) => v.EV - v.PV, verdict: 'variance' }],
  },
  {
    id: 'cv',
    short: 'CV',
    ch: 7,
    sec: '7.5',
    name: 'الاختلاف في تكاليف المشروع cost variance – CV',
    forms: [{ text: 'CV = EV – AC', inputs: [EV, AC], calc: (v) => v.EV - v.AC, verdict: 'variance' }],
  },
  {
    id: 'spi',
    short: 'SPI',
    ch: 7,
    sec: '7.5',
    name: 'مؤشر الأداء الزمني للمشروع SCHEDULE PERFORMANCE INDEX – SPI',
    forms: [{ text: 'SPI = EV / PV', inputs: [EV, PV], calc: (v) => v.EV / v.PV, verdict: 'index' }],
  },
  {
    id: 'cpi',
    short: 'CPI',
    ch: 7,
    sec: '7.5',
    name: 'مؤشر الأداء المالي للمشروع COST PERFORMANCE INDEX – CPI',
    forms: [{ text: 'CPI = EV / AC', inputs: [EV, AC], calc: (v) => v.EV / v.AC, verdict: 'index' }],
  },
  {
    id: 'eac',
    short: 'EAC',
    ch: 7,
    sec: '7.5',
    name: 'Estimate At Complete – EAC',
    // القائمتان كما في ص91، وبعض صيغهما مكررة
    lines: [
      'التنبؤ للحالة المالية للمشروع في نهاية المشروع Estimate At Complete – EAC يمكن استنتاجها من خلال إحدى المعادلات:',
      'EAC = AC + (BAC − EV)',
      'EAC = BAC / CPI',
      'EAC = AC + [(BAC − EV) / (CPI × SPI)]',
      'مؤشر EAC تقدير التكلفة في نهاية المشروع ولحسابه أكثر من معادلة:',
      'EAC = BAC / CPI',
      'EAC = AC + BAC − EV',
      'EAC = AC + Bottom-up ETC',
      'EAC = AC + [(BAC − EV) / (CPI × SPI)]',
    ],
    forms: [
      { text: 'EAC = AC + (BAC − EV)', inputs: [AC, BAC, EV], calc: (v) => v.AC + (v.BAC - v.EV) },
      { text: 'EAC = BAC / CPI', inputs: [BAC, CPI], calc: (v) => v.BAC / v.CPI },
      {
        text: 'EAC = AC + [(BAC − EV) / (CPI × SPI)]',
        inputs: [AC, BAC, EV, CPI, SPI],
        calc: (v) => v.AC + (v.BAC - v.EV) / (v.CPI * v.SPI),
      },
      { text: 'EAC = AC + Bottom-up ETC', inputs: [AC, { key: 'ETC', label: 'Bottom-up ETC' }], calc: (v) => v.AC + v.ETC },
    ],
  },
  {
    id: 'etc',
    short: 'ETC',
    ch: 7,
    sec: '7.5',
    name: 'مؤشر ETC تقدير التكلفة إلى نهاية المشروع',
    forms: [
      { text: 'ETC = EAC − AC', inputs: [EAC, AC], calc: (v) => v.EAC - v.AC },
      { text: 'ETC = Reestimate', inputs: [] },
    ],
  },
  {
    id: 'vac',
    short: 'VAC',
    ch: 7,
    sec: '7.5',
    name: 'مؤشر VAC التباين في النهاية',
    forms: [{ text: 'VAC = BAC – EAC', inputs: [BAC, EAC], calc: (v) => v.BAC - v.EAC }],
  },
  {
    id: 'tcpi',
    short: 'TCPI',
    ch: 7,
    sec: '7.5',
    name: 'مؤشر TCPI مؤشر الأداء إلى نهاية المشروع',
    forms: [
      { text: 'TCPI = (BAC − EV) / (BAC − AC)', inputs: [BAC, EV, AC], calc: (v) => (v.BAC - v.EV) / (v.BAC - v.AC) },
      { text: 'TCPI = (BAC − EV) / (EAC − AC)', inputs: [BAC, EV, EAC, AC], calc: (v) => (v.BAC - v.EV) / (v.EAC - v.AC) },
    ],
  },
  {
    id: 'channels',
    short: 'قنوات الاتصال',
    ch: 10,
    sec: '10.2',
    name: 'تحليل متطلبات الاتصالات Communication Requirements Analysis',
    lines: ['حيث n تمثل عدد المعنيين بالمشروع'],
    forms: [{ text: 'n×(n−1)/2', inputs: [{ key: 'n', label: 'n' }], calc: (v) => (v.n * (v.n - 1)) / 2 }],
    defaults: { n: 8 },
    example: '8 × 7 مقسومًا على 2 = 28 قناة اتصال محتملة',
  },
  {
    id: 'emv',
    short: 'EMV',
    ch: 11,
    sec: '11.5',
    name: 'تحليل القيم المالية المتوقعة Expected monetary',
    // لا معادلة عامة في المحتوى: أسطر مثال ص103 بنصها، و«احسبي» يطبق الخطوات نفسها
    lines: [
      'المبلغ: 1,000,000، تقدير التهديد: 1,000,000 × 0.6 = 600,000 دولار (قيمة سلبية)',
      'المبلغ: 1,000,000، تقدير الفرصة: 1,000,000 × 0.4 = 400,000 دولار (قيمة موجبة)',
      'المطلوب حجزه احتياطيًا هو: 600,000 − 400,000 = 200,000 دولار',
    ],
    forms: [
      {
        text: 'المطلوب حجزه احتياطيًا',
        inputs: [
          { key: 'A', label: 'قيمة المواد المقدرة' },
          { key: 'T', label: 'احتمال ارتفاع أسعار مواد البناء إلى الضعف' },
          { key: 'O', label: 'احتمال انخفاض أسعارها' },
        ],
        steps: (v) => [
          ['تقدير التهديد', v.A * v.T],
          ['تقدير الفرصة', v.A * v.O],
        ],
        calc: (v) => v.A * v.T - v.A * v.O,
      },
    ],
    defaults: { A: 1000000, T: 0.6, O: 0.4 },
  },
]

// كل نص يجب أن يُوجد حرفيًا في فصله
export function literals(f: Formula): string[] {
  const out = [f.name, ...(f.lines ?? []), ...f.forms.map((x) => x.text), ...f.forms.flatMap((x) => x.inputs.map((i) => i.label))]
  if (f.example) out.push(f.example)
  if (f.forms.some((x) => x.verdict)) out.push(RULES.bad, RULES.good, RULES.even)
  return out
}

export function compute(form: Form, v: Record<string, number>): number | null {
  if (!form.calc || form.inputs.some((i) => !Number.isFinite(v[i.key]))) return null
  const x = form.calc(v)
  return Number.isFinite(x) ? x : null
}
