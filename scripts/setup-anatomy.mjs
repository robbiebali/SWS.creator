import {execFileSync} from 'node:child_process';
import {mkdir,access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const commit='1482e8469b0a9e0d8cc18ea2740a01423d29ae80';
const source='https://github.com/wheresryan22/anatomy.git';
const dir=fileURLToPath(new URL('../.tools/anatomy/',import.meta.url));
await mkdir(dir,{recursive:true});
const git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
try { await access(new URL('../.tools/anatomy/.git',import.meta.url)); }
catch { git('init'); git('remote','add','origin',source); }
assert.equal(git('remote','get-url','origin'),source,'Unexpected origin; preserve the existing tools');
assert.equal(git('status','--porcelain'),'','Local Anatomy edits exist; preserve them');
let current='';try{current=git('rev-parse','--verify','HEAD');}catch{}
if(current!==commit){git('fetch','--depth=1','origin',commit);git('checkout','--detach',commit);}
assert.equal(git('rev-parse','HEAD'),commit);
console.log('Pinned Anatomy ready. Read SKILL.md and relevant references before drawing.');
