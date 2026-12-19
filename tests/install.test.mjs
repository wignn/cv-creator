import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, readdir, writeFile, cp, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
const cli=resolve('install.mjs');
const execute=(root,installer,...args)=>JSON.parse(execFileSync(process.execPath,[installer,...args,'--scope','project','--root',root],{encoding:'utf8'}));
async function fixtureInstaller(root) {
 const kit=join(root,'kit'); const source=join(kit,'skills','cv-creator');
 await mkdir(join(source,'scripts'),{recursive:true});
 await cp(cli,join(kit,'install.mjs'));
 await writeFile(join(source,'SKILL.md'),'name: cv-creator');
 await writeFile(join(source,'scripts','cv.mjs'),'// Test fixture\n');
 return join(kit,'install.mjs');
}

test('dry-run, both destinations, update, tamper protection, and shared uninstall',async t=>{
 const root=await mkdtemp(join(tmpdir(),'CV skills é ')); t.after(()=>rm(root,{recursive:true,force:true}));
 const kit=await fixtureInstaller(root);
 const get=(kind,file='SKILL.md')=>join(root,kind,'skills','cv-creator',file);
 assert.equal(execute(root,kit,'install','--target','all').destinations.length,2);
 assert.deepEqual(await readdir(root),['kit']);
 execute(root,kit,'install','--target','all','--apply');
 assert.equal(await readFile(get('.claude'),'utf8'),await readFile(get('.agents'),'utf8'));
 execute(root,kit,'install','--target','all','--apply');
 await writeFile(join(root,'kit','skills','cv-creator','SKILL.md'),'name: cv-creator\nUpdated');
 execute(root,kit,'update','--target','all','--apply');
 assert.match(await readFile(get('.agents'),'utf8'),/Updated/);
 execute(root,kit,'uninstall','--target','codex','--apply');
 assert.ok((await readFile(get('.agents'),'utf8')).includes('name: cv-creator'));
 const existing=await readFile(get('.agents'),'utf8');
 await writeFile(get('.agents'),`${existing}\nlocal edit`);
 assert.notEqual(spawnSync(process.execPath,[kit,'uninstall','--target','all','--root',root,'--apply']).status,0);
 assert.equal(await readFile(get('.claude'),'utf8'),existing);
 await writeFile(get('.agents'),existing);
 execute(root,kit,'uninstall','--target','all','--apply');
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
 const source=join(resolve('skills/cv-creator'),'draft-private.txt');
 await writeFile(source,'synthetic private draft',{flag:'wx'});
 try {
   execFileSync(process.execPath,[resolve('packaging/build.mjs'),join(root,'build')]);
   for (const path of ['portable/skills','claude/skills','codex/plugins/cv-creator/skills','agy/skills']) {
     await assert.rejects(readFile(join(root,'build',path,'cv-creator','draft-private.txt')), {code:'ENOENT'});
   }
 } finally { await rm(source); }
 const kit=join(root,'build','portable'); const moved=join(root,'moved'); await cp(kit,moved,{recursive:true});
 const project=join(root,'workspace'); await mkdir(project);
 const marker=join(project,'keep.txt'); await writeFile(marker,'unchanged');
 const installed=join(project,'.agents','skills','cv-creator');
 const installer=join(moved,'install.mjs');
 execFileSync(process.execPath,[installer,'install','--root',project,'--target','all','--apply']);
 const cmd=join(installed,'scripts','cv.mjs');
 const out=join(root,'output'); await mkdir(out);
 const input=join(root,'input.json'); await writeFile(input,JSON.stringify({schemaVersion:1,confirmed:true,language:'id',template:'ats-classic',name:'Contoh Pelamar',title:'Pengembang',contact:{email:'sample@example.org'},summary:'Menguji antarmuka aplikasi.'}));
 execFileSync(process.execPath,[cmd,'export',input,out,'contoh'],{cwd:root});
 assert.equal((await readFile(join(out,'contoh.pdf'))).subarray(0,4).toString(),'%PDF');
 assert.equal((await readFile(join(out,'contoh.docx'))).subarray(0,2).toString(),'PK');
 for (const json of ['claude/.claude-plugin/plugin.json','codex/.agents/plugins/marketplace.json','agy/plugin.json']) assert.ok(JSON.parse(await readFile(join(root,'build',json),'utf8')));
 const github=join(root,'build','github');
 for (const json of ['.claude-plugin/marketplace.json','.claude-plugin/plugin.json','.agents/plugins/marketplace.json','.codex-plugin/plugin.json','plugin.json']) {
   assert.ok(JSON.parse(await readFile(join(github,json),'utf8')));
 }
 const clean=join(root,'github-workspace'); await mkdir(clean);
 const result=execute(clean,join(github,'install.mjs'),'doctor','--target','opencode2');
 assert.equal(result.packageIntegrity,true);
 execFileSync(process.execPath,[join(github,'skills','cv-creator','scripts','cv.mjs'),'export',input,out,'github-package'],{cwd:root});
 assert.equal((await readFile(join(out,'github-package.pdf'))).subarray(0,4).toString(),'%PDF');
 execFileSync(process.execPath,[installer,'uninstall','--root',project,'--target','all','--apply']);
 await assert.rejects(readFile(cmd),{code:'ENOENT'});
 assert.equal(await readFile(marker,'utf8'),'unchanged');
});
