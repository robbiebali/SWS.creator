import {hash} from './storage.mjs'
import {initial, view, change, edition} from './model.mjs'
import {render} from './render.mjs'

const headers = {
  'Cache-Control':'private, no-store',
  'X-Robots-Tag':'noindex, nofollow, noarchive',
  'Referrer-Policy':'no-referrer',
  'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'"
}
const reply = (body, type, extra={}) => new Response(body,{headers:{...headers,'Content-Type':type,...extra}})
const json = data => Response.json(data,{headers})
const fail = (status=404,error='Not found') => Response.json({error},{status,headers})
const html = 'text/html; charset=utf-8'
const files = new Map([
  ['/index.html',html],['/style.css','text/css'],['/app.js','text/javascript'],
  ...['light','dark'].map(mode=>['/assets/brand/logo-'+mode+'.svg','image/svg+xml']),
  ...['barlow-condensed-600','source-sans-3-400','source-sans-3-600'].map(font=>['/assets/fonts/'+font+'.woff2','font/woff2'])
])

async function customer(url, token, services) {
  const {load, read, snapshot} = services
  const state = await load() ?? initial()
  const item = await edition(state, token)
  if (!item) return fail()
  if (url.searchParams.get('download') !== 'pdf')
    return reply(await render(item,read,{download:!!snapshot}),html)
  if (!snapshot) return fail()
  const created = new Date().toISOString()
  const date = created.slice(0,10)
  const source = await render(item,read,{date})
  const tokenHash = await hash(token)
  const share = state.shares.find(s=>s.tokenHash===tokenHash)
  const pdf = await snapshot(source,{created,share:share.id,revision:String(item.revision),
    ...(item.prices ? {priceRevision:String(item.priceRevision)} : {})})
  // Recheck after the potentially slow render.
  const current = await edition(await load() ?? initial(),token)
  if (!current || (item.prices && !current.prices)) return fail()
  return reply(pdf,'application/pdf',{'Content-Disposition':`attachment; filename="SWS-${date}-r${item.revision}.pdf"`})
}

// Keep large internal SVG proofs compressed in storage and off the public rendering path.
async function privateView(state) {
  if (!state.proofArchive) return view(state)
  const bytes=Uint8Array.from(atob(state.proofArchive), c=>c.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const proofs=await new Response(stream).json()
  return view({...state,proofs})
}

async function managerView(state,actor,services) {
  const result=await privateView(state)
  const editor=actor.startsWith('editor:')
  if (editor) {
    result.prices=result.prices.map(({id,name})=>({id,name}))
    result.shares=[]
  }
  return {...result,editor,pdfAvailable:!!services.snapshot}
}

async function command(request,url,services,actor,state) {
  if (request.headers.get('Origin') !== url.origin ||
      request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return fail(403,'Invalid origin or type')
  let input
  try {
    let length=0
    const chunks=[]
    for await (const chunk of request.body) {
      length+=chunk.byteLength
      if(length>65536) return fail(413,'Request too large')
      chunks.push(chunk)
    }
    input=JSON.parse(await new Blob(chunks).text())
  } catch { return fail(400,'Invalid JSON') }
  if (!input || typeof input.action!=='string') return fail(400,'Missing action')
  if (actor.startsWith('editor:') && input.action!=='save') return fail(403,'Owner access required')
  const conflict = () => fail(409,'The library changed. Reload and review before saving.')
  if (input.version!==state.version) return conflict()
  const previous=state.version
  let result, previewId
  try {
    if (['preview','apply'].includes(input.action)) {
      const plan=await change(state,{...input,action:'preview'},actor)
      previewId=await hash(JSON.stringify([actor,previous,plan.preview]))
      if (input.action==='apply' && input.previewId!==previewId) return fail(409,'Preview these changes first.')
      if (input.action==='preview') return json({...await managerView(state,actor,services),preview:plan.preview,previewId})
    }
    result=await change(state,input,actor)
  }
  catch(error) { return fail(400,error.constructor===Error ? error.message : 'Invalid request') }
  const {state:next,preview,token}=result
  if (!preview && !await services.save(previous,next)) return conflict()
  return json({...await managerView(next,actor,services), preview, url:token ? url.origin+'/s/'+token : undefined})
}

export async function handle(request,services) {
  try {
    const url=new URL(request.url)
    const path=url.pathname
    const share=/^\/s\/([a-f0-9]{64})$/.exec(path)
    if (share && request.method==='GET') return await customer(url,share[1],services)
    const actor=await services.authorize(request)
    if (!actor) return fail(403,'Owner access required')
    if (request.method==='GET') {
      const file=path==='/'?'/index.html':path
      if (files.has(file)) return reply(await services.read(file),files.get(file))
      if (path==='/api') return json(await managerView(await services.load() ?? initial(),actor,services))
      if (path.startsWith('/api/draft/')) {
        const item=(await privateView(await services.load() ?? initial())).items.find(i=>'/api/draft/'+i.id===path)
        if (item && services.snapshot && url.searchParams.get('download')==='pdf') {
          const created=new Date().toISOString()
          const source=await render(item,services.read,{draft:true,date:created.slice(0,10)})
          const pdf=await services.snapshot(source,{created,draft:item.id,revision:String(item.revision)})
          return reply(pdf,'application/pdf',{'Content-Disposition':'attachment; filename="SWS-draft-r'+item.revision+'.pdf"'})
        }
        if (item) return reply(await render(item,services.read,{draft:true}),html,
          url.searchParams.get('preview')==='1' ? {} : {'Content-Disposition':'attachment; filename="SWS-draft.html"'})
      }
    }
    if (path==='/api' && request.method==='POST')
      return await command(request,url,services,actor,await services.load() ?? initial())
    return fail()
  } catch (error) {
    if (error?.cause === 'PDF_RATE_LIMIT')
      return new Response('The PDF service is busy. Wait a minute, then reload this page to download your PDF.',
        {status:503,headers:{...headers,'Content-Type':'text/plain; charset=utf-8','Retry-After':'60'}})
    return fail(500,'Studio unavailable')
  }
}

