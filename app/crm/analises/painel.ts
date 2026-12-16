// @ts-nocheck
// Painel /crm/analises (design aprovado a 2026-12-11; protótipo em analises-redesign/).
// Monta o ecrã dentro de `root` com HTML + JS simples; os dados vêm da página (page.tsx).

const ESQUELETO = `<div class="screen">
  <div class="bg"></div>
  <canvas id="fx"></canvas>

  <!-- mapa de reuniões -->
  <div class="map" id="map">
    <svg class="zone" id="zone" preserveAspectRatio="none"></svg>
  </div>

  <!-- topo -->
  <header class="top">
    <div class="brand">
      <div class="mk"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/></svg></div>
      Análises
    </div>
    <label class="search">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="opacity:.8"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input id="busca" placeholder="Procurar noivos, falhas, frases…" autocomplete="off">
    </label>
    <div class="sp"></div>
    <button class="ibtn melh" id="btFalta" title="Noivos que fecharam e ainda não têm a reunião analisada" hidden>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>
      <span>Por analisar</span><b id="nFalta"></b>
    </button>
    <a class="ibtn melh" href="/crm/melhorar" title="O que melhorar nas reuniões">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17 9 11l4 4 8-8"/><path d="M15 7h6v6"/></svg>
      <span>Melhorias</span>
      <span class="dot"></span>
    </a>
    <div class="user">
      <div class="av">RM</div>
      <div><b>Rui M.</b><small>RL Photo.Video</small></div>
    </div>
  </header>

  <!-- barra lateral -->
  <nav class="rail">
    <div class="rail-acoes" id="railAcoes"></div>
    <a href="/crm" data-tip="CRM"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg></a>
    <a href="/calendario" data-tip="Calendário"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg></a>
    <a href="#" class="on" data-tip="Análises"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20 14 6M10 20l9-12"/><circle cx="15.5" cy="4.5" r="1.4" fill="currentColor"/></svg></a>
    <a href="/crm" data-tip="Leads"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="16.5" cy="9" r="2.6"/><path d="M16.5 14.4c2.2 0 3.6 1.4 4 4"/></svg></a>
    <a href="/crm/melhorar" data-tip="O que melhorar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"/></svg></a>
    <a href="/relatorio-diario" data-tip="Relatórios"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 20V11M10 20V5M15 20v-7M20 20V9"/></svg></a>
  </nav>

  <div class="filters" id="filters"></div>

  <!-- Visão geral -->
  <section class="panel glass" id="overview">
    <div class="ph">
      <div><h2>Visão Geral</h2></div>
      <a class="sq" href="/crm/analises" title="Abrir no portal"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
    </div>
    <div class="tiles">
      <div class="tile">
        <div class="tt">Reuniões analisadas <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20 14 6M10 20l9-12"/></svg></div>
        <div class="vv"><b id="kTotal">0</b><small id="kGrav">por analisar</small><span class="badge" id="kTotalB">Em dia</span></div>
        <div class="chart"><svg class="fill" id="cArea" preserveAspectRatio="none"></svg></div>
      </div>
      <div class="tile">
        <div class="tt">Falhas na reunião <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4M12 17v.1"/></svg></div>
        <div class="vv"><b id="kFal">0</b><small>graves</small><span class="badge red" id="kFalB"></span></div>
        <div class="chart"><svg class="fill" id="cLoli" preserveAspectRatio="none"></svg></div>
      </div>
      <div class="tile">
        <div class="tt">Nota média <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/></svg></div>
        <div class="vv"><b id="kNota">0</b><small>/ 10</small><span class="badge" id="kNotaB"></span></div>
        <div class="chart"><svg class="fill" id="cLine" preserveAspectRatio="none"></svg></div>
      </div>
      <div class="tile">
        <div class="tt">Taxa de fecho <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 16a8 8 0 0 1 16 0"/><path d="m12 16 3.5-4.5"/></svg></div>
        <div class="chart" style="margin:0"><svg class="fill" id="cGauge" viewBox="18 22 164 92" preserveAspectRatio="xMidYMax meet"></svg></div>
      </div>
    </div>
  </section>

  <!-- reunião selecionada -->
  <section class="panel glass" id="ordem">
    <div class="wo-top">
      <div style="min-width:0">
        <div class="k" id="woK">Reunião</div>
        <h3 id="woT">—</h3>
      </div>
      <div class="lead"><div class="av" id="woAv">—</div><div><small>Estado</small><b id="woEst">—</b></div></div>
      <button class="kebab" id="woOpen" title="Ver relatório"><svg width="4" height="15" viewBox="0 0 4 16" fill="currentColor"><circle cx="2" cy="2" r="1.6"/><circle cx="2" cy="8" r="1.6"/><circle cx="2" cy="14" r="1.6"/></svg></button>
    </div>
    <div class="pass"><span>Dimensões acima de 6 · <b id="woPass">0/5</b></span><b id="woPct">0%</b></div>
    <div class="segs" id="woSegs"></div>
  </section>

  <!-- últimas análises -->
  <section class="panel glass" id="msgs">
    <div class="ph"><h2>Últimas Análises</h2><a href="#" id="verTodas">Ver todas</a></div>
    <div class="mlist" id="mlist"></div>
  </section>

  <!-- fraquezas -->
  <section class="panel glass" id="neve">
    <div class="ph"><div><h2>Fraquezas Recorrentes</h2><p>Falhas por área, em todas as reuniões</p></div></div>
    <div class="donut"><svg id="cDonut" viewBox="0 0 200 200"></svg><div class="leg" id="leg"></div></div>
  </section>

  <!-- por mês -->
  <section class="panel glass" id="meses">
    <div class="ph">
      <div><h2>Nota por Mês</h2><p>Nota média, últimos 12 meses</p></div>
      <div class="ctl">
        <div class="sel">Últimos 12 m <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg></div>
        <button class="sq" id="swap" title="Trocar entre nota e número de reuniões"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h14l-3-3M20 16H6l3 3"/></svg></button>
        <a class="sq" href="/crm/analises" title="Abrir no portal"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
      </div>
    </div>
    <div class="bars"><div class="yax" id="yax"></div><div class="cols" id="cols"></div></div>
  </section>
</div>

<div class="veil" id="veil"></div>
<aside class="drawer glass" id="drawer"></aside>`

export function montarPainel(root: HTMLElement, dados: any[], falta: any[] | null = null): () => void {
  root.innerHTML = ESQUELETO
  const $ = (id: string) => root.querySelector('#' + id)
  const scr = root.querySelector('.screen')
  const vw = () => scr.clientWidth, vh = () => scr.clientHeight
  const ouvintes = [], intervalos = []
  let parado = false
  const ouvir = (ev, fn) => { window.addEventListener(ev, fn); ouvintes.push([ev, fn]) }

const A = (dados || []).map(a => ({ ...a, nome: (a.nome || 'Lead apagada').trim() }))
const DIM = [['rapport','Ligação'],['descoberta','Descoberta'],['apresentacao','Apresentação'],['objecoes','Objeções'],['fecho','Fecho']]
const NAO = ['NÃO FECHOU','Encerrado','Cancelado','Sem resposta']
const grupo = s => s === 'Fechou' ? 'Fechou' : (s && NAO.includes(s)) ? 'Não fechou' : 'Em aberto'
const pt = (n, d = 1) => n == null ? '—' : Number(n).toLocaleString('pt-PT', { maximumFractionDigits: d })
const media = xs => xs.length ? xs.reduce((s, n) => s + n, 0) / xs.length : null
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const titulo = s => s.split(' ').map(w => w.length > 2 || /^[A-ZÀ-Ú]/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()).join(' ').replace(/ E /g, ' e ')
const ini = nome => { const p = nome.split(/\s+(?:e|&)\s+/i); return ((p[0]||'')[0] + ((p[1]||p[0].split(' ')[1]||'')[0] || '')).toUpperCase() }
const curto = nome => nome.split(/\s+(?:e|&)\s+/i).map(x => x.trim().split(' ')[0]).join(' e ')
const fmtD = d => { if (!d) return '—'; const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}` }
const falhasGraves = a => (a.pontos_fracos || []).filter(p => p.gravidade === 'alta').length
const HOJE = new Date()
function ha(d) {
  if (!d) return ''
  const dias = Math.round((HOJE - new Date(d)) / 864e5)
  if (dias <= 0) return 'hoje'; if (dias === 1) return 'ontem'; if (dias < 7) return dias + ' d'
  if (dias < 30) return Math.round(dias / 7) + ' sem'; return Math.round(dias / 30) + ' m'
}

A.forEach(a => { a.nome = titulo(a.nome); a.g = grupo(a.status) })

let filtro = 'Todos', categoria = null, busca = '', selId = A[0]?.id, modoMes = 'nota'

/* ── posições dos alfinetes no mapa (zona livre entre a barra e os painéis) ── */
const mapEl = $('map')
// núcleo de IA ao centro da zona livre; as reuniões orbitam à volta dele
const CORE = { x: 33, y: 40 }
// lugares à volta do núcleo, afinados para as etiquetas não se tocarem
const ORBITA = [[33,12],[49,18],[54,31],[50,47],[44,56],[30,66],[17,59],[14,45],[15,31],[19,18],[56,62]]
A.forEach((a, i) => {
  if (i < ORBITA.length) { a.pos = ORBITA[i]; return }
  const ang = i * 2.4; a.pos = [CORE.x + Math.cos(ang) * 14, CORE.y + Math.sin(ang) * 18]
})

function visiveis() {
  return A.filter(a => {
    if (filtro !== 'Todos' && a.g !== filtro) return false
    if (categoria && !(a.pontos_fracos || []).some(p => (p.categoria || 'Outros') === categoria)) return false
    if (busca) {
      const q = busca.toLowerCase()
      const txt = [a.nome, a.veredicto, a.resumo, ...(a.pontos_fracos||[]).map(p=>p.titulo), ...(a.recortes||[]).map(r=>r.frase)].join(' ').toLowerCase()
      if (!txt.includes(q)) return false
    }
    return true
  })
}

function renderPins() {
  mapEl.querySelectorAll('.pin').forEach(p => p.remove())
  const vis = new Set(visiveis().map(a => a.id))
  A.forEach((a, i) => {
    if (!vis.has(a.id)) return  // fora do filtro: não aparece nem se pode clicar
    const el = document.createElement('div')
    el.className = 'pin' + (a.id === selId ? ' on' : '')
    el.style.left = a.pos[0] + '%'; el.style.top = a.pos[1] + '%'
    el.style.animationDelay = (0.25 + i * 0.05) + 's'
    const lab = a.id === selId
      ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>${esc(curto(a.nome))} <span>· ${pt(a.nota)}</span>`
      : `<i></i>${esc(curto(a.nome))} <span>· ${a.g}</span>`
    el.innerHTML = `<div class="lab">${lab}</div><div class="stem"></div><div class="ball"></div>`
    el.onclick = () => { if (selId === a.id) abrir(a); else selecionar(a.id) }
    mapEl.appendChild(el)
  })
  renderZona()
}

function renderZona() { $('zone').innerHTML = '' }

function renderFiltros() {
  const f = $('filters')
  const n = g => g === 'Todos' ? A.length : A.filter(a => a.g === g).length
  f.innerHTML = ['Todos', 'Fechou', 'Não fechou', 'Em aberto'].map(g =>
    `<button class="${filtro === g ? 'on' : ''}" data-g="${g}">${g}<em>${n(g)}</em></button>`).join('')
  f.querySelectorAll('button').forEach(b => b.onclick = () => { filtro = b.dataset.g; tudo() })
  const p = $('overview').getBoundingClientRect()
  f.style.left = (p.left - scr.getBoundingClientRect().left - 150) + 'px'; f.style.top = (vh() * 0.38) + 'px'
  if (vw() <= 1100) { f.style.left = '24px'; f.style.top = '96px' }
}

/* ── Visão geral ── */
function renderOverview() {
  const ord = [...A].filter(a => a.data_reuniao).sort((x, y) => x.data_reuniao.localeCompare(y.data_reuniao))
  $('kTotal').textContent = A.length
  const doMes = A.filter(a => a.data_reuniao && a.data_reuniao.slice(0, 7) === '2026-12').length
  $('kGrav').textContent = 'reuniões'
  $('kTotalB').textContent = doMes ? `+${doMes} este mês` : 'Em dia'

  // área acumulada
  const W = 300, H = 100
  const xs = ord.map((_, i) => i / Math.max(1, ord.length - 1) * W)
  const ys = ord.map((_, i) => H - 12 - (i + 1) / ord.length * (H - 26))
  const path = xs.map((x, i) => (i ? 'L' : 'M') + x.toFixed(1) + ',' + ys[i].toFixed(1)).join(' ')
  const cA = $('cArea'); cA.setAttribute('viewBox', `0 0 ${W} ${H}`)
  cA.innerHTML = `<defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8be93" stop-opacity=".55"/><stop offset="1" stop-color="#d8be93" stop-opacity="0"/></linearGradient></defs>
    <path d="${suave(xs, ys)} L${W},${H} L0,${H} Z" fill="url(#ga)"/>
    <path d="${suave(xs, ys)}" fill="none" stroke="#e6d3b0" stroke-width="2" vector-effect="non-scaling-stroke"/>`

  // pirulitos: falhas graves por reunião
  const sel = A.find(a => a.id === selId)
  const fg = ord.map(falhasGraves), mx = Math.max(...fg, 1)
  const fSel = sel ? falhasGraves(sel) : 0, mFg = media(fg) || 0
  $('kFal').textContent = fSel
  const dif = Math.round((fSel - mFg) * 10) / 10
  $('kFalB').textContent = (dif > 0 ? '+' : '') + pt(dif) + ' vs méd.'
  $('kFalB').className = 'badge' + (dif > 0 ? ' red' : '')
  const cL = $('cLoli'); cL.setAttribute('viewBox', `0 0 ${W} ${H}`)
  const gx = i => 22 + i * (W - 44) / Math.max(1, ord.length - 1)
  const gy = v => H - 12 - v / mx * (H - 40)
  let s = `<line x1="0" x2="${W}" y1="${gy(mx)}" y2="${gy(mx)}" stroke="rgba(255,255,255,.22)" stroke-dasharray="2 5" vector-effect="non-scaling-stroke"/>
    <rect x="${gx(fg.indexOf(mx)) - 22}" y="${gy(mx) - 9}" width="44" height="16" rx="5" fill="#f6efe1"/>
    <text x="${gx(fg.indexOf(mx))}" y="${gy(mx) + 3}" font-size="9.5" font-weight="700" fill="#1a140c" text-anchor="middle" font-family="RL Montserrat">Máx ${mx}</text>`
  ord.forEach((a, i) => {
    const on = a.id === selId
    s += `<line x1="${gx(i)}" x2="${gx(i)}" y1="${H - 4}" y2="${gy(fg[i])}" stroke="${on ? '#d8be93' : 'rgba(243,237,226,.65)'}" stroke-width="${on ? 2.4 : 1.6}" vector-effect="non-scaling-stroke"/>
      <circle cx="${gx(i)}" cy="${gy(fg[i])}" r="${on ? 5.5 : 4}" fill="${on ? '#d8be93' : '#f3ede2'}" ${on ? 'stroke="rgba(216,190,147,.35)" stroke-width="5"' : ''}/>`
  })
  cL.innerHTML = s
  cL.setAttribute('preserveAspectRatio', 'xMidYMid meet')

  // linha de notas com grelha de pontos
  const notas = ord.map(a => Number(a.nota))
  const nm = media(notas)
  $('kNota').textContent = pt(nm)
  const ult = media(notas.slice(-3)), ant = media(notas.slice(-6, -3))
  const b = $('kNotaB')
  b.textContent = ult >= ant ? 'A subir' : 'A descer'; b.className = 'badge' + (ult >= ant ? '' : ' red')
  const cN = $('cLine'); cN.setAttribute('viewBox', `0 0 ${W} ${H}`)
  const ny = v => H - 14 - (v - 3) / 6 * (H - 30)
  const nx = notas.map((_, i) => 8 + i * (W - 16) / Math.max(1, notas.length - 1))
  let dots = ''
  for (let x = 10; x < W; x += 14) for (let y = 12; y < H; y += 12) dots += `<circle cx="${x}" cy="${y}" r=".9" fill="rgba(255,255,255,.18)"/>`
  const iS = ord.findIndex(a => a.id === selId)
  cN.innerHTML = dots + `<path d="${suave(nx, notas.map(ny))}" fill="none" stroke="#efe6d6" stroke-width="1.8" vector-effect="non-scaling-stroke"/>` +
    (iS >= 0 ? `<line x1="${nx[iS]}" x2="${nx[iS]}" y1="${ny(notas[iS])}" y2="${H}" stroke="rgba(216,190,147,.5)" stroke-dasharray="2 3"/>
      <circle cx="${nx[iS]}" cy="${ny(notas[iS])}" r="6" fill="#120d08" stroke="#d8be93" stroke-width="2.2"/>` : '')
  cN.setAttribute('preserveAspectRatio', 'xMidYMid meet')

  // medidor de taxa de fecho
  const enc = A.filter(a => a.g !== 'Em aberto'), fe = enc.filter(a => a.g === 'Fechou').length
  const pct = enc.length ? fe / enc.length : 0
  const R = 70, cx = 100, cy = 104, L = Math.PI * R
  $('cGauge').innerHTML = `
    <defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#a8874f"/><stop offset="1" stop-color="#ecdcbc"/></linearGradient></defs>
    <path d="M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R},${cy}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="13" stroke-linecap="round"/>
    <path d="M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R},${cy}" fill="none" stroke="url(#gg)" stroke-width="13" stroke-linecap="round"
      stroke-dasharray="${L}" stroke-dashoffset="${L}" style="transition:stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)" id="gArc"/>
    <text x="${cx}" y="${cy - 14}" text-anchor="middle" font-family="RL Montserrat" font-weight="300" font-size="30" fill="#f6f1e7">${Math.round(pct * 100)}<tspan font-size="17">%</tspan></text>
    <text x="${cx}" y="${cy + 2}" text-anchor="middle" font-family="RL Montserrat" font-weight="600" font-size="7.5" letter-spacing="1" fill="rgba(232,222,204,.55)">${fe} DE ${enc.length} ENCERRADAS</text>`
  requestAnimationFrame(() => requestAnimationFrame(() => { const g = $('gArc'); if (g) g.style.strokeDashoffset = L * (1 - pct) }))
}

function suave(xs, ys) {
  if (!xs.length) return ''
  let d = `M${xs[0].toFixed(1)},${ys[0].toFixed(1)}`
  for (let i = 1; i < xs.length; i++) {
    const mx = (xs[i - 1] + xs[i]) / 2
    d += ` C${mx.toFixed(1)},${ys[i - 1].toFixed(1)} ${mx.toFixed(1)},${ys[i].toFixed(1)} ${xs[i].toFixed(1)},${ys[i].toFixed(1)}`
  }
  return d
}

/* ── reunião selecionada ── */
function renderOrdem() {
  const a = A.find(x => x.id === selId); if (!a) return
  const n = A.length - [...A].sort((x, y) => (y.data_reuniao || '').localeCompare(x.data_reuniao || '')).findIndex(x => x.id === a.id)
  $('woK').textContent = `Reunião N.º ${String(n).padStart(3, '0')} · ${fmtD(a.data_reuniao)}${a.duracao_min ? ' · ' + a.duracao_min + ' min' : ''}`
  $('woT').innerHTML = `${esc(curto(a.nome))} <span>·</span> ${pt(a.nota)}`
  $('woAv').textContent = ini(a.nome)
  $('woEst').textContent = a.g
  const ok = DIM.filter(([k]) => (a.scores?.[k] ?? 0) >= 6).length
  $('woPass').textContent = `${ok}/5`
  $('woPct').textContent = Math.round((a.nota || 0) * 10) + '%'
  $('woSegs').innerHTML = DIM.map(([k, l]) =>
    `<div class="${(a.scores?.[k] ?? 0) >= 6 ? 'f' : ''}" title="${l}: ${a.scores?.[k] ?? '—'}"><span>${l.slice(0, 4).toUpperCase()} ${a.scores?.[k] ?? ''}</span></div>`).join('')
}

/* ── últimas análises ── */
function renderMsgs() {
  const l = visiveis().sort((x, y) => (y.data_reuniao || '').localeCompare(x.data_reuniao || ''))
  const el = $('mlist')
  el.innerHTML = l.length ? l.map(a => `
    <button class="mi ${a.id === selId ? 'on' : ''}" data-id="${a.id}">
      <div class="av">${ini(a.nome)}</div>
      <div><b>${esc(curto(a.nome))}</b><p>${esc(a.veredicto || a.resumo || '')}</p></div>
      <time>${ha(a.data_reuniao)}</time>
    </button>`).join('') : '<p style="font-size:12px;color:var(--tx2);padding:8px">Nenhuma reunião com estes filtros.</p>'
  el.querySelectorAll('.mi').forEach(b => b.onclick = () => { const a = A.find(x => x.id === b.dataset.id); selecionar(a.id); abrir(a) })
}

/* ── fraquezas (anéis) ── */
function renderDonut() {
  const m = {}
  A.forEach(a => (a.pontos_fracos || []).forEach(p => { const k = p.categoria || 'Outros'; m[k] = (m[k] || 0) + 1 }))
  const cats = Object.entries(m).sort((x, y) => y[1] - x[1]).slice(0, 4)
  const tot = Object.values(m).reduce((s, n) => s + n, 0)
  const cores = ['#b8975f', '#e2cba3', '#f3ede2', '#8a7350']
  let s = ''
  cats.forEach(([k, v], i) => {
    const r = 88 - i * 15, L = 2 * Math.PI * r, frac = v / tot
    const on = !categoria || categoria === k
    s += `<circle cx="100" cy="100" r="${r}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="9"/>
      <circle cx="100" cy="100" r="${r}" fill="none" stroke="${cores[i]}" stroke-opacity="${on ? 1 : .25}" stroke-width="9" stroke-linecap="round"
        stroke-dasharray="${L * frac * 0.92} ${L}" transform="rotate(${-90 + i * 8} 100 100)"/>`
  })
  s += `<text x="100" y="103" text-anchor="middle" font-family="RL Montserrat" font-weight="300" font-size="24" fill="#f6f1e7">${tot}</text>
    <text x="100" y="118" text-anchor="middle" font-family="RL Montserrat" font-weight="600" font-size="7.5" letter-spacing="1.2" fill="rgba(232,222,204,.55)">FALHAS</text>`
  $('cDonut').innerHTML = s
  const leg = $('leg')
  leg.innerHTML = cats.map(([k, v], i) => `<button data-k="${esc(k)}" class="${categoria === k ? 'on' : ''}"><small><i style="background:${cores[i]}"></i>${esc(k)}</small><b>${Math.round(v / tot * 100)}%</b></button>`).join('')
  leg.querySelectorAll('button').forEach(b => b.onclick = () => { categoria = categoria === b.dataset.k ? null : b.dataset.k; tudo() })
}

/* ── barras por mês ── */
function renderMeses() {
  const meses = []
  for (let i = 11; i >= 0; i--) { const d = new Date(2026, 11 - i, 1); meses.push(d) }
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
  const sel = A.find(a => a.id === selId)
  const vals = meses.map(d => {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const l = A.filter(a => (a.data_reuniao || '').startsWith(k))
    return { k, n: l.length, nota: media(l.map(a => Number(a.nota))), nome: nomes[d.getMonth()] }
  })
  const max = modoMes === 'nota' ? 10 : Math.max(4, ...vals.map(v => v.n))
  const ticks = modoMes === 'nota' ? [10, 8, 6, 4, 2, 0] : [max, Math.round(max * .75), Math.round(max * .5), Math.round(max * .25), 0]
  $('yax').innerHTML = ticks.map(t => `<span>${t}</span>`).join('')
  root.querySelector('#meses h2').textContent = modoMes === 'nota' ? 'Nota por Mês' : 'Reuniões por Mês'
  root.querySelector('#meses .ph p').textContent = modoMes === 'nota' ? 'Nota média, últimos 12 meses' : 'Reuniões analisadas, últimos 12 meses'
  const c = $('cols')
  c.innerHTML = vals.map(v => {
    const val = modoMes === 'nota' ? (v.nota || 0) : v.n
    const h = Math.max(6, val / max * 100)
    const hi = sel && (sel.data_reuniao || '').startsWith(v.k)
    const tip = v.n ? (modoMes === 'nota' ? `Nota ${pt(v.nota)} · ${v.n} reun.` : `${v.n} reun.`) : 'Sem reuniões'
    return `<div class="col ${hi ? 'hi' : ''}"><div class="trk"><div class="fl" style="height:0" data-h="${h}"></div></div><small>${v.nome}</small><span class="tip">${tip}</span></div>`
  }).join('')
  requestAnimationFrame(() => requestAnimationFrame(() => c.querySelectorAll('.fl').forEach(f => f.style.height = f.dataset.h + '%')))
}
$('swap').onclick = () => { modoMes = modoMes === 'nota' ? 'n' : 'nota'; renderMeses() }

/* ── relatório completo ── */
const veil = $('veil'), drawer = $('drawer')
const PERFIL = { casal: 'O casal', evento: 'Evento', valores: 'O que valorizam', orcamento: 'Orçamento', concorrencia: 'Concorrência' }
let tabAtual = 'fracos'
function anel(n, size) {
  const r = (size - 10) / 2, L = 2 * Math.PI * r, p = Math.max(0, Math.min(10, n || 0)) / 10
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" style="transform:rotate(-90deg)">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="rgba(255,255,255,.08)" stroke-width="6" fill="none"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="url(#gg2)" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - p)}"/>
    <defs><linearGradient id="gg2"><stop offset="0" stop-color="#a8874f"/><stop offset="1" stop-color="#ecdcbc"/></linearGradient></defs></svg>
    <span style="font-size:${size * .3}px">${pt(n)}</span></div>`
}
function lista(itens, tipo) {
  if (!itens?.length) return '<p class="res">Nada registado.</p>'
  const sim = tipo === 'fraco' ? '−' : tipo === 'forte' ? '+' : '→'
  return `<div class="pts">${itens.map(p => `<button class="pt"><div class="r1"><span class="s ${tipo === 'fraco' ? 'neg' : ''}">${sim}</span><span class="t">${esc(p.titulo)}</span>
    ${p.gravidade ? `<span class="g ${p.gravidade}">${p.gravidade}</span>` : ''}${p.momento ? `<span class="m">${esc(p.momento)}</span>` : ''}</div>
    ${p.detalhe ? `<div class="d">${esc(p.detalhe)}</div>` : ''}</button>`).join('')}</div>`
}
function recortes(itens) {
  if (!itens?.length) return '<p class="res">Sem recortes para esta reunião.</p>'
  return `<div class="pts">${itens.map((r, i) => `<div class="card rc">
    <div class="meta"><b style="color:var(--ice);font-weight:600">${String(i + 1).padStart(2, '0')}</b><span style="color:var(--tx);font-size:13px;font-weight:500;flex:1">${esc(r.titulo)}</span>
      ${r.quem ? `<span>${esc(r.quem)}</span>` : ''}${r.inicio ? `<span>${esc(r.inicio)}${r.fim ? '–' + esc(r.fim) : ''}</span>` : ''}
      <span class="g ${r.autorizacao ? 'média' : ''}" style="font-size:9.5px;font-weight:600;padding:3px 8px;border-radius:999px;${r.autorizacao ? '' : 'background:rgba(216,190,147,.14);color:var(--ice)'}">${r.autorizacao ? 'Pedir autorização' : 'Pode publicar'}</span></div>
    <p class="fr">“${esc(r.frase)}”</p>
    ${r.gancho ? `<p class="ln"><em>Gancho</em>${esc(r.gancho)}</p>` : ''}
    ${r.uso ? `<p class="ln"><em>Uso</em>${esc(r.uso)}</p>` : ''}
    ${r.porque ? `<p class="ln">${esc(r.porque)}</p>` : ''}</div>`).join('')}</div>`
}
function corpoTab(a) {
  if (tabAtual === 'fracos') return lista(a.pontos_fracos, 'fraco')
  if (tabAtual === 'fortes') return lista(a.pontos_fortes, 'forte')
  if (tabAtual === 'melhorar') return lista(a.melhorar, 'melhorar')
  if (tabAtual === 'recortes') return recortes(a.recortes)
  return `<dl class="perfil">${Object.entries(a.perfil || {}).map(([k, v]) => `<div><dt>${PERFIL[k] || k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`
}
// quem falou mais, em % das palavras (analise_reunioes/medir_fala.py)
function fala(t) {
  if (!t) return ''
  const linhas = [{ nome: 'Rui', pct: t.rui }, ...(t.pessoas?.length ? t.pessoas : [{ nome: 'Casal', pct: t.casal }])]
  return `<div class="card fala"><h4>Quem falou mais</h4>
    <div class="dims">${linhas.map((l, i) => `<div class="dim"><span>${esc(l.nome)}</span><div class="tr"><div class="${i ? 'cs' : ''}" style="width:${+l.pct}%"></div></div><b>${+l.pct}%</b></div>`).join('')}</div>
    ${t.blocos?.length ? `<div class="fl-b">${t.blocos.map(b => `<div title="A partir do minuto ${+b.min}: Rui ${+b.rui}%, casal ${100 - b.rui}%"><div><i style="height:${+b.rui}%"></i></div><small>${+b.min}</small></div>`).join('')}</div><p class="fl-l">A tua parte da conversa a cada 5 minutos</p>` : ''}
    ${t.leitura ? `<p class="fl-t">${esc(t.leitura)}</p>` : ''}</div>`
}
function abrir(a) {
  tabAtual = 'fracos'
  const tabs = [['fracos', 'Pontos fracos', a.pontos_fracos?.length], ['fortes', 'Pontos fortes', a.pontos_fortes?.length], ['melhorar', 'A melhorar', a.melhorar?.length], ['recortes', 'Recortes', a.recortes?.length], ['perfil', 'Perfil do casal']]
  drawer.innerHTML = `
    <div class="dr-h">${anel(a.nota, 64)}
      <div style="flex:1;min-width:0"><div class="k">Reunião ${fmtD(a.data_reuniao)}${a.duracao_min ? ' · ' + a.duracao_min + ' min' : ''} · ${a.g}</div><h2>${esc(a.nome)}</h2></div>
      <a class="sq" href="/crm/${a.contact_id}" title="Abrir ficha"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
      <button class="sq" id="fechar" title="Fechar"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
    <div class="dr-b">
      ${a.veredicto ? `<p class="verd">${esc(a.veredicto)}</p>` : ''}
      <div class="card"><h4>Dimensões da venda</h4><div class="dims">${DIM.map(([k, l]) => { const v = a.scores?.[k]; return `<div class="dim"><span>${l}</span><div class="tr"><div class="${v < 5 ? 'lo' : ''}" style="width:${(v || 0) * 10}%"></div></div><b>${v ?? '—'}</b></div>` }).join('')}</div></div>
      ${fala(a.tempo_fala)}
      ${a.resumo ? `<p class="res">${esc(a.resumo)}</p>` : ''}
      <div class="tabs" id="tabs">${tabs.map(([k, l, n]) => `<button data-t="${k}" class="${k === tabAtual ? 'on' : ''}">${l}${n != null ? ' · ' + n : ''}</button>`).join('')}</div>
      <div id="tabBody">${corpoTab(a)}</div>
      ${a.follow_up ? `<div class="card"><div style="display:flex;align-items:center;margin-bottom:10px"><h4 style="flex:1;margin:0">Follow-up · por enviar</h4><button class="cp" id="cpFu">Copiar mensagem</button></div><p class="fu">${esc(a.follow_up)}</p></div>` : ''}
      ${a.proximos_passos?.length ? `<div class="card"><h4>Próximos passos</h4><ol class="steps">${a.proximos_passos.map((p, i) => `<li><i>${i + 1}</i>${esc(p)}</li>`).join('')}</ol></div>` : ''}
    </div>`
  const ligar = () => drawer.querySelectorAll('.pt').forEach(p => p.onclick = () => p.classList.toggle('open'))
  ligar()
  drawer.querySelectorAll('#tabs button').forEach(b => b.onclick = () => {
    tabAtual = b.dataset.t
    drawer.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b))
    $('tabBody').innerHTML = corpoTab(a); ligar()
  })
  const cp = $('cpFu')
  if (cp) cp.onclick = async () => { await navigator.clipboard.writeText(a.follow_up); cp.textContent = 'Copiado'; setTimeout(() => cp.textContent = 'Copiar mensagem', 1500) }
  $('fechar').onclick = fechar
  drawer.classList.add('open'); veil.classList.add('open')
}
/* ── fecharam e ainda sem análise ── */
function abrirFalta() {
  const com = falta.filter(l => l.reuniao_gravacao), sem = falta.filter(l => !l.reuniao_gravacao)
  const linha = l => `<div class="fa">
    <div class="av">${esc(ini(titulo((l.nome || '?').trim())))}</div>
    <div class="fa-t"><a href="/crm/${l.id}">${esc(titulo((l.nome || 'Sem nome').trim()))}</a>
      <small>${/batizado/i.test(l.tipo_evento || '') && !/casamento/i.test(l.tipo_evento) ? 'Batizado' : 'Casamento'} ${fmtD(l.data_casamento)}${l.referencia ? ' · ' + esc(l.referencia) : ''}</small>
      <small>${l.reuniao_data ? 'Reunião ' + fmtD(l.reuniao_data) : 'Sem data de reunião na lead'}</small></div>
    ${l.reuniao_gravacao ? `<button class="fa-b" data-id="${l.id}">Analisar</button>` : ''}</div>`
  const bloco = (t, sub, ls) => ls.length ? `<section><h3>${t} <em>${ls.length}</em></h3><p class="res">${sub}</p><div class="fa-l">${ls.map(linha).join('')}</div></section>` : ''
  drawer.innerHTML = `
    <div class="dr-h"><div style="flex:1;min-width:0"><div class="k">Fecharam e ainda vão casar</div><h2>Por analisar · ${falta.length}</h2></div>
      <button class="sq" id="fechar" title="Fechar"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="dr-b">${falta.length ? '' : '<p class="res">Está tudo em dia. Todos os noivos que fecharam têm a reunião analisada.</p>'}
      ${bloco('Com gravação', 'Prontos a analisar.', com)}
      ${bloco('Sem gravação', 'Ainda não há vídeo da reunião ligado à lead.', sem)}</div>`
  drawer.querySelectorAll('.fa-b').forEach(b => b.onclick = () => {
    const l = falta.find(x => x.id === b.dataset.id)
    window.dispatchEvent(new CustomEvent('analisar-lead', { detail: { id: l.id, video: l.reuniao_gravacao } }))
  })
  $('fechar').onclick = fechar
  drawer.classList.add('open'); veil.classList.add('open')
}
if (falta) { $('btFalta').hidden = false; $('nFalta').textContent = falta.length; $('btFalta').onclick = abrirFalta }
function fechar() { drawer.classList.remove('open'); veil.classList.remove('open') }
veil.onclick = fechar
ouvir('keydown', e => { if (e.key === 'Escape') fechar() })
$('woOpen').onclick = () => abrir(A.find(a => a.id === selId))
$('verTodas').onclick = e => { e.preventDefault(); filtro = 'Todos'; categoria = null; busca = ''; $('busca').value = ''; tudo() }
$('busca').oninput = e => { busca = e.target.value.trim(); renderPins(); renderMsgs() }

function selecionar(id) { selId = id; renderPins(); renderOverview(); renderOrdem(); renderMsgs(); renderMeses() }
function tudo() {
  const vis = visiveis()
  if (vis.length && !vis.some(a => a.id === selId)) selId = vis[0].id
  renderFiltros(); renderPins(); renderOverview(); renderOrdem(); renderMsgs(); renderDonut(); renderMeses()
}
ouvir('resize', () => { renderFiltros(); renderZona() })
const pedido = new URLSearchParams(location.search).get('id')
if (pedido && A.some(a => a.id === pedido)) selId = pedido
tudo()


/* mira a rodar à volta da reunião escolhida, por cima da foto */
;(() => {
  const cv = $('fx'), ctx = cv.getContext('2d')
  let cw = 0, ch = 0
  function medirCanvas() {
    if (cw === vw() && ch === vh()) return
    const DPR = Math.min(devicePixelRatio || 1, 2)
    cw = vw(); ch = vh(); cv.width = cw * DPR; cv.height = ch * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
  }
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
  function frame(ms) {
    if (parado) return
    medirCanvas()
    const t = ms / 1000, W = vw(), H = vh()
    ctx.clearRect(0, 0, W, H)
    const a = A.find(x => x.id === selId)
    if (a && visiveis().some(x => x.id === a.id)) {
      const x = a.pos[0] / 100 * W, y = a.pos[1] / 100 * H + 26
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * .8); ctx.setLineDash([10, 8])
      ctx.strokeStyle = 'rgba(250,238,215,.85)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.stroke(); ctx.restore()
      const p = (t * .9) % 1
      ctx.strokeStyle = `rgba(250,238,215,${(1 - p) * .5})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 14 + p * 30, 0, 7); ctx.stroke()
    }
    if (!calmo) requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  if (calmo) intervalos.push(setInterval(() => requestAnimationFrame(frame), 4000))
})()


  return () => {
    parado = true
    ouvintes.forEach(([ev, fn]) => window.removeEventListener(ev, fn))
    intervalos.forEach(clearInterval)
  }
}
