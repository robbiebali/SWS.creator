import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { readFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { handle } from './app.mjs'
import { schema, storage, snapshots } from './storage.mjs'

export function localStore(path=':memory:') {
  const db = new DatabaseSync(path)
  db.exec(schema)
  db.exec('CREATE TABLE IF NOT EXISTS snapshots (key TEXT PRIMARY KEY, pdf BLOB, metadata TEXT)')
  return {
    ...storage({prepare(sql) {
      const statement = db.prepare(sql)
      return {
        first:()=>statement.get(),
        bind:(...args)=>({run:()=>({meta:statement.run(...args)})})
      }
    }}),
    bucket:{
      get(key) {
        const row=db.prepare('SELECT pdf FROM snapshots WHERE key=?').get(key)
        return row && new Blob([row.pdf])
      },
      put(key,pdf,{customMetadata}) {
        return db.prepare('INSERT OR IGNORE INTO snapshots VALUES(?,?,?)').run(key,pdf,JSON.stringify(customMetadata)).changes
      }
    },
    close:()=>db.close()
  }
}

export const read = file => readFile(new URL(file.startsWith('/assets/')?'..'+file:'./ui'+file,import.meta.url))

export function browserEngine() {
  try { return createRequire(import.meta.url)('playwright').chromium }
  catch { return null }
}
export const launch = engine => engine.launch(process.env.CHROME_PATH
  ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'})

async function print(source) {
  const browser = await launch(browserEngine())
  try {
    const page = await browser.newPage({javaScriptEnabled:false,offline:true})
    await page.setContent(source)
    await page.evaluate(()=>document.fonts.ready)
    return await page.pdf({preferCSSPageSize:true,printBackground:true})
  } finally { await browser.close() }
}

// Never import the local identity into the Worker. This server is for synthetic data only.
export function start(store,port=3091) {
  const services = {...store, read, authorize:()=> 'local-preview',
    snapshot:snapshots(browserEngine() && print,store.bucket)}
  const server=createServer(async(req,res)=>{
    const host='127.0.0.1:'+server.address().port
    if (req.headers.host!==host || !req.url.startsWith('/') || req.headers['sec-fetch-site']==='cross-site') {
      res.writeHead(403).end()
      return
    }
    try {
      const request=new Request('http://'+host+req.url,{method:req.method,headers:req.headers,
        body:req.method==='POST'?req:undefined,duplex:'half'})
      const response=await handle(request,services)
      res.writeHead(response.status,Object.fromEntries(response.headers))
      res.end(Buffer.from(await response.arrayBuffer()))
    } catch { res.writeHead(400).end() }
  })
  return server.listen(port,'127.0.0.1')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  await mkdir('.local',{recursive:true})
  const server=start(localStore('.local/studio.sqlite'))
  server.on('listening',()=>console.log('Local demo only: http://127.0.0.1:3091 / PDF engine:',!!browserEngine()))
}
