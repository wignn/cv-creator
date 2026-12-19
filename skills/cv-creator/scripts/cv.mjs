import { readFile, open } from 'node:fs/promises';
import { extname } from 'node:path';
import { exportCv, importCv, inspectArtifact, previewCv } from './documents.mjs';
import { routeSource, shortlist, approveProject } from './discovery.mjs';

async function bounded(path, limit) {
  const handle=await open(path,'r');
  try {
    const stat=await handle.stat();
    if(!stat.isFile()||stat.size>limit) throw new Error('FILE_SIZE_LIMIT');
    const data=Buffer.alloc(stat.size+1);
    let n=0;
    while(n<data.length) {
      const {bytesRead}=await handle.read(data,n,data.length-n);
      if(!bytesRead) break;
      n+=bytesRead;
    }
    if(n>stat.size) throw new Error('FILE_CHANGED_RETRY');
    return data.subarray(0,n);
  } finally { await handle.close(); }
}
const json=async path=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await bounded(path,512*1024)));
const format=path=>extname(path).slice(1).toLowerCase();
const output=value=>console.log(typeof value==='string'?value:JSON.stringify(value));

try {
  const [command,...raw]=process.argv.slice(2);
  const at=raw.indexOf('--forbidden');
  let forbidden=[];
  if(at!==-1) {
    if(at!==raw.length-2) throw new Error('USAGE');
    forbidden=await json(raw.pop()); raw.pop();
    if(!Array.isArray(forbidden)||forbidden.length>150||!forbidden.every(x=>typeof x==='string'&&x.length<=260)) throw new Error('INVALID_MARKERS');
  }
  const [input,dir,base]=raw;
  if(command==='import'&&raw.length===1) output(await importCv(await bounded(input,18*1024*1024),format(input)));
  else if(command==='preview'&&raw.length===1) output(previewCv(await json(input),forbidden));
  else if(command==='validate'&&raw.length===1) { previewCv(await json(input),forbidden); output({valid:true}); }
  else if(command==='export'&&raw.length===3) output(await exportCv(await json(input),dir,base,{forbidden}));
  else if(command==='check'&&raw.length===1) {
    const issues=await inspectArtifact(await bounded(input,18*1024*1024),format(input),forbidden);
    output({ok:!issues.length,issues}); if(issues.length) process.exitCode=1;
  } else if(command==='discovery-route'&&raw.length===1) {const {request,capabilities}=await json(input); output({route:routeSource(request,capabilities)});}
  else if(command==='discovery-shortlist'&&raw.length===1) {const {entries,targetTags}=await json(input); output(shortlist(entries,targetTags));}
  else if(command==='discovery-approve'&&raw.length===1) {const approved=approveProject({...await json(input),forbidden}); output({approved}); if(!approved) process.exitCode=1;}
  else if(command==='--help'||!command) output('Usage: node cv.mjs import|validate|preview|check <file> | export <json> <output-directory> <basename> | discovery-route|discovery-shortlist|discovery-approve <json> [--forbidden <json>]');
  else throw new Error('USAGE');
} catch(error) {
  const code=error.code??(/^[A-Z_,]+(?:: [A-Z_,]+|: \d+\/\d+)?$/.test(error.message)?error.message:'INPUT_OR_EXPORT_FAILED');
  console.error(JSON.stringify({error:code})); process.exitCode=1;
}
