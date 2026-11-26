// Builds the three printable guides in print/ (open one and print, or save as PDF).
//   node tools/print.mjs
// Staff content only: <!-- admin --> blocks are dropped. Look: Cascade design v5 (print/print.css).
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n')
const MADE = '26 November 2026'

/** A chapter from content/: header comment gives the title and summary. */
function chapter(file, title) {
  const s = read('content/' + file)
  const head = s.match(/^<!--([\s\S]*?)-->/)
  const meta = Object.fromEntries(head[1].trim().split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
  return { title: title || meta.title, sum: meta.summary, body: s.slice(head[0].length) }
}
/** A print-only source in print/src/: parts start with <!-- part: Title | summary -->. */
function parts(file) {
  return read('print/src/' + file).split(/^<!-- part: /m).slice(1).map((p) => {
    const m = p.match(/^(.*?) \| (.*?) -->\n/)
    return { title: m[1], sum: m[2], body: p.slice(m[0].length) }
  })
}

function figure(_, kind, inner) {
  const img = inner.match(/<img[^>]*>/)[0]
  const cap = (inner.match(/<figcaption>([\s\S]*?)<\/figcaption>/) || [])[1]
  const spots = [...inner.matchAll(/<span class="hotspot" data-x="([\d.]+)" data-y="([\d.]+)" data-title="([^"]*)"[^>]*>([\s\S]*?)<\/span>/g)]
  const pins = spots.map((h, i) => `<b class="pin" style="left:${h[1]}%;top:${h[2]}%">${i + 1}</b>`).join('')
  const legend = spots.map((h) => `<li><strong>${h[3]}</strong> ${h[4]}</li>`).join('\n')
  return `<div class="fig ${kind}"><div class="shot">${img}${pins}</div><div class="notes"><ol class="legend">\n${legend}\n</ol>${cap ? `<p class="cap">${cap}</p>` : ''}</div></div>`
}
function walkthrough(_, inner) {
  const steps = [...inner.matchAll(/<div class="wt-step" data-title="([^"]*)">([\s\S]*?)\n  <\/div>/g)]
  return '<ol class="wt">\n' + steps.map((s) => `<li><strong>${s[1]}</strong>${s[2]}</li>`).join('\n') + '\n</ol>'
}
function body(html) {
  return html
    .replace(/<!-- admin -->[\s\S]*?<!-- \/admin -->\n?/g, '')
    .replace(/<p>(Next: |The full wording is in )<a href="#[\s\S]*?<\/p>\n?/g, '')
    .replace(/<div class="task-finder">[\s\S]*?\n<\/div>/g, (b) => b.replace(/<a class="task"[^>]*>/g, '<div class="task">').replace(/<\/a>/g, '</div>'))
    .replace(/<figure class="annotated (phone|strip)">([\s\S]*?)<\/figure>/g, figure)
    .replace(/<div class="walkthrough"[^>]*>([\s\S]*?)\n<\/div>/g, walkthrough)
    .replace(/<a href="#[^"]*">([\s\S]*?)<\/a>/g, '$1')
    .replace(/<input type="checkbox">/g, '<i class="box"></i>')
    .replace(/src="img\//g, 'src="../img/')
    .replace(/src="pimg\//g, 'src="img/')
}

function page({ file, kicker, title, sub, list, also }) {
  const toc = list.map((p, i) => `<li><b>${i + 1}</b><span><strong>${p.title}</strong>${p.sum}</span></li>`).join('\n')
  const secs = list.map((p, i) => `<section class="part">
<header><p class="kicker">${kicker} · Part ${i + 1} of ${list.length}</p><h1>${p.title}</h1><p class="sum">${p.sum}</p></header>
${body(p.body)}</section>`).join('\n')
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} · Cascade Hideaway</title>
<link rel="stylesheet" href="print.css">
</head>
<body>
<section class="cover">
<p class="kicker">Cascade Hideaway · Team guide</p>
<h1>${title}</h1>
<p class="sub">${sub}</p>
<hr>
<ol class="toc">
${toc}
</ol>
<p class="foot">${also}<br>Made ${MADE}. Every picture uses made-up guests. To print: open this page and choose Print, or Save as PDF.</p>
<p class="promise">Hotel Comfort. Home Warmth.</p>
</section>
${secs}
</body>
</html>
`
  writeFileSync(join(ROOT, 'print', file), html)
  console.log(file, list.length, 'parts')
}

const rule = chapter('026-s18-payment-rule.html', 'The payment rule')
page({
  file: 'cascade-app.html', kicker: 'The Cascade app', title: 'The Cascade app',
  sub: 'A step by step guide to the Staff app: the five tabs, your day, your guests, your tasks, the stock and your pay.',
  list: [
    chapter('021-s14-staff-app.html', 'Start here'),
    chapter('022-s15-app-today.html', 'Today and your guests'),
    chapter('023-s16-app-calendar-tasks.html', 'Calendar, notices and tasks'),
    chapter('024-s17-app-stock-pay.html', 'Inventory and your cleaning fee'),
    rule,
  ],
  also: 'See also: The guest guide, and The booking site.',
})
page({
  file: 'guest-guide.html', kicker: 'The guest guide', title: 'The guest guide',
  sub: 'What a guest sees when they open the guide, from the first question to the thank-you page, and what to tell them.',
  list: parts('guest-guide.html'),
  also: 'See also: The Cascade app, and The booking site.',
})
page({
  file: 'booking-site.html', kicker: 'The booking site', title: 'The booking site',
  sub: 'What a guest sees when they book with us directly, how they pay, and the payment rule in plain words.',
  list: [...parts('booking-site.html'), rule],
  also: 'See also: The Cascade app, and The guest guide.',
})
