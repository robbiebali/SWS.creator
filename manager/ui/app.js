const $ = selector => document.querySelector(selector)
const main = $('main')
const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const date = value => new Date(value).toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'})
const names = {brochure:'Brochure', 'one-off':'One-off'}
const basis = {fixed:'Fixed',from:'From',quote:'Quote required',unavailable:'Unavailable'}
const priced = key => key === 'fixed' || key === 'from'
const money = p => priced(p.basis) ? `${p.basis === 'from' ? 'From ' : ''}IDR ${p.amount.toLocaleString('en-US')}` : basis[p.basis]
const options = (map, selected) => Object.entries(map).map(([key,label]) =>
  `<option value="${key}" ${key === selected ? 'selected' : ''}>${label}</option>`).join('')
let state, selected, query = '', filter = '', page, dirty = false, busy = false, timer
const itemById = id => state.items.find(i => i.id === id)
const variants = item => state.prices.filter(p => item.variantIds.includes(p.id))
const status = item => item.published === item.revision ? 'Published' : item.published ? 'New draft' : 'Draft'

function notice(text) {
  clearTimeout(timer)
  $('#status').textContent = text
  timer = setTimeout(() => $('#status').textContent = '', 3200)
}

async function request(payload, done) {
  if (busy) return
  busy = true
  $('body').inert = true
  main.setAttribute('aria-busy', 'true')
  $('#message').textContent = ''
  try {
    const res = await fetch('/api', payload ? {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({version:state.version,...payload})
    } : {})
    const data = await res.json()
    if (!res.ok || data.error) throw Error(data.error || 'Request failed. Reload to try again.')
    const previous = state
    state = data
    for (const button of document.querySelectorAll('nav button:not([data-page="library"])')) button.hidden=!!state.editor
    done(data, previous)
  } catch (error) {
    $('#message').textContent = error.message
    $('#message').scrollIntoView()
    if (!state) main.innerHTML = '<a href="/">Retry loading studio</a>'
  } finally {
    busy = false
    $('body').inert = false
    main.setAttribute('aria-busy', 'false')
  }
}

function screen(name, content) {
  page = name
  dirty = false
  $('#message').textContent = ''
  for (const button of document.querySelectorAll('nav button'))
    button.setAttribute('aria-current', String(button.dataset.page === page))
  main.innerHTML = content
  window.scrollTo(0,0)
}
const canLeave = () => !dirty || confirm('Discard unsaved changes?')
window.onbeforeunload = event => {
  if (dirty) event.preventDefault()
}
$('nav').onclick = event => {
  const target = event.target.dataset.page
  if (target && state && canLeave()) ({library,book,links})[target]()
}

function library() {
  screen('library', `<div class="row title"><h1>Asset library</h1>
    <div class="row"><button id="one">New one-off</button><button class="primary" id="new">New brochure</button></div></div>
    <div class="split"><section><div class="search">
    <input type="search" id="query" aria-label="Search library" placeholder="Search library…" value="${escape(query)}">
    <select aria-label="Filter library" id="filter">${options({'':'All assets',brochure:'Brochures','one-off':'One-offs',draft:'Drafts',live:'Published'},filter)}</select>
    </div><div id="list"></div></section>
    <section id="detail"></section></div>`)
  $('#one').onclick = () => edit({kind:'one-off'})
  $('#new').onclick = () => edit({kind:'brochure'})
  $('#query').oninput = e => { query = e.target.value; results() }
  $('#filter').onchange = e => { filter = e.target.value; results() }
  results()
}

function results() {
  const matches = state.items.filter(i =>
    (!filter || filter === i.kind || (filter === 'draft' && status(i) !== 'Published') || (filter === 'live' && i.published)) &&
    [i.title,i.category,i.language,i.format,...variants(i).map(v => v.name)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const item = matches.find(i => i.id === selected) || matches[0]
  selected = item?.id
  $('#list').innerHTML = matches.map((i,n) => `<button class="entry" aria-pressed="${item === i}" data-index="${n}">
    <span><strong>${escape(i.title)}</strong><small>${escape(i.category)} · ${escape(i.language)} · ${names[i.kind]}</small>
    <small>${escape(variants(i).map(p => p.name).filter(name => name !== i.title).join(', '))}</small></span>
    <span>${status(i)}<small>r${i.revision} · ${date(i.updated)}</small></span></button>`).join('') ||
    '<p>No matching assets. Clear your filters or create a draft.</p>'
  $('#list').onclick = e => {
    const button = e.target.closest('button')
    if (!button) return
    selected = matches[button.dataset.index].id
    results()
    $('#list [aria-pressed=true]').focus({preventScroll:true})
    if (matchMedia('(max-width: 800px)').matches) $('#detail').scrollIntoView()
  }
  $('#detail').innerHTML = ''
  if (!item) return
  const single = item.kind === 'one-off'
  $('#detail').innerHTML = `<div class="row title"><strong>${escape(item.format)} preview · r${item.revision}</strong>
    <button id="edit">Edit draft</button></div>
    ${proof(item)}
    ${item.notes ? `<details><summary>Private notes</summary><p>${escape(item.notes)}</p></details>` : ''}
    <a class="button" target="_blank" rel="noopener" href="/api/draft/${encodeURIComponent(item.id)}?preview=1">Full-page preview</a>
    ${state.pdfAvailable ? `<a class="button" download href="/api/draft/${encodeURIComponent(item.id)}?download=pdf">Download draft PDF</a>` : ''}
    ${single || state.editor ? `<a class="button" download href="/api/draft/${encodeURIComponent(item.id)}">Download draft HTML</a>` : `
      ${item.published ? `<form id="share"><strong>Live edition · r${item.published}</strong>
      ${state.pricingEnabled ? '' : '<small>All prices are hidden. Priced links will show prices when restored in the price book.</small>'}
      <div class="row"><select aria-label="Customer pricing"><option value="no">Without prices</option><option value="yes">With prices</option></select>
      <button class="primary">Create link</button></div></form>` : ''}
      ${status(item) !== 'Published' ? `<details><summary>Review and publish</summary>
      <form id="publish">
      <label>Source and review evidence<input required name="evidence"></label>
      <label class="check"><input type="checkbox" required>I verified the technical details and approved this text without any prices.</label>
      <button class="primary">Publish r${item.revision} to all live links</button></form></details>` : ''}`}`
  $('#edit').onclick = () => edit(item)
  if ($('#publish')) $('#publish').onsubmit = e => {
    e.preventDefault()
    request({action:'publish',id:item.id,evidence:e.target.evidence.value}, () => {
      filter = ''
      library()
      notice('Revision published')
    })
  }
  if ($('#share')) $('#share').onsubmit = e => {
    e.preventDefault()
    request({action:'share',id:item.id,priced:$('#share select').value === 'yes'}, data => links(data.url))
  }
}

function proof(i) {
  return `<article class="${escape(i.format)}"><div class="row title"><img width="124" alt="Smart Water Systems" src="/assets/brand/logo-light.svg">
    <small>${i.published && i.published === i.revision ? 'Published' : 'Draft'}</small></div>
    <h2>${escape(i.title || 'Untitled')}</h2>
    ${(i.proof || []).map(pic=>`<figure><img alt="${escape(pic.caption)}" src="${escape(pic.src)}"><figcaption>${escape(pic.caption)} · Internal review only</figcaption></figure>`).join('')}<p>${escape(i.body)}</p>
    ${variants(i).map(p => `<div class="variant">${escape(p.name)}</div>`).join('')}</article>`
}

function edit(item) {
  const single = item.kind === 'one-off'
  screen('library', `<div class="row title"><h1>${item.id ? 'Edit' : 'New'} ${names[item.kind].toLowerCase()}</h1>
    <button id="cancel">Cancel</button></div>
    <div class="split"><form id="editor">
    <label>Title<input required name="title" value="${escape(item.title)}"></label>
    <div class="fields"><label>Category<input required name="category" value="${escape(item.category ?? (single ? 'One-off' : ''))}"></label>
    <label>Language<input required name="language" value="${escape(item.language ?? 'English')}"></label>
    <label>Format<select name="format">${options(single ? {A4:'A4',Slide:'Slide',Square:'Square'} : {A4:'A4'},item.format)}</select></label></div>
    <label>Body text<textarea name="body" required rows="6">${escape(item.body)}</textarea></label>
    ${single ? '' : `<fieldset><legend>Standard variants</legend>${state.prices.map(p =>
      `<label class="check"><input type="checkbox" name="variantIds" value="${escape(p.id)}" ${item.variantIds?.includes(p.id) ? 'checked' : ''}>${escape(p.name)}</label>`).join('')}</fieldset>`}
    <label>Private notes<textarea name="notes" rows="2">${escape(item.notes)}</textarea></label>
    <button class="primary">Save draft</button></form><section id="proof"></section></div>`)
  const editor = $('#editor')
  function read() {
    const data = new FormData(editor)
    return {proof:item.proof,kind:item.kind,id:item.id,...Object.fromEntries(data),variantIds:data.getAll('variantIds')}
  }
  $('#cancel').onclick = () => { if (canLeave()) library() }
  $('#proof').innerHTML = proof(read())
  editor.oninput = () => { dirty = true; $('#proof').innerHTML = proof(read()) }
  editor.onsubmit = e => {
    e.preventDefault()
    request({action:'save',item:{...read(),proof:undefined}}, (data,previous) => {
      selected = item.id || data.items.find(i => !previous.items.some(old => old.id === i.id))?.id
      query = filter = ''
      library()
      notice('Draft saved')
    })
  }
}

function links(url) {
  const rows = state.shares.slice().reverse()
  screen('links', `<h1>Share links</h1>
    <p>Anyone with a link can open its latest published edition. Revoking access leaves downloaded copies intact.</p>
    ${url ? `<label>New link · copy before leaving this page<input id="url" readonly value="${escape(url)}"></label>
      <button id="copy" class="primary">Copy link</button>` : ''}
    ${rows.map((s,n) => `<div class="row link"><span><strong>${escape(itemById(s.itemId).title)}</strong>
      <small>${s.priced ? (state.pricingEnabled ? 'With prices' : 'Priced · globally hidden') : 'Without prices'} · ${new Date(s.created).toLocaleString()} · ${escape(s.id.slice(0,8))}</small></span>
      ${s.revoked ? 'Revoked' : `<button data-row="${n}">Revoke</button>`}</div>`).join('') ||
      '<p>Publish a brochure in the library to create your first link.</p>'}`)
  if (url) $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(url)
      notice('Link copied')
    } catch {
      $('#url').select()
      notice('Use your device’s copy command')
    }
  }
  for (const button of main.querySelectorAll('[data-row]')) button.onclick = () => {
    if (confirm('Disable this customer link permanently?'))
      request({action:'revoke',id:rows[button.dataset.row].id}, () => links())
  }
}

function book() {
  const enabled = state.pricingEnabled
  const count = state.shares.filter(s => s.priced && !s.revoked).length
  screen('book', `<h1>Price book</h1>
    <div class="row title">
      <div><strong>${enabled ? 'Prices follow each link’s setting' : 'Prices hidden on all links'}</strong>
      <small>${count} active priced links · Unpriced links always hide prices.</small></div>
      <button id="visibility">${enabled ? 'Hide prices on all links' : 'Restore priced links'}</button>
    </div>
    <p>Change one or more standard variants, then review the impact on linked brochures.</p>
    <form id="prices">${state.prices.map(p => `<fieldset>
      <legend>${escape(p.name)}</legend>
      <div class="fields"><label>Basis<select>${options(basis,p.basis)}</select></label>
      <label>Amount (IDR)<input type="number" step="1" min="1" required value="${p.amount ?? ''}" ${priced(p.basis) ? '' : 'disabled'}></label>
      <label>Installation<input value="${escape(p.installation)}"></label></div>
    </fieldset>`).join('')}
    <button class="primary">Preview changes</button></form>
    <section id="impact"></section>`)
  const form = $('#prices')
  $('#visibility').onclick = () => {
    const question = enabled
      ? 'Hide prices on every customer link and future download? Saved link settings will be kept.'
      : 'Show approved amounts on all active priced links? Unpriced links will stay unpriced.'
    if (!canLeave() || !confirm(question)) return
    request({action:'pricingVisibility',enabled:!enabled}, () => {
      book()
      notice(enabled ? 'Prices hidden on all links' : 'Link pricing settings restored')
    })
  }
  const rows = [...form.querySelectorAll('fieldset')]
  form.oninput = () => {
    dirty = true
    $('#impact').replaceChildren()
    for (const row of rows) row.elements[1].disabled = !priced(row.elements[0].value)
  }
  form.onsubmit = e => {
    e.preventDefault()
    const changes = rows.map((row,index) => {
      const [type,input,scope] = row.elements
      const p = state.prices[index]
      const next = {id:p.id,basis:type.value,amount:input.disabled ? null : input.valueAsNumber,installation:scope.value.trim()}
      return Object.keys(next).some(key => next[key] !== p[key]) ? next : null
    }).filter(Boolean)
    if (!changes.length) return notice('No changes to preview')
    request({action:'preview',changes}, ({preview,previewId}) => {
      $('#impact').innerHTML = `<h2>Review changes</h2>
      ${preview.map(({before,after,affected}) => `<div class="impact">
        <strong>${escape(before.name)}</strong>
        <div>Before · ${money(before)} · ${escape(before.installation)}</div>
        <div>After · ${money(after)} · ${escape(after.installation)}</div>
        <small>Affected brochures (${affected.length}) · ${escape(affected.join(', ') || 'None')}</small></div>`).join('')}
      <button class="primary" id="apply">Approve and apply changes</button>`
      $('#impact').scrollIntoView()
      $('#apply').onclick = () => request({action:'apply',changes,previewId}, () => {
        book()
        notice('Price book updated')
      })
    })
  }
}

request(null, library)


