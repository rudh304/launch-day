// صورة المشاركة (1200×630) وأيقونات الموقع على الرملي، بأشرطة جانت والمعين العنابي (DESIGN.md «معاينة المشاركة والأيقونات»)، بنمط طلب واحد.
// الاستعمال: npm run og  (يكتب في public/)
import { readFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const font = 'https://fonts.googleapis.com/css2?family=Alexandria:wght@400;600&display=swap'
// خمسة أشرطة جانت قصيرة متدرجة بألوان المجموعات الخمس (من اليمين كما في مخطط الموقع)، تنتهي عند المعين العنابي
const BARS = ['#6A3E78', '#2C568A', '#2E6649', '#8A4512', '#8A2C3C']
const bars = BARS.map(
  (c, i) => `<div class="row" style="margin-right:${i * 112}px"><span class="bar" style="background:${c}"></span>${i === BARS.length - 1 ? '<span class="diamond"></span>' : ''}</div>`,
).join('')
const og = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="${font}">
<style>html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#E9DDC6;font-family:Alexandria,sans-serif}
.wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.gantt{width:700px;margin-bottom:44px;padding-bottom:6px;border-bottom:2px solid #D3C3A5}
.row{display:flex;align-items:center;gap:22px;height:24px;margin-bottom:12px}
.bar{display:block;width:150px;height:24px;border-radius:5px}
.diamond{display:block;width:30px;height:30px;background:#8A2C3C;transform:rotate(45deg);border-radius:3px}
h1{margin:0;line-height:1.25;font-size:104px;font-weight:600;color:#3A2C1E}
p{margin:22px 0 0;font-size:36px;color:#6A5640}</style></head>
<body><div class="wrap"><div class="gantt">${bars}</div><h1>يوم الإطلاق</h1><p>مراجعة تفاعلية لمقرر إدارة مشروع نظم المعلومات</p></div></body></html>`
const icon = readFileSync('public/favicon.svg', 'utf8')
const iconPage = (n: number) =>
  `<!doctype html><html><body style="margin:0;width:${n}px;height:${n}px;background:#E9DDC6">${icon.replace('<svg ', `<svg width="${n}" height="${n}" `)}</body></html>`

const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
try {
  const p = await b.newPage()
  await p.setViewport({ width: 1200, height: 630 })
  await p.setContent(og, { waitUntil: 'networkidle0' })
  await p.evaluate('document.fonts.ready')
  await p.screenshot({ path: 'public/og.png' })
  for (const [n, name] of [
    [180, 'apple-touch-icon.png'],
    [512, 'icon-512.png'],
    [192, 'icon-192.png'],
  ] as const) {
    await p.setViewport({ width: n, height: n })
    await p.setContent(iconPage(n))
    await p.screenshot({ path: `public/${name}` })
  }
} finally {
  await b.close()
}
