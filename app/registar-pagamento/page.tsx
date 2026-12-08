'use client'

// Registar Pagamento (noivos/pais). Percurso em 4 passos: Pagamento → Comprovativo → Contacto → Confirmar.
// Os dados que vêm do portal (?ref, ?noivos, ?data, ?fase, ?valor) aparecem já preenchidos num bilhete no topo.

import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import DataPT from '@/app/components/DataPT'
import './registar.css'
import { useEstadoPagamentos, BentoTopo, CartaoFases, CartaoPrestacoes, Cartao, Rotulo } from './EstadoPagamentos'

const OURO = '#d8be93'
const MBWAY_NUM = '916 162 728'

const FASES = [
  { v: 'ADJUDICAÇÃO', t: 'Adjudicação', d: 'Reserva da data', i: 'M12 3l2.6 5.6 6 .6-4.5 4 1.3 6L12 16.2 6.6 19.2l1.3-6-4.5-4 6-.6z' },
  { v: 'REFORÇO', t: 'Reforço', d: 'Pagamento intermédio', i: 'M4 12h16M12 4v16' },
  { v: 'FINAL', t: 'Final', d: 'Liquidação do valor', i: 'M5 12l4.5 4.5L19 7' },
]

const METODOS = [
  { v: 'MBWAY', t: 'MB WAY', i: 'M7 3h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2' },
  { v: 'TRANSFERENCIA', t: 'Transferência', i: 'M3 10l9-6 9 6M5 10v9M19 10v9M9 10v9M15 10v9M3 21h18' },
  { v: 'NUMERÁRIO', t: 'Numerário', i: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z' },
]

const PASSOS = ['Pagamento', 'Comprovativo', 'Contacto', 'Confirmar']

const eur = (n: number) => n.toLocaleString('pt-PT', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'
const dataPT = (iso: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '')

function Icone({ d, className = 'w-5 h-5' }: { d: string; className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden><path d={d} /></svg>
}

function RegistarPagamentoInner() {
  const params = useSearchParams()
  const refParam = params.get('ref') ?? ''
  const noivosParam = params.get('noivos') ?? ''
  const dataParam = /^\d{4}-\d{2}-\d{2}$/.test(params.get('data') ?? '') ? params.get('data')! : ''
  // Link com nome + data e sem ref: a referência é encontrada pela API
  const refPorNomeData = !refParam && !!noivosParam && !!dataParam
  // ?fase=REFORÇO&valor=1680 vem do botão "Próximo pagamento" do portal
  const faseParam = (params.get('fase') ?? '').toUpperCase()
  const valorParam = Number(params.get('valor') ?? '') > 0 ? String(Number(params.get('valor'))) : ''

  const [noivos, setNoivos] = useState(noivosParam)
  const [referencia, setReferencia] = useState(refParam)
  const [email, setEmail] = useState('')
  const [dataCasamento, setDataCasamento] = useState(dataParam)
  const [fase, setFase] = useState(FASES.some(f => f.v === faseParam) ? faseParam : '')
  const [valor, setValor] = useState(valorParam)
  const [metodo, setMetodo] = useState('MBWAY')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [arrastar, setArrastar] = useState(false)
  const [passo, setPasso] = useState(0)
  const [dir, setDir] = useState(1)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setNoivos(noivosParam); setReferencia(refParam); if (dataParam) setDataCasamento(dataParam) }, [noivosParam, refParam, dataParam])

  // Estado dos pagamentos (só para os próprios noivos ou admin; o total vem do portal em ?total=)
  const totalParam = Number(params.get('total') ?? '') > 0 ? Number(params.get('total')) : 0
  const { estado, adicionarLocal, carregado } = useEstadoPagamentos(refParam, totalParam, dataParam)
  const [novoId, setNovoId] = useState<string | undefined>()
  const temEstado = !!estado && totalParam > 0
  // Sem ?fase/?valor no link: começa já com o próximo pagamento em falta
  const preenchido = useRef(false)
  useEffect(() => {
    if (preenchido.current || !temEstado || !estado?.proxima) return
    preenchido.current = true
    if (!faseParam) setFase(estado.proxima.codigo)
    if (!valorParam && estado.valorProxima > 0) setValor(String(estado.valorProxima))
  }, [temEstado, estado, faseParam, valorParam])

  // O email fica guardado neste dispositivo para o próximo pagamento
  useEffect(() => { try { const e = localStorage.getItem('rl-pag-email'); if (e) setEmail(e) } catch {} }, [])

  // Colar uma captura de ecrã (Ctrl+V) no passo do comprovativo
  useEffect(() => {
    if (passo !== 1) return
    const colar = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find(x => /^image\/|pdf$/.test(x.type))
      if (f) pickFile(f)
    }
    window.addEventListener('paste', colar)
    return () => window.removeEventListener('paste', colar)
  }, [passo])

  function pickFile(f: File | null) {
    if (f && f.size > 20 * 1024 * 1024) { setErro('O ficheiro tem mais de 20 MB.'); return }
    setFile(f)
    setPreview(f && f.type.startsWith('image/') ? URL.createObjectURL(f) : null)
    setErro(null)
  }

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const valorNum = Number(String(valor).replace(',', '.'))
  const dadosFixos = !!noivosParam && (!!refParam || refPorNomeData) && !!dataParam

  // O que falta em cada passo (null = pode avançar)
  function falta(p: number): string | null {
    if (p === 0) {
      if (!fase) return 'Escolhe a fase do pagamento.'
      if (!(valorNum > 0)) return 'Indica o valor pago.'
      return null
    }
    if (p === 1) return file ? null : 'Anexa o comprovativo.'
    if (p === 2) {
      if (!noivos.trim()) return 'Falta o nome dos noivos.'
      if (!referencia.trim() && !refPorNomeData) return 'Falta a referência do evento.'
      if (!dataCasamento) return 'Falta a data do casamento/batizado.'
      if (!emailOk) return 'Indica um email válido para receberes o recibo.'
      return null
    }
    return null
  }

  function irPara(p: number) {
    if (p > passo) {
      for (let i = passo; i < p; i++) { const f = falta(i); if (f) { setPasso(i); setErro(f); return } }
    }
    setDir(p > passo ? 1 : -1); setErro(null); setPasso(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function copiarMbway() {
    try { await navigator.clipboard.writeText(MBWAY_NUM.replace(/\s/g, '')); setCopiado(true); setTimeout(() => setCopiado(false), 1800) } catch {}
  }

  async function submit() {
    for (let i = 0; i < 3; i++) { const f = falta(i); if (f) { setPasso(i); setErro(f); return } }
    setErro(null)
    setSending(true)
    try {
      try { localStorage.setItem('rl-pag-email', email.trim()) } catch {}
      // 1) Upload do comprovativo
      const fd = new FormData()
      fd.append('file', file!)
      const up = await fetch('/api/upload-image', { method: 'POST', body: fd }).then(r => r.json())
      if (!up?.url) throw new Error(up?.error || 'Falha ao carregar o comprovativo.')

      // 2) Regista o pagamento + envia emails
      const res = await fetch('/api/registar-pagamento-noivos', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome_noivos: noivos.trim(), email: email.trim(), referencia: referencia.trim(), data_casamento: dataCasamento, valor: valorNum, fase, metodo, comprovativo_url: up.url }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok || !d.ok) throw new Error(d?.error || 'Não foi possível registar o pagamento.')
      // Mostra já a grelha atualizada, com este pagamento como "por confirmar"
      if (temEstado) setNovoId(adicionarLocal({ fase_pagamento: fase ? [fase] : [], metodo_pagamento: metodo ? [metodo] : [], valor_liquidado: valorNum }))
      setDone(true)
      window.scrollTo({ top: 0 })
    } catch (e: any) {
      setErro(e?.message || 'Erro de rede. Tenta novamente.')
    } finally {
      setSending(false)
    }
  }

  const input = 'w-full bg-white/[0.03] border border-white/10 rounded-2xl px-4 py-3.5 text-white text-[16px] outline-none focus:border-[#d8be93]/70 focus:bg-[#d8be93]/[0.04] transition-colors placeholder:text-white/25'
  const labelCls = 'block text-[11px] tracking-[0.22em] uppercase text-[#d8be93]/80 mb-2'
  const faseObj = FASES.find(f => f.v === fase)
  const metodoObj = METODOS.find(m => m.v === metodo)!

  /* ─────────── Bilhete (dados do evento) ─────────── */
  const Bilhete = ({ compacto }: { compacto?: boolean }) => (
    <div className="rp-bilhete relative rounded-[22px] border border-[#d8be93]/30 bg-gradient-to-br from-[#1a1611] to-[#0f0d0a] overflow-hidden">
      <div className="flex items-stretch">
        <div className="flex-1 min-w-0 px-5 py-4">
          <p className="text-[10px] tracking-[0.3em] uppercase text-[#d8be93]/70">{refPorNomeData ? 'Evento' : referencia || 'Evento'}</p>
          <p className="rp-serif text-[24px] leading-tight text-white mt-1 truncate">{noivos || 'Os vossos nomes'}</p>
          <p className="text-[13px] text-white/50 mt-0.5">{dataCasamento ? dataPT(dataCasamento) : 'Data por indicar'}</p>
        </div>
        <div className="relative w-px my-3 border-l border-dashed border-[#d8be93]/30" />
        <div className="w-[118px] shrink-0 px-4 py-4 flex flex-col justify-center text-right">
          <p className="text-[10px] tracking-[0.25em] uppercase text-white/40">{faseObj?.t ?? 'Fase'}</p>
          <p className={`font-semibold tabular-nums leading-tight mt-1 ${valorNum > 0 ? 'text-[#d8be93] text-[22px]' : 'text-white/25 text-[18px]'}`}>{valorNum > 0 ? eur(valorNum) : '— €'}</p>
          {!compacto && <p className="text-[11px] text-white/35 mt-0.5">{metodoObj.t}</p>}
        </div>
      </div>
      <span className="absolute -top-3 right-[118px] translate-x-1/2 w-6 h-6 rounded-full bg-[#0b0a08]" />
      <span className="absolute -bottom-3 right-[118px] translate-x-1/2 w-6 h-6 rounded-full bg-[#0b0a08]" />
    </div>
  )

  /* ─────────── A carregar o estado (evita mostrar o formulário simples e depois saltar) ─────────── */
  if (totalParam > 0 && refParam && !carregado) return (
    <main className="rp min-h-screen bg-[#0b0a08] text-white grid place-items-center">
      <div className="flex flex-col items-center gap-4 rp-entra">
        <span className="w-9 h-9 rounded-full border-2 border-[#d8be93]/25 border-t-[#d8be93] animate-spin" />
        <p className="text-[11px] tracking-[0.3em] uppercase text-white/45">A carregar os pagamentos</p>
      </div>
    </main>
  )

  /* ─────────── Sucesso com a grelha atualizada ─────────── */
  if (done && temEstado && estado) return (
    <main className="rp min-h-screen bg-[#0b0a08] text-white">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-5 pt-20 lg:pt-10 pb-16">
        <header className="rp-entra flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7">
          <div className="rp-check shrink-0">
            <svg viewBox="0 0 52 52" className="w-16 h-16"><circle cx="26" cy="26" r="24" fill="none" stroke={OURO} strokeWidth="1.5" className="rp-check-c" /><path fill="none" stroke={OURO} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="M15 27l7 7 15-16" className="rp-check-v" /></svg>
          </div>
          <div className="min-w-0">
            <h1 className="rp-serif text-[36px] sm:text-[44px] font-light leading-[1.05]">Pagamento <em className="text-[#d8be93]">registado.</em></h1>
            <p className="text-white/55 mt-2 leading-relaxed text-[15px]">
              {eur(valorNum)} ficam por confirmar pela equipa. Com este pagamento, ficam registados {eur(estado.pago + estado.pendente)} de {eur(estado.total)}
              {estado.total - estado.pago - estado.pendente > 0.005 ? <> · faltam <span className="text-white">{eur(Math.round((estado.total - estado.pago - estado.pendente) * 100) / 100)}</span></> : <> · <span className="text-white">serviço todo registado</span></>}.
              {' '}Enviámos o recibo para <span className="text-white">{email}</span>.
            </p>
          </div>
        </header>

        <div className="rp-bento mt-8">
          <BentoTopo noivos={noivos} referencia={referencia} dataTxt={dataCasamento ? dataPT(dataCasamento) : ''} estado={estado}
            onUsarProxima={(f, v) => { setFase(f); setValor(String(v)); setFile(null); setNovoId(undefined); setDone(false); setPasso(0); window.scrollTo({ top: 0 }) }} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 mt-2.5 sm:mt-3">
            <CartaoFases estado={estado} delay={200} />
            <CartaoPrestacoes estado={estado} delay={260} destaque={novoId} />
          </div>
        </div>

        <div className="mt-8 flex justify-center">
          <button onClick={() => (history.length > 1 ? history.back() : window.close())}
            className="inline-flex items-center gap-2 rounded-full border border-[#d8be93]/50 px-7 py-3 text-[13px] tracking-[0.18em] uppercase text-[#d8be93] hover:bg-[#d8be93]/10 transition-colors">
            ‹ Voltar ao portal
          </button>
        </div>
      </div>
    </main>
  )

  /* ─────────── Sucesso (sem dados do evento) ─────────── */
  if (done) return (
    <main className="rp min-h-screen bg-[#0b0a08] text-white flex items-center justify-center px-5 py-14">
      <div className="w-full max-w-md text-center rp-entra">
        <div className="rp-check mx-auto mb-7">
          <svg viewBox="0 0 52 52" className="w-20 h-20"><circle cx="26" cy="26" r="24" fill="none" stroke={OURO} strokeWidth="1.5" className="rp-check-c" /><path fill="none" stroke={OURO} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="M15 27l7 7 15-16" className="rp-check-v" /></svg>
        </div>
        <h1 className="rp-serif text-[38px] font-light leading-tight">Pagamento <em className="text-[#d8be93]">registado.</em></h1>
        <p className="text-white/55 mt-4 leading-relaxed">Obrigado! Enviámos o recibo para <span className="text-white">{email}</span> e a equipa já foi avisada.</p>
        <div className="mt-8 text-left"><Bilhete /></div>
        <button onClick={() => (history.length > 1 ? history.back() : window.close())}
          className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#d8be93]/50 px-7 py-3 text-[13px] tracking-[0.18em] uppercase text-[#d8be93] hover:bg-[#d8be93]/10 transition-colors">
          ‹ Voltar ao portal
        </button>
      </div>
    </main>
  )

  /* ─────────── Percurso ─────────── */
  return (
    <main className="rp min-h-screen bg-[#0b0a08] text-white">
      <div className={`${temEstado ? 'max-w-[1180px]' : 'max-w-xl'} mx-auto px-4 sm:px-5 pt-20 lg:pt-10 pb-36 lg:pb-16`}>

        <header className="rp-entra">
          <p className="text-[11px] tracking-[0.34em] uppercase text-[#d8be93] mb-2">RL Photo · Video</p>
          <h1 className="rp-serif text-[40px] sm:text-[46px] font-light leading-[1.05]">Registar <em className="text-[#d8be93]">pagamento</em></h1>
          <p className="text-white/45 mt-3 leading-relaxed text-[15px]">Quatro passos rápidos. No fim recebem um recibo por email e a equipa fica logo a saber.</p>
        </header>

        {/* Estado dos pagamentos (grelha) ou, sem acesso, o bilhete com os dados do evento */}
        {temEstado ? (
          <div className="rp-bento mt-7 rounded-[28px] border border-white/[0.05] p-2.5 sm:p-3">
            <BentoTopo noivos={noivos} referencia={referencia} dataTxt={dataPT(dataCasamento)} estado={estado!}
              onUsarProxima={(f, v) => { setFase(f); setValor(String(v)); irPara(0) }} />
          </div>
        ) : (
          <div className="mt-7 rp-entra" style={{ animationDelay: '80ms' }}><Bilhete compacto /></div>
        )}

        <div className={temEstado ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-3 mt-3 items-start' : ''}>
        <div className={temEstado ? 'rp-cartao-bento rp-entra rounded-[22px] border border-white/[0.06] p-5 sm:p-7' : ''} style={temEstado ? { animationDelay: '200ms' } : undefined}>
        {temEstado && <Rotulo ponto>Registar novo pagamento</Rotulo>}

        {/* Passos */}
        <nav className={`${temEstado ? 'mt-6' : 'mt-8'} rp-entra`} style={{ animationDelay: '140ms' }} aria-label="Passos">
          <div className="relative flex justify-between">
            <div className="absolute left-4 right-4 top-4 h-px bg-white/10" />
            <div className="absolute left-4 top-4 h-px bg-[#d8be93] transition-all duration-500" style={{ width: `calc((100% - 2rem) * ${passo / (PASSOS.length - 1)})` }} />
            {PASSOS.map((p, i) => {
              const feito = i < passo, atual = i === passo
              return (
                <button key={p} type="button" onClick={() => irPara(i)} className="relative z-10 flex flex-col items-center gap-2 group" aria-current={atual ? 'step' : undefined}>
                  <span className={`w-8 h-8 rounded-full grid place-items-center text-[13px] font-semibold transition-all duration-300 ${atual ? 'bg-[#d8be93] text-[#0b0a08] shadow-[0_0_24px_-4px_rgba(216,190,147,0.8)] scale-110' : feito ? 'bg-[#d8be93]/20 text-[#d8be93] border border-[#d8be93]/50' : 'bg-[#0b0a08] text-white/35 border border-white/15 group-hover:border-white/35'}`}>
                    {feito ? '✓' : i + 1}
                  </span>
                  <span className={`text-[10px] sm:text-[11px] tracking-[0.15em] uppercase whitespace-nowrap ${atual ? 'text-white' : 'text-white/35 hidden sm:block'}`}>{p}</span>
                </button>
              )
            })}
          </div>
        </nav>

        <section key={passo} className={`mt-9 ${dir > 0 ? 'rp-desliza' : 'rp-desliza-volta'}`}>

          {/* 1 ── PAGAMENTO */}
          {passo === 0 && (
            <div className="grid gap-8">
              <div>
                <p className={labelCls}>Que pagamento estão a fazer?</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {FASES.map(f => {
                    const on = fase === f.v
                    return (
                      <button key={f.v} type="button" onClick={() => { setFase(f.v); setErro(null) }}
                        className={`rp-cartao rounded-2xl border px-3 py-4 text-left transition-all duration-300 ${on ? 'border-[#d8be93] bg-[#d8be93]/10 -translate-y-0.5 shadow-[0_10px_30px_-18px_rgba(216,190,147,0.9)]' : 'border-white/10 bg-white/[0.02] hover:border-white/30'}`}>
                        <span className={`w-9 h-9 rounded-full grid place-items-center mb-3 transition-colors ${on ? 'bg-[#d8be93] text-[#0b0a08]' : 'bg-[#d8be93]/10 text-[#d8be93]'}`}><Icone d={f.i} className="w-4 h-4" /></span>
                        <span className={`block text-[15px] font-medium ${on ? 'text-white' : 'text-white/80'}`}>{f.t}</span>
                        <span className="block text-[11.5px] text-white/40 mt-0.5 leading-snug">{f.d}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className={labelCls}>Valor pago</p>
                <div className={`flex items-baseline gap-2 rounded-2xl border px-5 py-4 transition-colors ${valorNum > 0 ? 'border-[#d8be93]/50 bg-[#d8be93]/[0.04]' : 'border-white/10 bg-white/[0.03]'} focus-within:border-[#d8be93]/80`}>
                  <input type="text" inputMode="decimal" value={valor} placeholder="0"
                    onChange={e => { setValor(e.target.value.replace(/[^\d.,]/g, '')); setErro(null) }}
                    onKeyDown={e => e.key === 'Enter' && irPara(1)}
                    className="flex-1 min-w-0 bg-transparent outline-none text-[40px] font-light tabular-nums text-white placeholder:text-white/20" aria-label="Valor pago em euros" />
                  <span className="text-[26px] text-[#d8be93]/70 font-light">€</span>
                </div>
                {valorParam && valor === valorParam && <p className="text-[12px] text-white/40 mt-2">Valor indicado no vosso portal para este pagamento. Podem alterá-lo se pagaram outro montante.</p>}
              </div>

              <div>
                <p className={labelCls}>Como pagaram?</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {METODOS.map(m => {
                    const on = metodo === m.v
                    return (
                      <button key={m.v} type="button" onClick={() => setMetodo(m.v)}
                        className={`rounded-2xl border py-3.5 flex flex-col items-center gap-2 text-[13px] transition-all duration-300 ${on ? 'border-[#d8be93] bg-[#d8be93]/10 text-white' : 'border-white/10 bg-white/[0.02] text-white/60 hover:border-white/30'}`}>
                        <span className={on ? 'text-[#d8be93]' : 'text-white/45'}><Icone d={m.i} /></span>
                        {m.t}
                      </button>
                    )
                  })}
                </div>
                {metodo === 'MBWAY' && (
                  <div className="rp-desliza mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#d8be93]/25 bg-[#d8be93]/[0.05] px-4 py-3">
                    <p className="text-[13.5px] text-white/70 leading-snug">MB WAY para <span className="text-[#d8be93] font-medium tabular-nums">{MBWAY_NUM}</span><br /><span className="text-white/40">Liliana Gonçalves</span></p>
                    <button type="button" onClick={copiarMbway}
                      className="shrink-0 rounded-full border border-[#d8be93]/40 px-4 py-2 text-[12px] tracking-[0.12em] uppercase text-[#d8be93] hover:bg-[#d8be93]/10 transition-colors">
                      {copiado ? 'Copiado ✓' : 'Copiar'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2 ── COMPROVATIVO */}
          {passo === 1 && (
            <div>
              <p className={labelCls}>Comprovativo do pagamento</p>
              <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden"
                onChange={e => pickFile(e.target.files?.[0] ?? null)} />
              <button type="button" onClick={() => fileRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setArrastar(true) }}
                onDragLeave={() => setArrastar(false)}
                onDrop={e => { e.preventDefault(); setArrastar(false); pickFile(e.dataTransfer.files?.[0] ?? null) }}
                className={`relative w-full rounded-[22px] border-2 border-dashed transition-all duration-300 overflow-hidden ${arrastar ? 'border-[#d8be93] bg-[#d8be93]/10 scale-[1.01]' : file ? 'border-[#d8be93]/50 bg-[#d8be93]/[0.03]' : 'border-white/15 hover:border-[#d8be93]/60 bg-white/[0.02]'}`}>
                {preview ? (
                  <div className="p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preview} alt="Comprovativo" className="max-h-72 mx-auto rounded-xl rp-entra" />
                  </div>
                ) : file ? (
                  <div className="py-12 flex flex-col items-center gap-3 rp-entra">
                    <span className="w-14 h-14 rounded-2xl bg-[#d8be93]/15 text-[#d8be93] grid place-items-center text-[13px] font-semibold">PDF</span>
                    <span className="text-white/80 text-[14px] px-6 truncate max-w-full">{file.name}</span>
                  </div>
                ) : (
                  <div className="py-14 px-6 flex flex-col items-center gap-3">
                    <span className="rp-flutua w-14 h-14 rounded-full bg-[#d8be93]/10 text-[#d8be93] grid place-items-center">
                      <Icone d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" className="w-6 h-6" />
                    </span>
                    <span className="text-white/80 text-[15px]">Toca para escolher a foto ou o PDF</span>
                    <span className="text-white/35 text-[12.5px]">No computador podem arrastar o ficheiro para aqui ou colar uma captura (Ctrl+V)</span>
                  </div>
                )}
              </button>
              {file && (
                <div className="flex items-center justify-between mt-3 text-[12.5px]">
                  <span className="text-white/40 truncate">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</span>
                  <span className="flex gap-4 shrink-0">
                    <button type="button" onClick={() => fileRef.current?.click()} className="text-[#d8be93] hover:underline">Trocar</button>
                    <button type="button" onClick={() => pickFile(null)} className="text-white/40 hover:text-white">Remover</button>
                  </span>
                </div>
              )}
              <p className="text-[12.5px] text-white/35 mt-4 leading-relaxed">Pode ser a captura de ecrã do MB WAY ou do homebanking. Garantam que se vê o valor e a data.</p>
            </div>
          )}

          {/* 3 ── CONTACTO */}
          {passo === 2 && (
            <div className="grid gap-6">
              {dadosFixos ? (
                <div className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3">
                  <span className="w-8 h-8 rounded-full bg-[#d8be93]/15 text-[#d8be93] grid place-items-center text-[13px]">✓</span>
                  <p className="text-[13.5px] text-white/60 leading-snug">Os dados do evento vêm do vosso portal: <span className="text-white">{noivos}</span>, {dataPT(dataCasamento)}.</p>
                </div>
              ) : (
                <>
                  <div>
                    <label className={labelCls}>Nome dos noivos/pais</label>
                    <input className={input} value={noivos} readOnly={!!noivosParam} onChange={e => setNoivos(e.target.value)} placeholder="Ana & Miguel" />
                  </div>
                  {!refPorNomeData && <div>
                    <label className={labelCls}>Referência do evento</label>
                    <input className={input} value={referencia} readOnly={!!refParam}
                      onChange={e => setReferencia(e.target.value.toUpperCase())} placeholder="CAS_000_26_RL" />
                    <p className="text-[12px] text-white/35 mt-1.5">Tal como vos foi dada, por exemplo CAS_026_26_RL.</p>
                  </div>}
                  <div>
                    <label className={labelCls}>Data do casamento/batizado</label>
                    <DataPT value={dataCasamento} onChange={setDataCasamento} className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-4 py-3.5 text-[16px] outline-none justify-between" />
                  </div>
                </>
              )}
              <div>
                <label className={labelCls} htmlFor="rp-email">Email para o recibo</label>
                <div className="relative">
                  <input id="rp-email" type="email" autoComplete="email" className={`${input} pr-12`} value={email}
                    onChange={e => { setEmail(e.target.value); setErro(null) }}
                    onKeyDown={e => e.key === 'Enter' && irPara(3)} placeholder="nome@email.com" />
                  {emailOk && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#d8be93] rp-entra">✓</span>}
                </div>
                <p className="text-[12px] text-white/35 mt-1.5">Fica guardado neste telemóvel para o próximo pagamento.</p>
              </div>
            </div>
          )}

          {/* 4 ── CONFIRMAR */}
          {passo === 3 && (
            <div>
              <p className={labelCls}>Confirmem os dados</p>
              <div className="rounded-[22px] border border-white/[0.08] bg-white/[0.02] divide-y divide-white/[0.06]">
                {[
                  { l: 'Fase', v: faseObj?.t ?? '—', p: 0 },
                  { l: 'Valor', v: valorNum > 0 ? eur(valorNum) : '—', p: 0, destaque: true },
                  { l: 'Método', v: metodoObj.t, p: 0 },
                  { l: 'Comprovativo', v: file?.name ?? '—', p: 1 },
                  { l: 'Evento', v: `${noivos}${dataCasamento ? ` · ${dataPT(dataCasamento)}` : ''}`, p: 2 },
                  { l: 'Recibo para', v: email, p: 2 },
                ].map(x => (
                  <button key={x.l} type="button" onClick={() => irPara(x.p)} className="group w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-white/[0.02] transition-colors">
                    <span className="text-[12px] tracking-[0.15em] uppercase text-white/40 shrink-0">{x.l}</span>
                    <span className="flex items-center gap-3 min-w-0">
                      <span className={`truncate ${x.destaque ? 'text-[#d8be93] text-[20px] font-semibold tabular-nums' : 'text-white/85 text-[14.5px]'}`}>{x.v}</span>
                      <span className="text-[11px] text-white/25 group-hover:text-[#d8be93] transition-colors shrink-0">Editar</span>
                    </span>
                  </button>
                ))}
              </div>
              {preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Comprovativo" className="mt-4 max-h-40 rounded-xl border border-white/10 mx-auto" />
              )}
            </div>
          )}

          {erro && <p className="rp-abana mt-6 rounded-xl border border-red-400/25 bg-red-400/[0.06] px-4 py-3 text-[13.5px] text-red-200 text-center" role="alert">{erro}</p>}
        </section>

      {/* Barra de ação: fixa em baixo no telemóvel; no computador fica dentro do cartão */}
      <div className={`fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-[#0b0a08] via-[#0b0a08]/95 to-transparent pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${temEstado ? 'lg:static lg:bg-none lg:p-0 lg:mt-8' : ''}`}>
        <div className={`${temEstado ? 'max-w-xl lg:max-w-none px-5 lg:px-0' : 'max-w-xl px-5'} mx-auto flex items-center gap-3`}>
          {passo > 0 && (
            <button type="button" onClick={() => irPara(passo - 1)} disabled={sending}
              className="w-14 h-14 shrink-0 rounded-full border border-white/15 text-white/70 hover:border-white/40 hover:text-white transition-colors text-xl" aria-label="Voltar">‹</button>
          )}
          {passo < 3 ? (
            <button type="button" onClick={() => irPara(passo + 1)}
              className={`flex-1 h-14 rounded-full font-semibold tracking-[0.15em] uppercase text-[13px] transition-all ${falta(passo) ? 'bg-[#d8be93]/25 text-white/60' : 'bg-[#d8be93] text-[#0b0a08] shadow-[0_10px_34px_-12px_rgba(216,190,147,0.8)]'}`}>
              Continuar · {PASSOS[passo + 1]}
            </button>
          ) : (
            <button type="button" onClick={submit} disabled={sending}
              className="relative flex-1 h-14 rounded-full bg-[#d8be93] text-[#0b0a08] font-semibold tracking-[0.15em] uppercase text-[13px] shadow-[0_10px_34px_-12px_rgba(216,190,147,0.8)] disabled:opacity-70 overflow-hidden">
              {sending ? <span className="inline-flex items-center gap-2"><span className="rp-roda w-4 h-4 rounded-full border-2 border-[#0b0a08]/30 border-t-[#0b0a08]" />A registar…</span> : `Registar ${valorNum > 0 ? eur(valorNum) : 'pagamento'}`}
            </button>
          )}
        </div>
      </div>
        </div>

        {/* Coluna da direita: fases e histórico */}
        {temEstado && (
          <div className="grid gap-3">
            <CartaoFases estado={estado!} delay={260} />
            <CartaoPrestacoes estado={estado!} delay={320} />
          </div>
        )}
        </div>
      </div>
    </main>
  )
}

export default function RegistarPagamentoPage() {
  return <Suspense><RegistarPagamentoInner /></Suspense>
}
