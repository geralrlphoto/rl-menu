/* Ementa: o que escolheram para o jantar, os vinhos e o bolo. Vai também na folha para a quinta. */
const EMENTA = [
  ['Pratos', [['entrada','Entrada','Ex.: folhado de queijo de cabra com mel'],['sopa','Sopa','Ex.: creme de legumes'],['peixe','Prato de peixe','Ex.: bacalhau com broa'],['carne','Prato de carne','Ex.: lombo de novilho com batata gratinada'],['veg','Prato vegetariano','Ex.: risoto de cogumelos'],['criancas','Menu das crianças','Ex.: bifinhos com arroz e batata frita'],['sobremesa','Sobremesa','Ex.: gelado com frutos vermelhos'],['ceia','Ceia','Ex.: caldo verde e bifanas']]],
  ['Vinhos e bebidas', [['branco','Vinho branco',''],['tinto','Vinho tinto',''],['espumante','Espumante',''],['bebidas','Outras bebidas','Ex.: águas, sumos, cerveja, bar aberto']]],
  ['Bolo dos noivos', [['massa','Massa','Escolham em baixo ou escrevam',['Pão de ló','Baunilha','Chocolate','Red velvet','Cenoura','Limão','Amêndoa']],['recheio','Recheios','Escolham em baixo ou escrevam',['Doce de ovos','Frutos vermelhos','Chocolate','Brigadeiro','Creme de pasteleiro','Caramelo salgado','Chantilly']],['cobertura','Cobertura','Ex.: pasta de açúcar, buttercream'],['bolonotas','Andares, decoração e notas','Ex.: 3 andares, flores naturais']]],
];
if (!S.ementa) S.ementa = {};
/* secções e campos criados pelos noivos: o texto fica em S.ementa, como os outros */
const extraEm = () => S.ementaX ||= { sec:[], it:[] };
const ementaToda = () => {
  const x = extraEm(), seus = k => x.it.filter(i => i.s === k).map(i => [i.id, esc(i.n), '', null, true]);
  return [...EMENTA.map(([t, l]) => ({ k:t, t, l:[...l, ...seus(t)] })), ...x.sec.map(s => ({ k:s.id, t:esc(s.n), l:seus(s.id), sua:true }))];
};
const partesEm = k => (S.ementa[k] || '').split(',').map(x => x.trim()).filter(Boolean);
function ementaVista() {
  const c = convidados(), aj = { veg:c.veg && pl(c.veg, 'vegetariano na lista', 'vegetarianos na lista'), criancas:c.cr && pl(c.cr, 'criança na lista', 'crianças na lista') };
  return ementaToda().map(({ k:ks, t, l, sua }) => `<section class="ement"><div class="cab"><h2>${t}</h2>${sua ? `<button class="lk" data-a="em-tirar-sec" data-id="${ks}" aria-label="Apagar a secção ${t}">Apagar secção</button>` : ''}</div><div class="solta">${l.map(([k,n,ex,ops,seu]) => `<div class="ec">${seu ? `<button class="ex" data-a="em-tirar" data-id="${k}" aria-label="Apagar ${n}">${ic('x')}</button>` : ''}<label class="campo"><span>${n}${aj[k] ? `<em>${aj[k]}</em>` : ''}</span><textarea rows="1" maxlength="400" data-v="ementa.${k}" placeholder="${ex}">${esc(S.ementa[k])}</textarea></label>${ops ? `<div class="sug" role="group" aria-label="Sugestões: ${n}">${ops.map(o => `<button class="bt" data-a="bolo" data-id="${k}" data-n="${o}" aria-pressed="${partesEm(k).includes(o)}">${o}</button>`).join('')}</div>` : ''}</div>`)  .join('')}<form class="linha" data-f="em-campo" data-id="${ks}"><input name="n" required maxlength="50" autocomplete="off" aria-label="Novo campo em ${t}" placeholder="Outro, ex.: ${({ 'Pratos':'queijos', 'Vinhos e bebidas':'cocktail', 'Bolo dos noivos':'topo do bolo' })[ks] || 'canapés'}"><button class="bt">Acrescentar</button></form></div></section>`).join('') +
    `<section class="ement nova-s"><h2>Falta alguma secção?</h2><form class="linha" data-f="em-sec"><input name="n" required maxlength="50" autocomplete="off" aria-label="Nome da nova secção" placeholder="Ex.: Cocktail de boas-vindas"><button class="bt cheio">Criar secção</button></form></section>` +
    '<p class="nota">Fica guardado enquanto escrevem e aparece na folha para a quinta.</p>';
}
A.bolo = d => { const l = partesEm(d.id); S.ementa[d.id] = (l.includes(d.n) ? l.filter(x => x !== d.n) : [...l, d.n]).join(', '); mexeu(); document.querySelector(`[data-a=bolo][data-id="${d.id}"][data-n="${d.n}"]`)?.focus({ preventScroll:true }) };
document.addEventListener('submit', e => {
  const f = e.target, q = f.dataset.f; if (q !== 'em-campo' && q !== 'em-sec') return; e.preventDefault();
  const n = f.elements.n.value.trim(), x = extraEm(), id = 'x' + novoId(); if (!n) return;
  if (q === 'em-campo') x.it.push({ id, s:f.dataset.id, n });
  else { const s = 's' + novoId(); x.sec.push({ id:s, n }); x.it.push({ id, s, n:'O que escolheram' }) }
  mexeu(); const c = document.querySelector(`[data-v="ementa.${id}"]`); c?.focus({ preventScroll:true }); c?.scrollIntoView({ block:'center' });
});
const apagarEm = (it, sec) => {
  const x = extraEm(), antes = JSON.stringify(x), txt = it.map(i => [i.id, S.ementa[i.id]]);
  x.it = x.it.filter(i => !it.includes(i)); if (sec) x.sec = x.sec.filter(s => s !== sec); it.forEach(i => delete S.ementa[i.id]);
  mexeu(); avisar(`${sec ? sec.n : it[0].n}: apagado`, () => { S.ementaX = JSON.parse(antes); txt.forEach(([k,v]) => { if (v) S.ementa[k] = v }); mexeu() });
};
A['em-tirar'] = d => apagarEm(extraEm().it.filter(i => i.id === d.id));
A['em-tirar-sec'] = d => apagarEm(extraEm().it.filter(i => i.s === d.id), extraEm().sec.find(s => s.id === d.id));
/* só entra na folha o que já foi escolhido */
function ementaFolha() {
  const g = ementaToda().map(({ t, l }) => [t, l.filter(([k]) => S.ementa[k]?.trim())]).filter(([, l]) => l.length);
  return g.length ? `<section><h3>Ementa</h3><div class="pm">${g.map(([t, l]) => `<div><h4>${t}</h4><dl>${l.map(([k,n]) => `<dt>${n}</dt><dd>${esc(S.ementa[k].trim())}</dd>`).join('')}</dl></div>`).join('')}</div></section>` : '';
}
