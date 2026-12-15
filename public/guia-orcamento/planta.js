/* Planta da sala: mesas e zonas que os noivos arrastam. Medidas num desenho de 1200 de largura. */
const LARG = 1200;
const ZONAS = { pista:['Pista de dança',280,200], dj:['DJ',130,60], bar:['Bar',190,60], bolo:['Bolo',84,84], buffet:['Buffet',230,60], fotos:['Photobooth',150,84], entrada:['Entrada',170,40] };
const nomesMesas = () => ['Noivos','Pais', ...Array.from({length:S.mesas}, (_, i) => String(i+1)), 'Staff'];
/* quem trabalha no dia come, mas não é convidado: conta à parte */
const staff = () => S.staff || [];
const totalStaff = () => staff().reduce((t,x) => t + x.q, 0);
const nomeMesa = n => n === 'Staff' ? 'Mesa do staff' : /\d/.test(n) ? 'Mesa ' + n : 'Mesa dos ' + n.toLowerCase();
/* a folha para a quinta pode contar só os confirmados */
let soSim = false, folhaSo = false;
const conta = g => soSim ? g.e === 'sim' : g.e !== 'nao';
const sentados = n => S.g.filter(g => conta(g) && g.m === n);
const ocupados = n => n === 'Staff' ? totalStaff() : sentados(n).reduce((a,g) => a+(g.a||0)+(g.c||0), 0) + (n === 'Noivos' ? 2 : 0);
let escolhida = null;
/* A mesa dos noivos só tem lugares de um lado (costas para a parede, frente livre para a sala) */
const compr = n => n === 'Noivos' ? Math.min(760, Math.max(130, capDe(n)*44)) : Math.max(150, Math.ceil(capDe(n)/2)*44);
const ladoNoivos = p => p.v ? (p.x < LARG/2 ? 1 : -1) : (p.y < (S.sala.h || 840)/2 ? -1 : 1);
const medMesa = p => { if (p.f !== 'c') return [150,150]; const w = compr(Object.keys(S.sala.pos).find(n => S.sala.pos[n] === p)); return p.v ? [120, w] : [w, 120] };

function sala() {
  const nomes = nomesMesas();
  if (!S.sala) {
    const filas = Math.max(4, Math.ceil((nomes.length + 5) / 6));
    S.sala = { pos:{ Noivos:{ x:600, y:90, f:'c' } }, el:[{ id:'z1', t:'pista', x:600, y:500 }, { id:'z2', t:'entrada', x:600, y:165*filas+155 }] };
  }
  const { pos, el } = S.sala;
  Object.keys(pos).forEach(n => { if (!nomes.includes(n)) delete pos[n] });
  Object.values(pos).forEach(p => { if (p.f === 'c') { const [w,h] = medMesa(p); p.x = Math.min(LARG - w/2, Math.max(w/2, p.x)); p.y = Math.max(h/2, p.y) } });
  nomes.forEach(n => { if (!pos[n]) pos[n] = lugarLivre(n === 'Pais') });
  S.sala.h = Math.max(840, ...Object.values(pos).map(p => p.y + Math.max(95, p.f === 'c' ? medMesa(p)[1]/2 : 0)), ...el.map(e => e.y + medidas(e)[1]/2 + 10));
  return S.sala;
}
function medidas(e) { const [, w, h] = ZONAS[e.t]; return e.v ? [h, w] : [w, h] }
function lugarLivre(centro) {
  const { pos, el } = S.sala, cols = centro ? [500,700,300,900,100,1100] : [100,300,500,700,900,1100];
  for (let f = 0; f < 60; f++) for (const x of cols) {
    const y = 250 + f*165;
    if (Object.values(pos).some(p => p.f === 'c' ? Math.abs(p.x-x) < medMesa(p)[0]/2+75 && Math.abs(p.y-y) < medMesa(p)[1]/2+75 : Math.hypot(p.x-x, p.y-y) < 150)) continue;
    if (el.some(e => { const [w,h] = medidas(e); return Math.abs(e.x-x) < w/2+75 && Math.abs(e.y-y) < h/2+75 })) continue;
    return { x, y };
  }
}
/* primeiro espaço onde a zona cabe sem tapar mesas nem outras zonas */
function espacoZona(t) {
  const [, w, h] = ZONAS[t], { pos, el } = S.sala;
  const bate = (x, y, p, pw, ph) => Math.abs(p.x-x) < (w+pw)/2+8 && Math.abs(p.y-y) < (h+ph)/2+8;
  for (let y = h/2+20; y < 4000; y += 20) for (let x = w/2+20; x <= LARG-w/2-20; x += 20) {
    if (Object.values(pos).some(p => bate(x, y, p, ...medMesa(p)))) continue;
    if (!el.some(e => bate(x, y, e, ...medidas(e)))) return { x, y };
  }
}
function desenhoNaPlanta(n, p) {
  const N = capDe(n), q = ocupados(n), num = /\d/.test(n), cad = [];
  let corpo;
  if (p.f === 'c') {
    const cima = Math.ceil(N/2), w = compr(n), r = p.v ? 'rotate(90)' : '';
    if (n === 'Noivos') doCentro(N).forEach(i => cad.push([(i+.5)/N*w - w/2, 46*ladoNoivos(p)]));
    else for (let i = 0; i < N; i++) { const a = i < cima, k = a ? i : i-cima, t = a ? cima : N-cima; cad.push([(k+.5)/t*w - w/2, a ? -46 : 46]) }
    corpo = `<g transform="${r}"><rect class="tampo" x="${-w/2}" y="-30" width="${w}" height="60" rx="12"/>${cad.map(([x,y], i) => `<circle class="${i < q ? 'c' : 'v'} ${n === 'Noivos' && i < 2 ? 'nv' : ''}" cx="${x}" cy="${y}" r="9"/>`).join('')}</g>`;
  } else {
    for (let i = 0; i < N; i++) { const a = i/N*Math.PI*2 - Math.PI/2; cad.push([Math.cos(a)*64, Math.sin(a)*64]) }
    corpo = `<circle class="tampo" r="48"/>${cad.map(([x,y], i) => `<circle class="${i < q ? 'c' : 'v'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9"/>`).join('')}`;
  }
  return corpo + `<g ${p.f === 'c' && p.v && !num ? 'transform="rotate(-90)"' : ''}><text class="${num ? 'nu' : 'no'}" y="-8">${n}</text><text class="qt ${q > N ? 'cheia' : ''}" y="${p.f === 'c' ? 14 : 18}">${q}/${N}</text></g>`;
}
function desenhoZona(e) {
  const [w,h] = medidas(e);
  return (e.t === 'bolo' ? '<circle class="zona" r="42"/>' : `<rect class="zona" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="12"/>`) + `<text class="zt" ${e.v && w < 100 ? 'transform="rotate(-90)"' : ''}>${ZONAS[e.t][0]}</text>`;
}
function plantaVista() {
  const s = sala(), id = escolhida, z = s.el.find(e => e.id === id), m = s.pos[id];
  const attr = (k, p, nome) => `data-mv="${k}" class="mv ${k === id ? 'on' : ''}" transform="translate(${p.x} ${p.y})" tabindex="0" role="button" aria-pressed="${k === id}" aria-label="${esc(nome)}. Setas para mover."`;
  const quem = m ? (id === 'Staff' ? staff() : sentados(id)).map(g => esc(g.n)).join(', ') : '';
  return `<div class="zonas"><span>Juntar à sala</span>${Object.entries(ZONAS).map(([k,v]) => `<button class="bt" data-a="zona" data-id="${k}">${ic('mais')}${v[0]}</button>`).join('')}</div>
  <div class="sel">${m ? `<div><b>${nomeMesa(id)}</b><span>${ocupados(id)} de ${capDe(id)} lugares${quem ? ': ' + quem : ''}</span></div><div class="bts">${passoLug(id)}<button class="bt cheio" data-a="mesa" data-id="${id}">${id === 'Staff' ? 'Juntar staff' : 'Sentar convidados'}</button><button class="bt" data-a="forma">${m.f === 'c' ? 'Pôr redonda' : 'Pôr retangular'}</button>${m.f === 'c' ? '<button class="bt" data-a="virar">Virar</button>' : ''}</div>`
    : z ? `<div><b>${ZONAS[z.t][0]}</b><span>Arrastem para o sítio.</span></div><div class="bts"><button class="bt" data-a="virar">Virar</button><button class="bt" data-a="tirar-zona">Tirar da sala</button></div>`
    : '<div><b>Arrastem cada mesa para o sítio</b><span>Toquem numa para sentar convidados ou mudar a forma.</span></div>'}</div>
  <div class="sala"><svg id="planta" viewBox="0 0 ${LARG} ${s.h}" style="aspect-ratio:${LARG}/${s.h}" role="group" aria-label="Planta da sala">
    <defs><pattern id="pt" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="1.2"/></pattern></defs><rect class="chao" width="${LARG}" height="${s.h}" fill="url(#pt)"/>
    ${s.el.map(e => `<g ${attr(e.id, e, ZONAS[e.t][0])}>${desenhoZona(e)}</g>`).join('')}
    ${nomesMesas().map(n => `<g ${attr(n, s.pos[n], nomeMesa(n))}>${desenhoNaPlanta(n, s.pos[n])}</g>`).join('')}
  </svg></div>
  <p class="nota"><button class="bt" data-a="mais-mesa">Acrescentar mesa</button>${S.mesas > 1 ? ` <button class="bt" data-a="menos-mesa">Tirar a mesa ${S.mesas}</button>` : ''} <button class="bt" data-a="repor-sala">Repor disposição</button></p>`;
}

/* mover */
const alvo = k => S.sala.pos[k] || S.sala.el.find(e => e.id === k);
function limitar(p, x, y) {
  const lim = (v, a, b) => Math.min(b, Math.max(a, Math.round(v/10)*10)), [w,h] = p.t ? medidas(p) : medMesa(p);
  p.x = lim(x, w/2, LARG - w/2); p.y = lim(y, h/2, S.sala.h - h/2);
}
/* Zonas de parede e mesas retangulares: deitadas em cima e em baixo, ao alto nos lados. Longe das paredes ficam como estão. */
const PAREDE = ['entrada','bar','buffet','dj'];
function junto(p, x, y) {
  if (p.t ? !PAREDE.includes(p.t) : p.f !== 'c') return null;
  const m = p.t ? medidas(p) : medMesa(p), c = Math.max(...m), l = Math.min(...m), lado = Math.min(x, LARG-x), topo = Math.min(y, S.sala.h-y);
  if (lado <= c/2+15 && lado - (p.v ? l/2 : c/2) <= topo - (p.v ? c/2 : l/2)) return x < LARG/2 ? 'esq' : 'dir';
  return topo <= (p.v ? c/2+15 : l/2+45) ? (y < S.sala.h/2 ? 'cima' : 'baixo') : null;
}
function por(g, k, x, y, encosta) {
  const p = alvo(k), j = junto(p, x, y);
  if (j) {
    const v = j === 'esq' || j === 'dir' ? 1 : 0;
    if (v !== (p.v ? 1 : 0)) { p.v = v; g.innerHTML = p.t ? desenhoZona(p) : desenhoNaPlanta(k, p); if (mv) mv.dx = mv.dy = 0 }
    if (encosta && p.t === 'entrada') { if (j === 'esq') x = 0; if (j === 'dir') x = LARG; if (j === 'cima') y = 0; if (j === 'baixo') y = S.sala.h }
  }
  const antes = k === 'Noivos' && ladoNoivos(p);
  limitar(p, x, y);
  if (antes && p.f === 'c' && ladoNoivos(p) !== antes) g.innerHTML = desenhoNaPlanta(k, p);
  g.setAttribute('transform', `translate(${p.x} ${p.y})`);
}
let mv = null;
const ponto = e => { const m = $('#planta').getScreenCTM().inverse(); return new DOMPoint(e.clientX, e.clientY).matrixTransform(m) };
document.addEventListener('pointerdown', e => {
  const g = e.target.closest?.('[data-mv]'); if (!g || e.button) return;
  const k = g.dataset.mv, p = alvo(k), c = ponto(e);
  mv = { g, k, dx:p.x-c.x, dy:p.y-c.y, x0:e.clientX, y0:e.clientY, id:e.pointerId, andou:false };
  g.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove', e => {
  if (!mv || e.pointerId !== mv.id) return;
  if (!mv.andou && Math.hypot(e.clientX-mv.x0, e.clientY-mv.y0) < 6) return;
  if (!mv.andou) { mv.andou = true; mv.g.classList.add('mexe'); mv.g.parentNode.append(mv.g) }
  const c = ponto(e); por(mv.g, mv.k, c.x+mv.dx, c.y+mv.dy, true);
});
const largar = e => { if (!mv || e.pointerId !== mv.id) return; escolhida = mv.andou || escolhida !== mv.k ? mv.k : null; mv = null; guardar(); desenhar() };
document.addEventListener('pointerup', largar); document.addEventListener('pointercancel', largar);
document.addEventListener('touchmove', e => { if (mv) e.preventDefault() }, { passive:false });
document.addEventListener('keydown', e => {
  const g = e.target.closest?.('[data-mv]'); if (!g) return;
  const k = g.dataset.mv, p = alvo(k), s = { ArrowLeft:[-20,0], ArrowRight:[20,0], ArrowUp:[0,-20], ArrowDown:[0,20] }[e.key];
  if (s) { e.preventDefault(); por(g, k, p.x+s[0], p.y+s[1]); guardar() }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolhida = escolhida === k ? null : k; desenhar(); $(`[data-mv="${k}"]`)?.focus() }
});
Object.assign(A, {
  zona(d) { const id = novoId(); S.sala.el.push({ id, t:d.id, ...espacoZona(d.id) }); escolhida = id; mexeu(); avisar(`${ZONAS[d.id][0]} na sala. Arrastem para o sítio.`) },
  'tirar-zona'() { S.sala.el = S.sala.el.filter(e => e.id !== escolhida); escolhida = null; mexeu() },
  forma() { const p = alvo(escolhida); p.f = p.f === 'c' ? 'r' : 'c'; p.v = 0; mexeu() },
  virar() { const p = alvo(escolhida); p.v = p.v ? 0 : 1; limitar(p, p.x, p.y); mexeu() },
  'repor-sala'() { const a = S.sala; S.sala = null; escolhida = null; mexeu(); avisar('Disposição reposta', () => { S.sala = a; mexeu() }) },
});
A['staff-q'] = d => { const x = staff().find(y => y.id === d.id), antes = [...staff()]; if (x.q + +d.n < 1) { S.staff = antes.filter(y => y !== x); mexeu(); avisar(`${x.n} fora da mesa`, () => { S.staff = antes; mexeu() }) } else { x.q = Math.min(20, x.q + +d.n); mexeu() } };
A['staff-mais'] = d => { (S.staff ||= []).push({ id:novoId(), n:d.n, q:1 }); mexeu() };
/* só se liga no fim, para nenhuma página ser desenhada antes de tudo estar carregado */
addEventListener('hashchange', () => { fechar(); desenhar() });
desenhar();
