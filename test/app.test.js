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

test('conteúdo: calendário, ideia vira post, tarefa vinculada e privacidade', async () => {
  const srv = novo(); const w = ab(srv, TOKEN); await espera(150); const d = w.document;
  assert.deepStrictEqual(w.erros, []);
  d.querySelector('[data-view="conteudo"]').click();
  assert.strictEqual(d.querySelector('#conteudo').hidden, false);
  assert.ok(d.querySelectorAll('#cbody .cday').length >= 28);
  const n0 = new Date(); const hj = `${n0.getFullYear()}-${String(n0.getMonth()+1).padStart(2,'0')}-${String(n0.getDate()).padStart(2,'0')}`;
  d.querySelector(`#cbody [data-pnew="${hj}"]`).click();
  assert.strictEqual(d.querySelector('#pdrawer').hidden, false);
  const tit = d.querySelector('#pdbody [data-pf="titulo"]'); tit.value = 'Carrossel teste'; tit.dispatchEvent(new w.Event('input', { bubbles: true }));
  d.querySelector('#pdbody [data-prede="ig"]').click();
  d.querySelector('#pdbody [data-prede="li"]').click();
  const pid = w.eval('__rotina.postId');
  assert.strictEqual(w.eval(`JSON.stringify(__rotina.S.posts.find(p=>p.id==='${pid}').redes)`), '["ig","li"]');
  d.querySelector(`#pdbody [data-ptask="${pid}"]`).click();
  const tid = w.eval(`__rotina.S.posts.find(p=>p.id==='${pid}').tarefa`); assert.ok(tid);
  assert.match(w.eval(`__rotina.S.tarefas.find(t=>t.id==='${tid}').titulo`), /Produzir post: Carrossel teste \(Instagram, LinkedIn\)/);
  d.querySelector('[data-pdclose]').click(); assert.strictEqual(w.eval('__rotina.S.posts.length'), 1);
  assert.match(d.querySelector(`#cbody [data-cday="${hj}"]`).textContent, /Carrossel teste/);
  d.querySelector('[data-cv="lista"]').click(); assert.match(d.querySelector('#cbody').textContent, /Carrossel teste/);
  // ideia vira post
  d.querySelector('[data-view="hoje"]').click();
  assert.match(d.querySelector('#hjposts').textContent, /Carrossel teste/);
  d.querySelector('#itx').value = 'Post semanal: Reels sobre furtos (Instagram, reels)'; d.querySelector('#fi').dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true }));
  const iid = w.eval('__rotina.S.ideias[__rotina.S.ideias.length-1].id');
  d.querySelector(`[data-ipost="${iid}"]`).click();
  assert.strictEqual(w.eval('__rotina.view'), 'conteudo');
  const np = JSON.parse(w.eval(`JSON.stringify(__rotina.S.posts.find(p=>p.ideia==='${iid}'))`));
  assert.strictEqual(np.titulo, 'Reels sobre furtos'); assert.deepStrictEqual(np.redes, ['ig']); assert.strictEqual(np.formato, 'Reels');
  assert.match(d.querySelector('.ctray').textContent, /Reels sobre furtos/);
  await espera(2200);
  const priv = srv.ler('rotina-dados/dados.json@main'); assert.strictEqual(priv.posts.length, 2);
  const pub = srv.ler('rotina/publico.json@dados'); assert.strictEqual(pub.posts.length, 2);
  assert.ok(pub.posts.every((p) => !('legenda' in p) && !('notas' in p) && !('fonte' in p) && !('ideia' in p) && !('arte' in p)));
  assert.ok(!JSON.stringify(pub).includes('Post semanal'));
  assert.deepStrictEqual(w.erros, []);
  const v = ab(srv, null); await espera(150);
  const vd = v.document; vd.querySelector('[data-view="conteudo"]').click();
  assert.strictEqual(vd.querySelector('#conteudo').hidden, false);
  assert.match(vd.querySelector(`#cbody [data-cday="${hj}"]`).textContent, /Carrossel teste/);
  vd.querySelector(`#cbody [data-cday="${hj}"] .pch`).click();
  assert.strictEqual(vd.querySelector('#pdrawer').hidden, false);
  assert.strictEqual(vd.querySelector('#pdbody input'), null);
  assert.match(vd.querySelector('#pdbody').textContent, /Instagram, LinkedIn/);
  assert.deepStrictEqual(v.erros, []);
});

test('post vazio some ao fechar', async () => {
  const srv = novo(); const w = ab(srv, TOKEN); await espera(150); const d = w.document;
  d.querySelector('[data-view="conteudo"]').click(); d.querySelector('#conteudo [data-pnew=""]').click();
  assert.strictEqual(w.eval('__rotina.S.posts.length'), 1);
  d.querySelector('[data-pdclose]').click();
  assert.strictEqual(w.eval('__rotina.S.posts.length'), 0);
});

test('gestão comercial: cria por frente, aparece no quadro e para quem acompanha', async () => {
  const srv = novo(); const w = ab(srv, TOKEN); await espera(150); const d = w.document;
  d.querySelector('[data-view="comercial"]').click();
  assert.strictEqual(d.querySelector('#comercial').hidden, false);
  d.querySelector('#comt').value = 'Revisar script de qualificação'; d.querySelector('#comf').value = 'processos'; d.querySelector('#comp').value = 'alta';
  d.querySelector('#fcom').dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true }));
  const t = JSON.parse(w.eval(`JSON.stringify(__rotina.S.tarefas.find(t=>t.titulo==='Revisar script de qualificação'))`));
  assert.strictEqual(t.area, 'comercial'); assert.strictEqual(t.frente, 'processos'); assert.strictEqual(t.prio, 'alta');
  assert.match(d.querySelector('#combody').textContent, /Processos e playbook[\s\S]*Revisar script/);
  d.querySelector(`#combody [data-dr="${t.id}"]`).click();
  const fs = d.querySelector(`[data-dfrente="${t.id}"]`); fs.value = 'metas'; fs.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.strictEqual(w.eval(`__rotina.S.tarefas.find(t=>t.id==='${t.id}').frente`), 'metas');
  d.querySelector('[data-drclose]').click();
  assert.ok(w.eval('__rotina.S.areas.some(a=>a.id==="comercial")'));
  await espera(2200);
  const pub = srv.ler('rotina/publico.json@dados'); assert.ok(pub.tarefas.some((x) => x.frente === 'metas'));
  const v = ab(srv, null); await espera(150); v.document.querySelector('[data-view="comercial"]').click();
  assert.match(v.document.querySelector('#combody').textContent, /Revisar script/);
  assert.strictEqual(v.getComputedStyle(v.document.querySelector('#fcom')).display, 'none');
  assert.deepStrictEqual(w.erros, []); assert.deepStrictEqual(v.erros, []);
});

test('conteúdo: etiqueta no post, filtro e lista', async () => {
  const srv = novo(); const w = ab(srv, TOKEN); await espera(150); const d = w.document;
  d.querySelector('[data-view="conteudo"]').click(); d.querySelector('#conteudo [data-pnew=""]').click();
  const t = d.querySelector('#pdbody [data-pf="titulo"]'); t.value = 'Newsletter dezembro'; t.dispatchEvent(new w.Event('input', { bubbles: true }));
  const sel = d.querySelector('#pdbody [data-pf="area"]'); assert.match(sel.textContent, /Email Marketing[\s\S]*Planejamento[\s\S]*Estratégia/);
  sel.value = 'email'; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.strictEqual(w.eval('__rotina.S.posts[0].area'), 'email');
  d.querySelector('[data-pdclose]').click();
  assert.match(d.querySelector('.ctray').textContent, /Email Marketing/);
  d.querySelector('[data-caf="planejamento"]').click(); assert.doesNotMatch(d.querySelector('.ctray').textContent, /Newsletter/);
  d.querySelector('[data-caf="email"]').click(); assert.match(d.querySelector('.ctray').textContent, /Newsletter/);
  assert.deepStrictEqual(w.erros, []);
});
