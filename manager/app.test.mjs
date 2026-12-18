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

test('owner can suppress priced links and downloads without overriding unpriced settings', async t => {
  const store=localStore()
  t.after(store.close)
  const services={...store,read,authorize:()=> 'owner'}
  const send=async fields=>{
    const version=(await store.load())?.version ?? 0
    const response=await handle(post({...fields,version}),services)
    assert.equal(response.status,200)
    return response.json()
  }
  const id='care'
  // Synthetic amount and installation scope.
  const changes=[{id,basis:'fixed',amount:987654,installation:'Synthetic scope'}]
  const {previewId}=await send({action:'preview',changes})
  await send({action:'apply',changes,previewId})
  await send({action:'publish',id,evidence:'Synthetic review'})
  const {url}=await send({action:'share',id,priced:true})
  const plain=await send({action:'share',id,priced:false})
  const toggle=enabled=>send({action:'pricingVisibility',enabled})
  const download=()=>handle(new Request(url+'?download=pdf'),services)
  const html=async link=>(await handle(new Request(link+'?priced=true'),services)).text()
  const assertHidden=source=>{
    assert.doesNotMatch(source,/987\.654|Synthetic scope|Price book/)
    assert.equal(source.split('Enquire about pricing').length,2)
  }
  assert.match(await html(url),/987\.654/)
  services.snapshot=async ()=>{
    assert.equal((await toggle(false)).pricingEnabled,false)
    return new Uint8Array()
  }
  assert.equal((await download()).status,404)
  assertHidden(await html(url))
  services.snapshot=async (source,meta)=>{
    assertHidden(source)
    assert.equal('priceRevision' in meta,false)
    return new Uint8Array()
  }
  assert.equal((await download()).status,200)
  const restored=await toggle(true)
  assert.deepEqual(restored.shares,plain.shares)
  assert.match(await html(url),/987\.654/)
  assertHidden(await html(plain.url))
  assert.deepEqual((await store.load()).audit.slice(-2).map(e=>[e.before,e.after]),[[true,false],[false,true]])
})

test('one enquiry for multiple quote-only entries', async()=>{
  const {render}=await import('./render.mjs')
  const prices=['A','B'].map(name=>({basis:'quote',name,amount:null}))
  const source=await render({title:'Sample',body:'Synthetic',revision:1,prices},read)
  assert.equal(source.split('Enquire about pricing').length,2)
  assert.match(source,/A, B/)
})

test('signed editor can edit and print private proofs but cannot publish or access pricing',async t=>{
  const store=localStore()
  t.after(store.close)
  const {initial}=await import('./model.mjs')
  const {gzipSync}=await import('node:zlib')
  const state=initial()
  state.version=1
  state.proofArchive=gzipSync(JSON.stringify({care:[{caption:'Private study',src:'data:image/svg+xml;base64,AAAA'}]})).toString('base64')
  await store.save(0,state)
  const services={...store,read,authorize:()=> 'editor:test', snapshot:async (source,meta)=>{
    assert.match(source,/Private study/)
    assert.equal(meta.draft,'care')
    return new Uint8Array([1,2])
  }}
  const result=await (await handle(get('/api'),services)).json()
  assert.equal(result.editor,true)
  assert.equal('amount' in result.prices[0],false)
  assert.deepEqual(result.shares,[])
  for(const action of ['apply','preview','publish','share','revoke','visibility']) {
    assert.equal((await handle(post({action,version:1}),services)).status,403)
  }
  const item=result.items.find(i=>i.id==='care')
  assert.equal(item.proof[0].caption,'Private study')
  const response=await handle(post({action:'save',version:1,item:{...item,body:'New draft'}}),services)
  assert.equal(response.status,200)
  assert.equal((await store.load()).proofArchive,state.proofArchive)
  assert.equal((await handle(get('/api/draft/care?download=pdf'),services)).headers.get('content-type'),'application/pdf')
})
