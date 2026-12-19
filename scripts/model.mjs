import { checkText } from './discovery.mjs';

export const templates = {
  'ats-classic': {order:['summary','experience','education','projects','skills','additional'], accent:'202020'},
  tech: {order:['summary','skills','experience','projects','education','additional'], accent:'183650'},
  corporate: {order:['summary','experience','additional','education','skills','projects'], accent:'263441'},
  creative: {order:['summary','projects','experience','skills','education','additional'], accent:'563258'},
};
const labels = {
  en: {summary:'SUMMARY',experience:'EXPERIENCE',education:'EDUCATION',projects:'PROJECTS',skills:'TECHNICAL SKILLS',additional:'ADDITIONAL INFORMATION'},
  id: {summary:'RINGKASAN',experience:'PENGALAMAN',education:'PENDIDIKAN',projects:'PROYEK',skills:'KEAHLIAN TEKNIS',additional:'INFORMASI TAMBAHAN'},
};
const safeObject = value => value && typeof value === 'object' && !Array.isArray(value);
function keys(value, allowed) {
  if (!safeObject(value) || Object.keys(value).some(key=>!allowed.includes(key))) throw new Error('INVALID_FIELDS');
}
function line(value, max = 700) {
  if (typeof value !== 'string' || !value.trim() || value.length > max || /[\p{Cc}\p{Cf}]/u.test(value) || /\[(?:your\b|nama\b|isi\b|placeholder\b)|\b(?:TBD|TODO)\b/iu.test(value)) throw new Error('INVALID_TEXT');
  return value.trim();
}
const optional = (value,max) => value === undefined ? undefined : line(value,max);
function list(value = [], format, max=60) {
  if (!Array.isArray(value) || value.length > max) throw new Error('INVALID_LIST');
  return value.map(format);
}

export function prepareCv(input, {requireConfirmation = true, forbidden = []} = {}) {
  keys(input,['schemaVersion','confirmed','name','title','contact','summary','experience','education','projects','skills','additional','language','template','paper','maxPages']);
  const {schemaVersion,confirmed,language,template,paper='A4',maxPages} = input;
  if (schemaVersion !== 1 || !Object.hasOwn(labels,language) || !Object.hasOwn(templates,template) || !['A4','Legal','Letter'].includes(paper)) throw new Error('INVALID_SETUP');
  if (requireConfirmation && confirmed !== true) throw new Error('CONFIRMATION_REQUIRED');
  if (maxPages !== undefined && (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 10)) throw new Error('INVALID_PAGE_LIMIT');
  const name=line(input.name,100), title=line(input.title,130);
  keys(input.contact,['email','phone','location']);
  const email=optional(input.contact.email,254), phone=optional(input.contact.phone,48), location=optional(input.contact.location,110);
  if ((!email && !phone) || (email && !/^[A-Za-z\d.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z\d-]+(?:\.[A-Za-z\d-]+)+$/.test(email)) || (phone && (!/^\+?[\d ().-]+$/.test(phone) || phone.replace(/\D/g,'').length < 7))) throw new Error('INVALID_CONTACT');
  const label = labels[language];
  const row = (text,style='body') => ({text,style});
  const career = entries => list(entries, value => {
    keys(value,['title','organization','location','period','bullets']);
    return [row(line(value.title,150),'entry'), row([line(value.organization,150),optional(value.location,110),optional(value.period,80)].filter(Boolean).join(' | '),'detail'), ...list(value.bullets, text=>row(line(text),'bullet'),20)];
  });
  const ids = new Set();
  const projects=list(input.projects,value=>{
    keys(value,['id','title','period','contribution','technologies','outcome']);
    if (typeof value.id !== 'string' || !/^[a-z\d][a-z\d_-]{0,63}$/i.test(value.id) || ids.has(value.id)) throw new Error('INVALID_PROJECT_ID');
    ids.add(value.id);
    const projectName=line(value.title,150), period=optional(value.period,80);
    const notes=[line(value.contribution),optional(value.outcome)].filter(Boolean).join(' ');
    const stack=list(value.technologies,tech=>line(tech,55),30).join(', ');
    if (template==='ats-classic') return [row(`${projectName}${period ? ` (${period})` : ''}: ${notes}${stack ? ` | ${stack}` : ''}`,'bullet')];
    return [row([projectName,period].filter(Boolean).join(' | '),'entry'),row(notes,'bullet'),...(stack?[row(stack,'detail')]:[])];
  });
  const skills=list(input.skills,value=>{
    keys(value,['label','items']);
    const items=list(value.items,text=>line(text,55),30);
    if (!items.length) throw new Error('INVALID_SKILLS');
    const category=`${line(value.label,60)}: `;
    return [ {...row(category+items.join(', '),'bullet'), boldPrefix:category} ];
  },30);
  const content={summary:input.summary===undefined?[]:[[row(line(input.summary,950))]],experience:career(input.experience),education:career(input.education),projects,skills,additional:list(input.additional,text=>[row(line(text),'bullet')])};
  if (!Object.values(content).some(entries=>entries.length)) throw new Error('EMPTY_CV');
  const sections=templates[template].order.filter(key=>content[key].length).map(key=>({heading:label[key],entries:content[key]}));
  const dataFields=[name,title,...[location,phone].filter(Boolean),...sections.flatMap(({entries})=>entries.flat().map(({text})=>text))];
  const issues=checkText(dataFields,forbidden);
  if (email && checkText([email],forbidden).includes('SOURCE_MARKER')) issues.push('SOURCE_MARKER');
  if (dataFields.some(text=>/\S@\S/u.test(text))) issues.push('UNAPPROVED_CONTACT');
  if (issues.length) throw new Error(issues.join(','));
  const contacts=[location,phone && `${language==='en'?'Phone':'Telepon'}: ${phone}`,email && `Email: ${email}`].filter(Boolean).join(' | ');
  return {name,title,contacts,sections,paper,maxPages,accent:templates[template].accent};
}
