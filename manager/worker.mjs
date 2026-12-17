import { handle } from './app.mjs'
import { authorize } from './access.mjs'
import { storage, snapshots } from './storage.mjs'

// No public static route. Bind only the allowlisted UI files and brand masters.
export default {
  fetch(request, env) {
    return handle(request,{
      ...storage(env.DB),
      authorize:req=>authorize(req,env),
      read:async path=>{
        const result=await env.ASSETS.fetch(new URL(path,request.url))
        if (!result.ok) throw new Error('Missing asset')
        return result.arrayBuffer()
      },
      // Optional private HTML-to-PDF service binding. Never send a bearer URL to the renderer.
      snapshot:snapshots(env.PDF && (async html=>{
        const result=await env.PDF.fetch('https://renderer.invalid/print',{method:'POST',body:html})
        if (!result.ok || result.headers.get('content-type')!=='application/pdf') throw new Error('PDF failed')
        return result.arrayBuffer()
      }),env.PRIVATE)
    })
  }
}
