/* Músicas: a música de cada momento, as obrigatórias e as proibidas. Tudo numa folha para o DJ. */
const MUSICAS = [
  ['Cerimónia', [['ent1','',''],['ent2','',''],['aliancas','Troca das alianças','Ex.: instrumental, baixinho'],['assina','Assinaturas',''],['saida','Saída da cerimónia','Ex.: uma música alegre']]],
  ['Cocktail e jantar', [['cocktail','Ambiente do cocktail','Ex.: bossa nova, jazz'],['sala','Entrada dos noivos na sala','', /entrada dos noivos/i],['jantar','Ambiente do jantar','Ex.: acústico, sem letras muito altas'],['bolo','Corte do bolo','', /corte do bolo/i]]],
  ['Festa', [['danca','Primeira dança','Música, artista e versão', /primeira dan/i],['pais','Dança com os pais',''],['pista','Abertura da pista','A primeira música para todos', /abertura da pista/i],['ramo','Lançamento do ramo',''],['ultima','Última música da noite','', /fim da festa/i]]],
];
const LISTASM = { sim:['Não podem faltar','As que querem mesmo ouvir na pista.','Ex.: September, Earth, Wind & Fire'], nao:['Não tocar','Músicas, artistas ou estilos que não querem.','Ex.: músicas com coreografia'] };
/* m: textos por momento; x: momentos criados pelos noivos; sim e nao: listas de { id, t } */
const mus = () => { const u = S.musicas ||= {}; u.m ||= {}; u.x ||= []; u.sim ||= []; u.nao ||= []; return u };
/* nomes sem tratamento de HTML: quem desenha usa esc() */
const musToda = () => {
  const c = S.casal, nome = { ent1:c.b ? `Entrada de ${c.b}` : 'Primeira entrada', ent2:c.a ? `Entrada de ${c.a}` : 'Segunda entrada' };
  return MUSICAS.map(([t, l]) => ({ t, l:[...l.map(([k,n,ex,re]) => ({ k, n:nome[k] || n, ex, h:re && S.guiao.find(g => g.h && re.test(g.m))?.h || '' })), ...mus().x.filter(i => i.s === t).map(i => ({ k:i.id, n:i.n, ex:'', h:'', seu:true }))] }));
};
const musCheias = () => musToda().map(g => ({ t:g.t, l:g.l.filter(i => mus().m[i.k]?.trim()).map(i => ({ ...i, v:mus().m[i.k].trim() })) })).filter(g => g.l.length);
const musVazia = () => { const u = mus(); return !musCheias().length && !u.sim.length && !u.nao.length && !u.lista?.trim() && !u.notas?.trim() };
const segDia = s => segmentos('dia', s, [['','Horários'],['musicas','Músicas']]);

function musicasVista() {
  const u = mus();
  return titulo('O dia', 'A música de cada momento, para entregar ao DJ ou à banda.', '<a class="bt cheio" href="#dia/dj">Folha para o DJ</a>') + segDia('musicas') +
    musToda().map(({ t, l }) => `<section class="ement"><div class="cab"><h2>${t}</h2></div><div class="solta">${l.map(i => `<div class="ec">${i.seu ? `<button class="ex" data-a="mus-tirar" data-id="${i.k}" aria-label="Apagar ${esc(i.n)}">${ic('x')}</button>` : ''}<label class="campo"><span>${esc(i.n)}${i.h ? `<em>${esc(i.h)}</em>` : ''}</span><textarea rows="1" maxlength="300" data-v="musicas.m.${i.k}" placeholder="${i.ex || 'Música e artista'}">${esc(u.m[i.k])}</textarea></label></div>`).join('')}<form class="linha" data-f="mus-momento" data-id="${t}"><input name="n" required maxlength="50" autocomplete="off" aria-label="Novo momento em ${t}" placeholder="Outro momento, ex.: ${{ 'Cerimónia':'comunhão', 'Cocktail e jantar':'vídeo dos noivos', 'Festa':'surpresa dos amigos' }[t]}"><button class="bt">Acrescentar</button></form></div></section>`).join('') +
    `<div class="mus-l">${Object.entries(LISTASM).map(([q,[n,d,ex]]) => `<section class="ement"><h2>${n}</h2><div class="solta"><p>${d}</p>${u[q].length ? `<ul>${u[q].map(i => `<li><span>${esc(i.t)}</span><button class="ex" data-a="mus-fora" data-id="${i.id}" data-n="${q}" aria-label="Tirar ${esc(i.t)}">${ic('x')}</button></li>`).join('')}</ul>` : ''}<form class="linha" data-f="mus-lista" data-id="${q}"><input name="n" required maxlength="120" autocomplete="off" aria-label="${n}" placeholder="${ex}"><button class="bt">Juntar</button></form></div></section>`).join('')}</div>
    <section class="ement"><h2>Para o DJ saber</h2><div class="solta"><label class="campo"><span>Estilos e notas</span><textarea rows="2" maxlength="1000" data-v="musicas.notas" placeholder="Ex.: anos 80 e 90, música portuguesa depois da meia-noite, nada de pedidos ao microfone">${esc(u.notas)}</textarea></label><label class="campo"><span>Link da vossa playlist, se tiverem</span><textarea rows="1" maxlength="400" inputmode="url" data-v="musicas.lista" placeholder="Spotify, YouTube ou outra">${esc(u.lista)}</textarea></label></div></section>
    <p class="nota">Fica guardado enquanto escrevem. Podem colar várias músicas de uma vez nas listas, uma por linha. As horas vêm do separador Horários.</p>`;
}
/* junta uma ou várias linhas, sem repetir nem contradizer a outra lista */
function juntarMus(q, linhas) {
  const u = mus(), o = q === 'sim' ? 'nao' : 'sim', ch = t => sem(t).replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), tem = (l, t) => l.some(i => ch(i.t) === ch(t)), novas = []; let rep = 0, contra = 0;
  linhas.map(t => t.trim().slice(0, 120)).filter(Boolean).forEach(t => { if (tem(u[q], t)) rep++; else if (tem(u[o], t)) contra++; else { const i = { id:novoId(), t }; u[q].push(i); novas.push(i) } });
  mexeu(); document.querySelector(`[data-f=mus-lista][data-id=${q}] input`)?.focus({ preventScroll:true });
  const av = [novas.length > 1 && `${novas.length} músicas juntas`, rep && (rep === 1 ? 'Uma já estava na lista' : `${rep} já estavam na lista`), contra && `${contra === 1 ? 'Uma está' : contra + ' estão'} em «${LISTASM[o][0]}» e não ${contra === 1 ? 'entrou' : 'entraram'}`].filter(Boolean).join('. ');
  if (av) avisar(av, novas.length > 1 && (() => { u[q] = u[q].filter(i => !novas.includes(i)); mexeu() }));
}
document.addEventListener('submit', e => {
  const f = e.target, q = f.dataset.f; if (q !== 'mus-momento' && q !== 'mus-lista') return; e.preventDefault();
  const n = f.elements.n.value.trim(); if (!n) return;
  if (q === 'mus-lista') return juntarMus(f.dataset.id, [n]);
  const id = 'x' + novoId(); mus().x.push({ id, s:f.dataset.id, n }); mexeu();
  const c = document.querySelector(`[data-v="musicas.m.${id}"]`); c?.focus({ preventScroll:true }); c?.scrollIntoView({ block:'center' });
});
document.addEventListener('paste', e => {
  const f = e.target.closest?.('[data-f=mus-lista]'), l = f && e.clipboardData.getData('text').split(/\r?\n/).filter(t => t.trim()); if (!l || l.length < 2) return;
  e.preventDefault(); juntarMus(f.dataset.id, l);
});
A['mus-tirar'] = d => { const u = mus(), k = u.x.findIndex(i => i.id === d.id), [i] = u.x.splice(k, 1), v = u.m[i.id]; delete u.m[i.id]; mexeu(); avisar(`${i.n}: apagado`, () => { u.x.splice(k, 0, i); if (v) u.m[i.id] = v; mexeu() }) };
A['mus-fora'] = d => { const l = mus()[d.n], k = l.findIndex(i => i.id === d.id), [i] = l.splice(k, 1); mexeu(); avisar(`${i.t}: fora da lista`, () => { l.splice(k, 0, i); mexeu() }) };

function djVista() {
  const u = mus(), c = S.casal, nc = `${c.a || 'Noivos'}${c.b ? ` e ${c.b}` : ''}`, volta = `<a class="volta" href="#dia/musicas">${ic('volta')}Músicas</a>`, sb = 'Com a música de cada momento, as obrigatórias e as proibidas.';
  if (musVazia()) return volta + titulo('Folha para o DJ', sb) + '<p class="nota">Ainda não escolheram músicas. <a class="lk" href="#dia/musicas">Escolher agora</a></p>';
  const lista = q => u[q].length ? `<div><h4>${LISTASM[q][0]}</h4><ul>${u[q].map(i => `<li><span>${esc(i.t)}</span></li>`).join('')}</ul></div>` : '';
  return volta + titulo('Folha para o DJ', sb, '<div class="dois"><button class="bt" data-a="copiar-dj">Copiar texto</button><button class="bt cheio" data-a="imprimir">Imprimir ou guardar em PDF</button></div>') +
    `<article class="papel dj"><header><div><h2>${esc(nc)}</h2><p>${c.data ? dataLonga(c.data) : 'Data por marcar'}${c.local ? `, ${esc(c.local)}` : ''}</p></div><p>Músicas<br>Atualizado a ${dataLonga(hoje())}</p></header>
    ${musCheias().map(g => `<section><h3>${g.t}</h3><table><tbody>${g.l.map(i => `<tr><td>${i.h ? esc(i.h) : ''}</td><td>${esc(i.n)}</td><td>${esc(i.v)}</td></tr>`).join('')}</tbody></table></section>`).join('')}
    ${u.sim.length || u.nao.length ? `<section><div class="pm">${lista('sim')}${lista('nao')}</div></section>` : ''}
    ${u.notas?.trim() || u.lista?.trim() ? `<section><h3>Estilos e notas</h3>${u.notas?.trim() ? `<p>${esc(u.notas.trim())}</p>` : ''}${u.lista?.trim() ? `<p>Playlist: ${esc(u.lista.trim())}</p>` : ''}</section>` : ''}</article>`;
}
A['copiar-dj'] = async () => {
  const u = mus(), c = S.casal, bl = (n, l) => l.length ? ['', n.toUpperCase(), ...l] : [];
  const t = [`Músicas: ${c.a || 'Noivos'}${c.b ? ` e ${c.b}` : ''}`, [c.data && dataLonga(c.data), c.local].filter(Boolean).join(', '), ...musCheias().flatMap(g => bl(g.t, g.l.map(i => `${i.h ? i.h + '  ' : ''}${i.n}: ${i.v}`))), ...['sim','nao'].flatMap(q => bl(LISTASM[q][0], u[q].map(i => `- ${i.t}`))), ...bl('Estilos e notas', [u.notas?.trim(), u.lista?.trim() && `Playlist: ${u.lista.trim()}`].filter(Boolean))].join('\n');
  try { await navigator.clipboard.writeText(t); avisar('Músicas copiadas. Colem no WhatsApp ou no email.') } catch { avisar('O browser não deixou copiar') }
};
