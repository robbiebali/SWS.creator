// Public brief topics only. No inferred package sizes, claims or historical prices.
const topics = [
  ['backwash', 'Backwash media filtration', 'Filtration'],
  ['softener', 'Ion exchange softeners', 'Softening'],
  ['uf-counter', 'Undercounter UF', 'Ultrafiltration'],
  ['uf-property', 'Whole-property UF', 'Ultrafiltration'],
  ['ro-counter', 'Undercounter RO', 'Reverse osmosis'],
  ['care', 'Services and ongoing care', 'Services']
]

export function initial() {
  const updated = new Date().toISOString()
  const products = topics.map(([id, name, category]) => ({ id, name, category, source: 'docs/BROCHURE-MANAGER.md' }))
  const variants = products.map(({ id }) => ({ id, productId: id, attributes: {}, inclusions: [] }))
  const prices = products.map(({ id, name }) => ({ id, name, basis: 'quote', amount: null, installation: 'To be confirmed' }))
  const items = products.map(({ id, name, category }) => ({
    id, kind: 'brochure', title: name, category, language: 'English', format: 'A4',
    body: 'Tell us about your water supply, intended use and site so we can discuss suitable next steps.',
    notes: 'Review package details, limitations, installation and servicing before publication.',
    variantIds: [id], revision: 1, published: null, updated
  }))
  return { version: 0, products, variants, options: [], prices, priceRevision: 0, pricingEnabled: true,
    items, shares: [], history: [], releases: [], audit: [] }
}

export function view({ version, items, prices, shares, proofs = {}, pricingEnabled = true }) {
  return { version, items: items.map(item=>proofs[item.id] ? {...item,proof:proofs[item.id]} : item), prices, pricingEnabled, shares: shares.map(({ tokenHash, ...summary }) => summary) }
}

function check(valid, message = 'Invalid request.') {
  if (!valid) throw new Error(message)
}

function field(value, max = 160, optional = false) {
  check(typeof value === 'string' && value.length <= max && (optional || value.trim()),
    'Check required fields and text lengths.')
  return value.trim()
}

function save(state, item, updated) {
  check(item && ['one-off', 'brochure'].includes(item.kind))
  const old = state.items.find(i => i.id === item.id)
  check(!item.id || old?.kind === item.kind)
  const { kind, format, variantIds } = item
  check(['A4', 'Slide', 'Square'].includes(format))
  check(Array.isArray(variantIds) && new Set(variantIds).size === variantIds.length)
  check(kind === 'brochure' || !variantIds.length)
  check(variantIds.every(id => state.prices.some(p => p.id === id)), 'Unknown package.')
  const next = {
    id: old?.id ?? crypto.randomUUID(), kind, format, variantIds, updated,
    title: field(item.title), category: field(item.category), language: field(item.language, 64),
    body: field(item.body, 8000), notes: field(item.notes ?? '', 4000, true),
    revision: (old?.revision ?? 0) + 1, published: old?.published ?? null
  }
  if (old) {
    state.history.push(old)
    state.items[state.items.indexOf(old)] = next
  } else state.items.push(next)
  return next.id
}

function released(state, item) {
  return state.releases.find(r => r.id === item.id && r.revision === item.published)
}

function impact(state, changes) {
  const seen = new Set()
  check(Array.isArray(changes) && changes.length && changes.length <= state.prices.length)
  return changes.map(entry => {
    const { id, basis, amount, installation } = entry ?? {}
    const before = state.prices.find(price => price.id === id)
    check(before && !seen.has(id), 'Select each standard entry once.')
    seen.add(id)
    check(['fixed', 'from', 'quote', 'unavailable'].includes(basis))
    check(['fixed', 'from'].includes(basis) ? Number.isSafeInteger(amount) && amount > 0 : amount === null,
      'Enter positive whole IDR for fixed or from prices only.')
    const after = { id, name: before.name, basis, amount, installation: field(installation, 300, true) }
    const affected = state.items.filter(item =>
      item.variantIds.includes(id) || released(state, item)?.variantIds.includes(id)
    ).map(item => item.title)
    return { before, after, affected }
  })
}

const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')
const digest = async text => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))))

// Only the authenticated owner calls this. The storage adapter must compare-and-swap
// the original version atomically before returning the result or a raw share token.
export async function change(original, command, actor) {
  check(actor && command)
  check(command.version === original.version, 'Library changed. Refresh and review again.')
  const { action, id, priced } = command
  if (action === 'preview') return { state: original, preview: impact(original, command.changes) }

  const state = structuredClone(original)
  const item = state.items.find(i => i.id === id)
  const event = { version: ++state.version, action, actor, at: new Date().toISOString() }
  let token
  switch (action) {
    case 'pricingVisibility':
      check(typeof command.enabled === 'boolean', 'Choose whether to allow prices on priced links.')
      event.target = 'pricingEnabled'
      event.before = state.pricingEnabled ?? true
      event.after = state.pricingEnabled = command.enabled
      break
    case 'save':
      event.target = save(state, command.item, event.at)
      break
    case 'publish': {
      check(item?.kind === 'brochure' && item.revision !== item.published, 'Choose a draft brochure.')
      // Secondary guard only. Owner review must also check spelled-out amounts and claims.
      const copy = [item.title, item.language, item.body].join(' ').normalize('NFKC')
      check(!/[\p{Sc}]|\b(?:rp|idr|usd|rupiah)(?![a-z])|\d(?:[.,\s]?\d){3,}|\d\s*(?:k\b|jt\b|juta|million|ribu)/iu.test(copy),
        'Keep amounts in the price book. Check the brochure copy.')
      const { revision, title, language, body, variantIds } = item
      const content = { id, revision, title, language, body, variantIds }
      state.releases.push({ ...content, digest: await digest(JSON.stringify(content)),
        evidence: field(command.evidence, 2000), reviewedBy: actor, reviewedAt: event.at })
      item.published = revision
      event.target = id
      break
    }
    case 'share': {
      check(item?.kind === 'brochure' && released(state, item) && typeof priced === 'boolean',
        'Publish a reviewed brochure before sharing.')
      token = hex(crypto.getRandomValues(new Uint8Array(32)))
      event.target = crypto.randomUUID()
      state.shares.push({ id: event.target, itemId: id, priced, created: event.at,
        revoked: false, tokenHash: await digest(token) })
      break
    }
    case 'revoke': {
      const share = state.shares.find(s => s.id === id)
      check(share && !share.revoked)
      share.revoked = true
      event.target = id
      break
    }
    case 'apply': {
      const preview = impact(state, command.changes)
      for (const { before, after } of preview) state.prices[state.prices.indexOf(before)] = after
      event.changes = preview.map(({ before, after }) => ({ before, after }))
      event.priceRevision = ++state.priceRevision
      event.currency = 'IDR'
      break
    }
    default: throw new Error('Unknown action.')
  }
  state.audit.push(event)
  return { state, token }
}

export async function edition(state, token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null
  const hash = await digest(token)
  const share = state.shares.find(s => !s.revoked && s.tokenHash === hash)
  if (!share) return null
  const item = state.items.find(i => i.id === share.itemId)
  const release = item && released(state, item)
  if (!release) return null
  const { title, body, language, revision } = release
  const result = { title, body, language, revision }
  if (share.priced && (state.pricingEnabled ?? true)) {
    result.priceRevision = state.priceRevision
    result.prices = release.variantIds.map(id => {
      const { name, basis, amount, installation } = state.prices.find(p => p.id === id)
      return { name, basis, amount, installation }
    })
  }
  return result
}
