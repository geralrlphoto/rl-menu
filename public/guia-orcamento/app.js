/* Guia de Orçamento: protótipo local. Tudo fica guardado só neste browser (localStorage). */
const CHAVE = 'rl-guia-orcamento-v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);

let S;
if (window.PORTAL) S = PORTAL.comecar();
else try { S = JSON.parse(localStorage.getItem(CHAVE)) } catch { S = null }
if (!S || S.v !== 1) S = exemplo();
/* localhost:3330/?exemplo repõe os valores de origem */
if (!window.PORTAL && new URLSearchParams(location.search).has('exemplo')) { S = exemplo(); localStorage.removeItem(CHAVE); history.replaceState(null, '', location.pathname + location.hash) }
/* Os apontamentos eram um texto único, sem data: passam a ser o primeiro da lista */
if (!Array.isArray(S.notas)) S.notas = S.notas?.trim() ? [{ id:novoId(), t:S.notas.trim(), q:'' }] : [];
/* O que se marca no Início continua à vista até mudarem de página */
const recentes = new Set();
const aVista = (l, id, n) => { let k = 0; return l.filter(x => recentes.has(id(x)) || (!x.ok && k++ < n)) };
const guardar = () => { if (window.PORTAL) return PORTAL.guardar(); try { localStorage.setItem(CHAVE, JSON.stringify(S)) } catch { avisar('Não foi possível guardar neste browser') } };

/* apontamentos tratados descem para o fim da lista, mas só ao mudar de página */
const fim = n => n.ok && !recentes.has(n.id) ? 1 : 0;

/* ── números e datas ── */
const eur = (n, dec) => {
  const r = Math.round((n || 0) * 100) / 100, casas = dec || r % 1 ? 2 : 0;
  return r.toLocaleString('pt-PT', { minimumFractionDigits:casas, maximumFractionDigits:casas, useGrouping:'always' }) + ' €';
};
const lerNum = t => {
  let s = String(t ?? '').replace(/[^\d.,]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s); return Number.isFinite(n) ? n : null;
};
const mostraNum = n => n == null ? '' : String(n).replace('.', ',');
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dt = s => { const [a,m,d] = s.split('-').map(Number); return new Date(a, m-1, d) };
const hoje = () => iso(new Date());
const quando = q => { if (!q) return 'Sem dia registado'; const d = new Date(q), k = iso(d), o = new Date(); o.setDate(o.getDate()-1);
  const dia = k === hoje() ? 'Hoje, ' : k === iso(o) ? 'Ontem, ' : '';
  return `${dia}${d.toLocaleDateString('pt-PT', { day:'numeric', month:'long', year:'numeric' })} às ${d.toLocaleTimeString('pt-PT', { hour:'2-digit', minute:'2-digit' })}` };
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const dataLonga = s => { const d = dt(s); return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}` };
const dataCurta = s => { const d = dt(s), a = d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : ''; return `${d.getDate()} ${MESES[d.getMonth()].slice(0,3)}${a}` };
const dias = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
const somaMeses = (s, n) => { const d = dt(s), dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth()+n); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth()+1, 0).getDate())); return iso(d) };
const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/* ── contas ── */
const sec = id => SECCOES.find(s => s.id === id);
const pessoas = () => S.casal.pessoas || 0;
const orc = () => S.casal.orc || 0;
/* no portal, o valor e os pagamentos à RL vêm de lá: uma linha só de leitura, no lugar da fotografia e do vídeo contratados */
const rubricaRL = () => { const x = window.PORTAL?.rl; if (!x) return [];
  const pago = x.pag.filter(p => p.ok).reduce((t,p) => t + p.v, 0);
  return [{ id:'fv.rl', rl:true, nome:x.foto && x.video ? 'Fotografia e vídeo' : x.video ? 'Vídeo do dia' : x.foto ? 'Fotografia do dia' : 'O vosso contrato', desc:'', d:{ real:x.valor, forn:'RL Photo Video', cont:'912 923 768' }, sid:'fv', pp:false, est:null, real:x.valor, prev:x.valor, pag:x.pag, pago, na:false, fora:false, falta:Math.max(0, x.valor - pago) }] };
function rubricas(sid) {
  const s = sec(sid), rl = sid === 'fv' ? rubricaRL() : [], cob = rl.length ? { 'fv.0':PORTAL.rl.foto, 'fv.1':PORTAL.rl.video } : {};
  return rl.concat([...s.r.map(([nome, desc, pp], i) => ({ id:`${sid}.${i}`, nome, desc, ppDef:!!pp })),
          ...(S.proprias[sid] || []).map(p => ({ id:p.id, nome:p.nome, desc:'Rubrica vossa', propria:true }))].filter(r => !cob[r.id])
    .map(r => {
      const d = S.r[r.id] || {}, pp = d.pp ?? r.ppDef ?? false, m = pp ? pessoas() : 1;
      const est = d.est == null ? null : d.est * m, real = d.real == null ? null : d.real * m;
      const pag = d.pag || [], pago = pag.filter(p => p.ok).reduce((t,p) => t + (p.v||0), 0);
      const prev = d.na ? 0 : real ?? est ?? 0;
      return { ...r, d, sid, pp, est, real, prev, pag, pago, na:!!d.na, fora:FORA_TOTAL.includes(r.id), falta:Math.max(0, prev - pago) };
    }));
}
const todas = () => SECCOES.flatMap(s => rubricas(s.id));
const rubrica = id => todas().find(r => r.id === id);
function totais(lista) {
  const l = lista.filter(r => !r.fora), soma = k => l.reduce((t,r) => t + (r[k]||0), 0);
  return { prev:soma('prev'), pago:soma('pago'), contratado:l.filter(r => r.real != null && !r.na).reduce((t,r) => t + r.real, 0) };
}
const geral = () => { const t = totais(todas()); t.folga = orc() ? orc() - t.prev : 0; t.porPagar = Math.max(0, t.contratado - t.pago); t.porContratar = Math.max(0, t.prev - t.pago - t.porPagar); return t };
/* lugares de cada mesa: o número próprio ou o geral */
const capDe = n => S.lug?.[n] ?? (n === 'Staff' ? 6 : S.cap);
const passoLug = n => `<div class="lug" role="group" aria-label="Lugares da mesa"><button data-a="lug" data-id="${n}" data-n="-1" aria-label="Tirar um lugar">−</button><span><b>${capDe(n)}</b> lugares</span><button data-a="lug" data-id="${n}" data-n="1" aria-label="Juntar um lugar">+</button></div>`;
const porPessoa = () => todas().filter(r => r.pp && !r.na && !r.fora).reduce((t,r) => t + (r.d.real ?? r.d.est ?? 0), 0);
const pagamentos = () => todas().filter(r => !r.na).flatMap(r => r.pag.map((p,i) => ({ ...p, i, r }))).sort((a,b) => (a.d||'9') < (b.d||'9') ? -1 : 1);
function convidados() {
  const c = { sim:0, env:0, por:0, nao:0, ad:0, cr:0, veg:0 };
  S.g.forEach(g => { const n = (g.a||0)+(g.c||0); c[g.e] += n; if (g.e !== 'nao') { c.ad += g.a||0; c.cr += g.c||0; c.veg += g.veg||0 } });
  c.total = c.ad + c.cr; return c;
}
function intervalos() {
  const d = S.casal.data, h = hoje();
  return FASES.map((f, i) => {
    const de = d ? (i === 4 ? iso(new Date(dt(d) - 7*864e5)) : somaMeses(d, f.de)) : null;
    const ate = d ? (i === 4 ? d : somaMeses(d, f.ate)) : null;
    return { ...f, i, de, ate, agora:d && h >= de && h <= ate };
  });
}
/* Intervalo de uma data (ou de hoje): o primeiro que ainda não acabou nesse dia */
const faseDaData = d => { const i = S.casal.data ? intervalos().findIndex(f => d <= f.ate) : 0; return i < 0 ? 4 : i };
const faseDe = m => m.f ?? faseDaData(m.d || hoje());
function fases() {
  const h = hoje();
  return intervalos().map(f => {
    const t = [...f.t.map(([txt, s], k) => ({ id:`${f.i}.${k}`, txt, s, ok:!!S.feitas[`${f.i}.${k}`] })),
               ...S.minhas.filter(m => faseDe(m) === f.i).map(m => ({ id:m.id, txt:m.t, d:m.d, ok:m.ok, minha:true }))];
    const feitas = t.filter(x => x.ok).length;
    return { ...f, t, feitas, atraso:f.ate && h > f.ate && feitas < t.length };
  });
}
function sugerido(s) { return s.pct && orc() ? s.pct.map(p => orc() * p / 100) : null }

/* ── peças ── */
const IC = {
  inicio:'<path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z"/>',
  orcamento:'<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8V12l5.8 5.8"/>',
  convidados:'<circle cx="9" cy="9" r="3.4"/><path d="M3 19.5c.4-3.6 2.700-5.500 6-5.500s5.600 1.900 6 5.500M15.500 5.900a3.400 3.400 0 0 1 0 6.200M17.500 14.600c2 .700 3.200 2.300 3.500 4.900"/>',
  tarefas:'<path d="m4 7 1.800 1.800L9 5.500M4 16l1.800 1.800L9 14.500M12.500 7.500H20M12.500 16.500H20"/>',
  dia:'<circle cx="12" cy="12" r="8.200"/><path d="M12 7v5.200l3.400 2"/>',
  seta:'<path d="m9 5.500 6.500 6.500L9 18.500"/>', volta:'<path d="M15 5.500 8.500 12l6.500 6.500"/>', x:'<path d="m6 6 12 12M18 6 6 18"/>', mais:'<path d="M12 5v14M5 12h14"/>',
  ajuda:'<path d="M5 4.500h10.500A3.500 3.500 0 0 1 19 8v11.500H8A3 3 0 0 1 5 16.500zM9 9h6M9 12.500h4"/>', dados:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const NAV = [['inicio','Início'],['orcamento','Orçamento'],['convidados','Convidados'],['tarefas','Tarefas'],['dia','O dia']];
const segmentos = (base, atual, ops) => `<div class="seg" role="group">${ops.map(([k,n]) => `<a href="#${base}${k ? '/'+k : ''}" ${k === atual ? 'aria-current="true"' : ''}>${n}</a>`).join('')}</div>`;
const titulo = (t, sub, acao='') => `<header class="topo"><div><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${acao}</header>`;
const check = (a, id, ok, nome) => `<button class="chk" role="checkbox" aria-checked="${!!ok}" aria-label="${esc(nome)}" data-a="${a}" data-id="${esc(id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4L18 8"/></svg></button>`;
const dica = d => d ? `<aside class="dica"><h2>${d[0]}</h2><p>${d[1]}</p></aside>` : '';

function barra(t, total) {
  const base = total || Math.max(orc(), t.prev, 1), w = v => `${v / base * 100}%`;
  return `<div class="barra" aria-hidden="true"><i class="b1" style="width:${w(t.pago)}"></i><i class="b2" style="width:${w(t.porPagar)}"></i><i class="b3" style="width:${w(t.porContratar)}"></i></div>
  <dl class="leg"><div><dt class="p1">Já pago</dt><dd>${eur(t.pago)}</dd></div><div><dt class="p2">Contratado, por pagar</dt><dd>${eur(t.porPagar)}</dd></div><div><dt class="p3">Estimado, por contratar</dt><dd>${eur(t.porContratar)}</dd></div></dl>`;
}
const selo = ok => `<span class="chk selo" role="img" aria-label="${ok ? 'Pago' : 'Por pagar'}"${ok ? ' aria-checked="true"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4L18 8"/></svg></span>`;
function linhaPag(p) {
  const atraso = !p.ok && p.d && p.d < hoje();
  return `<li class="lp ${p.ok ? 'ok' : ''}">${p.r.rl ? selo(p.ok) : check('pagar', `${p.r.id}|${p.i}`, p.ok, `Marcar como pago: ${p.r.nome}`)}
    <button class="lp-t" data-a="rubrica" data-id="${esc(p.r.id)}"><b>${esc(p.so ? p.n : p.r.d.forn || p.r.nome)}</b><span>${p.so ? '' : p.r.d.forn ? esc(p.n || p.r.nome) + ' · ' : ''}<em class="${atraso ? 'mal' : ''}">${p.d ? (p.q && !atraso ? 'até ' : '') + dataCurta(p.d) : p.r.rl && p.ok ? 'pago' : p.q || 'sem data'}${atraso ? ', em atraso' : ''}</em></span></button><strong>${eur(p.v)}</strong></li>`;
}
const linhaTarefa = t => `<li class="lt ${t.ok ? 'ok' : ''}">${check(t.minha ? 'minha' : 'tarefa', t.id, t.ok, t.txt)}<span>${esc(t.txt)}${t.d ? `<em>${dataCurta(t.d)}</em>` : ''}</span>${t.s ? `<a href="#orcamento/${t.s}">Ver valores</a>` : t.minha ? `<button class="lk" data-a="tarefa-ficha" data-id="${t.id}" aria-label="Editar ${esc(t.txt)}">Editar</button>` : ''}</li>`;

/* ── vistas ── */
const V = {
  inicio() {
    const t = geral(), c = S.casal, f = c.data ? dias(hoje(), c.data) : null, cv = convidados();
    const prox = aVista(pagamentos(), p => `${p.r.id}|${p.i}`, 3);
    const tar = aVista(fases().flatMap(x => x.t), x => x.id, 3);
    const px = prox.find(p => !p.ok), tf = fases(), nt = tf.reduce((a,x) => a + x.t.length, 0), ot = tf.reduce((a,x) => a + x.feitas, 0);
    const kpi = (h, n, v, d, mal) => `<a href="#${h}"><span>${n}</span><b class="${mal ? 'mal' : ''}">${v}</b><small>${d}</small></a>`;
    return `<section class="abre"><img src="${esc(window.PORTAL?.foto || 'img/cara.webp')}" alt=""><div><h1>${esc(c.a || 'Vocês')} e ${esc(c.b || 'nós')}</h1><p>${c.data ? dataLonga(c.data) : 'Data por marcar'}${c.local ? `, ${esc(c.local)}` : ''}</p></div>${f > 0 ? `<p class="faltam"><b>${f}</b>${f === 1 ? 'dia para o casamento' : 'dias para o casamento'}</p>` : f === 0 ? '<p class="faltam"><b>É hoje</b></p>' : ''}</section>
    ${orc() ? '' : '<p class="nota">Escrevam o vosso orçamento para começar. <button class="bt cheio" data-a="dados">Preencher os nossos dados</button></p>'}
    <section class="kpis">${orc() || !t.prev ? '' : kpi('orcamento', 'Previsto até agora', eur(t.prev), 'Falta o vosso total')}${!orc() && t.prev ? '' : kpi('orcamento', t.folga < 0 ? 'Acima do orçamento' : 'Folga', eur(Math.abs(t.folga)), `de ${eur(orc())}`, t.folga < 0)}${kpi('orcamento/pagamentos', 'Próximo pagamento', px ? eur(px.v) : 'Nenhum', px ? `${esc(px.r.d.forn || px.r.nome)}${px.d ? ', ' + dataCurta(px.d) : ''}` : 'Nada por pagar')}${kpi('convidados', 'Confirmados', cv.sim, `${cv.env} sem resposta, ${cv.por} por convidar`)}${kpi('tarefas', 'Tarefas tratadas', ot, `de ${nt}`)}</section>
    <section class="saldo"><div class="cab"><h2>Para onde vai o dinheiro</h2><a href="#orcamento">Ver secções</a></div>${rodaVista(t)}${t.folga < 0 ? '<p class="nota">Cortem primeiro nas secções de prioridade 4, depois nas de prioridade 3.</p>' : ''}</section>
    <div class="duas"><section><div class="cab"><h2>Próximos pagamentos</h2><a href="#orcamento/pagamentos">Ver todos</a></div>${prox.length ? `<ul>${prox.map(linhaPag).join('')}</ul>` : '<p class="nada">Nada por pagar. Os pagamentos aparecem aqui quando os marcarem numa rubrica.</p>'}</section>
    <section><div class="cab"><h2>O que tratar agora</h2><a href="#tarefas">Ver todas</a></div>${tar.length ? `<ul>${tar.map(linhaTarefa).join('')}</ul>` : '<p class="nada">Está tudo tratado.</p>'}</section></div>`;
  },

  orcamento(sub) {
    if (sec(sub)) return V.seccao(sub);
    const t = geral(), sg = segmentos('orcamento', sub || '', [['','Secções'],['pagamentos','Pagamentos'],['fornecedores','Fornecedores'],['propostas','Propostas']]);
    if (sub === 'propostas') return titulo('Orçamento', 'Comparem orçamentos para o mesmo serviço antes de decidir.') + sg + propostasVista();
    if (sub === 'pagamentos') {
      const ps = pagamentos(), falta = ps.filter(p => !p.ok).reduce((a,p) => a + (p.v||0), 0), g = {};
      ps.forEach(p => { const k = p.d ? p.d.slice(0,7) : 'sem'; (g[k] ||= []).push(p) });
      return titulo('Orçamento', `Faltam ${eur(falta)} em pagamentos marcados.`) + sg + (ps.length ? mesesVista(g) + Object.entries(g).filter(([k]) => !mesSel || k === mesSel).map(([k, l]) => {
        const ab = l.filter(p => !p.ok).reduce((a,p) => a + (p.v||0), 0);
        return `<section class="mes"><div class="cab"><h2>${k === 'sem' ? 'Sem data' : `${MESES[+k.slice(5)-1]} ${k.slice(0,4)}`}</h2><span>${ab ? `${eur(ab)} por pagar` : 'Tudo pago'}</span></div><ul>${l.map(linhaPag).join('')}</ul></section>`;
      }).join('') : '<p class="nada">Abram uma rubrica e marquem o sinal e as prestações. Ficam aqui por ordem de data.</p>')
      + dica(['Como se paga um casamento em Portugal','O normal é sinal na reserva, entre 20% e 30%, um segundo pagamento a meio do processo e o restante nos dias antes do casamento ou no próprio dia. Confirmem sempre se o valor inclui IVA.']);
    }
    if (sub === 'fornecedores') {
      const g = {}; todas().filter(r => r.d.forn && !r.na).forEach(r => (g[r.d.forn.trim().toLowerCase()] ||= []).push(r));
      const l = Object.values(g);
      return titulo('Orçamento', 'Todos os contactos num só sítio. No mês final vão agradecer.') + sg + (l.length ? `<ul class="forn">${l.map(rs => {
        const c = rs.map(r => r.d.cont).find(Boolean), tel = c && /^[+\d\s]{9,}$/.test(c) ? c.replace(/\s/g,'') : null, falta = rs.reduce((a,r) => a + r.falta, 0);
        return `<li><button data-a="rubrica" data-id="${esc(rs[0].id)}"><b>${esc(rs[0].d.forn)}</b><span>${rs.map(r => esc(r.nome)).join(', ')}</span></button><div>${tel ? `<a href="tel:${esc(tel)}">${esc(c)}</a>` : `<span>${c ? esc(c) : 'Sem contacto'}</span>`}</div><div class="n"><b>${falta ? eur(falta) : rs.some(r => r.rl && !PORTAL.rl.certo) ? 'Já pago' : 'Tudo pago'}</b><span>${falta ? 'em falta de ' : ''}${eur(rs.reduce((a,r) => a + r.prev, 0))}</span></div></li>`;
      }).join('')}</ul>` : '<p class="nada">Escrevam o nome do fornecedor numa rubrica e ele aparece aqui.</p>')
      + dica(['Guardem também','O contrato assinado, o comprovativo de cada pagamento e o nome da pessoa que vos vai acompanhar no próprio dia. Nem sempre é quem vos atendeu na reunião.']);
    }
    return titulo('Orçamento', orc() ? `${eur(t.prev)} destinados de ${eur(orc())}. ${t.folga >= 0 ? `Sobram ${eur(t.folga)}.` : `<b class="mal">${eur(-t.folga)} acima.</b>`}` : '', `<button class="bt" data-a="dados">Mudar total</button>`) + sg + `<div class="solta">${barra(t)}</div>` + comparaVista() +
      [1,2,3,4].map(p => `<section class="prio"><h2>${PRIORIDADES[p]}</h2><ul>${SECCOES.filter(s => s.pr === p).map(s => {
        const rs = rubricas(s.id), x = totais(rs), sg = sugerido(s), par = s.par ? totais(rubricas(s.par)).prev : 0, alto = sg && x.prev + par > sg[1] && x.prev > 0;
        return `<li><a href="#orcamento/${s.id}"><span class="nm"><b>${s.nome}</b><span class="${alto ? 'mal' : ''}">${sg ? `${alto ? 'Acima do sugerido' : 'Sugerido'}: ${eur(Math.round(sg[0]))} a ${eur(Math.round(sg[1]))}${s.par ? `, com ${sec(s.par).nome.replace(/^./, c => c.toLowerCase())}` : ''}` : s.quando}</span></span><span class="vl"><b>${x.prev ? eur(x.prev) : 'Por preencher'}</b><span>${x.pago ? `${eur(x.pago)} pagos` : ''}</span></span>${ic('seta')}</a></li>`;
      }).join('')}</ul></section>`).join('');
  },

  seccao(id) {
    const s = sec(id), rs = rubricas(id), x = totais(rs), sg = sugerido(s);
    const com = rs.filter(r => !r.na && (r.prev || r.d.forn || r.pag.length)), sem = rs.filter(r => !r.na && !com.includes(r)), nao = rs.filter(r => r.na);
    const li = r => `<li><button class="rb" data-a="rubrica" data-id="${esc(r.id)}"><span class="nm"><b>${esc(r.nome)}</b><span>${r.d.forn ? esc(r.d.forn) : esc(r.desc)}${r.pp && r.prev ? `, ${eur(r.d.real ?? r.d.est)} por pessoa` : ''}${r.fora ? '' : ''}</span></span><span class="vl"><b>${r.na ? 'Não vamos ter' : r.prev ? eur(r.prev) : 'Acrescentar valor'}</b><span>${r.na || !r.prev ? '' : r.real == null ? 'Estimativa' : r.rl && !PORTAL.rl.certo ? `${eur(r.pago)} pagos` : r.pago >= r.real ? 'Tudo pago' : r.pago ? `${eur(r.pago)} pagos` : 'Contratado'}</span></span>${ic('seta')}</button></li>`;
    return `<a class="volta" href="#orcamento">${ic('volta')}Orçamento</a>` + titulo(s.nome, s.quando) +
      `<div class="nums"><div><span>Previsto</span><b>${eur(x.prev)}</b></div><div><span>Já pago</span><b>${eur(x.pago)}</b></div>${sg ? `<div><span>Sugerido (${s.pct[0]}% a ${s.pct[1]}%${s.par ? `, com ${sec(s.par).nome.replace(/^./, c => c.toLowerCase())}` : ''})</span><b>${eur(Math.round(sg[0]))} a ${eur(Math.round(sg[1]))}</b></div>` : ''}</div>` +
      (com.length ? `<ul class="rubs">${com.map(li).join('')}</ul>` : '') +
      (sem.length ? `<h2 class="sub">Por decidir</h2><ul class="rubs fraca">${sem.map(li).join('')}</ul>` : '') +
      (nao.length ? `<h2 class="sub">Fora dos planos</h2><ul class="rubs fraca">${nao.map(li).join('')}</ul>` : '') +
      (id === 'imp' ? '' : `<form class="linha" data-f="propria" data-id="${id}"><input name="nome" required maxlength="60" aria-label="Nome da nova rubrica" placeholder="Outra rubrica vossa"><button class="bt">Acrescentar</button></form>`) + dica(s.dica);
  },

  convidados(sub) {
    if (sub === 'folha') return folhaVista();
    const c = convidados(), cab = titulo('Convidados', `${pl(c.ad, 'adulto', 'adultos')} e ${pl(c.cr, 'criança', 'crianças')} na lista${c.veg ? `, ${pl(c.veg, 'vegetariano', 'vegetarianos')}` : ''}.`, `<div class="dois"><a class="bt" href="#convidados/folha">Folha para a quinta</a><button class="bt cheio" data-a="convidado">${ic('mais')}Convidado</button></div>`) + segmentos('convidados', sub || '', [['','Lista'],['mesas','Mesas'],['planta','Planta<i> da sala</i>'],['ementa','Ementa']]);
    if (sub === 'ementa') return cab + ementaVista();
    if (sub === 'planta') return cab + plantaVista();
    if (sub === 'mesas') {
      const nomes = nomesMesas(), vem = S.g.filter(g => g.e !== 'nao'), sem = vem.filter(g => !nomes.includes(g.m));
      return cab + `<p class="nota">${S.cap} lugares por mesa. Abram uma mesa para lhe dar outro número. <button class="lk" data-a="cap" data-n="-1" aria-label="Menos lugares por mesa">Menos</button> <button class="lk" data-a="cap" data-n="1" aria-label="Mais lugares por mesa">Mais</button></p>` +
        (sem.length ? `<section class="semmesa"><h2>${pl(sem.reduce((a,g) => a+(g.a||0)+(g.c||0), 0), 'pessoa', 'pessoas')} sem mesa</h2><p>${sem.map(g => `<button data-a="convidado" data-id="${g.id}">${esc(g.n)} <i>${(g.a||0)+(g.c||0)}</i></button>`).join('')}</p></section>` : '') +
        `<ul class="mesas">${nomes.map(n => { const l = n === 'Staff' ? staff() : vem.filter(g => g.m === n), q = ocupados(n);
          return `<li><button data-a="mesa" data-id="${n}">${desenhoMesa(q, n)}<b>${nomeMesa(n)}</b><span class="${q > capDe(n) ? 'mal' : ''}">${q > capDe(n) ? `${q - capDe(n)} a mais` : `${q} de ${capDe(n)}`}</span><small>${l.map(g => esc(g.n)).join(', ')}</small></button></li>` }).join('')}</ul>
        <p class="nota"><button class="bt" data-a="mais-mesa">Acrescentar mesa</button>${S.mesas > 1 ? ` <button class="bt" data-a="menos-mesa">Tirar a mesa ${S.mesas}</button>` : ''}</p>`;
    }
    const custo = porPessoa(), f = filtro, l = S.g.filter(g => !f || g.e === f), dif = c.total - pessoas();
    return cab + `<section class="contas"><div><h2>Cada convidado custa ${eur(custo)}</h2><p>Somam-se as rubricas cobradas por pessoa: catering, ceia, lembranças e outras que marquem assim.</p></div>
      <div class="passo"><button data-a="pess" data-n="-1" aria-label="Menos um convidado">−</button><div><b>${pessoas()}</b><span>pessoas no orçamento</span></div><button data-a="pess" data-n="1" aria-label="Mais um convidado">+</button></div></section>
      ${dif > 0 ? `<p class="alerta">A lista já tem ${c.total} pessoas, mais ${dif} do que no orçamento. <button class="bt" data-a="acertar">Usar ${c.total}</button></p>` : ''}
      ${simVista()}<div class="cab cab-r"><h2>Respostas</h2></div>${respostasVista(c)}
      <div class="filtros" role="group" aria-label="Filtrar">${[['','Todos',c.total + c.nao],['sim','Confirmados',c.sim],['env','Sem resposta',c.env],['por','Por convidar',c.por],['nao','Não vêm',c.nao]].map(([k,n,q]) => `<button class="${k ? 'q-' + k : ''}" data-a="filtro" data-id="${k}" aria-pressed="${f === k}">${n} <i>${q}</i></button>`).join('')}</div>
      ${l.length ? `<ul class="conv">${l.map(g => `<li><button data-a="convidado" data-id="${g.id}"><span class="nm"><b>${esc(g.n)}</b><span>${pl(g.a||0, 'adulto', 'adultos')}${g.c ? `, ${pl(g.c, 'criança', 'crianças')}` : ''}${g.veg ? `, ${pl(g.veg, 'vegetariano', 'vegetarianos')}` : ''}${g.x ? `, ${esc(g.x)}` : ''}</span></span><span class="ms">${g.m ? (/\d/.test(g.m) ? 'Mesa ' + esc(g.m) : 'Mesa dos ' + esc(g.m.toLowerCase())) : ''}</span><span class="est ${g.e}">${ESTADOS[g.e]}</span></button></li>`).join('')}</ul>` : `<p class="nada">${S.g.length ? 'Ninguém neste grupo.' : 'Comecem pela família mais próxima. Podem juntar um agregado numa só linha.'}</p>`}`;
  },

  tarefas(sub) {
    const fs = fases(), tot = fs.reduce((a,f) => a + f.t.length, 0), ok = fs.reduce((a,f) => a + f.feitas, 0);
    const cab = titulo('Tarefas', `${ok} de ${tot} tratadas.`, `<button class="bt cheio" data-a="tarefa-ficha">${ic('mais')}Tarefa</button>`) + segmentos('tarefas', sub || '', [['','Cronograma'],['calendario','Calendário'],['notas','Apontamentos']]);
    if (sub === 'notas') return cab + `<form class="apont" data-f="nota"><label class="campo alto"><span>Dúvidas, ideias, contactos e o que ficou por decidir</span><textarea name="t" data-v="rasc" rows="3" maxlength="2000" required placeholder="Escrevam aqui">${esc(S.rasc)}</textarea></label><button class="bt cheio">Guardar apontamento</button></form>` +
      (S.notas.length ? `<ul class="aponts">${[...S.notas].sort((a,b) => fim(a) - fim(b) || (b.q||'').localeCompare(a.q||'')).map(n => `<li class="${n.ok ? 'ok' : ''}">${check('nota-ok', n.id, n.ok, 'Tratado: ' + n.t.slice(0,80))}<button class="ap" data-a="nota-ficha" data-id="${n.id}"><small>${quando(n.q)}${n.ed ? ` <i>Alterado: ${quando(n.ed)}</i>` : ''}${n.ok ? ` <i>Tratado: ${quando(n.ok)}</i>` : ''}</small><span>${esc(n.t)}</span></button></li>`).join('')}</ul>` : '<p class="nada">Ainda não há apontamentos. Cada um fica com o dia e a hora em que o guardarem.</p>');
    if (sub === 'calendario') return cab + calendario();
    return cab + fs.map(f => `<section class="fase ${f.agora ? 'agora' : ''}"><div class="cab"><h2>${f.n}</h2><span class="${f.atraso ? 'mal' : ''}">${f.atraso ? 'Em atraso' : f.agora ? 'É agora' : f.feitas === f.t.length ? 'Concluída' : f.ate ? `Até ${dataCurta(f.ate)}` : ''}</span></div><ul>${f.t.map(linhaTarefa).join('')}</ul></section>`).join('');
  },

  dia(sub) {
    if (sub === 'musicas') return musicasVista();
    if (sub === 'dj') return djVista();
    const R = [['receber','Quem recebe os convidados'],['envelopes','Quem guarda os envelopes'],['entrada','Hora de entrada na sala'],['fim','Hora prevista de fim']];
    return titulo('O dia', 'Os horários de cada momento, para enviar a todos os fornecedores.', '<button class="bt cheio" data-a="copiar">Copiar guião</button>') + segDia('') +
      `<ol class="guiao">${S.guiao.map((g,i) => `<li><input type="time" data-v="guiao.${i}.h" value="${esc(g.h)}" aria-label="Hora de ${esc(g.m || 'novo momento')}"><div><textarea class="mm" rows="1" data-v="guiao.${i}.m" aria-label="Momento" placeholder="Momento">${esc(g.m)}</textarea><div class="par"><input data-v="guiao.${i}.r" value="${esc(g.r)}" aria-label="Responsável" placeholder="Responsável"><input data-v="guiao.${i}.l" value="${esc(g.l)}" aria-label="Local ou notas" placeholder="Local ou notas"></div></div><button class="tirar" data-a="tirar-momento" data-id="${i}" aria-label="Tirar ${esc(g.m || 'momento')}">${ic('x')}</button></li>`).join('')}</ol>
      <p class="nota"><button class="bt" data-a="momento">Acrescentar momento</button> <button class="bt" data-a="ordenar">Ordenar por hora</button></p>
      <section class="resp"><h2>Responsáveis</h2><div class="grelha">${R.map(([k,n]) => `<label class="campo"><span>${n}</span><input data-v="resp.${k}" value="${esc(S.resp[k])}"></label>`).join('')}</div></section>` +
      dica(['Deem folga à manhã','Acrescentem 15 minutos de folga a cada bloco da manhã. Um atraso nos preparativos arrasta-se para a cerimónia e é quase sempre à sessão de casal que se rouba o tempo.']);
  }
};
const ESTADOS = { sim:'Confirmado', env:'Sem resposta', por:'Por convidar', nao:'Não vem' };
let filtro = '', mesCal = null, diaCal = null;

/* ordem dos lugares do centro para fora: 2 ao meio, depois um para cada lado */
const doCentro = N => Array.from({length:N}, (_, i) => i).sort((a,b) => Math.abs(a-(N-1)/2) - Math.abs(b-(N-1)/2) || a-b);
const STAFF = ['Fotografia e vídeo','DJ','Banda','Coordenação','Babysitter','Motorista'];
function staffFicha() {
  const q = totalStaff(), c = capDe('Staff'), ha = staff().map(x => x.n);
  return cabFolha('Mesa do staff', q > c ? `<span class="mal">${q} pessoas, ${q - c} a mais</span>` : `${q} de ${c} lugares ocupados`) + `<div class="mesa-g">${desenhoMesa(q, 'Staff')}${passoLug('Staff')}</div>
    <p class="nota">Quem trabalha no dia e também precisa de refeição. Não conta como convidado.</p>
    ${ha.length ? `<ul class="sent">${staff().map(x => `<li><span>${esc(x.n)}</span><div class="lug" role="group" aria-label="${esc(x.n)}"><button data-a="staff-q" data-id="${x.id}" data-n="-1" aria-label="${x.q > 1 ? 'Menos uma pessoa' : 'Tirar da mesa'}">−</button><span><b>${x.q}</b> ${x.q === 1 ? 'pessoa' : 'pessoas'}</span><button data-a="staff-q" data-id="${x.id}" data-n="1" aria-label="Mais uma pessoa">+</button></div></li>`).join('')}</ul>` : ''}
    <h3>Juntar</h3><div class="sug">${STAFF.filter(n => !ha.includes(n)).map(n => `<button class="bt" data-a="staff-mais" data-n="${n}">${ic('mais')}${n}</button>`).join('')}</div>
    <form class="linha" data-f="staff"><input name="n" required maxlength="60" aria-label="Quem" placeholder="Outra pessoa ou equipa"><input class="qn" name="q" type="number" min="1" max="20" value="1" aria-label="Quantas pessoas"><button class="bt">Juntar</button></form>`;
}
function desenhoMesa(q, n) {
  const N = capDe(n);
  if (n === 'Noivos' && S.sala?.pos?.Noivos?.f !== 'r') {
    const w = Math.min(88, Math.max(34, N*11)), e = w/N, r = Math.min(4.5, e*.4);
    return `<svg class="mesa" viewBox="0 0 100 100" aria-hidden="true"><rect class="tp" x="${50-w/2}" y="46" width="${w}" height="20" rx="4"/>${doCentro(N).map((i,k) => `<circle class="${k < q ? 'c' : 'v'} ${k < 2 ? 'nv' : ''}" cx="${(50-w/2+(i+.5)*e).toFixed(1)}" cy="38" r="${r.toFixed(1)}"/>`).join('')}</svg>`;
  }
  return `<svg class="mesa" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="27"/>${Array.from({length:N}, (_, i) => { const a = i/N*Math.PI*2 - Math.PI/2; return `<circle class="${i < q ? 'c' : 'v'}" cx="${(50+Math.cos(a)*39).toFixed(1)}" cy="${(50+Math.sin(a)*39).toFixed(1)}" r="5"/>` }).join('')}<text x="50" y="51">${/\d/.test(n) ? n : ''}</text></svg>`;
}

/* ── calendário ── */
function pascoa(a) { const b=a%19,c=a/100|0,d=a%100,e=c/4|0,f=c%4,g=(c+8)/25|0,h=(c-g+1)/3|0,i=(19*b+c-e-h+15)%30,k=d/4|0,l=d%4,m=(32+2*f+2*k-i-l)%7,n=(b+11*i+22*m)/451|0,o=i+m-7*n+114; return new Date(a, (o/31|0)-1, o%31+1) }
function feriados(a) {
  const p = pascoa(a), mv = (n) => { const d = new Date(p); d.setDate(d.getDate()+n); return iso(d) };
  return { [`${a}-01-01`]:'Ano Novo',[`${a}-04-25`]:'25 de Abril',[`${a}-05-01`]:'Dia do Trabalhador',[`${a}-06-10`]:'Dia de Portugal',[`${a}-08-15`]:'Assunção',[`${a}-10-05`]:'Implantação da República',[`${a}-11-01`]:'Todos os Santos',[`${a}-12-01`]:'Restauração',[`${a}-12-08`]:'Imaculada Conceição',[`${a}-12-25`]:'Natal',[mv(-47)]:'Carnaval',[mv(-2)]:'Sexta-feira Santa',[iso(p)]:'Páscoa',[mv(60)]:'Corpo de Deus' };
}
function calendario() {
  mesCal ||= hoje().slice(0,7);
  const [a,m] = mesCal.split('-').map(Number), n = new Date(a,m,0).getDate(), ini = (new Date(a,m-1,1).getDay()+6)%7, fer = feriados(a), ps = pagamentos();
  const doDia = d => [...(d === S.casal.data ? ['O vosso casamento'] : []), ...(fer[d] ? [fer[d]] : []), ...S.minhas.filter(x => x.d === d).map(x => x.t), ...ps.filter(p => p.d === d).map(p => `${p.ok ? 'Pago' : 'Pagar'} ${eur(p.v)}: ${p.r.d.forn || p.r.nome}`)];
  const tem = []; let cel = '<i></i>'.repeat(ini);
  for (let i = 1; i <= n; i++) { const d = `${mesCal}-${String(i).padStart(2,'0')}`, ev = doDia(d); if (ev.length) tem.push([d, ev]);
    cel += `<button data-a="dia" data-id="${d}" aria-pressed="${d === diaCal}" aria-label="${dataLonga(d)}${ev.length ? ': ' + esc(ev.join(', ')) : ''}" class="${d === hoje() ? 'h ' : ''}${d === S.casal.data ? 'cas ' : ''}${fer[d] ? 'fer ' : ''}${(ini+i-1)%7 === 5 ? 'sab ' : ''}${ev.length > (fer[d] ? 1 : 0) ? 'ev' : ''}">${i}</button>` }
  const lista = diaCal ? tem.filter(x => x[0] === diaCal) : tem;
  return `<div class="cal"><section><div class="cab"><button class="rd" data-a="mes" data-n="-1" aria-label="Mês anterior">${ic('volta')}</button><h2>${MESES[m-1]} ${a}</h2><button class="rd" data-a="mes" data-n="1" aria-label="Mês seguinte">${ic('seta')}</button></div><div class="sem" aria-hidden="true">${['seg','ter','qua','qui','sex','sáb','dom'].map(x => `<span>${x}</span>`).join('')}</div><div class="dias">${cel}</div></section>
  <section><div class="cab"><h2>${diaCal ? dataLonga(diaCal) : 'Neste mês'}</h2>${diaCal ? '<button class="lk" data-a="dia" data-id="">Ver o mês</button>' : ''}</div>${lista.length ? `<ul class="evs">${lista.map(([d,e]) => `<li><b>${dt(d).getDate()}</b><span>${e.map(esc).join('<br>')}</span></li>`).join('')}</ul>` : '<p class="nada">Nada marcado.</p>'}${diaCal ? `<form class="linha" data-f="minha"><input type="hidden" name="d" value="${diaCal}"><input name="t" required maxlength="120" aria-label="Nova tarefa neste dia" placeholder="Tarefa para este dia"><button class="bt">Acrescentar</button></form>` : ''}</section></div>`;
}

/* ── folhas (painel lateral / inferior) ── */
const dlg = $('#folha'); let folha = null;
function abrir(nome, id) { folha = { nome, id }; desenharFolha(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0 }
function fechar() { if (dlg.open) dlg.close() }
dlg.addEventListener('close', () => { folha = null; desenhar() });
dlg.addEventListener('click', e => { if (e.target === dlg) fechar() });
const desenharFolha = () => { if (folha) { const y = dlg.scrollTop; $('#folha-int').innerHTML = F[folha.nome](folha.id); dlg.scrollTop = y } };
const cabFolha = (t, s='') => `<header class="fcab"><div><h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</div><button class="rd" data-a="fechar" aria-label="Fechar">${ic('x')}</button></header>`;
const opc = (v, atual, n) => `<option value="${esc(v)}" ${v === atual ? 'selected' : ''}>${esc(n)}</option>`;

const F = {
  rubrica(id) {
    const r = rubrica(id); if (!r) return cabFolha('Rubrica apagada');
    if (r.rl) return cabFolha('RL Photo Video', esc(r.nome)) + `<div class="nums"><div><span>Valor</span><b>${PORTAL.rl.certo ? eur(r.prev) : 'Por indicar'}</b></div><div><span>Já pago</span><b>${eur(r.pago)}</b></div>${PORTAL.rl.certo ? `<div><span>Em falta</span><b>${eur(r.falta)}</b></div>` : ''}</div>
      <section class="pags"><div class="cab"><h3>Pagamentos</h3></div><ul>${r.pag.map((p,i) => linhaPag({ ...p, i, r, so:true })).join('')}</ul></section>
      <p class="nota">Estes valores vêm da página Pagamentos do vosso portal. Registem lá cada pagamento. Assim que o confirmarmos, aparece aqui como pago.</p>
      <div class="bts fim"><button class="bt cheio" data-a="fechar">Feito</button><a class="bt" href="tel:912923768">912 923 768</a></div>`;
    const marcado = r.pag.reduce((a,p) => a + (p.v||0), 0), dif = r.prev - marcado;
    if (r.na) return cabFolha(esc(r.nome), esc(r.desc)) + `<p class="nota">Tiraram esta rubrica dos planos.</p><button class="bt cheio" data-a="na" data-id="${id}">Voltar a incluir</button>`;
    return cabFolha(esc(r.nome), esc(r.desc)) + propsDaRubrica(id) + `<div class="grelha">
      <label class="campo"><span>Estimativa${r.pp ? ' por pessoa' : ''}</span><input inputmode="decimal" data-r="est" data-id="${id}" value="${mostraNum(r.d.est)}" placeholder="0 €"></label>
      <label class="campo"><span>Valor contratado${r.pp ? ' por pessoa' : ''}</span><input inputmode="decimal" data-r="real" data-id="${id}" value="${mostraNum(r.d.real)}" placeholder="0 €"></label></div>
      ${id.startsWith('imp') ? '' : `<label class="lig"><input type="checkbox" data-r="pp" data-id="${id}" ${r.pp ? 'checked' : ''}><span>Cobrado por pessoa</span></label>`}
      ${r.pp && r.prev ? `<p class="conta">${eur(r.d.real ?? r.d.est)} × ${pessoas()} pessoas = <b>${eur(r.prev)}</b></p>` : ''}${r.fora ? '<p class="nota">Fica registada aqui, mas não entra no total do casamento.</p>' : ''}
      <div class="grelha"><label class="campo"><span>Fornecedor</span><input data-r="forn" data-id="${id}" value="${esc(r.d.forn)}" autocomplete="off"></label><label class="campo"><span>Telefone ou email</span><input data-r="cont" data-id="${id}" value="${esc(r.d.cont)}" autocomplete="off"></label></div>
      <section class="pags"><div class="cab"><h3>Pagamentos</h3><span>${eur(r.pago)} pagos de ${eur(r.prev)}</span></div>
      ${r.pag.map((p,i) => `<div class="pg ${p.ok ? 'ok' : ''}">${check('pagar', `${id}|${i}`, p.ok, `Pagamento ${i+1} pago`)}<input inputmode="decimal" data-p="v" data-i="${i}" data-id="${id}" value="${mostraNum(p.v)}" aria-label="Valor do pagamento ${i+1}" placeholder="0 €"><input type="date" data-p="d" data-i="${i}" data-id="${id}" value="${esc(p.d)}" aria-label="Data do pagamento ${i+1}"><button data-a="tirar-pag" data-id="${id}|${i}" aria-label="Apagar pagamento ${i+1}">${ic('x')}</button></div>`).join('')}
      ${r.pag.length && Math.abs(dif) >= .01 ? `<p class="conta ${dif < 0 ? 'mal' : ''}">${dif > 0 ? `Faltam marcar ${eur(dif)}` : `Pagamentos ${eur(-dif)} acima do valor`}</p>` : ''}
      <div class="bts"><button class="bt" data-a="novo-pag" data-id="${id}">Acrescentar pagamento</button>${!r.pag.length && r.prev && S.casal.data > hoje() ? `<button class="bt" data-a="plano" data-id="${id}">Dividir em 3</button>` : ''}</div></section>
      <label class="campo"><span>Notas</span><textarea rows="3" data-r="nota" data-id="${id}" placeholder="O que é que este valor não inclui?">${esc(r.d.nota)}</textarea></label>
      <div class="bts fim"><button class="bt cheio" data-a="fechar">Feito</button>${r.propria ? `<button class="bt" data-a="apagar-propria" data-id="${id}">Apagar rubrica</button>` : `<button class="bt" data-a="na" data-id="${id}">Não vamos ter</button>`}</div>`;
  },
  convidado(id) {
    const g = S.g.find(x => x.id === id) || { n:'', a:2, c:0, e:'por', m:'', t:'', x:'' };
    const passo = (k, n) => `<div class="campo"><span id="l${k}">${n}</span><div class="passo2"><button type="button" data-a="passo" data-k="${k}" data-n="-1" aria-label="Menos ${n.toLowerCase()}">−</button><input name="${k}" inputmode="numeric" value="${g[k]||0}" aria-labelledby="l${k}"><button type="button" data-a="passo" data-k="${k}" data-n="1" aria-label="Mais ${n.toLowerCase()}">+</button></div></div>`;
    return cabFolha(id ? esc(g.n) : 'Novo convidado', id ? '' : 'Pode ser uma pessoa ou uma família inteira.') + `<form data-f="convidado" data-id="${id || ''}"><label class="campo"><span>Nome ou família</span><input name="n" required maxlength="80" value="${esc(g.n)}" autocomplete="off"></label><div class="grelha">${passo('a','Adultos')}${passo('c','Crianças')}${passo('veg','Vegetarianos')}</div>
      <fieldset class="ops"><legend>Resposta</legend>${Object.entries(ESTADOS).map(([k,n]) => `<label><input type="radio" name="e" value="${k}" ${g.e === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
      <div class="grelha"><label class="campo"><span>Mesa</span><select name="m">${opc('', g.m, 'Por decidir')}${['Noivos','Pais'].map(n => opc(n, g.m, 'Mesa dos ' + n.toLowerCase())).join('')}${Array.from({length:S.mesas}, (_, i) => opc(String(i+1), g.m, 'Mesa ' + (i+1))).join('')}</select></label><label class="campo"><span>Contacto</span><input name="t" value="${esc(g.t)}" autocomplete="off"></label></div>
      <label class="campo"><span>Restrições alimentares ou notas</span><input name="x" value="${esc(g.x)}"></label>
      <div class="bts fim"><button class="bt cheio">Guardar</button>${id ? `<button type="button" class="bt" data-a="apagar-conv" data-id="${id}">Apagar</button>` : '<button class="bt" name="outro" value="1">Guardar e juntar outro</button>'}</div></form>`;
  },
  nota(id) {
    const n = S.notas.find(x => x.id === id); if (!n) return '';
    return cabFolha('Apontamento', quando(n.q)) + `<form data-f="nota" data-id="${id}"><label class="campo"><span>Texto</span><textarea name="t" rows="8" maxlength="2000" required>${esc(n.t)}</textarea></label><div class="bts fim"><button class="bt cheio">Guardar</button><button type="button" class="bt" data-a="apagar-nota" data-id="${id}">Apagar</button></div></form>`;
  },
  tarefa(id) {
    const m = S.minhas.find(x => x.id === id) || { t:'', d:'' }, f = faseDe(m);
    return cabFolha(id ? 'Editar tarefa' : 'Nova tarefa') + `<form data-f="tarefa" data-id="${id || ''}"><label class="campo"><span>O que têm de tratar</span><input name="t" required maxlength="120" value="${esc(m.t)}" autocomplete="off"></label>
      <fieldset class="ops lista"><legend>Em que altura</legend>${intervalos().map(x => `<label><input type="radio" name="f" value="${x.i}" ${x.i === f ? 'checked' : ''}><span><b>${x.n}</b>${x.ate ? `<small>${x.agora ? 'É agora, até' : 'Até'} ${dataCurta(x.ate)}</small>` : ''}</span></label>`).join('')}</fieldset>
      <label class="campo"><span>Dia certo, se tiver (aparece no calendário)</span><input name="d" type="date" value="${esc(m.d)}"></label>
      <div class="bts fim"><button class="bt cheio">Guardar</button>${id ? `<button type="button" class="bt" data-a="apagar-minha" data-id="${id}">Apagar</button>` : ''}</div></form>`;
  },
  mesa(n) {
    if (n === 'Staff') return staffFicha();
    const vem = S.g.filter(g => g.e !== 'nao'), aqui = vem.filter(g => g.m === n), q = aqui.reduce((a,g) => a+(g.a||0)+(g.c||0), 0) + (n === 'Noivos' ? 2 : 0), livres = vem.filter(g => !g.m);
    const li = (g, t) => `<li><span>${esc(g.n)} <i>${(g.a||0)+(g.c||0)}</i></span><button class="bt" data-a="sentar" data-id="${g.id}" data-m="${t ? n : ''}">${t ? 'Sentar aqui' : 'Tirar'}</button></li>`;
    return cabFolha(/\d/.test(n) ? `Mesa ${n}` : `Mesa dos ${n.toLowerCase()}`, q > capDe(n) ? `<span class="mal">${q} pessoas, ${q - capDe(n)} a mais</span>` : `${q} de ${capDe(n)} lugares ocupados`) + `<div class="mesa-g">${desenhoMesa(q, n)}${passoLug(n)}</div>${aqui.length ? `<ul class="sent">${aqui.map(g => li(g, 0)).join('')}</ul>` : ''}<h3>Ainda sem mesa</h3>${livres.length ? `<ul class="sent">${livres.map(g => li(g, 1)).join('')}</ul>` : '<p class="nada">Já estão todos sentados.</p>'}`;
  },
  dados(novo) {
    const c = novo ? vazio().casal : S.casal;
    return cabFolha(novo ? 'Vamos começar pelo essencial' : 'Os vossos dados', 'O número de convidados e o total comandam quase tudo o resto.') + `<form data-f="dados" data-id="${novo ? 1 : ''}"><div class="grelha"><label class="campo"><span>O teu nome</span><input name="a" required maxlength="40" value="${esc(c.a)}"></label><label class="campo"><span>O nome da tua pessoa</span><input name="b" required maxlength="40" value="${esc(c.b)}"></label></div>
      <div class="grelha"><label class="campo"><span>Data do casamento</span><input name="data" type="date" value="${esc(c.data)}"></label><label class="campo"><span>Local</span><input name="local" maxlength="80" value="${esc(c.local)}"></label></div>
      <div class="grelha"><label class="campo"><span>Convidados previstos</span><input name="pessoas" inputmode="numeric" value="${mostraNum(c.pessoas)}"></label><label class="campo"><span>Orçamento total</span><input name="orc" inputmode="decimal" value="${mostraNum(c.orc)}" placeholder="0 €"></label></div>
      <div class="bts fim"><button class="bt cheio">${novo ? 'Começar' : 'Guardar'}</button></div></form>${novo ? '' : `<section class="repor"><h3>Recomeçar</h3><p>${window.PORTAL ? 'Apaga o que os dois escreveram neste guia.' : 'Apaga o que está escrito neste browser.'}</p><div class="bts"><button class="bt" data-a="zero">Começar do zero</button>${window.PORTAL ? '' : '<button class="bt" data-a="exemplo">Repor o exemplo</button>'}</div></section>`}`;
  },
  confirmar(q) {
    return cabFolha('Apagar o que escreveram?', 'Não dá para recuperar depois.') + `<div class="bts"><button class="bt cheio" data-a="${q === 'zero' ? 'zero-sim' : 'exemplo-sim'}">Apagar e continuar</button><button class="bt" data-a="dados">Cancelar</button></div>`;
  },
  guia() {
    return cabFolha('Conselhos e glossário') + `<section class="txt"><h3>Três regras que evitam 90% dos descontrolos</h3><ol>${REGRAS.map(r => `<li><b>${r[0]}</b><p>${r[1]}</p></li>`).join('')}</ol></section><section class="txt perg"><h3>A pergunta a fazer em todas as reuniões</h3><p class="g">O que é que este valor não inclui?</p><p>Praticamente todos os desvios nascem daquilo que ninguém perguntou: taxas, horas extra, deslocações, IVA e serviços de apoio.</p></section>
      <section class="txt"><h3>Glossário</h3><label class="campo"><span>Procurar um termo</span><input id="procura" type="search" autocomplete="off"></label><dl id="glos">${GLOSSARIO.map(g => `<div><dt>${g[0]}</dt><dd>${g[1]}</dd></div>`).join('')}</dl></section>
      <section class="txt"><h3>Falem connosco</h3><p><a href="tel:912923768">912 923 768</a><br><a href="mailto:geral.rlphoto@gmail.com">geral.rlphoto@gmail.com</a></p></section>`;
  }
};

/* ── ações ── */
const R = id => (S.r[id] ||= {});
const partes = s => { const i = s.lastIndexOf('|'); return [s.slice(0,i), +s.slice(i+1)] };
const mexeu = () => { guardar(); desenharFolha(); desenhar() };
const A = {
  tentar:() => PORTAL.tentar(),
  fechar, guia:() => abrir('guia'), dados:() => abrir('dados'), comecar:() => abrir('dados', 1),
  zero:() => S.demo ? abrir('dados', 1) : abrir('confirmar','zero'), exemplo:() => S.demo ? A['exemplo-sim']() : abrir('confirmar','exemplo'),
  'zero-sim'() { if (window.PORTAL) { S = PORTAL.inicial(); guardar(); fechar(); desenhar(); return avisar('Guia em branco') } S = vazio(); guardar(); desenhar(); abrir('dados', 1) }, 'exemplo-sim'() { S = exemplo(); guardar(); fechar(); desenhar(); avisar('Exemplo reposto') },
  rubrica:d => abrir('rubrica', d.id), convidado:d => abrir('convidado', d.id), mesa:d => abrir('mesa', d.id),
  pagar(d) { const [id,i] = partes(d.id), p = R(id).pag[i]; p.ok = !p.ok; recentes.add(d.id); mexeu(); avisar(p.ok ? `${eur(p.v)} marcados como pagos` : 'Voltou a ficar por pagar', p.ok && (() => { p.ok = false; mexeu() })) },
  'novo-pag'(d) { const r = rubrica(d.id), m = r.pag.reduce((a,p) => a + (p.v||0), 0); (R(d.id).pag ||= []).push({ d:'', v:Math.max(0, +(r.prev - m).toFixed(2)) || null, ok:false }); mexeu() },
  'tirar-pag'(d) { const [id,i] = partes(d.id); R(id).pag.splice(i,1); mexeu() },
  plano(d) { const t = rubrica(d.id).prev, s = Math.round(t*.3), m = Math.round(t*.4), n = dias(hoje(), S.casal.data), mais = k => { const x = new Date(); x.setDate(x.getDate()+k); return iso(x) };
    R(d.id).pag = [{ d:hoje(), v:s, ok:false }, { d:mais(Math.round(n/2)), v:m, ok:false }, { d:mais(Math.max(n-7, 0)), v:+(t-s-m).toFixed(2), ok:false }]; mexeu(); avisar('Sinal de 30%, 40% a meio e o resto uma semana antes') },
  na(d) { const r = R(d.id); r.na = !r.na; guardar(); r.na ? fechar() : mexeu() },
  'apagar-propria'(d) { for (const k in S.proprias) S.proprias[k] = S.proprias[k].filter(p => p.id !== d.id); delete S.r[d.id]; guardar(); fechar() },
  tarefa(d) { S.feitas[d.id] ? delete S.feitas[d.id] : S.feitas[d.id] = 1; recentes.add(d.id); mexeu(); if (S.feitas[d.id]) avisar('Tarefa tratada', () => { delete S.feitas[d.id]; mexeu() }) },
  minha(d) { const m = S.minhas.find(x => x.id === d.id); m.ok = !m.ok; recentes.add(d.id); mexeu(); if (m.ok) avisar('Tarefa tratada', () => { m.ok = false; mexeu() }) },
  'tarefa-ficha':d => abrir('tarefa', d.id),
  'nota-ok'(d) { const n = S.notas.find(x => x.id === d.id), antes = n.ok; n.ok = antes ? '' : new Date().toISOString(); recentes.add(n.id); mexeu(); document.querySelector(`.aponts [data-a="nota-ok"][data-id="${n.id}"]`)?.focus({ preventScroll:true });
    if (n.ok) avisar('Apontamento tratado', () => { n.ok = ''; mexeu() }) },
  'nota-ficha'(d) { abrir('nota', d.id) },
  'apagar-nota'(d) { const n = S.notas.find(x => x.id === d.id); S.notas = S.notas.filter(x => x !== n); guardar(); fechar(); avisar('Apontamento apagado', () => { S.notas.push(n); mexeu() }) },
  'apagar-minha'(d) { S.minhas = S.minhas.filter(x => x.id !== d.id); guardar(); fechar(); avisar('Tarefa apagada') },
  filtro(d) { filtro = d.id; desenhar() },
  pess(d) { const a = geral().prev; S.casal.pessoas = Math.max(0, pessoas() + +d.n); mexeu(); const x = geral().prev - a; if (x) avisar(`${x > 0 ? 'Mais' : 'Menos'} ${eur(Math.abs(x))} no total`) },
  acertar() { S.casal.pessoas = convidados().total; mexeu() },
  cap(d) { S.cap = Math.min(14, Math.max(4, S.cap + +d.n)); mexeu() },
  lug(d) { const a = capDe(d.id); (S.lug ||= {})[d.id] = Math.min(20, Math.max(2, a + +d.n)); mexeu(); if (capDe(d.id) === a) avisar(a === 2 ? 'O mínimo são 2 lugares' : 'O máximo são 20 lugares') },
  'mais-mesa'() { S.mesas++; mexeu() }, 'menos-mesa'() { S.g.forEach(g => { if (g.m === String(S.mesas)) g.m = '' }); if (S.lug) delete S.lug[S.mesas]; S.mesas--; mexeu() },
  sentar(d) { S.g.find(g => g.id === d.id).m = d.m; mexeu() },
  'apagar-conv'(d) { S.g = S.g.filter(g => g.id !== d.id); guardar(); fechar() },
  passo(d, el) { const i = el.form.elements[d.k]; i.value = Math.max(0, (parseInt(i.value)||0) + +d.n) },
  mes(d) { mesCal = somaMeses(mesCal + '-01', +d.n).slice(0,7); diaCal = null; desenhar() }, dia(d) { diaCal = d.id === diaCal ? null : d.id || null; desenhar() },
  momento() { S.guiao.push({h:'',m:'',r:'',l:''}); mexeu(); [...document.querySelectorAll('.mm')].pop().focus() }, 'tirar-momento'(d) { S.guiao.splice(+d.id,1); mexeu() },
  ordenar() { const k = h => !h ? 99 : h < '06:00' ? +h.slice(0,2)+24+h.slice(3)/60 : +h.slice(0,2)+h.slice(3)/60; S.guiao.sort((a,b) => k(a.h)-k(b.h)); mexeu() },
  async copiar() { const c = S.casal, t = [`Guião do dia: ${c.a} e ${c.b}`, [c.data && dataLonga(c.data), c.local].filter(Boolean).join(', '), '', ...S.guiao.filter(g => g.h).map(g => `${g.h}  ${g.m}${[g.r,g.l].filter(Boolean).length ? ` (${[g.r,g.l].filter(Boolean).join(', ')})` : ''}`)].join('\n');
    try { await navigator.clipboard.writeText(t); avisar('Guião copiado. Colem no WhatsApp ou no email.') } catch { avisar('O browser não deixou copiar') } }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { e.preventDefault(); A[b.dataset.a]?.(b.dataset, b) } });

document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.v) { const k = d.v.split('.'), u = k.pop(); let o = S; k.forEach(x => o = o[x]); o[u] = t.value; guardar() }
  else if (d.r && d.r !== 'pp') { R(d.id)[d.r] = d.r === 'est' || d.r === 'real' ? lerNum(t.value) : t.value; guardar() }
  else if (d.p) { R(d.id).pag[+d.i][d.p] = d.p === 'v' ? lerNum(t.value) : t.value; guardar() }
  else if (t.id === 'procura') { const q = sem(t.value); document.querySelectorAll('#glos > div').forEach(x => x.hidden = !sem(x.textContent).includes(q)) }
});
const sem = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
/* Ao sair de um campo de valor refazem-se as contas sem perder o foco seguinte */
document.addEventListener('change', e => {
  /* o dia escolhido acerta o intervalo */
  if (e.target.name === 'd' && e.target.form?.dataset.f === 'tarefa' && e.target.value) e.target.form.elements.f.value = faseDaData(e.target.value);
  const d = e.target.dataset; if (d.r === 'pp') { R(d.id).pp = e.target.checked; guardar() }
  if (d.r || d.p) setTimeout(() => { const f = document.activeElement, s = f?.dataset || {}, q = s.r ? `[data-r="${s.r}"]` : s.p ? `[data-p="${s.p}"][data-i="${s.i}"]` : s.a && f.closest('#folha') ? `[data-a="${s.a}"]` : null; desenharFolha(); desenhar(); if (q) $('#folha ' + q)?.focus() }, 0);
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)), id = f.dataset.id;
  if (f.dataset.f === 'propria') { const n = novoId(); (S.proprias[id] ||= []).push({ id:n, nome:d.nome.trim() }); guardar(); desenhar(); abrir('rubrica', n) }
  if (f.dataset.f === 'minha') { S.minhas.push({ id:novoId(), t:d.t.trim(), d:d.d || '', ok:false }); mexeu() }
  if (f.dataset.f === 'staff') { if (!d.n.trim()) return; (S.staff ||= []).push({ id:novoId(), n:d.n.trim(), q:Math.min(20, Math.max(1, parseInt(d.q) || 1)) }); mexeu(); $('#folha [data-f=staff] [name=n]')?.focus() }
  if (f.dataset.f === 'nota') { const x = d.t.trim(), agora = new Date().toISOString(), n = S.notas.find(y => y.id === id); if (!x) return;
    if (!id) { S.notas.push({ id:novoId(), t:x, q:agora }); S.rasc = ''; mexeu(); avisar('Apontamento guardado') }
    else { if (n && n.t !== x) { n.t = x; n.ed = agora; guardar() } fechar() } }
  if (f.dataset.f === 'tarefa') { let m = S.minhas.find(x => x.id === id); if (!m) S.minhas.push(m = { id:novoId(), ok:false });
    m.t = d.t.trim(); m.d = d.d; m.f = +d.f; guardar(); fechar(); avisar(`Guardada em «${FASES[m.f].n}»`) }
  if (f.dataset.f === 'convidado') { const g = { id:id || novoId(), n:d.n.trim(), a:parseInt(d.a)||0, c:parseInt(d.c)||0, veg:Math.min(parseInt(d.veg)||0, (parseInt(d.a)||0)+(parseInt(d.c)||0)), e:d.e, m:d.m, t:d.t, x:d.x }, i = S.g.findIndex(x => x.id === id);
    i < 0 ? S.g.push(g) : S.g[i] = g; guardar(); avisar(`${g.n} na lista`); if (e.submitter?.name === 'outro') { abrir('convidado'); $('#folha [name=n]').focus(); desenhar() } else fechar() }
  if (f.dataset.f === 'dados') { if (id) S = vazio(); S.casal = { a:d.a.trim(), b:d.b.trim(), data:d.data, local:d.local.trim(), pessoas:Math.round(lerNum(d.pessoas) || 0) || null, orc:lerNum(d.orc) };
    if (id && S.casal.orc) S.r['imp.0'] = { est:Math.round(S.casal.orc * .1) }; guardar(); fechar(); if (id) { location.hash = '#inicio'; avisar('Já reservámos 10% para imprevistos') } }
});

let tAviso; function avisar(t, anular) { const a = $('#aviso'); (dlg.open ? dlg : document.body).append(a); a.textContent = t; if (anular) { const b = document.createElement('button'); b.textContent = 'Anular'; b.onclick = () => { anular(); a.className = '' }; a.append(b) } a.className = 'on'; clearTimeout(tAviso); tAviso = setTimeout(() => a.className = '', anular ? 7000 : 3200) }

/* ── desenhar ── */
let rota = null;
function desenhar() {
  const [v, sub] = (location.hash.slice(1) || 'inicio').split('/'), nome = NAV.some(n => n[0] === v) ? v : 'inicio', nova = rota !== location.hash; if (nova) { recentes.clear(); mesSel = ''; if (typeof escolhida !== 'undefined') escolhida = null }
  $('#nav').innerHTML = NAV.map(([k,n]) => `<a href="#${k}" ${k === nome ? 'aria-current="page"' : ''}>${ic(k)}<span>${n}</span></a>`).join('');
  $('#faixa').innerHTML = `${S.demo ? '<div class="faixa"><span>Estão a ver um exemplo, com valores inventados.</span><button class="bt" data-a="comecar">Começar o nosso</button></div>' : ''}<div class="movel"><a href="#inicio" aria-label="Início"><img src="img/mono-gold.png" alt=""></a><div><button class="exp" data-a="exportar" aria-label="Exportar tudo em PDF">Exportar PDF</button><button class="rd" data-a="guia" aria-label="Conselhos e glossário">${ic('ajuda')}</button><button class="rd" data-a="dados" aria-label="Os vossos dados">${ic('dados')}</button></div></div>`;
  $('#casal').innerHTML = `<img src="img/cara.webp" alt=""><span><b>${esc(S.casal.a || 'Vocês')} e ${esc(S.casal.b || 'nós')}</b><small>Guia de Orçamento</small></span>`;
  const y = scrollY, rx = $('.sala')?.scrollLeft; $('#vista').className = 'v-' + nome; $('#vista').innerHTML = V[nome](sub);
  const sl = $('.sala'); if (sl) sl.scrollLeft = rx ?? (sl.scrollWidth - sl.clientWidth) / 2;
  ligarGraficos(nova);
  document.title = sub === 'folha' ? `${S.casal.a || 'Noivos'}${S.casal.b ? ' e ' + S.casal.b : ''}, folha para a quinta` : sub === 'dj' ? `${S.casal.a || 'Noivos'}${S.casal.b ? ' e ' + S.casal.b : ''}, músicas para o DJ` : 'Guia de Orçamento · RL Photo Video';
  if (nova) { rota = location.hash; scrollTo(0,0) } else scrollTo(0,y);
}
/* o primeiro desenho é feito em planta.js, depois de tudo carregado */
