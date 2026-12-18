import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, view, change, edition } from './model.mjs'

// All amounts in these tests are synthetic.
const update = { id: 'backwash', basis: 'from', amount: 987654, installation: 'Excluded' }

function owner() {
  let state = initial()
  const run = async (action, fields) => {
    const result = await change(state, { action, version: state.version, ...fields }, 'test owner')
    state = result.state
    return result
  }
  return { run, read: () => state }
}

test('released copy stays live until reviewed again, with isolated editions and revocation', async () => {
  const { run, read } = owner()
  const item = view(read()).items[0]
  const id = item.id
  await assert.rejects(run('share', { id, priced: true }))
  await run('save', { item: { ...item, notes: 'private', body: 'Reviewed text' } })
  await run('publish', { id, evidence: 'Synthetic review' })
  const plain = (await run('share', { id, priced: false })).token
  const priced = (await run('share', { id, priced: true })).token
  assert.equal((await edition(read(), priced)).prices[0].basis, 'quote')
  const original = await edition(read(), plain)
  assert.deepEqual(Object.keys(original).sort(), ['body', 'language', 'revision', 'title'])
  assert.ok(!JSON.stringify(read()).includes(priced))
  assert.ok(!JSON.stringify(view(read())).includes('tokenHash'))
  await run('save', { item: { ...item, body: 'Rp 987.654' } })
  await assert.rejects(run('publish', { id, evidence: 'Invalid' }))
  await run('apply', { changes: [update] })
  assert.deepEqual(await edition(read(), plain), original)
  const current = await edition(read(), priced)
  assert.equal(current.body, 'Reviewed text')
  assert.equal(current.prices[0].amount, update.amount)
  assert.equal(current.prices[0].installation, 'Excluded')
  await run('save', { item: { ...item, body: 'New copy' } })
  await run('publish', { id, evidence: 'Second review' })
  assert.equal((await edition(read(), plain)).body, 'New copy')
  await run('revoke', { id: view(read()).shares.find(s => s.priced).id })
  assert.equal(await edition(read(), priced), null)
  assert.equal(await edition(read(), plain + '?priced=true'), null)
  assert.ok(await edition(read(), plain))
})

test('standard batches preview all dependencies once and reject stale or invalid changes atomically', async () => {
  const { run, read } = owner()
  const item = view(read()).items[0]
  await run('save', { item: { ...item, id: '', title: 'Another brochure' } })
  const before = read()
  const changes = [update]
  const { preview } = await run('preview', { changes })
  assert.equal(preview[0].affected.length, 2)
  assert.equal(preview[0].before.amount, null)
  assert.equal(preview[0].after.amount, update.amount)
  assert.equal(before, read())
  await assert.rejects(run('apply', { changes: [update, update] }))
  for (const amount of [0, 3.14, -1, '200', 2 ** 53]) {
    await assert.rejects(run('apply', { changes: [update, { ...update, id: 'care', amount }] }))
  }
  await run('apply', { changes })
  assert.equal(before.prices[0].amount, null)
  await assert.rejects(run('apply', { version: before.version, changes }))
  assert.equal(read().priceRevision, 1)
})

test('one-offs remain private drafts outside standard price and publication workflows', async () => {
  const { run, read } = owner()
  const item = { ...view(read()).items[0], id: '', kind: 'one-off', format: 'Square', variantIds: [], published: 99 }
  await run('save', { item })
  const draft = view(read()).items.find(i => i.kind === 'one-off')
  assert.equal(draft.published, null)
  const id = draft.id
  await assert.rejects(run('publish', { id, evidence: 'No' }))
  await assert.rejects(run('share', { id, priced: false }))
  await assert.rejects(run('apply', { changes: [{ ...update, id }] }))
  await assert.rejects(run('save', { item: { ...draft, kind: 'brochure' } }))
})
