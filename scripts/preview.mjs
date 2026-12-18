import http from 'node:http';
import {readFile} from 'node:fs/promises';
const root=new URL('../output/',import.meta.url);
http.createServer(async(req,res)=>{
 const p=decodeURIComponent((req.url||'/').split('?')[0]);
 if(!/^\/(?:[a-z0-9-]+\.(?:svg|json)|index\.html)?$/.test(p)){res.writeHead(404);res.end();return;}
 try{const file=p==='/'?'index.html':p.slice(1);const body=await readFile(new URL(file,root));res.setHeader('Content-Type',file.endsWith('.svg')?'image/svg+xml':file.endsWith('.json')?'application/json':'text/html; charset=utf-8');res.end(body);}catch{res.writeHead(404);res.end();}
}).listen(3088,'127.0.0.1',()=>console.log('Draft gallery http://127.0.0.1:3088'));
