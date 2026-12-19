import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { exportCv, inspectArtifact, importCv } from '../scripts/documents.mjs';
import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph, ExternalHyperlink, TextRun } from 'docx';

const data = { schemaVersion:1, confirmed:true, language:'en', name:'Sample Candidate', title:'Backend Developer', contact:{email:'candidate@example.org', location:'Sample City'}, summary:'Builds and tests application interfaces.', experience:[{title:'Software Intern',organization:'Example Org',period:'2024',bullets:['Validated API behavior.']}], education:[{title:'Informatics',organization:'Sample University',period:'2023–2027'}], projects:[{id:'p1',title:'Reporting System',contribution:'Developed an API for reporting.',technologies:['Go','Node.js']}], skills:[{label:'Backend',items:['Go','Node.js']}] };

test('all templates generate readable, link-free bilingual documents in a moved output path', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'cv Creator é '));
  t.after(() => rm(dir,{recursive:true,force:true}));
  for (const template of ['ats-classic','tech','corporate','creative']) for (const language of ['en','id']) for (const length of [0,30]) {
    const cv = {...data,template,language, projects: length ? Array.from({length},(_,i)=>({...data.projects[0],id:`p${i}`,title:`Reporting System ${i}`,contribution:'Developed an API for reporting. '.repeat(6).trim()})) : data.projects};
    const name = `${template}-${language}-${length}`;
    const result = await exportCv(cv,dir,name);
    for (const format of ['pdf','docx']) {
      const bytes = await readFile(join(dir,`${name}.${format}`));
      assert.deepEqual(await inspectArtifact(bytes,format,['source-only-42']), []);
      const text = await importCv(bytes,format);
      for (const value of ['Sample Candidate','candidate@example.org','Node.js',language==='en'?'EDUCATION':'PENDIDIKAN']) assert.ok(text.includes(value),`${name} ${format} missing ${value}`);
      if (template==='ats-classic') assert.ok(text.indexOf(language==='en'?'EDUCATION':'PENDIDIKAN') < text.indexOf(language==='en'?'PROJECTS':'PROYEK'));
    }
    if (length) assert.ok(result.pages > 1);
  }
  await assert.rejects(exportCv({...data, template:'ats-classic',summary:'See https://demo.example/repo'},dir,'unsafe'), /LINK/);
  await assert.rejects(exportCv({...data, template:'ats-classic',confirmed:false},dir,'unapproved'), /CONFIRMATION/);
  await assert.rejects(exportCv({...data, template:'ats-classic'},dir,'ats-classic-en-0'), /EEXIST/);
  assert.equal((await readdir(dir)).length,32);
});

test('export does not silently lose a glyph or write into the skill installation', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'cv glyph '));
  t.after(() => rm(dir,{recursive:true,force:true}));
  const cv={...data,template:'ats-classic'};
  await assert.rejects(exportCv({...cv,name:'Sample 山田'},dir,'unsupported'), /UNSUPPORTED_GLYPH/);
  await assert.rejects(exportCv(cv,new URL('../skills/cv-creator/',import.meta.url),'inside-skill'), /OUTSIDE_SKILL/);
  assert.deepEqual(await readdir(dir),[]);
});

function pdfFixture(kind) {
  return new Promise((resolve,reject) => {
    const pdf = new PDFDocument({info:{Title:kind==='metadata'?'source-only-42':'Fixture'}});
    const parts=[]; pdf.on('data',p=>parts.push(p)); pdf.on('end',()=>resolve(Buffer.concat(parts))); pdf.on('error',reject);
    pdf.text(kind==='visible'?'source-only-42':'Ordinary text',kind==='link'?{link:'https://demo.example/hidden'}:{}); pdf.end();
  });
}

test('inspect real artifact text, PDF annotations, DOCX relationships, and metadata', async () => {
  for (const format of ['pdf','docx']) for (const kind of ['clean','link','metadata','visible']) {
    const children = kind==='link' ? [new ExternalHyperlink({link:'https://demo.example/hidden',children:[new TextRun('Ordinary text')]})] : [new TextRun(kind==='visible'?'source-only-42':'Ordinary text')];
    const bytes = format==='pdf' ? await pdfFixture(kind) : await Packer.toBuffer(new Document({title:kind==='metadata'?'source-only-42':'Fixture',sections:[{children:[new Paragraph({children})]}]}));
    assert.equal((await inspectArtifact(bytes,format,['source-only-42'])).length===0,kind==='clean',`${format} ${kind}`);
  }
  await assert.rejects(importCv(Buffer.from('not PDF'),'pdf'), /PDF/);
});
