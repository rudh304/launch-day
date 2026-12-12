// صورة المشاركة (1200×630) وأيقونات الموقع على الرملي، بالمعين العنابي (DESIGN.md «معاينة المشاركة والأيقونات»)، بنمط طلب واحد.
// الاستعمال: npm run og  (يكتب في public/)
import { readFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const font = 'https://fonts.googleapis.com/css2?family=Alexandria:wght@400;600&display=swap'
const og = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="${font}">
<style>html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#E9DDC6;font-family:Alexandria,sans-serif}
.wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.diamond{width:96px;height:96px;background:#8A2C3C;transform:rotate(45deg);border-radius:6px;margin-bottom:46px}
h1{margin:0;line-height:1.25;font-size:112px;font-weight:600;color:#3A2C1E}
p{margin:26px 0 0;font-size:38px;color:#6A5640}
.rule{width:140px;height:3px;margin-top:36px;background:#D3C3A5;border-radius:2px}</style></head>
<body><div class="wrap"><div class="diamond"></div><h1>يوم الإطلاق</h1><p>مراجعة تفاعلية لمقرر إدارة مشروع نظم المعلومات</p><div class="rule"></div></div></body></html>`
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
