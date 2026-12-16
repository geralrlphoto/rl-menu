/* Exportar tudo em PDF: um clique descarrega um ficheiro A4 com o guia inteiro.
   O texto é verdadeiro (pesquisável) e as contas são as mesmas das páginas. A biblioteca só é carregada no primeiro clique. */
const PDFX = { ml:18, mr:192, topo:24, fundo:276, tinta:[29,24,18], leve:[104,95,82], ouro:[141,113,64], linha:[224,216,203], mal:[158,52,36] };
let pecasPdf = null;
function carregarPdf() {
  const b64 = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s) };
  const foto = async (u, tipo) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL(tipo, .86) };
  const lib = () => window.jspdf ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'pdf/jspdf.umd.min.js'; s.onload = ok; s.onerror = () => { s.remove(); ko(new Error('jspdf')) }; document.head.append(s) });
  return pecasPdf ||= Promise.all([lib(), b64('pdf/montserrat-regular.ttf'), b64('pdf/montserrat-forte.ttf'), foto('img/fundo.webp', 'image/jpeg'), foto('img/logo-gold.png', 'image/png')]).catch(e => { pecasPdf = null; throw e });
}

async function fazerPdf() {
  const [, reg, forte, capa, logo] = await carregarPdf(), X = PDFX, L = X.mr - X.ml;
  const d = new jspdf.jsPDF({ unit:'mm', format:'a4', compress:true });
  [['regular', reg, 'normal'], ['forte', forte, 'bold']].forEach(([n, f, e]) => { d.addFileToVFS(n + '.ttf', f); d.addFont(n + '.ttf', 'M', e) });
  d.setFont('M', 'normal'); d.setLineHeightFactor(1.4);
  /* a letra não tem emojis: saem do texto em vez de aparecerem como quadrados */
  const lim = t => String(t ?? '').replace(/[\u00a0\u202f\u2007\u2009]/g, ' ').replace(/[^\n\u0020-\u024f\u0400-\u045f\u2010-\u203f\u20ac\u2212]/g, '').replace(/[ \t]+/g, ' ').trim();
  const c = S.casal, nc = lim(`${c.a || 'Noivos'}${c.b ? ` e ${c.b}` : ''}`), gente = g => (g.a||0) + (g.c||0);
  const est = (tam, peso, cor) => { d.setFontSize(tam); d.setFont('M', peso ? 'bold' : 'normal'); d.setTextColor(...(cor || X.tinta)) };
  const alt = tam => tam * .3528 * 1.4;
  let y = X.topo, capitulo = '';
  const caps = {};
  const pagina = () => { d.addPage(); y = X.topo; caps[d.getNumberOfPages()] = capitulo };
  const cabe = h => { if (y + h > X.fundo) { pagina(); return false } return true };
  const texto = (t, { tam = 9.5, peso = 0, cor, dep = 2, larg = L } = {}) => {
    est(tam, peso, cor);
    d.splitTextToSize(lim(t), larg).forEach(l => { cabe(alt(tam)); est(tam, peso, cor); d.text(l, X.ml, y + tam * .3528); y += alt(tam) }); y += dep;
  };
  const cap = (t, sub) => { capitulo = t; pagina(); d.outline.add(null, t, { pageNumber:d.getNumberOfPages() }); est(22, 1); d.text(t, X.ml, y + 6); y += 12; if (sub) texto(sub, { cor:X.leve, dep:0 }); y += 5 };
  const sub = (t, dir, prec = 24) => { if (y > X.topo + 1) y += 5; cabe(prec); est(12, 1); const w = dir ? d.getTextWidth(lim(dir)) * .8 + 6 : 0; const ls = d.splitTextToSize(lim(t), L - w); d.text(ls, X.ml, y + 4.2); if (dir) { est(9.5, 0, X.leve); d.text(lim(dir), X.mr, y + 4.2, { align:'right' }) } y += alt(12) * ls.length + 2 };
  /* tabela: colunas [título, largura em partes, 'd' = à direita]; célula = texto ou { t, peso, cor, s:linha pequena por baixo } */
  const tabela = (cols, linhas, semCab, resto = 0) => {
    const tot = cols.reduce((a, k) => a + k[1], 0), gap = 4; let x = X.ml;
    const cs = cols.map(([n, p, dir]) => { const w = p / tot * L, o = { n, x, w:w - gap, dir }; x += w; return o }); cs[cs.length - 1].w += gap;
    const por = (txt, k, yy) => d.text(txt, k.dir ? k.x + k.w : k.x, yy, k.dir ? { align:'right' } : undefined);
    const traco = (cor, g) => { d.setDrawColor(...cor); d.setLineWidth(g); d.line(X.ml, y, X.mr, y) };
    const cabeca = () => { if (semCab) return; est(8, 1, X.leve); cs.forEach(k => por(k.n, k, y + 3)); y += 5; traco(X.ouro, .35) };
    const medir = l => l.map((v, i) => { const q = v && typeof v === 'object' ? v : { t:v }; est(9.5, q.peso); const a = lim(q.t) ? d.splitTextToSize(lim(q.t), cs[i].w) : []; est(8.2, 0); const b = lim(q.s) ? d.splitTextToSize(lim(q.s), cs[i].w) : []; return { q, a, b, h:a.length * alt(9.5) + b.length * alt(8.2) } });
    cabe(18); cabeca();
    linhas.forEach((l, li) => {
      const m = medir(l), h = Math.max(...m.map(v => v.h)) + 3.6;
      if (h < 200 && !cabe(h + (li === linhas.length - 1 ? resto : 0))) cabeca();
      if (h >= 200) { texto(l.map(v => typeof v === 'object' && v ? [v.t, v.s].filter(Boolean).join('. ') : v).filter(Boolean).join('\n')); return }
      m.forEach((v, i) => { let yy = y + 1.8; est(9.5, v.q.peso, v.q.cor); v.a.forEach(t => { por(t, cs[i], yy + 3.3); yy += alt(9.5) }); est(8.2, 0, X.leve); v.b.forEach(t => { por(t, cs[i], yy + 2.9); yy += alt(8.2) }) });
      y += h; traco(X.linha, .2);
    });
    y += 3;
  };
  const numeros = l => { cabe(22); const w = L / l.length; l.forEach(([v, t, mal], i) => { est(15, 1, mal ? X.mal : X.tinta); d.text(lim(v), X.ml + i * w, y + 5.5); est(8.2, 0, X.leve); d.text(d.splitTextToSize(lim(t), w - 4), X.ml + i * w, y + 11) }); y += 21 };
  const feito = ok => ok ? { t:'Tratada', cor:X.ouro, peso:1 } : { t:'Por tratar', cor:X.leve };

  /* ── capa ── */
  d.setFillColor(13, 11, 9); d.rect(0, 0, 210, 297, 'F'); d.addImage(capa, 'JPEG', 0, 0, 210, 140.07);
  est(30, 1, [243,237,226]); const ln = d.splitTextToSize(nc, 170); d.setLineHeightFactor(1.15); d.text(ln, X.ml, 166); let yc = 166 + (ln.length - 1) * 12.2; d.setLineHeightFactor(1.4);
  est(12, 0, [216,190,147]); const ld = d.splitTextToSize(lim([c.data ? dataLonga(c.data) : 'Data por marcar', c.local].filter(Boolean).join(', ')), 170); d.text(ld, X.ml, yc + 11); yc += 11 + (ld.length - 1) * 6;
  est(10, 0, [190,181,167]); d.text('O nosso casamento, orçamento e organização do casamento', X.ml, yc + 9);
  if (S.demo) d.text('Exemplo, com valores inventados', X.ml, yc + 16);
  d.addImage(logo, 'PNG', X.ml, 243, 26, 31); est(9, 0, [190,181,167]); d.text(`Atualizado a ${dataLonga(hoje())}`, X.mr, 272, { align:'right' });

  /* ── resumo ── */
  const t = geral(), cv = convidados(), fs = fases(), nt = fs.reduce((a,f) => a + f.t.length, 0), ot = fs.reduce((a,f) => a + f.feitas, 0), ps = pagamentos(), px = ps.find(p => !p.ok);
  cap('Resumo');
  numeros([[eur(orc()), 'orçamento total'], [eur(t.prev), 'previsto gastar'], [eur(Math.abs(t.folga)), t.folga < 0 ? 'acima do orçamento' : 'de folga', t.folga < 0]]);
  numeros([[eur(t.pago), 'já pago'], [eur(t.porPagar), 'contratado, por pagar'], [eur(t.porContratar), 'estimado, por contratar']]);
  numeros([[String(cv.sim), `pessoas confirmadas, ${cv.total} na lista`], [`${ot} de ${nt}`, 'tarefas tratadas'], [px ? eur(px.v) : 'Nenhum', px ? `próximo pagamento: ${px.r.d.forn || px.r.nome}${px.d ? ', ' + dataCurta(px.d) : ''}` : 'pagamento por fazer']]);
  sub('Para onde vai o dinheiro');
  tabela([['Secção',5],['Previsto',2,'d'],['Já pago',2,'d'],['Sugerido',3.4,'d']], SECCOES.map(s => [s, totais(rubricas(s.id)), sugerido(s)]).filter(([, x]) => x.prev || x.pago).map(([s, x, sg]) => [{ t:s.nome, peso:1 }, eur(x.prev), x.pago ? eur(x.pago) : '', sg ? { t:`${eur(Math.round(sg[0]))} a ${eur(Math.round(sg[1]))}`, s:s.par ? `com ${sec(s.par).nome.replace(/^./, k => k.toLowerCase())}` : '' } : ''])
    .concat([[{ t:'Total', peso:1 }, { t:eur(t.prev), peso:1 }, { t:eur(t.pago), peso:1 }, '']]));

  /* ── orçamento ── */
  cap('Orçamento', 'Todas as rubricas com valor, fornecedor ou pagamento marcado.');
  SECCOES.forEach(s => {
    const rs = rubricas(s.id), com = rs.filter(r => !r.na && (r.prev || r.d.forn || r.pag.length || r.d.cont)), sem = rs.filter(r => !r.na && !com.includes(r)), nao = rs.filter(r => r.na); if (!rs.length) return;
    sub(s.nome, totais(rs).prev ? eur(totais(rs).prev) : '');
    if (com.length) tabela([['Rubrica',4.6],['Fornecedor',3.6],['Estado',2.2],['Valor',2,'d']], com.map(r => [{ t:r.nome, s:[r.pp && r.prev ? `${eur(r.d.real ?? r.d.est)} por pessoa` : '', r.fora ? 'Fora do total' : '', r.d.nota || r.d.x || ''].filter(Boolean).join('. ') }, { t:r.d.forn, s:r.d.cont }, !r.prev ? '' : r.real == null ? 'Estimativa' : r.rl && !PORTAL.rl.certo ? `${eur(r.pago)} pagos` : r.pago >= r.real ? 'Tudo pago' : r.pago ? `${eur(r.pago)} pagos` : 'Contratado', { t:r.prev ? eur(r.prev) : 'Sem valor', peso:1 }]), false, 3 + (sem.length ? 11 : 0) + (nao.length ? 6 : 0));
    if (sem.length) texto(`Por decidir: ${sem.map(r => r.nome).join(', ')}.`, { tam:8.5, cor:X.leve, dep:1 });
    if (nao.length) texto(`Fora dos planos: ${nao.map(r => r.nome).join(', ')}.`, { tam:8.5, cor:X.leve, dep:1 });
  });

  if (ps.length) {
    cap('Pagamentos', `Faltam ${eur(ps.filter(p => !p.ok).reduce((a,p) => a + (p.v||0), 0))} em pagamentos marcados.`);
    tabela([['Data',2.8],['Fornecedor',4.6],['Estado',2],['Valor',2,'d']], ps.map(p => { const at = !p.ok && p.d && p.d < hoje(); return [p.d ? dataLonga(p.d).replace(/ de /g, ' ') : p.q ? p.q.replace(/^./, c => c.toUpperCase()) : 'Sem data', { t:p.r.d.forn || p.r.nome, s:p.r.d.forn ? p.n || p.r.nome : '' }, p.ok ? { t:'Pago', cor:X.ouro, peso:1 } : at ? { t:'Em atraso', cor:X.mal, peso:1 } : 'Por pagar', { t:eur(p.v), peso:1 }] }));
  }

  const comps = S.comp.filter(k => k.p.length);
  if (comps.length) {
    cap('Propostas', 'Os orçamentos que compararam para cada serviço.');
    comps.forEach(k => {
      const cm = k.p.filter(p => p.v != null && p.v !== ''), min = cm.length ? Math.min(...cm.map(p => totalProp(k, p))) : 0;
      sub(k.n, '', 34);
      tabela([['Fornecedor',3.2],['Inclui',5],['Valor',2.8,'d']], k.p.map(p => { const tem = cm.includes(p), v = totalProp(k, p); return [{ t:p.f || 'Sem nome', peso:1, s:k.esc === p.id ? 'Escolhida' : '' }, { t:p.s.join(', '), s:p.x }, { t:tem ? eur(v) : 'Sem valor', peso:1, s:[ppDe(k) && tem ? `${eur(p.v)} por pessoa` : '', !tem || cm.length < 2 ? '' : v === min ? 'A mais barata' : `Mais ${eur(v - min)}${pctDe(v - min, min)}`].filter(Boolean).join('. ') }] }));
    });
  }

  /* ── convidados, mesas e planta ── */
  const nomes = nomesMesas();
  if (S.g.length) {
    cap('Convidados', `${pl(cv.ad, 'adulto', 'adultos')} e ${pl(cv.cr, 'criança', 'crianças')} na lista${cv.veg ? `, ${pl(cv.veg, 'vegetariano', 'vegetarianos')}` : ''}. Confirmados: ${cv.sim}. Sem resposta: ${cv.env}. Por convidar: ${cv.por}. Não vêm: ${cv.nao}.`);
    tabela([['Convidado',4.6],['Pessoas',2.8],['Mesa',2.4],['Resposta',2.1]], S.g.map(g => [{ t:g.n, peso:1, s:[g.veg && pl(g.veg, 'vegetariano', 'vegetarianos'), g.x, g.t].filter(Boolean).join(', ') }, [g.a && pl(g.a, 'adulto', 'adultos'), g.c && pl(g.c, 'criança', 'crianças')].filter(Boolean).join(', '), g.e === 'nao' ? '' : nomes.includes(g.m) ? nomeMesa(g.m) : 'Sem mesa', { t:ESTADOS[g.e], cor:g.e === 'sim' ? X.ouro : X.leve, peso:g.e === 'sim' }]));
  }
  const cheias = nomes.filter(n => n === 'Noivos' ? sentados(n).length : ocupados(n));
  if (cheias.length) {
    cap('Mesas', 'Quem fica em cada mesa. Inclui quem ainda não confirmou.');
    tabela([['Mesa',2.4],['Quem fica',6.4],['Lugares',1.8,'d']], (cheias.includes('Noivos') ? cheias : ['Noivos', ...cheias]).map(n => { const q = ocupados(n), N = capDe(n); return [{ t:nomeMesa(n), peso:1 }, [...(n === 'Noivos' ? [nc] : []), ...(n === 'Staff' ? staff().map(x => `${x.n} (${x.q})`) : sentados(n).map(g => `${g.n} (${gente(g)})`))].join(', '), { t:`${q} de ${N}`, cor:q > N ? X.mal : null, peso:q > N, s:q > N ? `${q - N} a mais` : '' }] }));
    /* a planta usa o mesmo desenho da página, passado para linhas do PDF */
    const s = sala(), k = Math.min(L / LARG, 235 / s.h), ox = X.ml + (L - LARG * k) / 2;
    sub('Planta da sala', '', Math.min(250, s.h * k + 22)); const oy = y;
    const svg = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${s.el.map(e => `<g transform="translate(${e.x} ${e.y})">${desenhoZona(e)}</g>`).join('')}${nomes.map(n => `<g transform="translate(${s.pos[n].x} ${s.pos[n].y})">${desenhoNaPlanta(n, s.pos[n])}</g>`).join('')}</svg>`, 'image/svg+xml').documentElement;
    d.setDrawColor(...X.linha); d.setLineWidth(.3); d.rect(ox, oy, LARG * k, s.h * k);
    const anda = (no, x0, y0, g) => [...no.children].forEach(e => {
      const tr = e.getAttribute('transform') || '', mv = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr), ro = /rotate\(([-\d.]+)\)/.exec(tr), num = a => +(e.getAttribute(a) || 0), cl = e.getAttribute('class') || '';
      const gg = g + (ro ? +ro[1] : 0), r = gg * Math.PI / 180, co = Math.round(Math.cos(r)), se = Math.round(Math.sin(r));
      const P = (a, b) => [ox + (x0 + a * co - b * se) * k, oy + (y0 + a * se + b * co) * k];
      if (e.tagName === 'g') return anda(e, x0 + (mv ? +mv[1] : 0), y0 + (mv ? +mv[2] : 0), gg);
      const zona = cl.includes('zona'), vazio = /\bv\b/.test(cl);
      if (e.tagName === 'text') {
        const tam = /\bnu\b/.test(cl) ? 30 : /\bno\b/.test(cl) ? 19 : /\bqt\b/.test(cl) ? 17 : 18; est(tam * k / .3528, !/qt|zt/.test(cl), cl.includes('cheia') ? X.mal : cl.includes('zt') ? X.leve : X.tinta);
        const s0 = e.textContent, w = d.getTextWidth(s0) / k, [tx, ty] = P(-w / 2, num('y') + tam * .35); return d.text(s0, tx, ty, { angle:-gg });
      }
      d.setFillColor(...(vazio ? [255,255,255] : zona ? [246,244,239] : cl.includes('tampo') ? [247,242,232] : X.ouro)); d.setDrawColor(...(vazio || zona ? [167,157,139] : X.ouro)); d.setLineWidth(.22);
      if (e.tagName === 'circle') { const [cx, cy] = P(num('cx'), num('cy')); d.circle(cx, cy, num('r') * k, 'FD') }
      else { const a = P(num('x'), num('y')), b = P(num('x') + num('width'), num('y') + num('height')); d.roundedRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), 12 * k, 12 * k, 'FD') }
    });
    anda(svg, 0, 0, 0); y = oy + s.h * k + 3; texto('Disposição de orientação, sem medidas. Em cada mesa: pessoas sentadas / lugares.', { tam:8.2, cor:X.leve });
  }

  const em = ementaToda().map(({ k, t, l }) => [k.startsWith('s') && S.ementaX.sec.find(x => x.id === k)?.n || t, l.filter(([i]) => S.ementa[i]?.trim()).map(([i, n]) => [S.ementaX.it.find(x => x.id === i)?.n || n, S.ementa[i]])]).filter(([, l]) => l.length);
  if (em.length) { cap('Ementa'); em.forEach(([n, l]) => { sub(n); tabela([['',3],['',7]], l.map(([a, b]) => [{ t:a, cor:X.leve }, b]), true) }) }

  /* ── tarefas, notas e dia ── */
  cap('Tarefas', `${ot} de ${nt} tratadas.`);
  fs.filter(f => f.t.length).forEach(f => { sub(f.n, f.atraso ? 'Em atraso' : f.feitas === f.t.length ? 'Concluída' : f.ate ? `Até ${dataCurta(f.ate)}` : ''); tabela([['',8],['',2,'d']], f.t.map(x => [{ t:x.txt, s:x.d ? dataLonga(x.d) : '' }, feito(x.ok)]), true) });
  if (S.notas.length || S.rasc?.trim()) {
    cap('Apontamentos');
    const ns = [...S.notas].sort((a,b) => !!a.ok - !!b.ok || (b.q||'').localeCompare(a.q||'')).map(n => [{ t:n.t, s:n.q ? new Date(n.q).toLocaleString('pt-PT', { day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit' }) : 'Sem dia registado' }, n.ok ? { t:'Tratado', cor:X.ouro, peso:1 } : { t:'Por tratar', cor:X.leve }]);
    if (S.rasc?.trim()) ns.unshift([{ t:S.rasc, s:'Escrito, mas ainda não guardado como apontamento' }, '']);
    tabela([['',8],['',2,'d']], ns, true);
  }
  const gu = S.guiao.filter(g => g.m?.trim() || g.h), re = [['receber','Quem recebe os convidados'],['envelopes','Quem guarda os envelopes'],['entrada','Hora de entrada na sala'],['fim','Hora prevista de fim']].filter(([k]) => S.resp[k]?.trim());
  if (gu.length) { cap('O dia', 'Os horários de cada momento.'); tabela([['Hora',1.7],['Momento',5],['Responsável',2.6],['Local ou notas',3]], gu.map(g => [{ t:g.h || 'Por marcar', peso:!!g.h, cor:g.h ? null : X.leve }, g.m, g.r, g.l])) }
  if (re.length) { if (!gu.length) cap('O dia'); sub('Responsáveis'); tabela([['',4],['',6]], re.map(([k, n]) => [{ t:n, cor:X.leve }, { t:S.resp[k], peso:1 }]), true) }

  if (!musVazia()) {
    const u = mus(); cap('Músicas', 'A música de cada momento, para o DJ ou a banda.');
    musCheias().forEach(g => { sub(g.t); tabela([['Hora',1.3],['Momento',3.4],['Música',6]], g.l.map(i => [i.h, { t:i.n, cor:X.leve }, { t:i.v, peso:1 }]), true) });
    ['sim','nao'].filter(q => u[q].length).forEach(q => { sub(LISTASM[q][0]); tabela([['',1]], u[q].map(i => [i.t]), true) });
    if (u.notas?.trim() || u.lista?.trim()) { sub('Estilos e notas'); if (u.notas?.trim()) texto(u.notas); if (u.lista?.trim()) texto(`Playlist: ${u.lista}`) }
  }

  const n = d.getNumberOfPages();
  for (let i = 2; i <= n; i++) { d.setPage(i); est(8, 0, X.leve); d.text(d.splitTextToSize(nc, 100)[0], X.ml, 14); d.text(caps[i] || '', X.mr, 14, { align:'right' }); d.text('RL Photo Video', X.ml, 287); d.text(`${i} de ${n}`, X.mr, 287, { align:'right' }) }
  d.setProperties({ title:`Casamento ${nc}`, author:'RL Photo Video', subject:'O nosso casamento, orçamento e organização do casamento' });
  return { d, n, nome:`Casamento ${nc}`.replace(/[\\/:*?"<>|]/g, '').slice(0, 90).trim() + '.pdf' };
}

let aExportar = false;
A.exportar = async () => {
  if (aExportar) return; aExportar = true; document.body.classList.add('a-exportar'); avisar('A preparar o PDF');
  try { const { d, n, nome } = await fazerPdf(); d.save(nome); avisar(`PDF descarregado, com ${n} páginas`) }
  catch (e) { console.error(e); avisar('Não foi possível criar o PDF. Tentem outra vez.') }
  finally { aExportar = false; document.body.classList.remove('a-exportar') }
};
