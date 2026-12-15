'use strict';
// Simula a API do GitHub em memória e abre o app num navegador simulado.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
function servidor(arquivos, agenda) {
  const files = {}; // chave repo/path@branch -> {content(base64), sha}
  for (const [k, v] of Object.entries(arquivos)) files[k] = { content: Buffer.from(JSON.stringify(v)).toString('base64'), sha: crypto.randomUUID() };
  const log = [];
  async function fetchMock(url, opt = {}) {
    const u = new URL(url);
    if (u.hostname === 'script.google.com') { log.push('AGENDA ' + u.searchParams.get('k')); return agenda ? resp(200, agenda(u.searchParams.get('k'))) : resp(404, {}); }
    const m = u.pathname.match(/^\/repos\/([^/]+)\/([^/]+)\/contents\/(.+)$/);
    const auth = (opt.headers || {}).Authorization;
    if (!m) return resp(404, {});
    const [, owner, repo, p] = m; const branch = u.searchParams.get('ref') || 'main';
    if (repo === 'rotina-dados' && auth !== 'Bearer github_pat_TESTE_valido_1234567890') return resp(auth ? 401 : 404, {});
    if (opt.method === 'PUT') {
      if (!auth) return resp(401, {});
      const b = JSON.parse(opt.body); const key = `${repo}/${p}@${b.branch || 'main'}`; const cur = files[key];
      if (cur && cur.sha !== b.sha) return resp(409, {}); if (!cur && b.sha) return resp(422, {});
      files[key] = { content: b.content, sha: crypto.randomUUID() }; log.push('PUT ' + key);
      return resp(200, { content: { sha: files[key].sha } });
    }
    const f = files[`${repo}/${p}@${branch}`]; if (!f) return resp(404, {});
    const et = '"' + f.sha + '"'; if ((opt.headers || {})['If-None-Match'] === et) return resp(304, null, { ETag: et });
    return resp(200, { content: f.content, sha: f.sha }, { ETag: et });
  }
  function resp(status, body, headers = {}) { return { status, ok: status >= 200 && status < 300, json: async () => body, headers: { get: (h) => headers[h] || null } }; }
  const ler = (k) => JSON.parse(Buffer.from(files[k].content, 'base64').toString());
  const escrever = (k, v) => { files[k] = { content: Buffer.from(JSON.stringify(v)).toString('base64'), sha: crypto.randomUUID() }; };
  return { fetchMock, ler, escrever, log };
}
function abrir(srv, token) {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const dom = new JSDOM(html, { url: 'https://taynavieira.github.io/rotina/', runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(w) {
    w.fetch = srv.fetchMock; w.TextEncoder = require('util').TextEncoder; w.TextDecoder = require('util').TextDecoder; w.CSS = { escape: (s) => s }; w.IntersectionObserver = class { observe() {} }; w.HTMLElement.prototype.scrollIntoView = () => {}; w.scrollTo = () => {};
    if (token) w.localStorage.setItem('rotina_token', token);
    w.erros = []; w.addEventListener('error', (e) => w.erros.push(e.message));
  } });
  return dom.window;
}
module.exports = { servidor, abrir };
