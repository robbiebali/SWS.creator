import {readFile,readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const read=(p)=>readFile(new URL(p,root),'utf8');
const manifest=JSON.parse(await read('output/manifest.json'));
const reviews=JSON.parse(await read('content/reviews.json'));
const release=process.argv.includes('--release');
const seen=new Set();
for(const a of manifest.assets){
 assert(!seen.has(a.path),'Duplicate asset');seen.add(a.path);
 assert(/^[a-z0-9-]+\.svg$/.test(a.path),'Unsafe output path');
 const s=await read('output/'+a.path);
 assert(s.includes('<title')&&s.includes('<desc'),'Accessible title/description required');
 assert(!/<script|foreignObject|<animate|\bon\w+\s*=/i.test(s),'Active SVG content not permitted');
 assert(!/(?:href|src)=["'](?:https?:|\/\/)|url\(["']?(?:https?:|\/\/)/i.test(s),'External requests not permitted');
 assert(s.includes('DRAFT'),'Draft marker missing');
 assert.equal(createHash('sha256').update(s).digest('hex'),a.sha256,'Stale manifest: rebuild');
 if(release){const r=reviews.approvals.find(r=>r.path===a.path);assert(r&&r.sha256===a.sha256&&r.reviewer?.trim()&&r.evidence?.trim(),'Missing or stale release approval: '+a.path);}
}
const actual=(await readdir(new URL('output/',root))).filter(p=>p.endsWith('.svg'));
assert.deepEqual(actual.sort(),[...seen].sort(),'Unregistered SVG output');
const sources=JSON.parse(await read('content/sources.json'));
for(const a of manifest.assets)for(const id of a.sourceIds)assert(sources.sources.some(s=>s.id===id),'Unknown source '+id);
console.log('Checked '+seen.size+' self-contained draft assets, provenance IDs and exact hashes. '+(release?'Release evidence matches; draft labels remain.':'Release approvals not asserted.'));
