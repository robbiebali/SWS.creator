import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base=new URL('../',import.meta.url);
const read=(p)=>readFile(new URL(p,base),'utf8');
const tokens=JSON.parse(await read('brand/tokens.json'));
const data=JSON.parse(await read('content/starter.json'));
const c=tokens.colors;
const font=async(p)=>(await readFile(new URL('assets/fonts/'+p,base))).toString('base64');
const css=`@font-face{font-family:Barlow;src:url(data:font/woff2;base64,${await font('barlow-condensed-600.woff2')})} @font-face{font-family:Source;src:url(data:font/woff2;base64,${await font('source-sans-3-400.woff2')})} @font-face{font-family:Source;src:url(data:font/woff2;base64,${await font('source-sans-3-600.woff2')});font-weight:600} text{font-family:Source,sans-serif} .head{font-family:Barlow,sans-serif;font-weight:600}`;
const esc=(s)=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const image=async(p)=>'data:image/svg+xml;base64,'+(await readFile(new URL(p,base))).toString('base64');
const logos={dark:await image('assets/brand/logo-dark.svg'),light:await image('assets/brand/logo-light.svg')};
const logo=(x,y,w,dark)=>`<image href="${logos[dark?'dark':'light']}" x="${x}" y="${y}" width="${w}" height="${w*62/172}"/>`;
const text=(s,x,y,size=32,fill=c.ink,cls='',weight=400)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" class="${cls}" font-weight="${weight}">${esc(s)}</text>`;
const lines=(arr,x,y,size,fill=c.ink,cls='',step=size*1.25)=>arr.map((s,i)=>text(s,x,y+i*step,size,fill,cls)).join('');
const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const svg=(w,h,title,body,physical='')=>`<svg xmlns="http://www.w3.org/2000/svg" width="${physical?physical.split(' ')[0]:w}" height="${physical?physical.split(' ')[1]:h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">Smart Water Systems draft brand layout. Pending content and release review.</desc><style>${css}</style>${body}</svg>`;
const files=[];
const emit=async(path,body,kind)=>{await writeFile(new URL('output/'+path,base),body);files.push({path,kind,status:'draft',sha256:createHash('sha256').update(body).digest('hex'),sourceIds:data.sourceIds});};
await mkdir(new URL('output/',base),{recursive:true});
function footer(w,h,dark){
 const fill=dark?c.paper:c.ink;
 return text(data.contact.website,96,h-50,24,fill)+text('DRAFT · FOR REVIEW',w-342,h-50,20,dark?c.blue:c.muted);
}
for(const s of data.slides){
 const fill=s.dark?c.paper:c.ink;
 const bg=s.dark?c.navy:c.paper;
 const titleY=330;
 let b=rect(0,0,1600,900,bg)+logo(96,64,215,s.dark);
 b+=text(s.eyebrow,96,220,23,s.dark?c.blue:c.muted,'',600);
 b+=lines(s.title,96,titleY,104,fill,'head',112);
 const bodyY=s.title.length===3?670:620;
 b+=lines(s.lines,100,bodyY,34,fill,'',52);
 // A restrained brand field: no equipment or performance is implied.
 b+=rect(1270,220,138,365,s.dark?c.green:c.surface)+rect(1408,220,96,365,c.blue);
 b+=footer(1600,900,s.dark);
 await emit(s.id+'.svg',svg(1600,900,s.title.join(' '),b),'slide');
}
let b=rect(0,0,794,1123,c.paper)+rect(0,0,794,355,c.navy)+logo(62,38,200,true);
b+=text('SMART WATER SYSTEMS · BALI',62,167,18,c.blue,'',600);
b+=lines(data.brochure.title,62,225,54,c.paper,'head',59);
b+=lines(data.brochure.intro,62,318,19,c.paper,'',26);
let y=425;
for(const section of data.brochure.sections){
 b+=text(section.title,62,y,34,c.ink,'head');
 b+=lines(section.lines,62,y+36,21,c.ink,'',28);
 y+=130;
}
b+=rect(0,824,794,235,c.surface);
b+=text(data.brochure.cta,62,876,40,c.ink,'head');
b+=text(data.contact.phone,62,920,26,c.ink,'',600);
b+=text(data.contact.email,62,953,22)+text(data.contact.website,62,986,22);
b+=text('Operating since 2001.',62,1026,19,c.muted);
b+=text(data.brochure.note,62,1082,15,c.muted);
b+=text('DRAFT · FOR REVIEW',62,1108,13,c.muted);
await emit('brochure-a4.svg',svg(794,1123,'Smart Water Systems overview brochure',b,'210mm 297mm'),'brochure');
b=rect(0,0,1600,900,c.paper)+rect(0,0,1600,190,c.navy)+logo(96,42,260,true);
b+=text('BRAND FOUNDATION · DRAFT 0.1',1000,110,23,c.paper,'',600);
b+=text('Practical water expertise.',96,300,80,c.ink,'head');
b+=text('Calm. Experienced. Clear about the next step.',100,363,32);
Object.entries(c).forEach(([key,value],i)=>{b+=rect(96+i*205,435,185,125,value)+`<rect x="${96+i*205}" y="435" width="185" height="125" fill="none" stroke="${c.muted}" stroke-width="1"/>`;b+=text(key,96+i*205,600,25);b+=text(value,96+i*205,636,21,c.muted);});
b+=text('Barlow Condensed 600',96,739,46,c.ink,'head');
b+=text('Source Sans 3 · Body text and explanations',96,795,30);
b+=text('Existing outlined mark · No substitute wordmark',96,853,22,c.muted);
await emit('brand-board.svg',svg(1600,900,'Smart Water Systems brand foundation',b),'brand-board');
const manifest={schema:1,brand:tokens.name,assets:files};
await writeFile(new URL('output/manifest.json',base),JSON.stringify(manifest,null,2)+'\n');
const cards=files.map(f=>`<section><h2>${esc(f.path)}</h2><a href="${f.path}"><img src="${f.path}" alt="${esc(f.kind+' draft: '+f.path)}"></a><p>Draft · ${esc(f.kind)} · <a href="${f.path}" download>Download SVG</a></p></section>`).join('');
await writeFile(new URL('output/index.html',base),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SWS.creator · Draft asset review</title><style>body{margin:0;background:${c.paper};color:${c.ink};font:18px system-ui,sans-serif}main{max-width:1200px;margin:auto;padding:32px 24px}h1{font-size:38px}a{color:inherit;text-underline-offset:4px}section{margin:48px 0}img{display:block;max-width:100%;height:auto;border:1px solid #b4c1b8}section:has(img[src="brochure-a4.svg"]) img{max-height:1000px;width:auto}a:focus-visible{outline:3px solid ${c.ink};outline-offset:5px}@media print{section{break-before:page}h1,main>p,section>p,section>h2{display:none}main{padding:0}img{border:0;max-height:100vh!important}}</style><main><h1>SWS.creator</h1><p>Draft asset review · SVG masters with embedded fonts. Open each asset at full size.</p><p>Content and technical owner sign-off are separate from layout checks. These starter assets contain no equipment drawing.</p>${cards}</main></html>`);
console.log('Built '+files.length+' draft SVG assets and offline review gallery.');
