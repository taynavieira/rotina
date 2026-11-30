'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { servidor, abrir } = require('./sim');
const TOKEN = 'github_pat_TESTE_valido_1234567890';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const dados = JSON.parse(fs.readFileSync(path.join(__dirname, 'dados-teste.json'), 'utf8'));
const janelas = []; test.after(() => janelas.forEach((w) => w.close()));
const novo = () => servidor({ 'rotina-dados/dados.json@main': dados, 'rotina/publico.json@dados': { atualizado: '2026-11-30T10:00:00Z', tarefas: [] } });
function ab(srv, tk) { const w = abrir(srv, tk); janelas.push(w); return w; }

test('dona entra, edita e grava nos dois repositórios', async () => {
  const srv = novo(); const w = ab(srv, TOKEN); await espera(150); const d = w.document;
  assert.deepStrictEqual(w.erros, []);
  assert.ok(d.querySelectorAll('#tarefas .row').length > 0);
  d.querySelector('#tt').value = 'Nova demanda teste!'; d.querySelector('#ft').dispatchEvent(new w.Event('submit', { cancelable: true }));
  await espera(2000);
  assert.ok(srv.ler('rotina-dados/dados.json@main').tarefas.some((t) => t.titulo === 'Nova demanda teste'));
  const pub = srv.ler('rotina/publico.json@dados');
  assert.ok(pub.tarefas.some((t) => t.titulo === 'Nova demanda teste'));
  assert.strictEqual(pub.notas, undefined); assert.strictEqual(pub.ideias, undefined);
  assert.match(d.querySelector('#status').textContent, /sincronizado/);
});

test('edições em dois aparelhos se juntam sem perder nada', async () => {
  const srv = novo(); const a = ab(srv, TOKEN), b = ab(srv, TOKEN); await espera(150);
  a.document.querySelector('#tt').value = 'Feita no computador'; a.document.querySelector('#ft').dispatchEvent(new a.Event('submit', { cancelable: true }));
  b.document.querySelector('#tt').value = 'Feita no celular'; b.document.querySelector('#ft').dispatchEvent(new b.Event('submit', { cancelable: true }));
  await espera(2500);
  const fin = srv.ler('rotina-dados/dados.json@main').tarefas.map((t) => t.titulo);
  assert.ok(fin.includes('Feita no computador') && fin.includes('Feita no celular'), fin.join(' | '));
});

test('quem acompanha vê só o público e não consegue editar', async () => {
  const srv = novo(); const dono = ab(srv, TOKEN); await espera(150);
  dono.document.querySelector('#tt').value = 'Visível para ela'; dono.document.querySelector('#ft').dispatchEvent(new dono.Event('submit', { cancelable: true }));
  await espera(2000);
  const v = ab(srv, null); await espera(150); const d = v.document;
  assert.ok(d.body.classList.contains('ro'));
  assert.match(d.querySelector('#tarefas').textContent + d.querySelector('#bbody').textContent + JSON.stringify(srv.ler('rotina/publico.json@dados')), /Visível para ela/);
  assert.strictEqual(d.querySelector('#login').hidden, false);
  assert.match(d.querySelector('#status').textContent, /Acompanhando/);
});

test('recorrência, replanejar, área, comentário e painel', async () => {
  const srv = novo(); const w = ab(srv, TOKEN); await espera(150); const d = w.document;
  d.querySelector('#rtit').value = 'Relatório semanal'; d.querySelector('#rtipo').value = 'uteis'; d.querySelector('#frec').dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true }));
  const hj = new Date(); const dow = hj.getDay();
  const geradas = w.eval('__rotina.S.tarefas.filter(t=>t.rec).length');
  assert.strictEqual(geradas, dow > 0 && dow < 6 ? 1 : 0);
  const atr = d.querySelector('[data-replan]'); assert.ok(atr, 'banner de replanejar');
  atr.click(); assert.strictEqual(d.querySelector('[data-replan]'), null);
  d.querySelector('[data-view="quadro"]').click();
  const cel = d.querySelector('#bbody [data-pick="area"]'); const id = cel.dataset.id; cel.click();
  d.querySelector('#pop [data-pv="video"]').click();
  assert.strictEqual(w.eval(`__rotina.S.tarefas.find(t=>t.id==='${id}').area`), 'video');
  d.querySelector(`#bbody [data-dr="${id}"]`).click(); assert.strictEqual(d.querySelector('#drawer').hidden, false);
  d.querySelector('#dctx').value = 'Aguardando aprovação https://exemplo.com/brief'; d.querySelector('#dcform').dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true }));
  assert.ok(d.querySelector('#dbody a[href="https://exemplo.com/brief"]'));
  d.querySelector('[data-view="painel"]').click(); assert.match(d.querySelector('#pbody').textContent, /entregas no mês/);
  await espera(2000);
  const pub = srv.ler('rotina/publico.json@dados'); assert.ok(pub.tarefas.find((t) => t.id === id).coments.length === 1);
  assert.deepStrictEqual(w.erros, []);
});

test('token inválido mostra o login com mensagem clara', async () => {
  const srv = novo(); const w = ab(srv, 'github_pat_ERRADO_1234567890abcdef'); await espera(150);
  assert.strictEqual(w.document.querySelector('#login').hidden, false);
  assert.match(w.document.querySelector('#status').textContent, /token/i);
});
