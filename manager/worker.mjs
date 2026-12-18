import { handle } from './app.mjs'
import { authorize } from './access.mjs'
import { storage, snapshots } from './storage.mjs'

// Render only canonical HTML with inline media. Never forward a URL, cookie or share token.
export async function printPDF(browser, html) {
  const result = await browser.quickAction('pdf', {
    html, setJavaScriptEnabled:false, rejectRequestPattern:['^https?://'],
    pdfOptions:{format:'a4',preferCSSPageSize:true,printBackground:true}
  })
  if (result.status === 429) throw new Error('PDF busy', {cause:'PDF_RATE_LIMIT'})
  if (!result.ok || result.headers.get('content-type')?.split(';')[0] !== 'application/pdf')
    throw new Error('PDF rendering unavailable')
  const pdf = await result.arrayBuffer()
  if (new TextDecoder().decode(pdf.slice(0,5)) !== '%PDF-') throw new Error('Invalid PDF')
  return pdf
}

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
      snapshot:snapshots(env.BROWSER && (html=>printPDF(env.BROWSER,html)),env.PRIVATE)
    })
  }
}
