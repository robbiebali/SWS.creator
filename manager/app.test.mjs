import test from 'node:test'
import assert from 'node:assert/strict'
import { handle } from './app.mjs'
import worker from './worker.mjs'
import { localStore, read } from './local.mjs'

const origin='https://studio.invalid'
const get=path=>new Request(origin+path)
const post=(data,source=origin)=>new Request(origin+'/api',{method:'POST',
  headers:{Origin:source,'Content-Type':'application/json'},body:JSON.stringify(data)})

test('manager assets, API and draft downloads fail closed without Access', async()=>{
  for (const req of [get('/'),get('/app.js'),get('/api'),get('/api/draft/test'),post({action:'publish'})]) {
    req.headers.set('Cf-Access-Authenticated-User-Email','spoofed@example.invalid')
    assert.equal((await worker.fetch(req,{})).status,403)
  }
})

test('preview binds changes, rejects stale requests and commits once under contention',async t=>{
  const store=localStore()
  t.after(store.close)
  const services={...store,read,authorize:()=> 'owner'}
  // Synthetic amount
  const changes=[{id:'care',basis:'fixed',amount:987654,installation:'Excluded'}]
  const request={version:0,changes,action:'preview'}
  assert.equal((await handle(post(request,'https://external.invalid'),services)).status,403)
  const {previewId}=await (await handle(post(request),services)).json()
  assert.ok(previewId)
  const apply={...request,action:'apply',previewId}
  assert.equal((await handle(post({...apply,changes:[{...changes[0],amount:1}]}),services)).status,409)
  const results=await Promise.all([handle(post(apply),services),handle(post(apply),services)])
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
  assert.equal((await store.load()).audit.length,1)
  assert.equal((await handle(post(apply),services)).status,409)
})

test('public HTML and snapshot input obey share policy, including during revocation',async t=>{
  const store=localStore()
  t.after(store.close)
  let version=0
  const services={...store,read,authorize:()=> 'owner'}
  const send=async fields=>{
    const response=await handle(post({...fields,version},origin),services)
    assert.equal(response.status,200)
    const data=await response.json()
    version=data.version
    return data
  }
  const id='care'
  await send({action:'publish',id,evidence:'Internal synthetic review'})
  const {url,shares}=await send({action:'share',id,priced:false})
  const publicServices={...services,authorize:()=>null,snapshot:async source=>{
    assert.doesNotMatch(source,/Price book|Request a quote|Internal synthetic review/)
    await send({action:'revoke',id:shares[0].id})
    return new Uint8Array()
  }}
  const page=await handle(new Request(url+'?priced=true'),publicServices)
  assert.equal(page.status,200)
  assert.match(page.headers.get('cache-control'),/no-store/)
  assert.doesNotMatch(await page.text(),/Price book|Request a quote|Internal synthetic review/)
  assert.equal((await handle(new Request(url+'/raw'),publicServices)).status,403)
  assert.equal((await handle(new Request(url+'?download=pdf'),publicServices)).status,404)
  assert.equal((await handle(new Request(url),publicServices)).status,404)
})
