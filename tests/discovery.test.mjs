import test from 'node:test';
import assert from 'node:assert/strict';
import { routeSource, shortlist, approveProject, checkText } from '../scripts/discovery.mjs';

test('scope read-only and graceful fallback', () => {
  const caps = { githubRead: true, safePageRead: true };
  const req = { kind: 'github', target: 'sample/repo', requested: true, visibility: 'public' };
  assert.equal(routeSource(req, caps), 'github-read');
  assert.equal(routeSource({ ...req, requested: false }, caps), 'ask');
  assert.equal(routeSource({ ...req, target:'user:sample' }, caps), 'ask');
  assert.equal(routeSource({ ...req, visibility:'private', privateRepoApproved:'sample/other' }, caps), 'ask');
  assert.equal(routeSource({ ...req, visibility:'private', privateRepoApproved:'sample/repo' }, caps), 'github-read');
  assert.equal(routeSource(req, {}), 'manual');
  for (const target of ['file:///private', 'https://127.0.0.1/', 'https://me@site.example/', 'https://www.linkedin.com/in/example']) {
    assert.equal(routeSource({ ...req, kind:'page', target }, caps), 'manual');
  }
  assert.equal(routeSource({ ...req, kind:'page', target:'https://demo.example/' }, caps), 'page-read');
});

test('shortlists confirmed contributions by destination, not title or popularity', () => {
  const a = {id:'a', key:'one', title:'Demo', tags:['api'], contribution:'Uji API', evidence:'personal', caseStudy:true};
  const b = {...a, id:'b', key:'two', tags:['layout']};
  const c = {...a, id:'c', key:'three', evidence:'unclear'};
  assert.deepEqual(shortlist([a, {...a, id:'copy'}, b, c], ['API']), {cv:['a'],portfolio:['a','b'],review:['c']});
  assert.deepEqual(shortlist([a,{...a,id:'copy',contribution:'Different claim'}], ['api']), {cv:[],portfolio:[],review:['a']});
});

test('approve only confirmed CV wording with separate private disclosure', () => {
  const wording = {title:'Sistem pelaporan', contribution:'Menguji API', technologies:['Go']};
  const d = {id:'p1', destinations:['cv'], confirmed:true, privateSource:true, disclosureApproved:false, wording};
  assert.equal(approveProject(d), null);
  const {privateSource,...unclassified}=d;
  assert.equal(approveProject(unclassified), null);
  assert.equal(approveProject({...d, privateSource:false, wording:{...wording,title:'example-team/reporting'}}), null);
  assert.equal(approveProject({...d, privateSource:false, wording:{...wording,contribution:'Merged PR #39.'}}), null);
  const ok = {...d, disclosureApproved:true};
  assert.equal(approveProject({...ok, destinations:['portfolio']}), null);
  assert.equal(approveProject({...ok, id:'https://example.org'}), null);
  assert.equal(approveProject({...ok, wording:{...wording, technologies:[{private:'data'}]}}), null);
  assert.deepEqual(approveProject({...ok, source:'secret', wording:{...wording, url:'https://demo.example'}}), {id:'p1', ...wording});
});

test('reject source markers and links, allow technology names and ordinary email', () => {
  for (const s of ['https://demo.example/p', 'www.demo.example', 'github.com/demo/p', 'demo.example/work', 'source-only-42', 'ｇｉｔｈｕｂ．ｃｏｍ/demo/p', '[work](demo.example)', 'mailto:test@example.org']) {
    assert.ok(checkText([s], ['source-only-42']).length, s);
  }
  assert.deepEqual(checkText(['Node.js, Next.js, CI/CD', 'Menguji API', 'test@example.org'], []), []);
});
