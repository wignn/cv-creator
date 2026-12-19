import { createRequire } from 'node:module';
import { readFile, realpath, stat, open, unlink } from 'node:fs/promises';
import { join, dirname, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle, HeadingLevel } from 'docx';
import { unzipSync, strFromU8 } from 'fflate';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { checkText } from './discovery.mjs';
import { prepareCv } from './model.mjs';

const require = createRequire(import.meta.url);
const maxBytes = 18 * 1024 * 1024;
const fontRoot = dirname(require.resolve('@fontsource/noto-sans/package.json'));
const pdfRoot = dirname(require.resolve('pdfjs-dist/package.json'));
const sizes = { A4:[595.28,841.89], Legal:[612,1008], Letter:[612,792] };
const metrics = { name:[19,6,'bold'], title:[14,4,'bold'], contact:[10.5,4,'normal'], heading:[12,9,'bold'], entry:[11,4,'boldItalic'], detail:[10.5,4,'normal'], bullet:[10.5,4,'normal'], body:[10.5,4,'normal'] };
const xml = new XMLParser({ preserveOrder:true, ignoreAttributes:false, trimValues:false, parseTagValue:false, ignoreDeclaration:true });

function docxInfo(bytes) {
  let expanded = 0, count=0;
  const entries = unzipSync(new Uint8Array(bytes), {filter({name,originalSize}) {
    expanded += originalSize;
    if (++count > 400 || expanded > 30 * 1024 * 1024 || /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(name)) throw new Error('DOCX_LIMIT');
    return /\.(?:xml|rels)$/i.test(name);
  }});
  if (!entries['word/document.xml']) throw new Error('DOCX_INVALID');
  const values = [], paragraphs = [], flags = new Set();
  for (const [name, data] of Object.entries(entries)) {
    const source = strFromU8(data);
    if (/<!\s*(?:DOCTYPE|ENTITY)/i.test(source) || XMLValidator.validate(source) !== true) throw new Error('DOCX_INVALID_XML');
    function walk(nodes, paragraph = null, inValue=false) {
      for (const node of nodes) for (const [key, value] of Object.entries(node)) {
        const tag=key.split(':').at(-1);
        if (key === ':@') {
          for (const [attr,v] of Object.entries(value)) {
            const field=attr.replace(/^@_/, '').split(':').at(-1);
            if (field==='TargetMode' && /^external$/i.test(v)) flags.add('LINK_RELATIONSHIP');
            if (['descr','title','tooltip','alt'].includes(field) && typeof v==='string') values.push(v);
          }
        } else if (key === '#text') {
          if (inValue && paragraph) paragraph.push(value);
          else if (name.startsWith('docProps/')) values.push(value);
        } else if (Array.isArray(value)) {
          if (/^(hyperlink|fldSimple|instrText)$/i.test(tag)) flags.add('LINK_OR_FIELD');
          if (tag==='p') {
            const parts=[]; walk(value,parts); const text=parts.join('');
            if (text.trim()) { values.push(text); if (name==='word/document.xml') paragraphs.push(text); }
          } else if (tag==='tab' && paragraph) paragraph.push('\t');
          else if (tag==='br' && paragraph) paragraph.push('\n');
          else walk(value,paragraph,tag==='t'||inValue);
        }
      }
    }
    walk(xml.parse(source));
  }
  return {values, text:paragraphs.join('\n'), flags:[...flags]};
}

async function pdfInfo(bytes, thorough) {
  const { getDocument, AnnotationType } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({ data:new Uint8Array(bytes), cMapUrl:join(pdfRoot,'cmaps')+'/', standardFontDataUrl:join(pdfRoot,'standard_fonts')+'/', cMapPacked:true, useSystemFonts:false, disableFontFace:true, useWasm:false, enableXfa:false, isEvalSupported:false, useWorkerFetch:false, stopAtErrors:true, verbosity:0 });
  const flags=new Set(), values=[], pages=[];
  try {
    const pdf=await task.promise;
    if (pdf.numPages > 60) throw new Error('PDF_LIMIT');
    for(let i=1;i<=pdf.numPages;i++) {
      const page=await pdf.getPage(i);
      const content=await page.getTextContent();
      pages.push(content.items.filter(item=>'str' in item).map(item=>item.str+(item.hasEOL?'\n':' ')).join('').trim());
      if (thorough) {
        const anns=await page.getAnnotations();
        if (anns.some(a=>a.annotationType===AnnotationType.LINK||a.url||a.unsafeUrl||a.action)) flags.add('PDF_LINK_OR_ACTION');
      }
    }
    if(thorough) {
      const {info,metadata}=await pdf.getMetadata();
      for (const [key,value] of Object.entries(info)) if (typeof value==='string' && !['PDFFormatVersion'].includes(key)) values.push(value);
      if (metadata) values.push(...Object.values(metadata.getAll()).flat().filter(value=>typeof value==='string'));
      if (await pdf.getAttachments()) flags.add('PDF_ATTACHMENT');
      if (await pdf.getJSActions()) flags.add('PDF_DOCUMENT_ACTION');
      const openAction=await pdf.getOpenAction();
      if(openAction && !openAction.dest) flags.add('PDF_DOCUMENT_ACTION');
    }
  } catch (error) { throw new Error(error.message==='PDF_LIMIT'?'PDF_LIMIT':'PDF_UNREADABLE'); }
  finally { await task.destroy(); }
  return {text:pages.join('\n'),values:[...pages,...values],flags:[...flags]};
}

async function artifactInfo(bytes, format, thorough) {
  if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length>maxBytes) throw new Error('FILE_SIZE_LIMIT');
  if (format==='pdf') return pdfInfo(bytes, thorough);
  if (format==='docx') return docxInfo(bytes);
  throw new Error('UNSUPPORTED_FORMAT');
}
export async function importCv(bytes,format) {
  if (format==='txt') {
    if (!bytes.length || bytes.length>maxBytes) throw new Error('FILE_SIZE_LIMIT');
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    if (/\x00/.test(text)) throw new Error('INVALID_TEXT');
    return text.trim();
  }
  const {text}=await artifactInfo(bytes,format,false);
  if (!text.trim()) throw new Error('NO_TEXT_PASTE_SOURCE');
  return text;
}
export async function inspectArtifact(bytes,format,forbidden=[]) {
  const {text,values,flags}=await artifactInfo(bytes,format,true);
  if (!text.trim()) flags.push('NO_TEXT');
  return [...new Set([...flags,...checkText(values,forbidden)])];
}

const styleRows = cv => [ [{text:cv.name,style:'name'}, {text:cv.title,style:'title'}, {text:cv.contacts,style:'contact'}], ...cv.sections.flatMap(section=>[[{text:section.heading,style:'heading'},...section.entries[0]],...section.entries.slice(1)]) ];

async function renderPdf(cv) {
  const [width,height]=sizes[cv.paper], margin=49;
  const fonts={};
  const glyphFonts={};
  const {create}=require('fontkit');
  for (const [name,file] of Object.entries({normal:'400-normal',bold:'700-normal',boldItalic:'700-italic'})) {
    fonts[name]=await readFile(join(fontRoot,'files',`noto-sans-latin-${file}.woff`));
    glyphFonts[name]=create(fonts[name]);
  }
  const groups=styleRows(cv);
  for(const {text,style} of groups.flat()) {
    if([...text].some(letter=>!glyphFonts[metrics[style][2]].hasGlyphForCodePoint(letter.codePointAt(0)))) throw new Error('UNSUPPORTED_GLYPH');
  }
  const pdf=new PDFDocument({size:[width,height],margin,bufferPages:true,info:{Title:'Curriculum Vitae',Creator:'CV Creator'}});
  const stream=new Promise((resolve,reject)=>{const chunks=[];pdf.on('data',chunk=>chunks.push(chunk));pdf.once('end',()=>resolve(Buffer.concat(chunks)));pdf.once('error',reject);});
  for (const [name,data] of Object.entries(fonts)) pdf.registerFont(name,data);
  let y=margin,pages=1;
  const configure=({style}, extra=0)=>{
    const [size,space,font]=metrics[style];
    const indent=style==='bullet'?12:0;
    pdf.font(font).fontSize(size).fillColor(style==='heading'?`#${cv.accent}`:'#171717');
    return {space,indent,width:width-2*margin-indent,align:['name','title','contact'].includes(style)?'center':'left',lineGap:2, extra};
  };
  const rowHeight=row=>{const opt=configure(row);return pdf.heightOfString(row.text,opt)+opt.space;};
  for (const group of groups) {
    const groupHeight=group.reduce((acc,row)=>acc+rowHeight(row),0)+7;
    const nextPage=()=>{pdf.addPage();pages++;y=margin;};
    if (y+groupHeight>height-margin && y>margin) nextPage();
    if (group[0].style==='heading') y+=6;
    for (const row of group) {
      const h=rowHeight(row);
      if (y+h>height-margin && y>margin) nextPage();
      const opt=configure(row);
      if(row.style==='bullet') pdf.text('•',margin,y,{lineBreak:false});
      pdf.text(row.text,margin+opt.indent,y,{width:opt.width,align:opt.align,lineGap:opt.lineGap});
      y+=h;
      if(row.style==='heading') pdf.moveTo(margin,y-5).lineTo(width-margin,y-5).lineWidth(0.45).strokeColor(`#${cv.accent}`).stroke();
    }
    y+=3;
  }
  pages=pdf.bufferedPageRange().count;
  pdf.end();
  const bytes=await stream;
  if(cv.maxPages && pages>cv.maxPages) throw new Error(`PAGE_LIMIT: ${pages}/${cv.maxPages}`);
  return {bytes,pages};
}

async function renderDocx(cv) {
  const groups=styleRows(cv);
  const children=groups.flatMap(group=>group.map((row,index)=>{
    const {text,style,boldPrefix}=row;
    const [size,space,font]=metrics[style];
    const make=(content,bold)=>new TextRun({text:content,font:'Noto Sans',size:size*2,bold,italics:font==='boldItalic',color:style==='heading'?cv.accent:'171717'});
    return new Paragraph({
      heading:style==='heading'?HeadingLevel.HEADING_1:undefined,
      alignment:['name','title','contact'].includes(style)?AlignmentType.CENTER:AlignmentType.LEFT,
      bullet:style==='bullet'?{level:0}:undefined,
      keepNext:index<group.length-1&&['entry','detail','heading','name','title'].includes(style),
      keepLines:true,
      spacing:{before:style==='heading'?160:0,after:space*20,line:273},
      border:style==='heading'?{bottom:{style:BorderStyle.SINGLE,size:4,color:cv.accent,space:2}}:undefined,
      children:boldPrefix?[make(boldPrefix,true),make(text.slice(boldPrefix.length),false)]:[make(text,font!=='normal')],
    });
  }));
  const [width,height]=sizes[cv.paper].map(value=>Math.round(value*20));
  return Packer.toBuffer(new Document({title:'Curriculum Vitae',creator:'CV Creator',sections:[{properties:{page:{size:{width,height},margin:{top:980,bottom:980,left:980,right:980}}},children}]}));
}

export function previewCv(input,forbidden=[]) {
  return styleRows(prepareCv(input,{requireConfirmation:false,forbidden})).flat().map(({text,style})=>style==='bullet'?`• ${text}`:text).join('\n');
}

async function writePair(files) {
  const created=[];
  try {
    for(const [path,bytes] of files) {
      const handle=await open(path,'wx',0o600);
      created.push(path);
      try { await handle.writeFile(bytes); } finally { await handle.close(); }
    }
  } catch(error) {
    for(const path of created) await unlink(path).catch(()=>{});
    throw error;
  }
}
export async function exportCv(input,outputDir,baseName,{forbidden=[]}={}) {
  if(typeof baseName!=='string'||!/^[a-z\d][a-z\d_-]{0,95}$/i.test(baseName)||/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(baseName)) throw new Error('INVALID_OUTPUT_NAME');
  const directory=await realpath(outputDir);
  if (!(await stat(directory)).isDirectory()) throw new Error('OUTPUT_DIRECTORY_REQUIRED');
  const scriptRoot=await realpath(fileURLToPath(new URL('../',import.meta.url)));
  const layout=await stat(join(scriptRoot,'skills','cv-creator')).catch(error=>{ if(error.code!=='ENOENT') throw error; return null; });
  const skillRoot=layout?.isDirectory()?await realpath(join(scriptRoot,'skills','cv-creator')):scriptRoot;
  const rel=relative(skillRoot,directory);
  if(rel!=='..'&&!rel.startsWith(`..${sep}`)&&!isAbsolute(rel)) throw new Error('OUTPUT_OUTSIDE_SKILL');
  const cv=prepareCv(input,{forbidden});
  const {bytes,pages}=await renderPdf(cv);
  const word=await renderDocx(cv);
  for(const [data,format] of [[bytes,'pdf'],[word,'docx']]) {
    const issues=await inspectArtifact(data,format,forbidden);
    if(issues.length) throw new Error(`ARTIFACT_${format.toUpperCase()}: ${issues.join(',')}`);
  }
  const pdf=join(directory,`${baseName}.pdf`),docx=join(directory,`${baseName}.docx`);
  await writePair([[pdf,bytes],[docx,word]]);
  return {pdf,docx,pages};
}
