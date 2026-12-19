import { cp, lstat, mkdir, open, readFile, readdir, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const base=dirname(fileURLToPath(import.meta.url));
const source=join(base,'skills','cv-creator');
const options=['claude','codex','opencode','opencode2','agy','gemini','copilot','shared'];
const shared=options.filter(id=>id!=='claude');
const samePath=(a,b)=>relative(a,b)==='';
const lstatOrNull=async path=>lstat(path).catch(error=>{ if(error.code==='ENOENT') return null; throw error; });
async function requireInside(root, path) {
  const rel=relative(root,path);
  if (rel==='..'||rel.startsWith(`..${sep}`)||isAbsolute(rel)) throw new Error('UNSAFE_PATH');
  let prefix=root;
  for (const part of rel.split(sep).filter(Boolean)) {
    prefix=join(prefix,part);
    const details=await lstatOrNull(prefix);
    if(details && (details.isSymbolicLink()||!details.isDirectory()||!samePath(await realpath(prefix),prefix))) throw new Error('UNSAFE_PATH');
  }
}
async function digest(dir) {
  const hash=createHash('sha256');
  async function walk(path) {
    for (const name of (await readdir(path)).sort()) {
      const p=join(path,name),stat=await lstat(p);
      if (stat.isSymbolicLink()) throw new Error('UNSAFE_FILE');
      hash.update(JSON.stringify(relative(dir,p).split(sep).join('/')));
      if(stat.isDirectory()) {hash.update('d');await walk(p);}
      else if(stat.isFile()) hash.update('f').update(createHash('sha256').update(await readFile(p)).digest());
      else throw new Error('UNSAFE_FILE');
    }
  }
  await walk(dir);
  return hash.digest('hex');
}
function args(argv) {
  const [action,...tokens]=argv;
  if(!['doctor','install','update','uninstall'].includes(action)) throw new Error('USAGE: node install.mjs <doctor|install|update|uninstall> --target all --scope project --root <existing-dir> [--apply]');
  const out={action,target:'all',scope:'project'};
  const seen=new Set();
  while(tokens.length) {
    const key=tokens.shift();
    if(seen.has(key)||!['--apply','--target','--scope','--root'].includes(key)) throw new Error('INVALID_ARGUMENTS');
    seen.add(key);
    const value=key==='--apply'?true:tokens.shift();
    if(value===undefined||value===null||(typeof value==='string'&&value.startsWith('--'))) throw new Error('INVALID_ARGUMENTS');
    out[key.slice(2)]=value;
  }
  if(![...options,'all'].includes(out.target)||!['project','user'].includes(out.scope)||(out.scope==='project'&&!out.root)||(out.scope==='user'&&out.root)) throw new Error('INVALID_TARGET_OR_SCOPE');
  return out;
}
function validateInventory(data) {
  if(!data||data.version!==1||!data.records||Array.isArray(data.records)) throw new Error('INVALID_INSTALLER_STATE');
  for (const [key,value] of Object.entries(data.records)) {
    if(!['.claude','.agents'].includes(key)||!value||!/^[a-f\d]{64}$/.test(value.hash)||!Array.isArray(value.owners)||!value.owners.length||!value.owners.every(owner=>(key==='.claude'?['claude']:shared).includes(owner))) throw new Error('INVALID_INSTALLER_STATE');
  }
  return data;
}
async function inventory(path) {
  const details=await lstatOrNull(path);
  if(!details) return {version:1,records:{}};
  if(!details.isFile()||details.isSymbolicLink()||details.size>32768) throw new Error('INVALID_INSTALLER_STATE');
  return validateInventory(JSON.parse(await readFile(path,'utf8')));
}
function hostVersions() {
  return Object.fromEntries(['claude','codex','opencode','opencode2','agy','gemini'].map(name=>{
    const run=spawnSync(name,['--version'],{encoding:'utf8',shell:false,timeout:3000,windowsHide:true});
    return [name,run.status===0?(run.stdout||run.stderr).trim().split('\n')[0].slice(0,180):null];
  }));
}

async function main() {
  const opts=args(process.argv.slice(2));
  const rootPath=resolve(opts.root??homedir());
  const root=await realpath(rootPath);
  if(!samePath(rootPath,root)||(await lstat(root)).isSymbolicLink()||!(await lstat(root)).isDirectory()) throw new Error('UNSAFE_ROOT');
  const stateDir=join(root,'.cv-creator','installer'), state=join(stateDir,'inventory.json'), journal=join(stateDir,'pending.json');
  const targetKeys=opts.target==='all'?['.claude','.agents']:[opts.target==='claude'?'.claude':'.agents'];
  const destinations=targetKeys.map(key=>join(root,key,'skills','cv-creator'));
  for (const dest of destinations) {
    await requireInside(root,dest);
    if(samePath(dest,source)||relative(source,dest)==='.'||relative(source,dest).startsWith('..')===false&&!isAbsolute(relative(source,dest))) throw new Error('SOURCE_IS_DESTINATION');
  }
  await requireInside(root,stateDir);
  const pending=Boolean(await lstatOrNull(journal));
  if(opts.action==='doctor') {
    const hash=await digest(source);
    const manifestPath=join(base,'inventory.json');
    const integrity=(await lstatOrNull(manifestPath))?JSON.parse(await readFile(manifestPath,'utf8')).skillHash===hash:null;
    const records=(await inventory(state)).records;
    const status=[];
    for(const [i,dest] of destinations.entries()) {
      const record=records[targetKeys[i]], exists=Boolean(await lstatOrNull(dest));
      status.push({path:dest,status:!exists?(record?'missing':'not-installed'):!record?'unmanaged':(await digest(dest))===record.hash?'matches-inventory':'modified'});
    }
    const shadows=['.opencode',' .gemini'].map(key=>key.trim()).map(key=>join(root,key,'skills','cv-creator'));
    shadows.push(join(homedir(),'.gemini','config','skills','cv-creator'),join(homedir(),'.config','opencode','skills','cv-creator'));
    const possibleConflicts=[]; for(const path of shadows) if(await lstatOrNull(path)) possibleConflicts.push(path);
    console.log(JSON.stringify({action:opts.action,destinations,status,hosts:hostVersions(),node:process.version,packageIntegrity:integrity,pending,possibleConflicts,activationChecked:false}));
    if(integrity===false||pending) process.exitCode=1;
    return;
  }
  if(!opts.apply) {
    console.log(JSON.stringify({action:opts.action,dryRun:true,destinations,pending,sharedDiscovery:targetKeys.includes('.agents')})); return;
  }
  if(pending) throw new Error('RECOVERY_REQUIRED: inspect installer pending.json and restore backups before retrying');
  await mkdir(stateDir,{recursive:true});
  const lock=join(stateDir,'lock');
  const handle=await open(lock,'wx',0o600);
  const tx=randomUUID();
  const plans=[];
  let committed=false, journalMade=false;
  try {
    if(await lstatOrNull(journal)) throw new Error('RECOVERY_REQUIRED');
    const next=await inventory(state);
    if(opts.action!=='uninstall' && !(await lstatOrNull(join(source,'scripts','cv.mjs')))?.isFile()) throw new Error('BUILD_PACKAGE_FIRST: run from dist/portable or an extracted release ZIP');
    const sourceHash=opts.action==='uninstall'?null:await digest(source);
    if(sourceHash) {
      const manifest=join(base,'inventory.json');
      if(await lstatOrNull(manifest)&&JSON.parse(await readFile(manifest,'utf8')).skillHash!==sourceHash) throw new Error('PACKAGE_INTEGRITY');
    }
    for(const [i,dest] of destinations.entries()) {
      const key=targetKeys[i], record=next.records[key], current=Boolean(await lstatOrNull(dest));
      if(current!==Boolean(record)) throw new Error('UNMANAGED_OR_MISSING_INSTALL');
      if(current && record.hash!==await digest(dest)) throw new Error('LOCAL_EDIT: back up changes before proceeding');
      if(opts.action==='update'&&!record) throw new Error('NOT_INSTALLED');
      const selected=opts.target==='all'?(key==='.claude'?['claude']:shared):[opts.target];
      const owners=opts.action==='uninstall'?(record?.owners??[]).filter(owner=>!selected.includes(owner)):[...new Set([...(record?.owners??[]),...selected])];
      if(owners.length) next.records[key]={owners,hash:sourceHash??record.hash}; else delete next.records[key];
      const change=!owners.length?(record?'remove':'none'):sourceHash&&record?.hash!==sourceHash?'replace':'none';
      const parent=dirname(dest);
      plans.push({dest,parent,change,current,stage:join(parent,`.cv-creator-stage-${tx}`),backup:join(parent,`.cv-creator-backup-${tx}`)});
    }
    const stateStage=join(stateDir,`inventory-${tx}.json`);
    await writeFile(journal,JSON.stringify({tx,stateStage,plans},null,2),{flag:'wx',mode:0o600}); journalMade=true;
    try {
      for(const plan of plans) if(plan.change==='replace') {
        await mkdir(plan.parent,{recursive:true});
        await requireInside(root,plan.parent);
        await cp(source,plan.stage,{recursive:true,errorOnExist:true,force:false});
        if(await digest(plan.stage)!==sourceHash) throw new Error('STAGING_INTEGRITY');
      }
      for(const p of plans) if(p.change!=='none') {
        if(p.current) { await rename(p.dest,p.backup); p.backedUp=true; }
        if(p.change==='replace') { await rename(p.stage,p.dest); p.installed=true; }
      }
      await writeFile(stateStage,JSON.stringify(next,null,2),{flag:'wx',mode:0o600});
      await rename(stateStage,state); committed=true;
    } finally {
      if(!committed) for(const p of plans.toReversed()) {
        if(p.installed) await rm(p.dest,{recursive:true});
        if(p.backedUp) await rename(p.backup,p.dest);
      }
      for(const p of plans) {
        if(p.change==='replace') await rm(p.stage,{recursive:true,force:true});
        if(committed&&p.backedUp) await rm(p.backup,{recursive:true});
      }
      await rm(stateStage,{force:true});
      if(journalMade) await rm(journal);
    }
    console.log(JSON.stringify({action:opts.action,dryRun:false,destinations,sharedDiscovery:targetKeys.includes('.agents'),activationChecked:false}));
  } finally { await handle.close(); await rm(lock); }
}

try { await main(); } catch(error) { console.error(error.code??error.message); process.exitCode=1; }
