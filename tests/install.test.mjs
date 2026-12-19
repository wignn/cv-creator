import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, readdir, writeFile, cp, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
const cli=resolve('install.mjs');
const execute=(root,...args)=>JSON.parse(execFileSync(process.execPath,[cli,...args,'--scope','project','--root',root],{encoding:'utf8'}));

test('dry-run, both destinations, update, tamper protection, and shared uninstall',async t=>{
 const root=await mkdtemp(join(tmpdir(),'CV skills é ')); t.after(()=>rm(root,{recursive:true,force:true}));
 const get=(kind,file='SKILL.md')=>join(root,kind,'skills','cv-creator',file);
 assert.equal(execute(root,'install','--target','all').destinations.length,2);
 assert.deepEqual(await readdir(root),[]);
 execute(root,'install','--target','all','--apply');
 assert.equal(await readFile(get('.claude'),'utf8'),await readFile(get('.agents'),'utf8'));
 execute(root,'install','--target','all','--apply');
 execute(root,'update','--target','all','--apply');
 execute(root,'uninstall','--target','codex','--apply');
 assert.ok((await readFile(get('.agents'),'utf8')).includes('name: cv-creator'));
 const existing=await readFile(get('.agents'),'utf8');
 await writeFile(get('.agents'),`${existing}\nlocal edit`);
 assert.notEqual(spawnSync(process.execPath,[cli,'uninstall','--target','all','--root',root,'--apply']).status,0);
 assert.equal(await readFile(get('.claude'),'utf8'),existing);
 await writeFile(get('.agents'),existing);
 execute(root,'uninstall','--target','all','--apply');
 await assert.rejects(readFile(get('.agents')), {code:'ENOENT'});
 await assert.rejects(readFile(get('.claude')), {code:'ENOENT'});
});

test('unmanaged copy is never overwritten',async t=>{
 const root=await mkdtemp(join(tmpdir(),'cv unmanaged ')); t.after(()=>rm(root,{recursive:true,force:true}));
 const conflict=join(root,'.agents','skills','cv-creator'); await mkdir(conflict,{recursive:true});
 await writeFile(join(conflict,'SKILL.md'),'some existing skill');
 const proc=spawnSync(process.execPath,[cli,'install','--target','all','--root',root,'--apply']);
 assert.notEqual(proc.status,0);
 assert.equal(await readFile(join(conflict,'SKILL.md'),'utf8'),'some existing skill');
 await assert.rejects(readFile(join(root,'.claude','skills','cv-creator','SKILL.md')),{code:'ENOENT'});
});

test('portable build runs in an unrelated folder with packaged dependencies',async t=>{
 const root=await mkdtemp(join(tmpdir(),'cv build é ')); t.after(()=>rm(root,{recursive:true,force:true}));
 execFileSync(process.execPath,[resolve('packaging/build.mjs'),join(root,'build')]);
 const kit=join(root,'build','portable'); const moved=join(root,'moved'); await cp(kit,moved,{recursive:true});
 const cmd=join(moved,'skills','cv-creator','scripts','cv.mjs');
 const out=join(root,'output'); await mkdir(out);
 const input=join(root,'input.json'); await writeFile(input,JSON.stringify({schemaVersion:1,confirmed:true,language:'id',template:'ats-classic',name:'Contoh Pelamar',title:'Pengembang',contact:{email:'sample@example.org'},summary:'Menguji antarmuka aplikasi.'}));
 execFileSync(process.execPath,[cmd,'export',input,out,'contoh'],{cwd:root});
 assert.equal((await readFile(join(out,'contoh.pdf'))).subarray(0,4).toString(),'%PDF');
 assert.equal((await readFile(join(out,'contoh.docx'))).subarray(0,2).toString(),'PK');
 for (const json of ['claude/.claude-plugin/plugin.json','codex/.agents/plugins/marketplace.json','agy/plugin.json']) assert.ok(JSON.parse(await readFile(join(root,'build',json),'utf8')));
});
