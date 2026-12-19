import { cp, lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(process.argv[2]??join(root,'dist'));
const version=JSON.parse(await readFile(join(root,'package.json'),'utf8')).version;
const description='Create and tailor professional, link-free CVs in Indonesian or English.';
const name='cv-creator';
const writeJson=async (path, data)=>{await mkdir(dirname(path),{recursive:true});await writeFile(path,JSON.stringify(data,null,2)+'\n',{flag:'wx'});};
const fileHash=data=>createHash('sha256').update(data).digest('hex');

async function walk(folder, callback, dirCallback=()=>{}) {
  for(const name of (await readdir(folder)).sort()) {
    const path=join(folder,name),info=await lstat(path);
    if(info.isDirectory()) { dirCallback(path);await walk(path,callback,dirCallback); }
    else if(info.isFile()) await callback(path);
    else throw new Error('Unsafe file in package');
  }
}
const portable=join(out,'portable');
const skill=join(portable,'skills',name);
await mkdir(out,{recursive:true});
await mkdir(portable); // Refuse to overwrite an existing build.
await mkdir(dirname(skill));
await cp(join(root,'skills',name),skill,{recursive:true,errorOnExist:true,force:false});
for(const file of ['install.mjs','README.md','LICENSE']) await cp(join(root,file),join(portable,file));
await cp(join(root,'examples'),join(portable,'examples'),{recursive:true});

const {packages}=JSON.parse(await readFile(join(root,'package-lock.json'),'utf8'));
for(const [path,pkg] of Object.entries(packages)) {
  if(!path.startsWith('node_modules/')||pkg.optional) continue; // Document inspection does not require the native canvas addon.
  const target=join(skill,path);
  if(path==='node_modules/@fontsource/noto-sans') {
    await mkdir(join(target,'files'),{recursive:true});
    for (const file of ['package.json','LICENSE','files/noto-sans-latin-400-normal.woff','files/noto-sans-latin-700-normal.woff','files/noto-sans-latin-700-italic.woff']) await cp(join(root,path,file),join(target,file));
  } else {
    await mkdir(dirname(target),{recursive:true});
    await cp(join(root,path),target,{recursive:true,filter:entry=>!relative(join(root,path),entry).split(sep).includes('node_modules')});
  }
}
const skillHash=createHash('sha256'); const files={};
const rel=(dir,path)=>relative(dir,path).split(sep).join('/');
await walk(skill,async path=>{
  const hash=fileHash(await readFile(path));
  const relative=rel(skill,path);
  skillHash.update(JSON.stringify(relative)).update('f').update(Buffer.from(hash,'hex'));
  files[relative]=hash;
},path=>skillHash.update(JSON.stringify(rel(skill,path))).update('d'));
await writeJson(join(portable,'inventory.json'),{version,skillHash:skillHash.digest('hex'),files});

for(const host of ['claude','codex','agy']) {
  const hostRoot=join(out,host);
  const plugin=host==='codex'?join(hostRoot,'plugins',name):hostRoot;
  await mkdir(join(plugin,'skills'),{recursive:true});
  await cp(skill,join(plugin,'skills',name),{recursive:true});
  for(const file of ['README.md','LICENSE']) await cp(join(portable,file),join(plugin,file));
  if(host==='claude') {
    await writeJson(join(plugin,'.claude-plugin','plugin.json'),{name,version,description,author:{name:'CV Creator contributors'}});
    await writeJson(join(plugin,'.claude-plugin','marketplace.json'),{name:'cv-creator-local',owner:{name:'CV Creator'},metadata:{description},plugins:[{name,source:'./',description,version}]});
  } else if(host==='codex') {
    await writeJson(join(plugin,'.codex-plugin','plugin.json'),{name,version,description,skills:'./skills/'});
    await writeJson(join(hostRoot,'.agents','plugins','marketplace.json'),{name:'cv-creator-local',plugins:[{name,source:{source:'local',path:'./plugins/cv-creator'},policy:{installation:'AVAILABLE',authentication:'ON_INSTALL'},category:'Productivity'}]});
  } else await writeJson(join(plugin,'plugin.json'),{$schema:'https://antigravity.google/schemas/v1/plugin.json',name,displayName:'CV Creator',version,description});
}
const archive={};
await walk(portable,async path=>{archive[rel(portable,path)]=new Uint8Array(await readFile(path));},path=>{archive[rel(portable,path)+'/']=new Uint8Array();});
const zip=zipSync(archive,{level:6});
const basename=`cv-creator-${version}.zip`;
await writeFile(join(out,basename),zip,{flag:'wx'});
await writeFile(join(out,`${basename}.sha256`),`${fileHash(zip)}  ${basename}\n`,{flag:'wx'});
console.log(JSON.stringify({out,version,artifact:basename}));
