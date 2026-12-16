/* Arranque do guia. Sozinho (localhost) guarda no browser; dentro do portal (?ref=CAS_…) guarda na base de dados,
   pela rota /api/guia-orcamento, para os dois noivos verem o mesmo em qualquer aparelho.
   Lê uma vez ao abrir, só escreve quando muda e não fica a perguntar: ao voltar ao separador confirma a versão. */
(() => {
  const V = '44', REF = (new URLSearchParams(location.search).get('ref') || '').toUpperCase();
  const FICH = ['dados', 'app', 'graficos', 'ementa', 'musicas', 'propostas', 'folha', 'planta', 'exportar'];
  const carregar = () => FICH.forEach(f => { const s = document.createElement('script'); s.src = `${f}.js?v=${V}`; s.async = false; document.body.append(s) });
  const recado = (t, b) => { document.querySelector('#vista').innerHTML = `<div class="solta vazio-c"><h2>${t}</h2>${b ? '<button class="bt cheio" id="de-novo">Tentar outra vez</button>' : ''}</div>`; document.querySelector('#de-novo')?.addEventListener('click', () => top.location.reload()) };
  if (!REF) return ['localhost', '127.0.0.1'].includes(location.hostname) ? carregar() : recado('Abram esta página a partir do vosso portal.');

  document.documentElement.classList.add('embutido');
  const URLA = '/api/guia-orcamento', PEND = 'rl-guia-' + REF, copia = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  /* texto com as chaves por ordem: a base de dados devolve-as noutra ordem */
  const tx = x => JSON.stringify(x, (k, v) => obj(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
  const comId = l => Array.isArray(l) && l.every(i => obj(i) && i.id);
  /* junta o que mudou aqui com o que mudou no outro aparelho, a partir da última versão comum */
  const fundir = (b, m, d) => {
    if (tx(m) === tx(b)) return d; if (tx(d) === tx(b)) return m;
    if (m === undefined) return d; if (d === undefined) return m;
    if (obj(m) && obj(d)) { const r = {}; new Set([...Object.keys(d), ...Object.keys(m)]).forEach(k => { const v = fundir(obj(b) ? b[k] : undefined, m[k], d[k]); if (v !== undefined) r[k] = v }); return r }
    if (comId(m) && comId(d)) { const por = (l, id) => Array.isArray(l) ? l.find(i => i.id === id) : undefined; return [...new Set([...d, ...m].map(i => i.id))].map(id => fundir(por(b, id), por(m, id), por(d, id))).filter(Boolean) }
    return m;
  };
  const P = window.PORTAL = { ref:REF, foto:'', rl:null };
  let versao = 0, base = null, inicio = null, primeiro = null, sujo = false, aEnviar = false, rel = null, falhas = 0, redesenhar = false;
  const estado = (q, t) => { const e = document.querySelector('#estado'); if (e) { e.dataset.q = q; e.textContent = t } };
  const pendente = () => { try { sujo ? localStorage.setItem(PEND, JSON.stringify({ base, estado:S })) : localStorage.removeItem(PEND) } catch {} };
  const aEscrever = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.querySelector('dialog').open;
  const aplicar = novo => { S = novo; if (aEscrever()) redesenhar = true; else { redesenhar = false; desenhar() } };
  addEventListener('focusout', () => setTimeout(() => { if (redesenhar && !aEscrever()) { redesenhar = false; desenhar() } }, 60));

  P.inicial = () => { const s = vazio(); Object.assign(s.casal, inicio.casal); return s };
  /* pagamentos à RL: vêm sempre do portal, nunca se guardam no guia */
  const novosRL = rl => rl !== undefined && tx(rl) !== tx(P.rl) && (P.rl = rl, true);
  P.comecar = () => primeiro || P.inicial();
  P.guardar = () => { sujo = true; pendente(); estado('espera', 'A guardar'); clearTimeout(rel); rel = setTimeout(enviar, 1500) };
  /* a sessão dura 60 minutos: enquanto escrevem, renova-se no máximo de 10 em 10 */
  let renovada = Date.now();
  const renovar = () => { if (Date.now() - renovada > 6e5) { renovada = Date.now(); fetch('/api/noivos-auth', { cache:'no-store' }).catch(() => {}) } };
  async function enviar(saida) {
    if (!sujo || (aEnviar && !saida)) return; clearTimeout(rel); aEnviar = true; sujo = false; const vai = copia(S);
    const falhou = (q, t) => { sujo = true; pendente(); estado(q, t) };
    try {
      const r = await fetch(URLA, { method:'PUT', headers:{ 'Content-Type':'application/json' }, keepalive:saida === true, body:JSON.stringify({ ref:REF, versao, dados:vai }) });
      if (r.ok) { versao = (await r.json()).versao; base = vai; falhas = 0; pendente(); estado('ok', 'Guardado'); renovar() }
      else if (r.status === 409) { const d = await r.json(), junto = fundir(base, copia(S), d.dados); versao = d.versao; base = d.dados; sujo = true; aplicar(junto); pendente() }
      else if (r.status === 401) falhou('sessao', 'Sessão terminada. Entrar');
      else throw new Error(r.status);
    } catch { falhas++; falhou('erro', 'Por guardar. Tentar'); if (falhas < 5) rel = setTimeout(enviar, 5000 * falhas) }
    aEnviar = false;
    if (sujo && document.querySelector('#estado')?.dataset.q === 'espera') { clearTimeout(rel); rel = setTimeout(enviar, 800) }
    else if (sujo && !falhas && document.querySelector('#estado')?.dataset.q === 'ok') enviar();
  }
  P.tentar = () => document.querySelector('#estado').dataset.q === 'sessao' ? top.location.reload() : enviar();
  addEventListener('online', () => enviar()); addEventListener('pagehide', () => enviar(true));
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) return enviar(true); if (sujo || aEnviar) return;
    try { const r = await fetch(`${URLA}?ref=${encodeURIComponent(REF)}&v=${versao}`), d = r.ok && await r.json(); if (d && novosRL(d.rl)) aplicar(S); if (d && d.dados && !sujo && !aEnviar) { versao = d.versao; base = d.dados; aplicar(copia(d.dados)) } } catch {}
  });
  fetch(`${URLA}?ref=${encodeURIComponent(REF)}`).then(async r => {
    if (r.status === 401) return recado('A sessão terminou. Entrem outra vez no portal.', 1);
    if (!r.ok) throw new Error(r.status);
    const d = await r.json(); inicio = d.inicial; P.foto = d.foto || ''; P.rl = d.rl || null; versao = d.versao || 0; base = d.dados || null; primeiro = copia(d.dados) || null;
    /* ficou alguma coisa por enviar da última vez (sem rede ou sessão terminada) */
    let p = null; try { p = JSON.parse(localStorage.getItem(PEND)) } catch {}
    const junto = p?.estado && (d.dados ? fundir(p.base, p.estado, d.dados) : p.estado);
    if (junto && tx(junto) !== tx(d.dados)) { primeiro = junto; sujo = true; rel = setTimeout(enviar, 2500) } else try { localStorage.removeItem(PEND) } catch {}
    carregar();
  }).catch(() => recado('Não foi possível abrir esta página.', 1));
})();
