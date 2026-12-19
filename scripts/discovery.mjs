import { isIP } from 'node:net';

const account = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i;
const repo = /^(?!\.{1,2}$)[a-z\d_.-]{1,100}$/i;
const idPattern = /^[a-z\d][a-z\d_-]{0,63}$/i;
const normalized = value => value.normalize('NFKC').replace(/\p{Cf}/gu, '');
const technology = new Set(['node.js','next.js','vue.js','react.js','three.js','express.js','nuxt.js','d3.js','svelte.js','asp.net','socket.io','p5.js','chart.js']);

export function routeSource(request, capabilities = {}) {
  if (request?.requested !== true) return 'ask';
  const { kind, target, visibility, privateRepoApproved } = request;
  if (kind === 'github') {
    if (typeof target !== 'string') return 'ask';
    const [owner, name, extra] = target.split('/');
    if (!account.test(owner) || extra !== undefined || (name !== undefined && !repo.test(name))) return 'ask';
    if (visibility !== 'public' && !(visibility === 'private' && name && privateRepoApproved === target)) return 'ask';
    return capabilities.githubRead === true ? 'github-read' : 'manual';
  }
  if (kind !== 'page' || capabilities.safePageRead !== true) return 'manual';
  try {
    const url = new URL(target);
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !host.includes('.') || isIP(host) || /(?:^|\.)(?:localhost|local|internal|onion|linkedin\.com)$/.test(host)) return 'manual';
    return 'page-read'; // The host must still enforce public DNS/IP and redirect scope at fetch time.
  } catch {
    return 'manual';
  }
}

export function shortlist(entries, targetTags = []) {
  const groups = new Map();
  const tags = values => [...new Set(values.map(value => normalized(value).trim().toLowerCase()).filter(Boolean))];
  const target = new Set(tags(targetTags));
  for (const entry of entries) {
    const existing = groups.get(entry.key);
    if (!existing) groups.set(entry.key, { ...entry, tags: tags(entry.tags), conflicted: false });
    else {
      existing.tags = tags([...existing.tags, ...entry.tags]);
      existing.conflicted ||= existing.contribution.trim() !== entry.contribution.trim() || entry.evidence !== 'personal' || Boolean(existing.outcome && entry.outcome && existing.outcome !== entry.outcome);
    }
  }
  const rows = [...groups.values()];
  const clear = row => row.evidence === 'personal' && !row.conflicted && Boolean(row.contribution.trim());
  const score = row => row.tags.filter(tag => target.has(tag)).length;
  return {
    cv: rows.filter(row => clear(row) && (!target.size || score(row))).sort((a,b) => score(b) - score(a) || Number(Boolean(b.outcome)) - Number(Boolean(a.outcome))).slice(0,3).map(row => row.id),
    portfolio: rows.filter(row => clear(row) && row.caseStudy).map(row => row.id),
    review: rows.filter(row => !clear(row)).map(row => row.id),
  };
}

export function checkText(fields, forbidden = []) {
  const issues = new Set();
  const markers = forbidden.map(value => normalized(value).trim().toLowerCase()).filter(Boolean);
  for (const field of fields) {
    const text = normalized(field).toLowerCase();
    if (/(?:\b(?:https?|ftp|file|ssh):\s*\/\/|\b(?:mailto|tel|javascript):|\bwww\.|\]\s*\(|<\s*a\b)/iu.test(text)) issues.add('LINK');
    if (/(?:\b(?:pr|pull request|commit)\s*#?\s*(?:\d{1,9}|[a-f\d]{7,40})\b|\bgithub\s*:\s*@?\S+|(?:^|\s)@[a-z\d][a-z\d-]{1,38}\b)/iu.test(text)) issues.add('SOURCE_MARKER');
    const withoutEmail = text.replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, ' ');
    for (const match of withoutEmail.matchAll(/(?<![\w.-])(?:[a-z\d](?:[a-z\d-]{0,62})\.)+[a-z]{2,24}(?=$|[\s.,/?:#!()\[\]"'<>;])/gi)) {
      if (!technology.has(match[0]) || /[/#?]/.test(withoutEmail[match.index + match[0].length] ?? '')) issues.add('LINK');
    }
    if (markers.some(marker => {
      let at = text.indexOf(marker);
      while (at !== -1) {
        if (!/[\p{L}\p{N}_]/u.test(text[at - 1] ?? '') && !/[\p{L}\p{N}_]/u.test(text[at + marker.length] ?? '')) return true;
        at = text.indexOf(marker, at + 1);
      }
      return false;
    })) issues.add('SOURCE_MARKER');
  }
  return [...issues];
}

export function approveProject(decision) {
  if (!decision || decision.confirmed !== true || typeof decision.privateSource !== 'boolean' || !Array.isArray(decision.destinations) || !decision.destinations.includes('cv') || (decision.privateSource && decision.disclosureApproved !== true)) return null;
  const { id, wording } = decision;
  if (typeof id !== 'string' || !idPattern.test(id) || !wording) return null;
  const { title, period, contribution, technologies, outcome } = wording;
  const nonempty = value => typeof value === 'string' && Boolean(value.trim());
  if (!nonempty(title) || !nonempty(contribution) || !Array.isArray(technologies) || !technologies.every(nonempty) || [period, outcome].some(value => value !== undefined && !nonempty(value))) return null;
  const values = [title, contribution, ...technologies, ...[period, outcome].filter(value => value !== undefined)];
  if (/^[\w.-]+\/[\w.-]+$/u.test(title.trim()) || checkText(values, decision.forbidden).length || values.some(value => /\S@\S/u.test(value))) return null;
  return { id, title, contribution, technologies: [...technologies], ...(period === undefined ? {} : { period }), ...(outcome === undefined ? {} : { outcome }) };
}
