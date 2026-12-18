import test from 'node:test'
import assert from 'node:assert/strict'
import { localStore } from './local.mjs'
import { snapshots } from './storage.mjs'
import { printPDF } from './worker.mjs'
import { handle } from './app.mjs'

test('PDF snapshots reuse immutable bytes only for the same source, day and edition',async t=>{
  const store=localStore()
  t.after(store.close)
  let renders=0
  const save=snapshots(async()=>new TextEncoder().encode('%PDF-'+(++renders)),store.bucket)
  const meta={created:'2026-12-18T01:00:00Z',share:'synthetic',revision:'1'}
  const [a,b]=await Promise.all([save('demo',meta),save('demo',meta)])
  assert.deepEqual(Buffer.from(a),Buffer.from(b))
  const before=renders
  await save('demo',{...meta,created:'2026-12-18T23:00:00Z'})
  assert.equal(renders,before)
  await save('changed',meta)
  await save('demo',{...meta,priceRevision:'2'})
  await save('demo',{...meta,created:'2026-12-19T00:00:00Z'})
  await save('demo',{...meta,share:'other'})
  assert.equal(renders,before+4)
})

test('renderer refuses malformed PDFs and surfaces rate limits without leaking details',async()=>{
  const fake=status=>({quickAction:async()=>new Response('internal',{status,headers:{'Content-Type':'application/pdf'}})})
  await assert.rejects(printPDF(fake(200),'test'),/Invalid PDF/)
  const result=await handle(new Request('https://studio.invalid/api/draft/care?download=pdf'),{
    load:()=>null, authorize:()=> 'owner:synthetic',read:()=>new Uint8Array(),
    snapshot:html=>printPDF(fake(429),html)
  })
  assert.equal(result.status,503)
  assert.equal(result.headers.get('Retry-After'),'60')
  assert.doesNotMatch(await result.text(),/internal/)
})
