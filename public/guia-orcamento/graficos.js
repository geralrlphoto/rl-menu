/* Gráficos interativos. Todos leem os dados que os noivos já preencheram; nenhum guarda nada por si. */
let secSel = '', mesSel = '', simN = null;
const pct = v => `${Math.round(v * 100)}%`;

/* ── Início: roda por secção; tocar numa mostra o que já está pago nela ── */
function fatias() {
  const l = SECCOES.map(s => ({ id:s.id, n:s.nome, x:totais(rubricas(s.id)) })).filter(s => s.x.prev > 0).sort((a,b) => b.x.prev - a.x.prev);
  if (l.length <= 7) return l;
  const r = l.slice(6), som = k => r.reduce((t,s) => t + s.x[k], 0);
  return [...l.slice(0,6), { id:'outras', n:'Outras secções', x:{ prev:som('prev'), pago:som('pago'), contratado:som('contratado') } }];
}
const estado = x => { const porPagar = Math.max(0, x.contratado - x.pago); return { ...x, porPagar, porContratar:Math.max(0, x.prev - x.pago - porPagar) } };
function rodaVista(t) {
  const l = fatias(); if (!l.length) return `<div class="solta">${barra(t)}</div>`;
  if (!l.some(s => s.id === secSel)) secSel = '';
  const R0 = 80, C = 2 * Math.PI * R0, base = Math.max(orc(), t.prev), folga = l.length > 1 || base > t.prev ? 2.5 : 0; let a = 0;
  const arcos = l.map(s => { const q = s.x.prev / base * C, o = `<circle data-a="fatia" data-id="${s.id}" cx="100" cy="100" r="${R0}" stroke-dasharray="${Math.max(1, q - folga).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-a).toFixed(2)}"/>`; a += q; return o }).join('');
  return `<div class="solta roda-c"><div class="roda"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="fundo-r" cx="100" cy="100" r="${R0}"/>${arcos}</svg><p id="roda-n" aria-live="polite"></p></div>
    <div class="roda-l">${l.map(s => `<button data-a="fatia" data-id="${s.id}"><span>${s.n}</span><b>${eur(s.x.prev)}</b></button>`).join('')}</div><div class="roda-b" id="roda-b"></div></div>`;
}
function pintarRoda(ver) {
  const c = $('.roda-c'); if (!c) return;
  const k = ver ?? secSel, t = geral(), s = fatias().find(x => x.id === k), x = s ? estado(s.x) : t;
  c.classList.toggle('foco', !!s);
  c.querySelectorAll('[data-a=fatia]').forEach(e => { e.classList.toggle('on', e.dataset.id === k); if (e.tagName === 'BUTTON') e.setAttribute('aria-pressed', e.dataset.id === secSel) });
  $('#roda-n').innerHTML = s ? `<b>${pct(s.x.prev / t.prev)}</b><span>${s.n}</span>` : `<b>${eur(t.prev)}</b><span>${orc() ? `de ${eur(orc())}` : 'previstos'}</span>`;
  $('#roda-b').innerHTML = `<h3>${s ? s.n : 'Todas as secções'}</h3>` + barra(x, s ? s.x.prev : 0) + (s && s.id !== 'outras' ? `<a class="lk" href="#orcamento/${s.id}">Abrir esta secção</a>` : '');
}
A.fatia = d => { secSel = secSel === d.id ? '' : d.id; pintarRoda() };
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || !$('.roda-c')) return; const f = e.target.closest?.('[data-a=fatia]'); if (f) pintarNumero(f.dataset.id); else if (!e.target.closest?.('.roda')) pintarNumero(null) });
/* passar o rato só muda a roda; a barra por baixo muda ao tocar, para nada saltar */
function pintarNumero(id) {
  const c = $('.roda-c'), k = id ?? secSel, s = fatias().find(x => x.id === k), t = geral(); c.classList.toggle('foco', !!s);
  c.querySelectorAll('[data-a=fatia]').forEach(e => e.classList.toggle('on', e.dataset.id === k));
  $('#roda-n').innerHTML = s ? `<b>${pct(s.x.prev / t.prev)}</b><span>${s.n}</span>` : `<b>${eur(t.prev)}</b><span>${orc() ? `de ${eur(orc())}` : 'previstos'}</span>`;
}

/* ── Orçamento: o que destinaram contra o intervalo sugerido ── */
function comparaVista() {
  if (!orc()) return '';
  const vistos = new Set(), l = [];
  SECCOES.forEach(s => { if (vistos.has(s.id) || !s.pct) return; vistos.add(s.id); if (s.par) vistos.add(s.par);
    const v = totais(rubricas(s.id)).prev + (s.par ? totais(rubricas(s.par)).prev : 0), sg = sugerido(s);
    l.push({ id:s.id, n:s.nome + (s.par ? ` e ${sec(s.par).nome.replace(/^./, c => c.toLowerCase())}` : ''), v, sg }) });
  const max = Math.max(...l.map(x => Math.max(x.v, x.sg[1]))) * 1.02, w = v => (v / max * 100).toFixed(2) + '%';
  return `<section class="compara"><div class="cab"><h2>O vosso orçamento e o sugerido</h2></div><div class="solta"><p class="chave"><span class="k1">O que destinaram</span><span class="k2">Intervalo sugerido</span></p><ul>${l.map(x => {
    const r = Math.round, dif = x.v > x.sg[1] ? `${eur(r(x.v - x.sg[1]))} acima` : !x.v ? 'Por preencher' : x.v < x.sg[0] ? `${eur(r(x.sg[0] - x.v))} abaixo` : 'Dentro do sugerido';
    return `<li><a href="#orcamento/${x.id}"><span class="cn">${x.n}</span><span class="cb" aria-hidden="true"><i class="faixa-s" style="left:${w(x.sg[0])};width:${w(x.sg[1]-x.sg[0])}"></i><i class="val" style="width:${w(x.v)}"></i></span><span class="cv"><b>${eur(x.v)}</b><small class="${x.v > x.sg[1] ? 'mal' : ''}">${dif}</small></span><span class="so">Sugerido: ${eur(r(x.sg[0]))} a ${eur(r(x.sg[1]))}</span></a></li>` }).join('')}</ul></div></section>`;
}

/* ── Pagamentos: quanto sai em cada mês; tocar filtra a lista ── */
function mesesVista(g) {
  const ks = Object.keys(g).filter(k => k !== 'sem'); if (ks.length < 2) { mesSel = ''; return '' }
  const l = []; for (let k = ks[0]; k <= ks.at(-1) && l.length < 37; k = somaMeses(k + '-01', 1).slice(0,7)) { const p = g[k] || [], s = ok => p.filter(x => !!x.ok === ok).reduce((t,x) => t + (x.v||0), 0); l.push({ k, pago:s(true), falta:s(false) }) }
  if (mesSel && !g[mesSel]) mesSel = '';
  const max = Math.max(1, ...l.map(x => x.pago + x.falta)), topo = l.reduce((a,x) => x.pago + x.falta > a.pago + a.falta ? x : a), m = k => MESES[+k.slice(5)-1], frase = x => `${m(x.k).replace(/^./, c => c.toUpperCase())} ${x.k.slice(0,4)}: ${x.falta ? `${eur(x.falta)} por pagar` : ''}${x.falta && x.pago ? ', ' : ''}${x.pago ? `${eur(x.pago)} pagos` : ''}${x.falta || x.pago ? '' : 'sem pagamentos'}`;
  const sel = l.find(x => x.k === mesSel), repouso = sel ? frase(sel) : `Mês mais pesado: ${m(topo.k)} ${topo.k.slice(0,4)}, ${eur(topo.pago + topo.falta)}`;
  return `<section class="meses-g"><div class="solta"><div class="mg-c"><p id="mg-l" data-b="${esc(repouso)}" aria-live="polite">${repouso}</p>${mesSel ? '<button class="lk" data-a="mes-g" data-id="">Ver todos</button>' : ''}</div>
    <div class="mg ${mesSel ? 'foco' : ''}">${l.map((x,i) => `<button data-a="mes-g" data-id="${x.k}" data-l="${frase(x)}" aria-label="${frase(x)}" aria-pressed="${x.k === mesSel}" ${x.pago + x.falta ? '' : 'disabled'}><span class="mg-b"><i class="f" style="height:${(x.falta/max*100).toFixed(1)}%"></i><i class="p" style="height:${(x.pago/max*100).toFixed(1)}%"></i></span><small><span>${m(x.k).slice(0,1).toUpperCase()}</span><span>${m(x.k).slice(0,3)}</span></small><em>${!i || x.k.endsWith('-01') ? x.k.slice(0,4) : ''}</em></button>`).join('')}</div>
    <p class="chave"><span class="k1">Já pago</span><span class="k3">Por pagar</span></p></div></section>`;
}
A['mes-g'] = d => { mesSel = mesSel === d.id ? '' : d.id; desenhar(); document.querySelector(`.mg [data-id="${d.id}"]`)?.focus({ preventScroll:true }) };
const lerMes = e => { const l = $('#mg-l'); if (l) l.textContent = e.target.closest?.('.mg button')?.dataset.l || l.dataset.b };
document.addEventListener('pointerover', lerMes); document.addEventListener('focusin', lerMes);

/* ── Convidados: respostas numa barra que também filtra ── */
function respostasVista(c) {
  const t = c.total + c.nao; if (!t) return '';
  return `<div class="resps ${filtro ? 'foco' : ''}">${[['sim','Confirmados'],['env','Sem resposta'],['por','Por convidar'],['nao','Não vêm']].filter(([k]) => c[k]).map(([k,n]) => `<button class="e-${k}" style="flex-grow:${c[k]}" data-a="filtro" data-id="${filtro === k ? '' : k}" aria-pressed="${filtro === k}" aria-label="${n}: ${c[k]}, ${pct(c[k]/t)}" title="${n}: ${c[k]}, ${pct(c[k]/t)}">${c[k]/t > .12 ? pct(c[k]/t) : ''}</button>`).join('')}</div>`;
}

/* ── Convidados: simular mais ou menos pessoas sem mexer no orçamento ── */
function simulador() {
  const p = pessoas(), cada = porPessoa(), o = orc(); if (!p || !cada) return null;
  const a = Math.max(0, Math.floor(p * .5 / 10) * 10), b = Math.ceil(p * 1.5 / 10) * 10, tot = n => geralPrev + cada * (n - p), geralPrev = geral().prev;
  const passo = [500,1000,2000,2500,5000,10000,20000,50000].find(x => (Math.max(tot(b), o) - tot(a)) / x <= 4) || 100000;
  const y0 = Math.max(0, Math.floor(Math.min(tot(a), o || Infinity) / passo) * passo), y1 = Math.ceil(Math.max(tot(b), o) * 1.02 / passo) * passo;
  return { p, cada, o, a, b, tot, passo, y0, y1, X:n => (n-a)/(b-a)*100, Y:v => 100 - (v-y0)/(y1-y0)*100, n:Math.min(b, Math.max(a, simN ?? p)) };
}
function simVista() {
  const s = simulador(); if (!s) return '';
  const ts = []; for (let v = s.y0; v <= s.y1; v += s.passo) ts.push(v);
  return `<section class="simul"><div class="cab"><h2>E se forem mais ou menos?</h2></div><div class="solta"><div class="sim-t"><p id="sim-l" aria-live="polite"></p><button class="bt cheio" data-a="sim-usar" id="sim-u"></button></div>
    <div class="sim-g"><div class="sim-e" aria-hidden="true">${ts.map(v => `<span style="top:${s.Y(v)}%">${eur(v)}</span>`).join('')}</div><div class="sim-p" id="sim-p">${ts.map(v => `<i class="gr" style="top:${s.Y(v)}%"></i>`).join('')}${s.o ? `<i class="lim" style="top:${s.Y(s.o)}%"><span>Orçamento</span></i>` : ''}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${s.Y(s.tot(s.a))}L100 ${s.Y(s.tot(s.b))}" vector-effect="non-scaling-stroke"/></svg><i class="agora" style="left:${s.X(s.p)}%;top:${s.Y(s.tot(s.p))}%"></i><i class="fio" id="sim-f"></i><i class="pt" id="sim-d"></i></div></div>
    <input type="range" id="sim-r" min="${s.a}" max="${s.b}" value="${s.n}" aria-label="Número de convidados a simular"><p class="sim-x" aria-hidden="true"><span>${s.a} pessoas</span><span>${s.b} pessoas</span></p></div></section>`;
}
function pintarSim() {
  const s = simulador(); if (!s || !$('#sim-l')) return;
  const v = s.tot(s.n), f = s.o - v, d = v - s.tot(s.p);
  $('#sim-l').innerHTML = `<b>${s.n} pessoas, ${eur(Math.round(v))}</b><span>${s.o ? (f < -.5 ? `<span class="mal">${eur(Math.round(-f))} acima do orçamento</span>` : `Sobram ${eur(Math.round(f))}`) : ''}${s.n !== s.p ? `${s.o ? ', ' : ''}${eur(Math.round(Math.abs(d)))} a ${d > 0 ? 'mais' : 'menos'} do que com ${s.p}` : ''}</span>`;
  const u = $('#sim-u'); u.textContent = `Usar ${s.n}`; u.style.visibility = s.n === s.p ? 'hidden' : '';
  for (const e of [$('#sim-d'), $('#sim-f')]) { e.style.left = s.X(s.n) + '%'; e.style.top = s.Y(v) + '%' }
  $('#sim-r').value = s.n; $('#sim-r').style.setProperty('--q', s.X(s.n) + '%'); $('#sim-r').setAttribute('aria-valuetext', `${s.n} pessoas, ${eur(Math.round(v))}`);
}
A['sim-usar'] = () => { const antes = S.casal.pessoas; S.casal.pessoas = simulador().n; simN = null; mexeu(); avisar(`Orçamento feito para ${S.casal.pessoas} pessoas`, () => { S.casal.pessoas = antes; mexeu() }) };
document.addEventListener('input', e => { if (e.target.id === 'sim-r') { simN = +e.target.value; pintarSim() } });
let simArr = false;
const simEm = e => { const p = $('#sim-p'), s = simulador(); if (!p || !s) return; const r = p.getBoundingClientRect(); simN = Math.round(s.a + Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (s.b - s.a)); pintarSim() };
document.addEventListener('pointerdown', e => { if (e.target.closest?.('#sim-p')) { simArr = true; simEm(e) } });
document.addEventListener('pointermove', e => { if (simArr) simEm(e) });
for (const n of ['pointerup','pointercancel']) document.addEventListener(n, () => simArr = false);

function ligarGraficos(nova) { if (nova) { secSel = ''; simN = null } pintarRoda(); pintarSim(); $('#vista').classList.toggle('entra', nova) }
