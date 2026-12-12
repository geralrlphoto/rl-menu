'use client'

import { useEffect, useRef } from 'react'
import { PRECO_FOTO, PORTES_PAPEL, PORTES_GRATIS_A_PARTIR_DE, TEXTO_PORTES } from '@/lib/precos-fotos'
import { emailValido, sugestaoEmail } from '@/lib/emailSugestao'
import './ticket-vidro.css'

const BODY = `
<section class="abre">
  <h2>Fotografias vendidas no dia</h2>
  <p>Regista o pedido do cliente. Cada fotografia custa ${PRECO_FOTO}&euro;, em digital ou papel.</p>
</section>

<section class="vidro respbox">
  <h3>Responsável pela venda</h3>
    <div class="frow two">
      <div class="field"><label>Membro responsável</label>
        <select id="t-resp"><option value="">— Seleciona o fotógrafo —</option></select>
      </div>
      <div class="field"><label>Conta MB WAY</label>
        <select id="t-mbway">
          <option value="">— Seleciona a conta —</option>
          <option value="Liliana Gonçalves - 916 162 728">Liliana Gonçalves · 916 162 728</option>
          <option value="Alexandre Capão - 969 000 132">Alexandre Capão · 969 000 132</option>
          <option value="Patrício Ferreira - 964 211 778">Patrício Ferreira · 964 211 778</option>
        </select>
      </div>
    </div>
    <div class="field">
      <label>Envio automático de fotos <span class="opt">(só para digital)</span></label>
      <div class="seg" id="segAuto">
        <label class="on" data-val="nao"><span class="t">Não</span><span class="d">Envio manual</span></label>
        <label data-val="sim"><span class="t">Sim</span><span class="d">O sistema envia sozinho</span></label>
      </div>
    </div>
  <p class="gate" id="gateHint">Seleciona o responsável e a conta MB WAY para continuar.</p>
</section>

<div id="formBody" style="display:none">
<div class="info">
  <div class="vidro icard"><div class="ic">Preço</div><div class="iv">${PRECO_FOTO}&euro;</div><div class="id">Por cada fotografia, em digital ou papel.</div></div>
  <div class="vidro icard"><div class="ic">Digital</div><div class="iv">15 dias</div><div class="id">Entrega por link de download, em alta resolução.</div></div>
  <div class="vidro icard"><div class="ic">Papel</div><div class="iv">30 dias</div><div class="id">Impressão e envio para a morada por carta registada.</div></div>
  <div class="vidro icard"><div class="ic">Portes (papel)</div><div class="iv">+${PORTES_PAPEL}&euro;</div><div class="id">${TEXTO_PORTES}</div></div>
</div>

<section>
  <div class="order" id="orderBlock">
    <form class="vidro form" id="ticketForm" novalidate>
      <h3>Dados do pedido</h3>

      <div class="frow two">
        <div class="field"><label>Nome do cliente</label><input type="text" id="t-nome" placeholder="Nome do cliente"></div>
        <div class="field"><label>Email</label><input type="email" id="t-email" placeholder="nome@email.pt" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"><div class="aviso" id="avisoEmail" role="status"></div></div>
      </div>
      <div class="frow two">
        <div class="field"><label>Nome dos noivos</label><input type="text" id="t-noivos" placeholder="Ex.: Ana e André"></div>
        <div class="field"><label>Data do casamento</label><div class="cal-wrap"><input type="text" id="t-data" placeholder="DD / MM / AAAA" readonly autocomplete="off" style="cursor:pointer;"></div></div>
      </div>
      <div class="frow two">
        <div class="field"><label>Contacto telefónico</label><input type="tel" id="t-tel" placeholder="912 000 000"></div>
        <div class="field" id="fieldMorada" style="display:none"><label>Morada de envio <span class="opt">(para papel)</span></label><input type="text" id="t-morada" placeholder="Rua, nº, andar, localidade"></div>
      </div>
      <div class="frow two" id="rowCp" style="display:none">
        <div class="field"><label>Código postal <span class="opt">(obrigatório para papel)</span></label><input type="text" id="t-cp" inputmode="numeric" maxlength="8" placeholder="2900-000"></div>
      </div>

      <div class="field">
        <label>Formato</label>
        <div class="seg" id="segFormato">
          <label class="on" data-val="digital"><span class="t">Digital</span><span class="d">Download · 15 dias</span></label>
          <label data-val="papel"><span class="t">Papel</span><span class="d">Carta registada · 30 dias</span></label>
        </div>
      </div>

      <div class="field">
        <label>Fotografias <span class="opt">(escreve o número de cada uma; a linha seguinte abre sozinha)</span></label>
        <div class="fotolist" id="fotoList"></div>
        <button type="button" class="addfoto" id="addFoto">Fotografia seguinte</button>
        <div class="qty-hint" id="qtyHint"></div>
      </div>

      <div class="field">
        <label>Método de pagamento</label>
        <div class="seg three" id="segMetodo">
          <label class="on" data-val="Numerário"><span class="t">Numerário</span></label>
          <label data-val="MBWay"><span class="t">MB WAY</span></label>
          <label data-val="Multibanco"><span class="t">Multibanco</span></label>
        </div>
      </div>

      <div class="field"><label>Mensagem <span class="opt">(opcional)</span></label><textarea id="t-msg" placeholder="Notas do pedido…"></textarea></div>
    </form>

    <aside class="lado">
      <div class="vidro summary">
      <h3>Resumo do pedido</h3>
      <div class="sline"><div class="k">Fotografias <span id="recapFmt">Digital</span></div><div class="v"><span id="recapQtd">1</span> × 5&euro;</div></div>
      <div class="sline"><div class="k">Subtotal</div><div class="v" id="recapSub">5&euro;</div></div>
      <div class="sline" id="linePortes" style="display:none"><div class="k">Portes</div><div class="v" id="recapPortes">&mdash;</div></div>
      <div class="stotal"><div class="k">Total</div><div class="v" id="recapTotal">5&euro;</div></div>
      <button class="btn" type="submit" form="ticketForm" id="btnSubmit" disabled>Confirmar pedido</button>
      <p class="note" id="btnHint"></p>
      <p class="note">Envia ao cliente e ao responsável. Fica guardado em Pedidos de Fotos.</p>
      <p class="msg" id="formMsg"></p>
      </div>
      <div class="vidro mbway" id="mbwayBox">
        <div class="mbway__h">Pagamento por MB WAY</div>
        <div class="mbway__num" id="mbwayNum">&mdash;</div>
        <div class="mbway__name" id="mbwayName"></div>
      </div>
    </aside>
  </div>

  <div class="vidro sent" id="sentBlock">
    <div class="mk">✓</div>
    <h2>Pedido registado</h2>
    <p>O pedido foi enviado ao cliente e ao responsável, e ficou guardado em Pedidos de Fotos.</p>
    <div class="recap" id="sentRecap"></div>
    <button type="button" class="btn" id="btnNovo">+ Novo pedido</button>
  </div>
</section>
</div>

<div class="cfm" id="cfm" role="dialog" aria-modal="true" aria-labelledby="cfmTitle">
  <div class="cfm__box">
    <h2 class="cfm__t" id="cfmTitle">Confirma os números</h2>
    <p class="cfm__sub">Revê com o cliente os números das fotografias antes de registar o pedido.</p>
    <div class="cfm__fl">Fotografias · <b id="cfmQtd"></b></div>
    <div class="cfm__fotos" id="cfmFotos"></div>
    <div class="cfm__rows" id="cfmRows"></div>
    <div class="cfm__tot"><span>Total</span><b id="cfmTotal"></b></div>
    <label class="cfm__chk" id="cfmChkWrap"><input type="checkbox" id="cfmChk"><span>O cliente confirmou que os números das fotografias estão corretos.</span></label>
    <div class="cfm__acts">
      <button type="button" class="cfm__back" id="cfmBack">Corrigir</button>
      <button type="button" class="cfm__ok" id="cfmOk" disabled>Confirmar pedido</button>
    </div>
  </div>
</div>
`

export default function TicketForm() {
  const ran = useRef(false)
  useEffect(() => {
    if (ran.current) return
    ran.current = true
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { (e.target as HTMLElement).classList.add('in'); io.unobserve(e.target) } }) }, { threshold: .1 })
    document.querySelectorAll('.tkt .r').forEach(function (el) { reduce ? el.classList.add('in') : io.observe(el) })

    var PRICE = PRECO_FOTO, PORTES = PORTES_PAPEL, FREE = PORTES_GRATIS_A_PARTIR_DE
    var seg = document.getElementById('segFormato')!
    var segM = document.getElementById('segMetodo')!
    var segAuto = document.getElementById('segAuto')!
    function envioAuto() { return (segAuto.querySelector('label.on') as HTMLElement).dataset.val === 'sim' }
    var fotoList = document.getElementById('fotoList')!
    var addFoto = document.getElementById('addFoto')!
    var resp = document.getElementById('t-resp') as HTMLSelectElement
    var mbwaySel = document.getElementById('t-mbway') as HTMLSelectElement

    function fmt() { return (seg.querySelector('label.on') as HTMLElement).dataset.val! }
    // Código postal PT: aceita 2900000 ou 2900-000 e devolve 2900-000 ('' se inválido)
    function cpNorm(v: string) { var d = (v || '').replace(/\D/g, ''); return d.length === 7 ? d.slice(0, 4) + '-' + d.slice(4) : '' }
    function metodo() { return (segM.querySelector('label.on') as HTMLElement).dataset.val! }
    // Só contam as linhas com número: a última fica sempre vazia, à espera da fotografia seguinte
    function inputsFotos() { return Array.prototype.slice.call(fotoList.querySelectorAll('.fotorow input')) as HTMLInputElement[] }
    function fotosVal() { return inputsFotos().map(i => i.value.trim()).filter(Boolean).join('\n') }
    function n() { return Math.max(1, inputsFotos().filter(i => i.value.trim()).length) }
    function renumber() { Array.prototype.forEach.call(fotoList.querySelectorAll('.fotorow'), function (r: any, i: number) { r.querySelector('.idx').textContent = (i + 1) + '.' }) }
    function linhaVazia() { var l = inputsFotos(); if (!l.length || l[l.length - 1].value.trim()) addRow() }
    // Passa para a linha seguinte (Enter ou o botão, que serve os teclados sem Enter)
    function seguinte(de?: HTMLInputElement) {
      linhaVazia()
      var l = inputsFotos(), i = de ? l.indexOf(de) : -1
      var alvo = de && de.value.trim() ? l[i + 1] : l.find(x => !x.value.trim())
      if (alvo) { alvo.focus(); alvo.scrollIntoView({ block: 'nearest' }) }
    }
    function addRow() {
      var row = document.createElement('div'); row.className = 'fotorow'
      row.innerHTML = '<span class="idx"></span><input type="text" inputmode="numeric" enterkeyhint="next" autocomplete="off" placeholder="Nº da fotografia"><button type="button" class="rm" aria-label="Remover">✕</button>'
      ;(row.querySelector('.rm') as HTMLElement).addEventListener('click', function () { row.remove(); linhaVazia(); renumber(); update() })
      var inp = row.querySelector('input') as HTMLInputElement
      inp.addEventListener('input', function () { linhaVazia(); update() })
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); seguinte(inp) } })
      // Colar uma lista (uma por linha, com vírgulas ou espaços) enche uma linha por número
      inp.addEventListener('paste', function (e) {
        var nums = (e.clipboardData?.getData('text') ?? '').split(/[\s,;]+/).filter(Boolean)
        if (nums.length < 2 || nums.some(x => !/\d/.test(x))) return
        e.preventDefault()
        var l = inputsFotos(), livres = l.slice(l.indexOf(inp)).filter(x => x === inp || !x.value.trim())
        nums.forEach(function (x) { var alvo = livres.shift(); if (!alvo) { addRow(); alvo = inputsFotos().slice(-1)[0] } alvo.value = x })
        linhaVazia(); update(); seguinte()
      })
      fotoList.appendChild(row); renumber()
    }
    function euro(x: number) { return (Number.isInteger(x) ? x : x.toFixed(2)) + '€' }
    function update() {
      var q = n(), f = fmt()
      var sub = q * PRICE, portes = (f === 'papel' && q < FREE) ? PORTES : 0, total = sub + portes
      document.getElementById('recapQtd')!.textContent = String(q)
      document.getElementById('recapFmt')!.textContent = f === 'papel' ? 'Papel' : 'Digital'
      document.getElementById('recapSub')!.textContent = euro(sub)
      document.getElementById('recapTotal')!.textContent = euro(total)
      var lp = document.getElementById('linePortes')!, rp = document.getElementById('recapPortes')!
      if (f === 'papel') { lp.style.display = ''; if (portes === 0) { rp.innerHTML = 'Grátis'; rp.className = 'v free' } else { rp.textContent = euro(portes); rp.className = 'v' } } else { lp.style.display = 'none' }
      var hint = document.getElementById('qtyHint')!
      if (f === 'papel') { hint.style.display = ''; if (q < FREE) { var falta = FREE - q; hint.innerHTML = 'Faltam <b>' + falta + '</b> ' + (falta === 1 ? 'fotografia' : 'fotografias') + ' para portes grátis.' } else { hint.innerHTML = '<b>Portes grátis</b> — ' + PORTES_GRATIS_A_PARTIR_DE + ' ou mais fotografias.' } } else { hint.style.display = 'none' }
      var fm = document.getElementById('fieldMorada')!
      fm.style.display = f === 'papel' ? '' : 'none'
      document.getElementById('rowCp')!.style.display = f === 'papel' ? '' : 'none'
      syncBtn()
    }
    function gv(id: string) { return (document.getElementById(id) as HTMLInputElement).value.trim() }
    // Lista dos campos ainda por preencher — usada para ativar o botão e para
    // explicar ao utilizador o que falta (evita a sensação de "não deixa confirmar").
    function faltam() {
      var m: string[] = []
      if (!resp.value) m.push('responsável')
      if (!mbwaySel.value) m.push('conta MB WAY')
      if (!gv('t-nome')) m.push('nome do cliente')
      if (!gv('t-email')) m.push('email'); else if (!emailValido(gv('t-email'))) m.push('email correto')
      if (!gv('t-tel')) m.push('contacto')
      if (!gv('t-noivos')) m.push('nome dos noivos')
      if (!gv('t-data')) m.push('data do casamento')
      if (fmt() === 'papel' && !gv('t-morada')) m.push('morada')
      if (fmt() === 'papel' && !cpNorm(gv('t-cp'))) m.push('código postal')
      if (!fotosVal()) m.push('nº das fotografias')
      if (!metodo()) m.push('método de pagamento')
      return m
    }
    function allFilled() { return faltam().length === 0 }
    function syncBtn() {
      var b = document.getElementById('btnSubmit') as HTMLButtonElement | null
      var m = faltam()
      if (b) b.disabled = m.length > 0
      var h = document.getElementById('btnHint')
      if (h) h.textContent = m.length ? ('Falta preencher: ' + m.join(', ') + '.') : ''
    }
    function updateMbway() {
      var v = mbwaySel.value
      var parts = v.split(' - ')
      var num = document.getElementById('mbwayNum')!, nm = document.getElementById('mbwayName')!
      num.textContent = v ? (parts[1] || v) : '—'
      nm.textContent = v ? (parts[0] || '') : ''
    }
    function segWire(box: HTMLElement) {
      box.querySelectorAll('label').forEach(function (lab) {
        lab.addEventListener('click', function () { box.querySelectorAll('label').forEach(l => l.classList.remove('on')); lab.classList.add('on'); update() })
      })
    }
    segWire(seg); segWire(segM); segWire(segAuto)
    addFoto.addEventListener('click', function () { seguinte() })
    addRow(); update()

    // O resto do formulário só fica disponível depois de escolher o
    // responsável + a conta MB WAY.
    var formBody = document.getElementById('formBody')!
    var gateHint = document.getElementById('gateHint')!
    function checkGate() {
      var ok = !!(resp.value && mbwaySel.value)
      formBody.style.display = ok ? '' : 'none'
      gateHint.style.display = ok ? 'none' : ''
      updateMbway(); syncBtn()
    }
    resp.addEventListener('change', checkGate)
    mbwaySel.addEventListener('change', checkGate)
    ;['t-nome', 't-email', 't-tel', 't-noivos', 't-data', 't-morada', 't-cp'].forEach(function (id) {
      document.getElementById(id)!.addEventListener('input', syncBtn)
    })
    checkGate()

    // Email: avisa logo ao sair do campo (formato errado) e propõe a correção do domínio
    var emailInp = document.getElementById('t-email') as HTMLInputElement
    var avisoEmail = document.getElementById('avisoEmail')!
    function verEmail() {
      avisoEmail.textContent = ''
      var v = emailInp.value.trim()
      if (!v) return
      var sug = sugestaoEmail(v)
      if (sug) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Corrigir'
        b.addEventListener('click', function () { emailInp.value = sug!; verEmail(); syncBtn() })
        var t = document.createElement('span'); t.textContent = 'Querias dizer ' + sug + '?'
        avisoEmail.append(t, b)
      } else if (!emailValido(v)) avisoEmail.textContent = 'Este email não está completo. Confirma com o cliente.'
    }
    emailInp.addEventListener('blur', verEmail)
    emailInp.addEventListener('input', function () { if (avisoEmail.textContent) verEmail() })

    /* Calendário próprio em pt-PT (não abre se a data vier bloqueada do link) */
    function montarCalendario(inputId: string) {
      var inp = document.getElementById(inputId) as HTMLInputElement
      if (!inp || !inp.parentElement) return
      var MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
      var DOW = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
      var wrap = inp.parentElement
      var pop = document.createElement('div'); pop.className = 'cal-pop'; wrap.appendChild(pop)
      var hoje = new Date()
      var view = { y: hoje.getFullYear(), m: hoje.getMonth() }
      var sel: { y: number; m: number; d: number } | null = null
      function pad(n: number) { return (n < 10 ? '0' : '') + n }
      function foraListener(e: MouseEvent) { if (!wrap.contains(e.target as Node)) { fechar() } }
      function fechar() { pop.classList.remove('open'); document.removeEventListener('mousedown', foraListener) }
      function abrir() { if (inp.classList.contains('locked')) return; render(); pop.classList.add('open'); document.addEventListener('mousedown', foraListener) }
      function render() {
        var inicioDow = (new Date(view.y, view.m, 1).getDay() + 6) % 7
        var diasNoMes = new Date(view.y, view.m + 1, 0).getDate()
        var html = '<div class="cal-head"><button type="button" class="cal-nav" data-nav="-1">‹</button><span class="cal-title">' + MESES[view.m] + ' ' + view.y + '</span><button type="button" class="cal-nav" data-nav="1">›</button></div><div class="cal-grid">'
        for (var i = 0; i < 7; i++) html += '<div class="cal-dow">' + DOW[i] + '</div>'
        for (var e2 = 0; e2 < inicioDow; e2++) html += '<button type="button" class="cal-day empty"></button>'
        for (var d = 1; d <= diasNoMes; d++) {
          var isSel = !!(sel && sel.y === view.y && sel.m === view.m && sel.d === d)
          html += '<button type="button" class="cal-day' + (isSel ? ' sel' : '') + '" data-d="' + d + '">' + d + '</button>'
        }
        pop.innerHTML = html + '</div>'
        pop.querySelectorAll('.cal-nav').forEach(function (b) {
          b.addEventListener('click', function () { view.m += parseInt((b as HTMLElement).dataset.nav!, 10); if (view.m < 0) { view.m = 11; view.y-- } if (view.m > 11) { view.m = 0; view.y++ } render() })
        })
        pop.querySelectorAll('.cal-day[data-d]').forEach(function (b) {
          b.addEventListener('click', function () {
            var d = parseInt((b as HTMLElement).dataset.d!, 10)
            sel = { y: view.y, m: view.m, d: d }
            inp.value = pad(d) + ' / ' + pad(view.m + 1) + ' / ' + view.y
            fechar(); inp.dispatchEvent(new Event('input', { bubbles: true }))
          })
        })
      }
      inp.addEventListener('click', abrir)
      inp.addEventListener('focus', abrir)
    }
    montarCalendario('t-data')

    // Pré-preenchimento via URL (vindo do portal do membro): noivos + data do
    // casamento. Ficam bloqueados, pois o ticket pertence àquele casamento.
    try {
      var params = new URLSearchParams(window.location.search)
      var qNoivos = params.get('noivos')
      var qData = params.get('data')
      if (qNoivos) {
        var elN = document.getElementById('t-noivos') as HTMLInputElement
        elN.value = qNoivos; elN.readOnly = true; elN.classList.add('locked')
      }
      if (qData) {
        var elD = document.getElementById('t-data') as HTMLInputElement
        elD.value = qData; elD.readOnly = true; elD.classList.add('locked')
      }
      syncBtn()
    } catch {}

    fetch('/api/ticket-membros').then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() }).then(d => {
      var membros = d?.membros ?? []
      var sel = document.getElementById('t-resp') as HTMLSelectElement
      membros.forEach((m: any) => { var o = document.createElement('option'); o.value = m.id; o.textContent = m.nome; sel.appendChild(o) })
    }).catch(() => { gateHint.textContent = 'Não foi possível carregar a lista de fotógrafos. Atualiza a página.' })

    /* Caixa de confirmação: o pedido só segue depois de confirmado o resumo */
    var confirmado = false
    var cfm = document.getElementById('cfm')!
    var cfmChk = document.getElementById('cfmChk') as HTMLInputElement
    var cfmOk = document.getElementById('cfmOk') as HTMLButtonElement
    function esc(s: string) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]) }
    function abrirResumo(fotos: string[], rows: [string, string][], total: string) {
      document.getElementById('cfmQtd')!.textContent = fotos.length + (fotos.length === 1 ? ' fotografia' : ' fotografias')
      document.getElementById('cfmFotos')!.innerHTML = fotos.map((x, i) => '<span><i>' + (i + 1) + '.</i>' + esc(x) + '</span>').join('')
      document.getElementById('cfmRows')!.innerHTML = rows.map(r => '<div class="cfm__row"><span class="k">' + esc(r[0]) + '</span><span class="v">' + esc(r[1]) + '</span></div>').join('')
      document.getElementById('cfmTotal')!.textContent = total
      cfmChk.checked = false; cfmOk.disabled = true; document.getElementById('cfmChkWrap')!.classList.remove('on')
      cfm.classList.add('open')
    }
    function fecharResumo() { cfm.classList.remove('open') }
    cfmChk.addEventListener('change', function () { cfmOk.disabled = !cfmChk.checked; document.getElementById('cfmChkWrap')!.classList.toggle('on', cfmChk.checked) })
    document.getElementById('cfmBack')!.addEventListener('click', fecharResumo)
    cfm.addEventListener('click', function (e) { if (e.target === cfm) fecharResumo() })
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecharResumo() })
    cfmOk.addEventListener('click', function () {
      if (!cfmChk.checked) return
      confirmado = true; fecharResumo()
      document.getElementById('ticketForm')!.dispatchEvent(new Event('submit', { cancelable: true }))
    })

    document.getElementById('ticketForm')!.addEventListener('submit', async function (e) {
      e.preventDefault()
      var g = (id: string) => (document.getElementById(id) as HTMLInputElement).value.trim()
      var respSel = document.getElementById('t-resp') as HTMLSelectElement
      var respOpt = respSel.selectedOptions[0]
      var responsavel = respOpt ? respOpt.textContent || '' : ''
      var mbway = g('t-mbway')
      var f = fmt(), q = n(), met = metodo()
      var nome = g('t-nome'), email = g('t-email'), noivos = g('t-noivos'), data = g('t-data'), tel = g('t-tel'), morada = g('t-morada'), msg = g('t-msg')
      var setMsg = (t: string, ok = false) => { var el = document.getElementById('formMsg')!; el.textContent = t; el.className = 'msg ' + (ok ? 'ok' : 'err') }
      if (!respSel.value || !mbway) { setMsg('Seleciona o responsável e a conta MB WAY.'); return }
      if (!nome || !email || !tel || !noivos || !data) { setMsg('Preenche todos os campos do cliente.'); return }
      if (!emailValido(email)) { setMsg('O email do cliente não está correto.'); return }
      if (f === 'papel' && !morada) { setMsg('Indica a morada para entrega em papel.'); return }
      // Código postal obrigatório em papel (formato 0000-000); junta-se à morada
      var cp = cpNorm(g('t-cp'))
      if (f === 'papel' && !cp) { setMsg('Indica o código postal (0000-000) para entrega em papel.'); return }
      if (f === 'papel') morada = morada + ', ' + cp
      if (!met) { setMsg('Escolhe o método de pagamento.'); return }

      var sub = q * PRICE, portes = (f === 'papel' && q < FREE) ? PORTES : 0, total = sub + portes
      // Antes de registar, mostra o resumo para confirmar os números das fotografias.
      if (!confirmado) {
        setMsg('')
        abrirResumo(fotosVal().split('\n').filter(Boolean), [
          ['Cliente', nome], ['Email', email], ['Contacto', tel], ['Noivos', noivos], ['Data do casamento', data],
          ['Formato', f === 'papel' ? 'Papel' : 'Digital'],
          ...(f === 'papel' ? [['Morada', morada]] : []),
          ['Pagamento', met], ['Responsável', responsavel],
        ] as [string, string][], euro(total))
        return
      }
      confirmado = false
      var btn = document.getElementById('btnSubmit') as HTMLButtonElement
      btn.disabled = true; btn.textContent = 'A registar…'
      var ctrl = new AbortController()
      var to = setTimeout(function () { ctrl.abort() }, 25000)
      try {
        var res = await fetch('/api/ticket-fotos', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ responsavel, responsavel_id: respSel.value, mbway_conta: mbway, metodo_pagamento: met, nome, email, telefone: tel, noivos, data_casamento: data, morada, formato: f, quantidade: q, subtotal: sub, portes, total, fotografias: fotosVal(), mensagem: msg, envio_auto: envioAuto() }),
          signal: ctrl.signal,
        })
        clearTimeout(to)
        var dd = await res.json().catch(() => ({}))
        if (res.ok && dd?.ok) {
          document.getElementById('orderBlock')!.style.display = 'none'
          var s = document.getElementById('sentBlock')!; s.classList.add('show')
          var recap = [dd.pedido]
          if (noivos) recap.push(noivos)
          if (data) recap.push(data)
          recap.push(q + ' fotografia' + (q > 1 ? 's' : ''))
          recap.push(f === 'papel' ? 'Papel' : 'Digital')
          recap.push(euro(total))
          recap.push(met)
          document.getElementById('sentRecap')!.innerHTML = recap.join(' · ')
          s.scrollIntoView({ behavior: 'smooth', block: 'center' })
        } else { setMsg(dd?.error || 'Não foi possível registar o ticket.'); btn.disabled = false; btn.textContent = 'Confirmar pedido' }
      } catch (err: any) {
        clearTimeout(to)
        if (err && err.name === 'AbortError') {
          setMsg('O pedido demorou a responder — pode já ter sido registado. Verifica em Pedidos de Fotos antes de repetir.')
        } else {
          setMsg('Erro de rede. Tenta novamente.')
        }
        btn.disabled = false; btn.textContent = 'Confirmar pedido'
      }
    })

    // Novo pedido — limpa os dados do cliente/pedido; mantém o responsável + conta
    // MB WAY. Noivos + data pertencem ao CASAMENTO e tratam-se conforme a origem:
    //   · Bloqueados (vieram do link do portal de um casamento específico, com a
    //     sua data): mantêm-se. Repreenchê-los seria impossível e deixaria o botão
    //     preso — e como trazem a data exata, não há ambiguidade.
    //   · Escritos à mão: limpam-se, para obrigar a indicar explicitamente o
    //     casamento de cada pedido. Assim nunca se misturam dois casamentos com o
    //     mesmo nome (ex.: "Ana e Rui") mas datas/eventos diferentes.
    document.getElementById('btnNovo')!.addEventListener('click', function () {
      ;['t-nome', 't-email', 't-tel', 't-morada', 't-cp', 't-msg'].forEach(function (id) { var el = document.getElementById(id) as HTMLInputElement | null; if (el) el.value = '' })
      ;['t-noivos', 't-data'].forEach(function (id) { var el = document.getElementById(id) as HTMLInputElement | null; if (el && !el.classList.contains('locked')) el.value = '' })
      seg.querySelectorAll('label').forEach(l => l.classList.remove('on')); (seg.querySelector('label[data-val="digital"]') as HTMLElement).classList.add('on')
      segM.querySelectorAll('label').forEach(l => l.classList.remove('on')); (segM.querySelector('label[data-val="Numerário"]') as HTMLElement).classList.add('on')
      fotoList.innerHTML = ''; addRow()
      var b = document.getElementById('btnSubmit') as HTMLButtonElement; b.textContent = 'Confirmar pedido'
      document.getElementById('formMsg')!.textContent = ''; avisoEmail.textContent = ''
      update()
      document.getElementById('sentBlock')!.classList.remove('show')
      document.getElementById('orderBlock')!.style.display = ''
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }, [])

  return (
    <div className="tkt" dangerouslySetInnerHTML={{ __html: BODY }} />
  )
}
