/* Comparar propostas: valores e serviços lado a lado, com a diferença já calculada. */
if (!S.comp) S.comp = [];
const chaveS = s => s.trim().toLowerCase();
/* Propostas para a mesma rubrica (ou com o mesmo nome) ficam sempre juntas, lado a lado */
const chaveC = c => c.r || 'n:' + chaveS(c.n || '');
function juntarComps() {
  const m = new Map();
  S.comp = S.comp.filter(c => { const k = chaveC(c), a = m.get(k); if (!a) { m.set(k, c); return true } a.p.push(...c.p); if (!a.esc) a.esc = c.esc; return false });
}
juntarComps();
const compDe = id => S.comp.find(c => c.id === id);
const ppDe = c => !!(c.r && rubrica(c.r)?.pp);
const totalProp = (c, p) => (p.v || 0) * (ppDe(c) ? pessoas() : 1);
function servicosDe(c) {
  const m = new Map(); c.p.forEach(p => p.s.forEach(s => { if (!m.has(chaveS(s))) m.set(chaveS(s), s.trim()) })); return [...m.entries()];
}
const tem = (p, k) => p.s.some(s => chaveS(s) === k);
const pctDe = (a, b) => b ? ` (${Math.round(a / b * 100)}%)` : '';

function propostasVista() {
  const novo = `<button class="bt cheio" data-a="prop-ficha" data-id="|">${ic('mais')}Proposta</button>`;
  if (!S.comp.length) return `<div class="solta vazio-c"><h2>Ainda não estão a comparar nada</h2><p>Juntem dois ou três orçamentos para o mesmo serviço, por exemplo três DJ ou duas floristas. Fica tudo lado a lado, com a diferença de preço e o que cada um inclui.</p>${novo}</div>`;
  return `<div class="cmp-topo"><p>As propostas para o mesmo serviço ficam lado a lado. Ao escolherem uma, o valor e o fornecedor passam para o orçamento.</p>${novo}</div>` + S.comp.map(c => {
    const ps = c.p, tot = ps.map(p => totalProp(c, p)), com = ps.filter(p => p.v != null && p.v !== ''), sv = servicosDe(c), pp = ppDe(c), r = c.r && rubrica(c.r);
    const min = com.length ? com.reduce((a,p) => totalProp(c,p) < totalProp(c,a) ? p : a) : null, max = com.length ? com.reduce((a,p) => totalProp(c,p) > totalProp(c,a) ? p : a) : null, maxV = max ? totalProp(c, max) : 0;
    const nome = p => esc(p.f || 'Sem nome'), resumo = com.length > 1 && min !== max
      ? `A mais barata é <b>${nome(min)}</b>, com ${eur(totalProp(c,min))}. Entre a mais barata e a mais cara há <b>${eur(totalProp(c,max) - totalProp(c,min))}</b> de diferença.`
      : com.length > 1 ? 'Todas custam o mesmo.' : 'Juntem pelo menos duas propostas para ver a diferença.';
    const dif = p => {
      if (p.v == null || p.v === '' || !min || com.length < 2) return '';
      const d = totalProp(c,p) - totalProp(c,min), mais = sv.filter(([k]) => tem(p,k) && !tem(min,k)).map(x => x[1]), menos = sv.filter(([k]) => !tem(p,k) && tem(min,k)).map(x => x[1]);
      return p === min ? `<b class="dm">Mais barata</b>` : `<b class="dv">${d ? `Mais ${eur(d)}${pctDe(d, totalProp(c,min))}` : 'Mesmo valor'}</b><span>do que ${nome(min)}</span>${mais.length ? `<span class="di">Inclui a mais: ${mais.map(esc).join(', ')}</span>` : ''}${menos.length ? `<span class="dn">Não inclui: ${menos.map(esc).join(', ')}</span>` : ''}`;
    };
    return `<section class="cmp"><div class="cab"><div><h2>${esc(c.n)}</h2><span>${r ? `Fica no orçamento em «${esc(r.nome)}»` : 'Sem rubrica ligada'}${pp ? `, valores por pessoa × ${pessoas()}` : ''}</span></div><div class="bts"><button class="bt" data-a="prop-ficha" data-id="${c.id}|">${ic('mais')}Proposta</button><button class="bt" data-a="comp-ficha" data-id="${c.id}">Editar</button></div></div>
      ${ps.length ? `<p class="cmp-r">${resumo}</p><div class="cards" style="--n:${ps.length}">${ps.map((p,i) => { const e = c.esc === p.id, sem = p.v == null || p.v === '';
        const inc = sv.filter(([k]) => tem(p,k)), falta = sv.filter(([k]) => !tem(p,k)), extra = min && p !== min ? new Set(sv.filter(([k]) => tem(p,k) && !tem(min,k)).map(x => x[0])) : new Set();
        return `<article class="card ${e ? 'esc' : ''}"><button class="ct" data-a="prop-ficha" data-id="${c.id}|${p.id}" aria-label="Alterar ${nome(p)}"><b>${nome(p)}</b>${e ? '<i>Escolhida</i>' : ''}</button>
          <p class="cv2"><b>${sem ? 'Sem valor' : eur(tot[i])}</b>${pp && !sem ? `<small>${eur(p.v)} por pessoa</small>` : ''}</p><span class="vb" aria-hidden="true"><i style="width:${maxV ? (tot[i] / maxV * 100).toFixed(1) : 0}%"></i></span>
          <div class="cd">${sem || com.length < 2 ? '' : p === min ? '<b class="dm">A mais barata</b>' : `<b>${totalProp(c,p) - totalProp(c,min) ? `Mais ${eur(totalProp(c,p) - totalProp(c,min))}${pctDe(totalProp(c,p) - totalProp(c,min), totalProp(c,min))}` : 'Mesmo valor'}</b><span>do que ${nome(min)}</span>`}</div>
          ${inc.length ? `<h4>Inclui</h4><ul>${inc.map(([k,n]) => `<li class="${extra.has(k) ? 'mx' : ''}"><span class="sim-i" aria-hidden="true">✓</span>${esc(n)}${extra.has(k) ? '<em>a mais</em>' : ''}</li>`).join('')}</ul>` : ''}
          ${falta.length ? `<h4>Não inclui</h4><ul class="fl">${falta.map(([,n]) => `<li><span aria-hidden="true">–</span>${esc(n)}</li>`).join('')}</ul>` : ''}
          ${p.x ? `<p class="nt">${esc(p.x)}</p>` : ''}
          <div class="cf">${e ? '<span class="ja">Escolhida</span>' : `<button class="bt ${i === 0 && !c.esc ? 'cheio' : ''}" data-a="prop-esc" data-id="${c.id}|${p.id}">Escolher</button>`}</div></article>` }).join('')}</div>` : '<p class="nada">Ainda sem propostas. Toquem em «Proposta» para juntar a primeira.</p>'}</section>`;
  }).join('');
}

/* fichas */
F.comp = id => {
  const c = compDe(id) || { n:'', r:'' };
  return cabFolha(id ? 'Editar comparação' : 'Nova comparação', 'O que estão a comparar. Ao ligarem a uma rubrica, a proposta escolhida passa para o orçamento.') + `<form data-f="comp" data-id="${id || ''}">
    <label class="campo"><span>O que estão a comparar</span><input name="n" required maxlength="60" value="${esc(c.n)}" placeholder="Ex.: DJ, florista, vestido" autocomplete="off"></label>
    <label class="campo"><span>Rubrica do orçamento</span><select name="r">${opc('', c.r, 'Nenhuma, por agora')}${SECCOES.map(s => `<optgroup label="${esc(s.nome)}">${rubricas(s.id).filter(r => !r.rl).map(r => opc(r.id, c.r, r.nome)).join('')}</optgroup>`).join('')}</select></label>
    <div class="bts fim"><button class="bt cheio">Guardar</button>${id ? `<button type="button" class="bt" data-a="comp-apagar" data-id="${id}">Apagar comparação</button>` : ''}</div></form>`;
};
F.prop = k => {
  const [cid, pid] = k.split('|'), c = compDe(cid);
  if (!c) return cabFolha('Nova proposta', 'Primeiro, para que serviço é. As propostas do mesmo serviço ficam lado a lado.') + `<label class="campo"><span>Serviço</span><select id="prop-r"><option value="">Escolham</option>${SECCOES.map(s => `<optgroup label="${esc(s.nome)}">${rubricas(s.id).filter(r => !r.rl).map(r => `<option value="${r.id}">${esc(r.nome)}${S.comp.some(x => x.r === r.id) ? ' (já tem propostas)' : ''}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  const p = c.p.find(x => x.id === pid) || { f:'', v:null, s:[], x:'' }, pp = ppDe(c);
  const sv = servicosDe(c), sug = sv.length ? '' : '<p class="nota">Escrevam um serviço por linha. Nas propostas seguintes basta tocar para marcar.</p>';
  return cabFolha(pid ? 'Editar proposta' : 'Nova proposta', esc(c.n)) + `<form data-f="prop" data-id="${k}">
    <div class="grelha"><label class="campo"><span>Fornecedor</span><input name="f" required maxlength="60" value="${esc(p.f)}" autocomplete="off"></label><label class="campo"><span>Valor${pp ? ' por pessoa' : ''}</span><input name="v" inputmode="decimal" value="${mostraNum(p.v)}" placeholder="0 €"></label></div>
    ${sv.length ? `<fieldset class="chips"><legend>O que inclui</legend>${sv.map(([key,n]) => `<label><input type="checkbox" name="s" value="${esc(n)}" ${tem(p,key) ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</fieldset>` : ''}
    <label class="campo"><span>${sv.length ? 'Outros serviços incluídos' : 'Serviços incluídos'}, um por linha</span><textarea name="novos" rows="3" placeholder="Ex.: Som e microfones&#10;Luz de pista"></textarea></label>${sug}
    <label class="campo"><span>Notas</span><textarea name="x" rows="2" maxlength="300" placeholder="Ex.: horas extra a 120 €, válido até março">${esc(p.x)}</textarea></label>
    <div class="bts fim"><button class="bt cheio">Guardar</button>${pid ? `<button type="button" class="bt" data-a="prop-apagar" data-id="${k}">Apagar proposta</button>` : ''}</div></form>`;
};
document.addEventListener('submit', e => {
  const f = e.target, k = f.dataset.id; if (f.dataset.f !== 'comp' && f.dataset.f !== 'prop') return; e.preventDefault();
  const fd = new FormData(f);
  if (f.dataset.f === 'comp') { let c = compDe(k); if (!c) S.comp.push(c = { id:novoId(), p:[] }); c.n = fd.get('n').trim(); c.r = fd.get('r'); juntarComps(); guardar(); if (k) fechar(); else abrir('prop', c.id + '|'); desenhar(); return }
  const [cid, pid] = k.split('|'), c = compDe(cid); if (!c) return; let p = c.p.find(x => x.id === pid); if (!p) c.p.push(p = { id:novoId() });
  const vistos = new Set(), s = [...fd.getAll('s'), ...String(fd.get('novos')).split('\n')].map(x => x.trim()).filter(x => x && !vistos.has(chaveS(x)) && vistos.add(chaveS(x)));
  Object.assign(p, { f:fd.get('f').trim(), v:lerNum(fd.get('v')), s, x:fd.get('x').trim() }); guardar(); fechar(); desenhar(); avisar(pid ? 'Proposta guardada' : `${p.f} junto às propostas`);
});
/* escolhido o serviço, a ficha passa a ser a da proposta, já com os serviços dos outros fornecedores */
document.addEventListener('change', e => { if (e.target.id !== 'prop-r' || !e.target.value) return; const r = e.target.value; let c = S.comp.find(x => x.r === r); if (!c) S.comp.push(c = { id:novoId(), n:rubrica(r).nome, r, p:[] }); abrir('prop', c.id + '|'); $('#folha [name=f]')?.focus() });
/* uma comparação que ficou sem propostas desaparece ao fechar a ficha */
dlg.addEventListener('close', () => { const n = S.comp.length; S.comp = S.comp.filter(c => c.p.length); if (S.comp.length !== n) { guardar(); desenhar() } });
Object.assign(A, {
  'comp-ficha'(d) { abrir('comp', d.id) },
  'prop-ficha'(d) { abrir('prop', d.id) },
  'comp-apagar'(d) { const i = S.comp.findIndex(c => c.id === d.id), c = S.comp[i]; S.comp.splice(i, 1); guardar(); fechar(); avisar('Comparação apagada', () => { S.comp.splice(i, 0, c); mexeu() }) },
  'prop-apagar'(d) { const [cid, pid] = d.id.split('|'), c = compDe(cid), i = c.p.findIndex(p => p.id === pid), p = c.p[i]; c.p.splice(i, 1); if (c.esc === pid) c.esc = ''; guardar(); fechar(); avisar('Proposta apagada', () => { c.p.splice(i, 0, p); mexeu() }) },
  'prop-esc'(d) {
    const [cid, pid] = d.id.split('|'), c = compDe(cid), p = c.p.find(x => x.id === pid), antes = c.esc, r0 = c.r ? JSON.stringify(S.r[c.r] || null) : null;
    c.esc = pid;
    if (c.r) { const r = S.r[c.r] ||= {}; if (p.v != null) r.real = p.v; r.forn = p.f; delete r.na }
    mexeu(); avisar(c.r ? `${p.f} escolhido. ${p.v != null ? eur(totalProp(c, p)) + ' no orçamento' : 'Falta o valor'}` : `${p.f} escolhido. Liguem a uma rubrica para entrar no orçamento`, () => { c.esc = antes; if (c.r) { const v = JSON.parse(r0); v ? S.r[c.r] = v : delete S.r[c.r] } mexeu() });
  },
});
/* na ficha da rubrica: atalho para as propostas ligadas */
const propsDaRubrica = id => { const l = S.comp.filter(c => c.r === id); return l.length ? `<p class="nota"><a class="lk" href="#orcamento/propostas" data-a="fechar">Comparar propostas: ${l.map(c => `${esc(c.n)} (${c.p.length})`).join(', ')}</a></p>` : '' };
