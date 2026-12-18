const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

function priceLine(row) {
  const amount = row.amount == null
    ? 'Currently unavailable'
    : (row.basis === 'from' ? 'From ' : '') + 'IDR ' + row.amount.toLocaleString('id-ID')
  return `<section><strong>${escape(row.name)}</strong><b>${amount}</b>
    <div>${escape(row.installation)}</div></section>`
}

function pricing(rows = []) {
  const quotes = rows.filter(row => row.basis === 'quote')
  const details = rows.filter(row => row.basis !== 'quote').map(priceLine).join('')
  if (rows.length && !quotes.length) return details
  const names = quotes.map(row => escape(row.name)).join(', ')
  return details + `<section>${names ? '<strong>'+names+'</strong>' : ''}
    <a href="mailto:filterbali@gmail.com?subject=Pricing%20enquiry">Enquire about pricing</a></section>`
}

// Inline only the studio masters, never a user-supplied URL or attachment.
export async function render(item, read, {draft=false, date, download=false}={}) {
  const [logo, heading, body] = await Promise.all([
    'brand/logo-light.svg','fonts/barlow-condensed-600.woff2','fonts/source-sans-3-400.woff2'
  ].map(async file => {
    const data = new Uint8Array(await read('/assets/' + file))
    let binary = ''
    for (let i=0; i<data.length; i+=8192) binary += String.fromCharCode(...data.subarray(i,i+8192))
    return 'data:' + (file.endsWith('svg') ? 'image/svg+xml' : 'font/woff2') + ';base64,' + btoa(binary)
  }))
  const size = draft && item.format === 'Slide' ? '1600px 900px'
    : draft && item.format === 'Square' ? '1080px 1080px' : 'A4'
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${draft?'Draft · ':''}${escape(item.title)} | Smart Water Systems</title>
<style>
@font-face{font-family:Barlow;src:url(${heading})}
@font-face{font-family:Source;src:url(${body})}
*{box-sizing:border-box}html{background:#e5ebe0;color:#224638;font:19px/1.55 Source,sans-serif}
body{background:#f7f6ef;max-width:${size.split(' ')[0]==='A4'?'830px':size.split(' ')[0]};margin:3vw auto;padding:clamp(22px,6vw,72px);overflow-wrap:anywhere}
header,footer{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between}
header{border-bottom:3px solid #71c05d;padding-bottom:26px}img{width:200px;max-width:100%}
a{background:#0e122d;color:white;padding:.5em 1em;text-decoration:none;font-size:16px;border-radius:4px}
h1{font:normal clamp(42px,6vw,72px)/1.04 Barlow,sans-serif;margin:.8em 0 .5em;color:#0e122d;break-after:avoid}
p{white-space:pre-wrap;orphans:3;widows:3}
section,footer{border-top:1px solid #b6c7bb;padding:18px 0;break-inside:avoid}
section{display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:space-between}section div{width:100%;font-size:.9em}
footer{margin-top:48px;font-size:15px;color:#506259}
@page{size:${size};margin:17mm}
@media print{html,body{background:white;font-size:${size==='A4'?'12pt':'22pt'};margin:0;padding:0;max-width:none}h1{font-size:3em}header a{display:none}section a{background:none;color:inherit;padding:0}section a::after{content:" · filterbali@gmail.com"}}
</style><header><img src="${logo}" alt="Smart Water Systems">
${draft?'DRAFT · '+escape(item.format):download?'<a href="?download=pdf">Download PDF</a>':''}</header>
<main><h1>${escape(item.title)}</h1>${draft ? (item.proof||[]).map(pic=>`<figure style="display:inline-block;vertical-align:top;width:48%;margin:0 1% 0 0;break-inside:avoid;font-size:10pt"><img style="width:auto;max-height:47mm" src="${escape(pic.src)}" alt=""><figcaption>${escape(pic.caption)} · Internal review only</figcaption></figure>`).join('') : ''}<p>${escape(item.body)}</p>
${draft ? '' : pricing(item.prices)}</main>
<footer><span>Smart Water Systems · Bali</span><span>${date?date+' · ':''}Revision ${item.revision}${item.priceRevision!=null?' · Price book '+item.priceRevision:''}</span></footer></html>`
}
