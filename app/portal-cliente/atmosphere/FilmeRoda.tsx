'use client'

/* "O Nosso Filme" em roda (versão nova, em teste num portal): os vídeos num arco 3D
   parado, a ficha do vídeo escolhido (entrega, pacote, tempo para download, Ver,
   Descarregar, Partilhar, Testemunho) e, à direita, o ponto de situação do filme.
   Mesmos dados do FilmeRL; o testemunho grava em /api/filme-nota. */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { prazoVideoDias } from '@/lib/crm'
import { linkDescarregar } from '@/lib/linkDescarregar'
import { embedDe } from '@/lib/videoEmbed'
import { useBatizado } from './PortalShell'
import type { VideoRL } from './FilmeRL'

export const DIAS_DOWNLOAD = 30
const PASSO = 22

export const hojeLx = () => new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date()) + 'T12:00:00Z')
export const dia = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z')
export function somaUteis(iso: string, n: number) { const d = dia(iso); let k = 0; while (k < n) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) k++ } return d }
export function uteisEntre(a: Date, b: Date) { const d = new Date(a); let k = 0; while (d < b) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) k++ } return k }
export const dataPt = (d: Date, ano = true) => d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', ...(ano ? { year: 'numeric' } : {}), timeZone: 'UTC' })
export const isoOk = (s?: string | null) => /^\d{4}-\d{2}-\d{2}/.test(String(s ?? ''))
export const quandoEstreia = (iso: string) => {
  const d = new Date(iso)
  const s = d.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Lisbon' })
  const h = d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Lisbon' }).replace(':', 'h')
  return `${s.charAt(0).toUpperCase() + s.slice(1)} às ${h}`
}

/** Títulos do Notion vêm em maiúsculas: mostrar "Wedding Film", "Pré-Wedding", "Teaser/Trailer" */
export const nomeDe = (t: string) => t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s/-])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase()) : t

/* Pré-visualização (?demo=1 no endereço): vídeos de exemplo do Vimeo, só neste ecrã.
   Datas de entrega escolhidas para mostrar os estados do download. */
const DEMO: Record<string, [string, number]> = {
  sde: ['https://vimeo.com/1220107865', 40],
  pre: ['https://vimeo.com/1220034970', 3],
  teaser: ['https://vimeo.com/1220030063', 25],
  filme: ['https://vimeo.com/1220023336', 1],
}
function comDemo(vs: VideoRL[]): VideoRL[] {
  const h = hojeLx()
  return vs.map(v => {
    const d = DEMO[tipoDe(v)]; if (!d) return v
    const e = new Date(h); e.setUTCDate(e.getUTCDate() - d[1])
    return { ...v, url: d[0], enviadoEm: e.toISOString().slice(0, 10) }
  })
}

export type Tipo = 'sde' | 'pre' | 'teaser' | 'filme' | 'outro'
export const tipoDe = (v: VideoRL): Tipo => {
  const u = v.titulo.toUpperCase()
  if (v.principal || u.includes('WEDDING FILM')) return 'filme'
  if (u.includes('SAME DAY')) return 'sde'
  if (u.includes('PRÉ-WEDDING') || u.includes('PRE-WEDDING') || u.includes('PRÉ WEDDING')) return 'pre'
  if (u.includes('TEASER') || u.includes('TRAILER')) return 'teaser'
  return 'outro'
}
const ROTULO: Record<Tipo, string> = { sde: 'No próprio dia', pre: 'Antes do dia', teaser: 'Teaser', filme: 'Filme completo', outro: 'Vídeo' }
const ORDEM: Tipo[] = ['sde', 'pre', 'teaser', 'outro', 'filme']

function Conta({ ate, atraso = 400 }: { ate: number; atraso?: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let raf = 0; const t0 = performance.now() + atraso
    const f = (t: number) => { const p = Math.max(0, Math.min(1, (t - t0) / 1600)); setN(Math.round(ate * (1 - Math.pow(1 - p, 4)))); if (p < 1) raf = requestAnimationFrame(f) }
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf)
  }, [ate, atraso])
  return <>{n}</>
}

export function FilmeRoda({ title, heroUrl, backHref, videos: videosTodos, dataCasamento, proposta, paginaConvidados, estreia, referencia, exemplo }: {
  title: string
  heroUrl?: string | null
  backHref: string
  videos: VideoRL[]
  dataCasamento?: string | null
  proposta?: string | null
  intro?: ReactNode
  paginaConvidados?: string | null
  estreia?: string | null
  referencia?: string | null
  /** Mostrar sempre os vídeos de exemplo (portal de teste), sem o aviso */
  exemplo?: boolean
}) {
  const batizado = useBatizado()
  const evento = batizado ? 'batizado' : 'casamento'
  const hoje = useMemo(hojeLx, [])

  // Estreia marcada: o filme principal fica escondido até à hora
  const [demo, setDemo] = useState(false)
  useEffect(() => { setDemo(/[?&]demo=1(&|$)/.test(window.location.search)) }, [])
  const comExemplos = demo || Boolean(exemplo)
  const estreiaMs = estreia && !isNaN(Date.parse(estreia)) ? Date.parse(estreia) : null
  const emEstreia = estreiaMs !== null && estreiaMs > Date.now()
  const videos = useMemo(() => {
    const base = comExemplos ? comDemo(videosTodos) : videosTodos
    const vs = emEstreia && !comExemplos ? base.map(v => v.principal ? { ...v, url: null } : v) : base
    return [...vs].sort((a, b) => ORDEM.indexOf(tipoDe(a)) - ORDEM.indexOf(tipoDe(b)))
  }, [videosTodos, emEstreia, comExemplos])
  const N = videos.length

  const casamento = isoOk(dataCasamento) ? dataCasamento!.slice(0, 10) : null
  const dias = prazoVideoDias(proposta)
  const previsto = casamento ? somaUteis(casamento, dias) : null
  const pacote = proposta ? proposta.charAt(0).toUpperCase() + proposta.slice(1).toLowerCase() : null
  const principal = videos.find(v => tipoDe(v) === 'filme') ?? null
  const filmeEntregue = Boolean(principal?.url)
  const prontos = videos.filter(v => v.url).length
  const pctPrazo = filmeEntregue ? 100 : casamento ? Math.round(Math.min(dias, uteisEntre(dia(casamento), hoje)) / dias * 100) : 0
  const faltaDias = previsto ? Math.max(0, Math.ceil((previsto.getTime() - hoje.getTime()) / 864e5)) : 0

  // Capas: og:image do Vimeo/YouTube; sem ela, a foto do casal (as imagens de modelo do Notion não se usam)
  const [capas, setCapas] = useState<Record<string, string>>({})
  const chave = videos.map(v => v.url ?? '').join('|')
  useEffect(() => {
    let vivo = true
    Promise.all(videos.filter(v => v.url).map(async v => {
      try { const d = await fetch(`/api/link-preview?url=${encodeURIComponent(v.url!)}`).then(r => r.json()); return d?.image ? [v.url!, String(d.image).replace(/&amp;/g, '&')] as const : null } catch { return null }
    })).then(rows => { if (!vivo) return; const n: Record<string, string> = {}; for (const r of rows) if (r) n[r[0]] = r[1]; setCapas(n) })
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])
  const capaDe = (v: VideoRL) => (v.url && capas[v.url]) || heroUrl || null

  // Testemunho (nota + palavras), o mesmo que a "nota ao filme"
  const [teste, setTeste] = useState<{ nota: number; comentario: string } | null>(null)
  useEffect(() => {
    if (!referencia) return
    fetch(`/api/filme-nota?ref=${encodeURIComponent(referencia)}`).then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.nota) setTeste({ nota: d.nota, comentario: d.comentario ?? '' }) }).catch(() => {})
  }, [referencia])

  // Vídeo escolhido: o primeiro já entregue; se nenhum, o filme
  const [ativo, setAtivo] = useState(() => { const k = videos.findIndex(v => v.url); return k >= 0 ? k : Math.max(0, videos.indexOf(principal!)) })
  const v = videos[Math.min(ativo, N - 1)]

  // ── Arco 3D: cartões parados e centrados; o escolhido sobe e vem à frente ──
  const palco = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLDivElement | null)[]>([])
  const ativoRef = useRef(ativo); ativoRef.current = ativo
  useEffect(() => {
    const el = palco.current; if (!el) return
    const folga = () => el.clientWidth < 600 ? 10 : el.clientWidth < 900 ? 16 : 26
    const medir = () => el.style.setProperty('--cw', Math.max(66, Math.min(196, (el.clientWidth - 24 - 3 * folga()) / 4)) + 'px')
    medir(); const ro = new ResizeObserver(medir); ro.observe(el)
    const destaque = videos.map(() => 0)
    let ultimo = performance.now(), raf = 0
    const desenhar = (agora: number) => {
      const dt = Math.min(.05, (agora - ultimo) / 1000); ultimo = agora
      const c0 = cards.current[0]
      const R = c0 ? (c0.offsetWidth + folga()) / (2 * Math.sin(PASSO * Math.PI / 360)) : 300
      cards.current.forEach((c, i) => {
        if (!c) return
        destaque[i] += ((i === ativoRef.current ? 1 : 0) - destaque[i]) * Math.min(1, dt * 8)
        const p = destaque[i], a = (i - (N - 1) / 2) * PASSO, rad = a * Math.PI / 180
        c.style.transform = `translate3d(${Math.sin(rad) * R}px, ${(1 - Math.cos(rad)) * 46 - p * 22}px, ${-Math.cos(rad) * R + R * .5 + p * 70}px) rotateY(${-a * (1 - p * .6)}deg)`
        c.style.opacity = String(.6 + .4 * p)
        c.style.zIndex = String(Math.round(p * 10))
      })
      raf = requestAnimationFrame(desenhar)
    }
    raf = requestAnimationFrame(desenhar)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [N, videos])

  // ── Vídeo a tocar no ecrã 16:9 por baixo do arco; testemunho numa janela ──
  const [aTocar, setATocar] = useState<number | null>(null)
  const [tAberto, setTAberto] = useState<VideoRL | null>(null)
  const ecra = useRef<HTMLDivElement>(null)
  const mostrarEcra = () => requestAnimationFrame(() => {
    const e = ecra.current; if (!e) return
    const r = e.getBoundingClientRect()
    if (r.top < 70 || r.bottom > window.innerHeight - 90) e.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
  const ver = (x: VideoRL) => {
    if (!embedDe(x.url)) { if (x.url) window.open(x.url, '_blank', 'noopener'); return }
    const i = videos.indexOf(x)
    setAtivo(i); setATocar(i); mostrarEcra()
  }
  const algoAberto = Boolean(tAberto)
  useEffect(() => {
    document.body.classList.toggle('fr-modal', algoAberto)
    return () => document.body.classList.remove('fr-modal')
  }, [algoAberto])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (tAberto) { if (e.key === 'Escape') setTAberto(null); return }
      const alvo = e.target as HTMLElement
      if (alvo?.closest?.('input, textarea, [contenteditable]')) return
      if (e.key === 'ArrowRight') { setAtivo(a => Math.min(N - 1, a + 1)); setATocar(null) }
      if (e.key === 'ArrowLeft') { setAtivo(a => Math.max(0, a - 1)); setATocar(null) }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [tAberto, N])

  const clicarCard = (i: number) => {
    if (i === ativo && videos[i].url) ver(videos[i])
    else { setAtivo(i); setATocar(null); mostrarEcra() }
  }

  // Partilhar com os convidados
  const [copiado, setCopiado] = useState(false)
  async function partilhar(x: VideoRL) {
    const texto = paginaConvidados ? `Olá! Já podem ver o filme do nosso ${evento} aqui: ${paginaConvidados}` : `Olá! Já podem ver o ${x.titulo} do nosso ${evento}: ${x.url}`
    try { if (navigator.share) { await navigator.share({ title: x.titulo, text: texto }); return } } catch { return }
    try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 3000) } catch {}
  }

  // Percurso (lado direito)
  const tem = (t: Tipo) => videos.find(x => tipoDe(x) === t)
  const etapas: { t: string; d: string; feita: boolean; agora?: boolean }[] = []
  if (tem('pre')) etapas.push({ t: 'Pré-wedding', d: 'Antes do dia', feita: !!tem('pre')!.url })
  if (casamento) etapas.push({ t: batizado ? 'Batizado' : 'Casamento', d: dataPt(dia(casamento)), feita: dia(casamento) <= hoje })
  if (tem('sde')) etapas.push({ t: 'Same Day Edit', d: 'No próprio dia', feita: !!tem('sde')!.url })
  if (tem('teaser')) etapas.push({ t: nomeDe(tem('teaser')!.titulo), d: 'Primeira peça', feita: !!tem('teaser')!.url })
  if (principal) etapas.push({
    t: nomeDe(principal.titulo), feita: filmeEntregue, agora: !filmeEntregue,
    d: filmeEntregue ? 'Entregue' : emEstreia && estreia ? `Estreia · ${quandoEstreia(estreia)}` : previsto ? `Em edição · até ${dataPt(previsto, false)}` : 'Em edição',
  })

  return (
    <div className="fr">
      <style>{CSS_RODA}</style>
      <div className="fr-c">
        {demo && <div className="fr-demo fr-mono">Pré-visualização · vídeos de exemplo, só neste ecrã</div>}
        <section className="fr-hero">
          <div className="fr-amb" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {v && capaDe(v) && <img key={capaDe(v)!} src={capaDe(v)!} alt="" />}
          </div>
          <div className="fr-topo">
            <a className="fr-voltar" href={backHref}>← Voltar</a>
            <span className="fr-chip fr-mono"><span className="fr-ponto" />{filmeEntregue ? `${principal ? nomeDe(principal.titulo) : 'Filme'} entregue` : `${prontos} de ${N} ${N === 1 ? 'vídeo pronto' : 'vídeos prontos'}`}</span>
          </div>

          <div className="fr-grid">
            <div className="fr-principal">
              <div className="fr-titulo">
                <div className="fr-mono fr-rot">{title || 'O Nosso Filme'}</div>
                <h1><span className="l"><span>O vosso dia, contado</span></span><span className="l"><span>como um <em>filme</em></span></span></h1>
                <p>Cada vídeo aparece aqui assim que fica pronto, e recebem também um aviso por email e no sino do portal.</p>
              </div>

              <div className="fr-palco" ref={palco}>
                <div className="fr-anel">
                  {videos.map((x, i) => (
                    <div key={x.titulo + i} ref={el => { cards.current[i] = el }} role="button" tabIndex={0} aria-label={x.titulo}
                      className={`fr-card${x.url ? '' : ' espera'}${i === ativo ? ' ativo' : ''}`}
                      onClick={() => clicarCard(i)} onKeyDown={e => { if (e.key === 'Enter') clicarCard(i) }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {capaDe(x) ? <img src={capaDe(x)!} alt="" draggable={false} /> : <div className="fr-sem-capa" />}
                      {!x.url && <div className="fr-cadeado"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.3"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg></div>}
                      {i === ativo && x.url && <div className="fr-play">▶</div>}
                      <div className="fr-tag"><b>{nomeDe(x.titulo).replace(/\//g, '/​')}</b><span className="fr-bolinha" /></div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="fr-info">
                {v && <div key={v.titulo} className="fr-troca" style={{ width: '100%' }}>{ficha(v)}</div>}
                <div className="fr-pontos">{videos.map((x, k) => <button key={k} type="button" aria-label={x.titulo} className={k === ativo ? 'on' : ''} onClick={() => { setAtivo(k); setATocar(null) }} />)}</div>
                <div className="fr-mono fr-dica">Toquem num vídeo para ver os detalhes</div>
              </div>
            </div>

            <aside className="fr-lado">
              <div className="fr-cartao fr-grande" style={{ animationDelay: '.15s' }}>
                <div className="fr-mono fr-rot fr-topo-c"><span className="fr-ponto" />{principal ? nomeDe(principal.titulo) : (batizado ? 'O filme' : 'Wedding Film')}</div>
                {filmeEntregue
                  ? <div className="fr-num fr-num-txt">Entregue</div>
                  : emEstreia && estreia
                    ? <div className="fr-num fr-num-txt">Estreia</div>
                    : previsto
                      ? <div className="fr-num"><Conta ate={faltaDias} /><small>{faltaDias === 1 ? 'dia' : 'dias'}</small></div>
                      : <div className="fr-num fr-num-txt">Em breve</div>}
                <div className="fr-rod">
                  {filmeEntregue ? <>Já podem ver e descarregar o vosso filme.</>
                    : emEstreia && estreia ? <><b>{quandoEstreia(estreia)}</b></>
                    : previsto ? <>até à data prevista · <b>{dataPt(previsto)}</b><br />{pctPrazo}% do prazo já passou</>
                    : <>A data prevista aparece aqui assim que houver data do {evento}.</>}
                </div>
                <div className="fr-barra"><i style={{ ['--w' as string]: pctPrazo + '%' }} /></div>
                <div className="fr-mini">
                  <div><b><Conta ate={prontos} />/{N}</b><span>Prontos</span></div>
                  <div><b><Conta ate={dias} /></b><span>Dias úteis</span></div>
                  <div><b>{pacote ?? '—'}</b><span>Pacote</span></div>
                </div>
              </div>
              <div className="fr-mono fr-rot fr-sub">O percurso</div>
              <div className="fr-percurso">
                {etapas.map((e, k) => (
                  <div key={e.t + k} className={`fr-cartao fr-etapa ${e.feita ? 'feita' : e.agora ? 'agora' : 'futura'}`} style={{ animationDelay: `${.25 + k * .08}s` }}>
                    <div><div className="d">{e.d}</div><div className="t">{e.t}</div></div>
                    <span className="marca">{e.feita ? '✓' : ''}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </section>

      </div>

      {/* Testemunho */}
      <div className={`fr-folha${tAberto ? ' aberta' : ''}`} onClick={e => { if (e.target === e.currentTarget) setTAberto(null) }} role="dialog" aria-modal="true" aria-label="Deixar testemunho">
        {tAberto && referencia && <Testemunho v={tAberto} referencia={referencia} antes={teste} onGravado={setTeste} onFechar={() => setTAberto(null)} />}
      </div>
    </div>
  )

  // ── Ficha do vídeo escolhido ──
  function ficha(v: VideoRL) {
    const t = tipoDe(v)
    const entregue = Boolean(v.url)
    const env = isoOk(v.enviadoEm) ? dia(v.enviadoEm!) : null
    let estado: ReactNode, entrega: ReactNode, down: ReactNode, pct = 0, cor = 'var(--fr-verde)', botoes: ReactNode
    const pac = <><span style={{ color: 'var(--fr-verde)' }}>✓ Incluído</span><small>Faz parte do vosso pacote{pacote ? ` · ${pacote}` : ''}</small></>
    if (!entregue) {
      estado = <span className="fr-estado esp">{t === 'filme' && emEstreia ? 'Estreia marcada' : 'A aguardar'}</span>
      entrega = t === 'filme'
        ? (emEstreia && estreia ? <>Estreia<small>{quandoEstreia(estreia)}</small></> : previsto ? <>Previsto até {dataPt(previsto)}<small>{dias} dias úteis depois do {evento}</small></> : <>Em edição<small>{dias} dias úteis depois do {evento}</small></>)
        : t === 'sde' ? <>No próprio dia<small>Mostrado durante a festa</small></>
        : t === 'pre' ? <>Antes do {evento}<small>Depois da sessão pré-wedding</small></>
        : t === 'teaser' ? <>Antes do filme completo<small>Avisamos assim que estiver pronto</small></>
        : <>Em breve<small>Avisamos assim que estiver pronto</small></>
      down = <>{DIAS_DOWNLOAD} dias depois da entrega<small>Avisamos por email e no sino</small></>
      botoes = <button className="fr-btn vidro peq" disabled><span>{t === 'filme' && emEstreia ? 'Em breve' : 'Aguardar'}</span></button>
    } else {
      estado = <span className="fr-estado ok">● Disponível</span>
      entrega = env ? <>Entregue a {dataPt(env)}<small>{t === 'sde' ? `No próprio dia do ${evento}` : t === 'filme' ? `Prazo: ${dias} dias úteis` : 'Já disponível'}</small></> : <>Entregue<small>Já disponível</small></>
      let expirou = false
      if (env) {
        const lim = new Date(env); lim.setUTCDate(lim.getUTCDate() + DIAS_DOWNLOAD)
        const f = Math.round((lim.getTime() - hoje.getTime()) / 864e5)
        if (f < 0) { expirou = true; cor = '#f87171'; pct = 100; down = <><span style={{ color: cor }}>Terminou a {dataPt(lim, false)}</span><small>Podem pedir um novo link no Atendimento</small></> }
        else { cor = f <= 7 ? '#fbbf24' : 'var(--fr-verde)'; pct = (DIAS_DOWNLOAD - f) / DIAS_DOWNLOAD * 100; down = <><span style={{ color: cor }}>{f === 0 ? 'Último dia' : `Faltam ${f} ${f === 1 ? 'dia' : 'dias'}`}</span><small>Até {dataPt(lim, false)}</small></> }
      } else down = <>Disponível<small>{DIAS_DOWNLOAD} dias depois da entrega</small></>
      botoes = <>
        <button className="fr-btn peq" onClick={() => ver(v)}><span>▶</span><span>Ver</span></button>
        {expirou
          ? <button className="fr-btn vidro peq" disabled><span>Pedir novo link</span></button>
          : <a className="fr-btn vidro peq" href={linkDescarregar(v.url!, referencia)} target="_blank" rel="noopener noreferrer"><span>↓</span><span>Descarregar</span></a>}
        <button className="fr-btn vidro peq" onClick={() => partilhar(v)}><span>{copiado ? 'Copiado ✓' : 'Partilhar'}</span><span>↗</span></button>
        {referencia && (teste
          ? <button className="fr-btn peq feito" onClick={() => setTAberto(v)}><span>★ {teste.nota}/5</span><span>Testemunho</span></button>
          : <button className="fr-btn vidro peq" onClick={() => setTAberto(v)}><span>★</span><span>Testemunho</span></button>)}
      </>
    }
    return (
      <div className="fr-ficha">
        <div className="fr-ecra" ref={ecra}>
          {aTocar === ativo && entregue && embedDe(v.url)
            ? <iframe src={embedDe(v.url)!} title={v.titulo} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
            : <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {capaDe(v) && <img src={capaDe(v)!} alt="" className={entregue ? '' : 'espera'} />}
              <div className="fr-ecra-sombra" />
              {entregue
                ? <button type="button" className="fr-ecra-play" aria-label={`Ver ${nomeDe(v.titulo)}`} onClick={() => ver(v)}>▶</button>
                : <div className="fr-ecra-espera">
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.3"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                  <span>{t === 'filme' && emEstreia && estreia ? `Estreia · ${quandoEstreia(estreia)}` : t === 'filme' && previsto ? `Previsto até ${dataPt(previsto)}` : 'Disponível em breve'}</span>
                </div>}
            </>}
        </div>
        <div className="cima">
          <div><div className="fr-linha"><span className="fr-mono fr-rot">{ROTULO[t]}</span>{estado}</div><div className="nome">{nomeDe(v.titulo)}</div></div>
          <div className="botoes">{botoes}</div>
        </div>
        <div className="dados">
          <div><div className="k">Entrega</div><div className="val">{entrega}</div></div>
          <div><div className="k">No vosso pacote</div><div className="val">{pac}</div></div>
          <div><div className="k">Tempo para download</div><div className="val">{down}</div>{entregue && <div className="fr-medidor"><i style={{ background: cor, ['--w' as string]: pct + '%' }} /></div>}</div>
        </div>
      </div>
    )
  }
}

function download(v: VideoRL, hoje: Date): { txt: string; cor: string } {
  if (!isoOk(v.enviadoEm)) return { txt: `Disponível para download durante ${DIAS_DOWNLOAD} dias depois da entrega`, cor: 'rgba(255,255,255,.6)' }
  const lim = dia(v.enviadoEm!); lim.setUTCDate(lim.getUTCDate() + DIAS_DOWNLOAD)
  const f = Math.round((lim.getTime() - hoje.getTime()) / 864e5)
  if (f < 0) return { txt: 'O período de download terminou. Falem connosco no Atendimento.', cor: '#f87171' }
  return { txt: `Download até ${dataPt(lim, false)} · ${f === 0 ? 'último dia' : `faltam ${f} ${f === 1 ? 'dia' : 'dias'}`}`, cor: f <= 7 ? '#fbbf24' : '#8fd6a6' }
}

const FRASES = ['', 'Obrigado pela sinceridade', 'Vamos tentar fazer melhor', 'Obrigado!', 'Que bom!', 'Ficamos mesmo felizes!']
export function Testemunho({ v, referencia, antes, onGravado, onFechar }: { v: VideoRL; referencia: string; antes: { nota: number; comentario: string } | null; onGravado: (t: { nota: number; comentario: string }) => void; onFechar: () => void }) {
  const [nota, setNota] = useState(antes?.nota ?? 0)
  const [sobre, setSobre] = useState(0)
  const [texto, setTexto] = useState(antes?.comentario ?? '')
  const [estado, setEstado] = useState<'' | 'a gravar' | 'gravado' | 'erro' | 'falta'>('')
  const filme = tipoDe(v) === 'filme'
  async function enviar() {
    if (!nota) { setEstado('falta'); return }
    setEstado('a gravar')
    const r = await fetch('/api/filme-nota', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ referencia, nota, comentario: texto.trim() }) }).catch(() => null)
    if (r?.ok) { onGravado({ nota, comentario: texto.trim() }); setEstado('gravado') } else setEstado('erro')
  }
  if (estado === 'gravado') return (
    <div className="fr-caixa-t">
      <button className="fr-fechar" aria-label="Fechar" onClick={onFechar}>×</button>
      <div className="fr-obrigado"><div className="grande-t">Obrigado.</div>
        <p className="sub">Guardámos o vosso testemunho. Podem voltar a alterá-lo quando quiserem.</p>
        <div style={{ marginTop: 22 }}><button className="fr-btn" onClick={onFechar}><span>Fechar</span></button></div></div>
    </div>
  )
  const aviso = estado === 'falta' ? ['Escolham primeiro as estrelas', '#fbbf24'] : estado === 'erro' ? ['Não foi possível guardar. Tentem outra vez.', '#f87171']
    : nota ? [FRASES[nota], 'var(--fr-ouro)'] : ['Escolham de 1 a 5 estrelas', 'rgba(255,255,255,.6)']
  return (
    <div className="fr-caixa-t">
      <button className="fr-fechar" aria-label="Fechar" onClick={onFechar}>×</button>
      <div className="fr-mono fr-rot">Testemunho · {nomeDe(v.titulo)}</div>
      <h3>O que sentiram ao ver o <em>vosso</em> {filme ? 'filme' : 'vídeo'}?</h3>
      <p className="sub">É opcional e leva um minuto. Umas palavras vossas ajudam-nos mais do que imaginam.</p>
      <div className="fr-estrelas" onMouseLeave={() => setSobre(0)}>
        {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" aria-label={`${n} estrelas`} className={n <= (sobre || nota) ? 'on' : ''} onMouseEnter={() => setSobre(n)} onClick={() => { setNota(n); setEstado('') }}>★</button>)}
      </div>
      <textarea value={texto} onChange={e => setTexto(e.target.value)} placeholder="Escrevam aqui o que quiserem partilhar…" />
      <div className="fim-t">
        <span className="fr-nota" style={{ color: aviso[1] }}>{aviso[0]}</span>
        <button className="fr-btn" onClick={enviar} disabled={estado === 'a gravar'}><span>{estado === 'a gravar' ? 'A guardar…' : 'Enviar testemunho'}</span><span>→</span></button>
      </div>
    </div>
  )
}

export const CSS_RODA = `
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap');
.fr { --fr-ouro: #d8be93; --fr-verde: #8fd6a6; --fr-t: rgba(255,255,255,.62); color: #f5f1ea; font-family: 'Geist', system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
.fr *, .fr *::before, .fr *::after { box-sizing: border-box; }
.fr button { font: inherit; color: inherit; cursor: pointer; }
.fr em { font-family: 'Instrument Serif', serif; font-style: italic; font-weight: 400; color: var(--fr-ouro); }
.fr .fr-mono { font-family: 'Geist Mono', monospace; font-size: 11px; letter-spacing: .22em; text-transform: uppercase; }
.fr .fr-rot { color: var(--fr-ouro); }
.fr-c { container: frc / inline-size; }

/* topo */
.fr-hero { position: relative; overflow: hidden; border-radius: 28px; padding: 64px 0 36px; margin-bottom: 40px; }
.fr-amb { position: absolute; inset: 0; z-index: 0; border-radius: 28px; overflow: hidden; }
.fr-amb img { position: absolute; inset: -8%; width: 116%; height: 116%; object-fit: cover; filter: blur(40px) saturate(1.3) brightness(.55); animation: fr-ap 1.2s both; }
.fr-amb::after { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse 80% 70% at 50% 45%, rgba(6,6,6,.35), #0b0b0b 85%); }
.fr-topo { position: absolute; top: 0; left: 0; right: 0; z-index: 8; display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 18px 4px; }
.fr-voltar { color: var(--fr-t); text-decoration: none; font-size: 14px; }
.fr-voltar:hover { color: #fff; }
.fr-chip { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 999px; border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.04); backdrop-filter: blur(12px); white-space: nowrap; }
.fr-ponto { width: 6px; height: 6px; border-radius: 50%; background: var(--fr-ouro); box-shadow: 0 0 10px var(--fr-ouro); animation: fr-pulsar 2s infinite; flex: none; }
@keyframes fr-pulsar { 50% { opacity: .35 } }
@keyframes fr-ap { from { opacity: 0 } }

.fr-grid { position: relative; z-index: 5; display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 32px; padding: 0 4px; align-items: start; }
.fr-principal { min-width: 0; }
.fr-titulo { position: relative; z-index: 6; max-width: 760px; pointer-events: none; }
.fr-titulo h1 { font-weight: 300; font-size: clamp(40px, 4.8vw, 76px); line-height: .95; letter-spacing: -.035em; margin: 10px 0 0; color: #f5f1ea; font-family: 'Geist', system-ui, sans-serif; }
.fr-titulo h1 .l { display: block; overflow: hidden; }
.fr-titulo h1 .l > span { display: inline-block; transform: translateY(105%); animation: fr-subir 1.1s cubic-bezier(.2,.8,.2,1) forwards; }
.fr-titulo h1 .l:nth-child(2) > span { animation-delay: .12s; }
@keyframes fr-subir { to { transform: none; } }
.fr-titulo p { margin: 22px 0 0; color: var(--fr-t); font-size: 16px; line-height: 1.55; max-width: 40ch; animation: fr-ap 1s .5s both; }

/* arco */
.fr-palco { position: relative; z-index: 4; height: calc(var(--cw, 196px) * 1.46 + 64px); perspective: 900px; perspective-origin: 50% 48%; }
.fr-anel { position: absolute; left: 50%; top: 50%; transform-style: preserve-3d; }
.fr-card { position: absolute; width: var(--cw, 196px); height: calc(var(--cw, 196px) * 1.46); margin: calc(var(--cw, 196px) * -.73) 0 0 calc(var(--cw, 196px) * -.5); border-radius: 20px; overflow: hidden; background: #111; cursor: pointer;
  box-shadow: 0 40px 80px -20px rgba(0,0,0,.8), inset 0 0 0 1px rgba(255,255,255,.1); backface-visibility: hidden; will-change: transform, opacity; user-select: none; outline: none; }
.fr-card img, .fr-sem-capa { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
.fr-sem-capa { background: radial-gradient(circle at 50% 40%, rgba(216,190,147,.18), #111 70%); }
.fr-card.espera img { filter: grayscale(1) brightness(.5) contrast(1.05); }
.fr-card::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 50%, rgba(0,0,0,.75)); }
.fr-tag { position: absolute; z-index: 2; left: calc(var(--cw, 196px) * .07); bottom: calc(var(--cw, 196px) * .07); right: calc(var(--cw, 196px) * .07); display: flex; justify-content: space-between; align-items: end; gap: 6px; }
.fr-tag b { font-weight: 500; font-size: clamp(10px, calc(var(--cw, 196px) * .087), 17px); line-height: 1.15; letter-spacing: -.01em; color: #fff; min-width: 0; overflow-wrap: break-word; }
.fr-bolinha { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--fr-verde); box-shadow: 0 0 10px var(--fr-verde); }
.fr-card.espera .fr-bolinha { background: rgba(255,255,255,.3); box-shadow: none; }
.fr-cadeado { position: absolute; z-index: 2; inset: 0; display: grid; place-items: center; opacity: .55; }
.fr-play { position: absolute; z-index: 2; left: 50%; top: 45%; width: calc(var(--cw, 196px) * .28); height: calc(var(--cw, 196px) * .28); margin: calc(var(--cw, 196px) * -.14) 0 0 calc(var(--cw, 196px) * -.14); border-radius: 50%; display: grid; place-items: center; background: rgba(245,241,234,.92); color: #0a0a0a; font-size: calc(var(--cw, 196px) * .09); box-shadow: 0 0 30px rgba(216,190,147,.6); animation: fr-ap .5s both; }
.fr-card.ativo { box-shadow: 0 40px 90px -20px rgba(0,0,0,.9), inset 0 0 0 1px rgba(216,190,147,.7), 0 0 60px -12px rgba(216,190,147,.5); }

/* ficha */
.fr-info { position: relative; z-index: 6; display: flex; flex-direction: column; align-items: center; gap: 14px; }
.fr-ficha { width: 100%; border-radius: 26px; padding: 22px 24px 20px; background: rgba(14,14,14,.55); border: 1px solid rgba(255,255,255,.1); backdrop-filter: blur(22px) saturate(1.2); box-shadow: 0 30px 80px -30px rgba(0,0,0,.9); }
.fr-ficha .cima { display: flex; justify-content: space-between; align-items: center; gap: 18px; flex-wrap: wrap; }
.fr-linha { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.fr-ficha .nome { font-size: clamp(28px, 3vw, 42px); font-weight: 300; letter-spacing: -.03em; line-height: 1; margin-top: 8px; color: #fff; }
.fr-ficha .botoes { display: flex; gap: 8px; flex-wrap: wrap; }
.fr-ficha .dados { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 18px; border-top: 1px solid rgba(255,255,255,.08); }
.fr-ficha .dados > div { padding: 16px 18px 2px 0; }
.fr-ficha .dados > div + div { padding-left: 18px; border-left: 1px solid rgba(255,255,255,.08); }
.fr-ficha .k { font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: .2em; text-transform: uppercase; color: rgba(255,255,255,.45); }
.fr-ficha .val { margin-top: 8px; font-size: 17px; line-height: 1.3; color: #fff; }
.fr-ficha .val small { display: block; color: var(--fr-t); font-size: 13px; margin-top: 3px; }
.fr-medidor { margin-top: 10px; height: 4px; border-radius: 4px; background: rgba(255,255,255,.08); overflow: hidden; }
.fr-medidor i { display: block; height: 100%; border-radius: inherit; width: var(--w); animation: fr-barra 1.2s cubic-bezier(.2,.8,.2,1) .15s both; }
.fr-troca { animation: fr-troca .55s cubic-bezier(.2,.8,.2,1); }
@keyframes fr-troca { from { opacity: 0; transform: translateY(14px); filter: blur(6px); } }
.fr-estado { display: inline-flex; align-items: center; gap: 7px; font-family: 'Geist Mono', monospace; font-size: 10.5px; letter-spacing: .16em; text-transform: uppercase; padding: 7px 12px; border-radius: 999px; border: 1px solid; }
.fr-estado.ok { color: var(--fr-verde); border-color: rgba(143,214,166,.35); background: rgba(143,214,166,.07); }
.fr-estado.esp { color: rgba(255,255,255,.55); border-color: rgba(255,255,255,.15); }
.fr-nota { font-size: 13px; }
.fr-pontos { display: flex; gap: 8px; }
.fr-pontos button { width: 28px; height: 3px; border-radius: 3px; border: 0; background: rgba(255,255,255,.2); transition: background .3s, width .3s; padding: 0; }
.fr-pontos button.on { width: 46px; background: var(--fr-ouro); }
.fr-dica { font-size: 11px; color: rgba(255,255,255,.35); text-align: center; }

/* botões */
.fr-btn { text-decoration: none; position: relative; display: inline-flex; align-items: center; gap: 10px; padding: 14px 24px; border-radius: 999px; border: 0; background: #f5f1ea; color: #0a0a0a !important; font-weight: 500; font-size: 14px; overflow: hidden; transition: transform .3s cubic-bezier(.2,.8,.2,1); }
.fr-btn::before { content: ''; position: absolute; inset: 0; background: var(--fr-ouro); transform: translateY(101%); transition: transform .45s cubic-bezier(.2,.8,.2,1); border-radius: inherit; }
.fr-btn:hover::before { transform: none; }
.fr-btn > * { position: relative; }
.fr-btn.vidro { background: rgba(255,255,255,.06); color: #fff !important; border: 1px solid rgba(255,255,255,.16); backdrop-filter: blur(10px); }
.fr-btn.vidro:hover { color: #0a0a0a !important; }
.fr-btn[disabled] { opacity: .45; pointer-events: none; }
.fr-btn.peq { padding: 11px 18px; font-size: 13px; }
.fr-btn.feito { background: rgba(143,214,166,.1); color: var(--fr-verde) !important; border: 1px solid rgba(143,214,166,.35); }

/* lado direito */
.fr-lado { display: flex; flex-direction: column; gap: 10px; }
.fr-cartao { border-radius: 24px; background: linear-gradient(160deg, rgba(255,255,255,.10), rgba(255,255,255,.03)); border: 1px solid rgba(255,255,255,.13); backdrop-filter: blur(24px) saturate(1.3); box-shadow: 0 20px 50px -25px rgba(0,0,0,.8); animation: fr-entrar .9s cubic-bezier(.2,.8,.2,1) both; }
@keyframes fr-entrar { from { opacity: 0; transform: translateX(34px); } }
.fr-grande { padding: 22px 22px 18px; container-type: inline-size; }
.fr-topo-c { display: flex; align-items: center; gap: 8px; }
.fr-num { font-size: 92px; font-weight: 300; letter-spacing: -.055em; line-height: .9; margin-top: 18px; font-variant-numeric: tabular-nums; color: #fff; }
.fr-num small { font-size: 26px; letter-spacing: -.01em; color: var(--fr-t); margin-left: 8px; }
.fr-num-txt { font-size: 56px; letter-spacing: -.04em; }
/* a palavra (Entregue / Estreia / Em breve) encolhe com o cartão: nunca sai fora */
.fr-num.fr-num-txt { font-size: min(56px, 17cqi); }
.fr-rod { margin-top: 10px; color: var(--fr-t); font-size: 14px; line-height: 1.45; }
.fr-rod b { color: var(--fr-ouro); font-weight: 500; }
.fr-barra { margin-top: 16px; height: 4px; border-radius: 4px; background: rgba(255,255,255,.1); overflow: hidden; }
.fr-barra i { display: block; height: 100%; width: var(--w); border-radius: inherit; background: linear-gradient(90deg, #b08d57, var(--fr-ouro)); box-shadow: 0 0 12px var(--fr-ouro); animation: fr-barra 2s cubic-bezier(.2,.8,.2,1) .6s both; }
@keyframes fr-barra { from { width: 0 } }
.fr-mini { display: grid; grid-template-columns: auto auto 1fr; margin-top: 18px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,.1); }
.fr-mini div { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.fr-mini div + div { padding-left: 14px; border-left: 1px solid rgba(255,255,255,.1); }
.fr-mini div:not(:last-child) { padding-right: 14px; }
.fr-mini b { font-weight: 400; font-size: 17px; letter-spacing: -.01em; white-space: nowrap; color: #fff; overflow: hidden; text-overflow: ellipsis; }
.fr-mini div > span { font-size: 11.5px; color: var(--fr-t); }
.fr-sub { margin: 10px 4px 0; color: rgba(255,255,255,.45) !important; }
.fr-percurso { display: flex; flex-direction: column; gap: 8px; }
.fr-etapa { display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 13px 18px; }
.fr-etapa .d { font-size: 12px; color: var(--fr-t); }
.fr-etapa .t { font-size: 17px; margin-top: 2px; color: #fff; }
.fr-etapa .marca { flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; border: 1px solid rgba(255,255,255,.25); font-size: 14px; position: relative; }
.fr-etapa.feita .marca { background: var(--fr-ouro); border-color: var(--fr-ouro); color: #0a0a0a; box-shadow: 0 0 18px rgba(216,190,147,.55); }
.fr-etapa.agora { border-color: rgba(216,190,147,.45); }
.fr-etapa.agora .marca { border-color: var(--fr-ouro); }
.fr-etapa.agora .marca::after { content: ''; position: absolute; inset: -6px; border-radius: 50%; border: 1px solid var(--fr-ouro); animation: fr-onda 2s infinite; }
.fr-etapa.futura { opacity: .55; }
@keyframes fr-onda { from { transform: scale(.7); opacity: 1 } to { transform: scale(1.5); opacity: 0 } }

/* sobre + fim */
.fr-sec { padding: 70px 4px 0; }
.fr-sobre { border-top: 1px solid rgba(255,255,255,.1); border-bottom: 1px solid rgba(255,255,255,.1); }
.fr-sobre > button { width: 100%; background: none; border: 0; padding: 30px 0; display: flex; justify-content: space-between; align-items: center; font-size: clamp(22px, 2.4vw, 32px); font-weight: 300; letter-spacing: -.02em; text-align: left; color: #fff; }
.fr-sobre .mais { flex: none; width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgba(255,255,255,.2); display: grid; place-items: center; transition: transform .5s cubic-bezier(.2,.8,.2,1), background .3s; font-size: 20px; }
.fr-sobre.aberto .mais { transform: rotate(45deg); background: var(--fr-ouro); color: #000; border-color: var(--fr-ouro); }
.fr-sobre .corpo { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .6s cubic-bezier(.2,.8,.2,1); }
.fr-sobre.aberto .corpo { grid-template-rows: 1fr; }
.fr-sobre .corpo > div { overflow: hidden; color: var(--fr-t); font-size: 16px; line-height: 1.65; }
.fr-sobre .corpo > div > *:last-child { padding-bottom: 30px; }
.fr-alt { margin: 14px 0 0; color: rgba(255,255,255,.5); font-size: 14px; }
.fr-fim { text-align: center; padding: 110px 20px 50px; }
.fr-fim .grande { font-family: 'Instrument Serif', serif; font-style: italic; font-size: clamp(50px, 9vw, 130px); line-height: .9; letter-spacing: -.02em; color: var(--fr-ouro); }

.fr-demo { margin: 0 0 12px; padding: 9px 14px; border-radius: 12px; background: rgba(216,190,147,.12); border: 1px dashed rgba(216,190,147,.5); color: var(--fr-ouro); font-size: 10px; text-align: center; }

/* ecrã 16:9 do vídeo escolhido */
.fr-ecra { position: relative; aspect-ratio: 16 / 9; border-radius: 18px; overflow: hidden; background: #000; margin-bottom: 20px; box-shadow: 0 0 0 1px rgba(216,190,147,.25), 0 30px 70px -30px rgba(0,0,0,.9); }
.fr-ecra img, .fr-ecra iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.fr-ecra img { object-fit: cover; animation: fr-ap .8s both; }
.fr-ecra img.espera { filter: grayscale(1) brightness(.45); }
.fr-ecra-sombra { position: absolute; inset: 0; background: radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,.55)); pointer-events: none; }
.fr-ecra-play { position: absolute; left: 50%; top: 50%; width: 84px; height: 84px; margin: -42px 0 0 -42px; border-radius: 50%; border: 0; background: rgba(245,241,234,.94); color: #0a0a0a !important; font-size: 26px; padding-left: 6px; box-shadow: 0 0 50px rgba(216,190,147,.6); transition: transform .35s cubic-bezier(.2,.8,.2,1), background .3s; }
.fr-ecra-play::after { content: ''; position: absolute; inset: -10px; border-radius: 50%; border: 1px solid rgba(245,241,234,.6); animation: fr-onda 2.2s infinite; }
.fr-ecra-play:hover { transform: scale(1.08); background: var(--fr-ouro); }
.fr-ecra-espera { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 12px; padding: 0 20px; text-align: center; font-family: 'Geist Mono', monospace; font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: rgba(255,255,255,.78); }
.fr-ecra-espera svg { opacity: .7; }

/* janela do vídeo */
.fr-janela, .fr-folha { position: fixed; inset: 0; z-index: 3000; display: grid; place-items: center; padding: 24px; opacity: 0; pointer-events: none; transition: opacity .4s; }
.fr-janela { background: rgba(4,4,4,.9); backdrop-filter: blur(20px); }
.fr-folha { background: rgba(4,4,4,.82); backdrop-filter: blur(18px); z-index: 3001; }
.fr-janela.aberta, .fr-folha.aberta { opacity: 1; pointer-events: auto; }
.fr-caixa { width: min(1100px, 100%); }
.fr-moldura { position: relative; border-radius: 22px; overflow: hidden; background: #000; box-shadow: 0 50px 140px rgba(0,0,0,.8), 0 0 0 1px rgba(216,190,147,.25); }
.fr-video { position: relative; aspect-ratio: 16 / 9; max-height: 72vh; margin: 0 auto; }
.fr-video iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.fr-rodape { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-top: 18px; flex-wrap: wrap; }
.fr-rodape .nome { font-size: 30px; font-weight: 300; letter-spacing: -.02em; color: #fff; }
.fr-rod-bt { display: flex; gap: 8px; flex-wrap: wrap; }
.fr-fechar { position: absolute; top: 16px; right: 16px; z-index: 2; width: 46px; height: 46px; border-radius: 50%; border: 1px solid rgba(255,255,255,.25); background: rgba(10,10,10,.6); backdrop-filter: blur(10px); color: #fff; font-size: 22px; transition: transform .4s, background .3s; }
.fr-fechar:hover { transform: rotate(90deg); background: var(--fr-ouro); color: #000; }

/* testemunho */
.fr-caixa-t { position: relative; width: min(560px, 100%); padding: 34px 32px 28px; border-radius: 28px; background: linear-gradient(180deg, rgba(30,26,20,.85), rgba(14,14,14,.92)); border: 1px solid rgba(216,190,147,.3); box-shadow: 0 50px 120px rgba(0,0,0,.8), 0 0 80px -30px rgba(216,190,147,.5); animation: fr-sobe .5s cubic-bezier(.2,.8,.2,1); }
@keyframes fr-sobe { from { transform: translateY(30px) scale(.97); } }
.fr-caixa-t .fr-fechar { top: 14px; right: 14px; }
.fr-caixa-t h3 { font-weight: 300; font-size: 34px; letter-spacing: -.03em; line-height: 1.05; margin: 10px 0 0; color: #fff; }
.fr-caixa-t .sub { color: var(--fr-t); margin: 8px 0 0; line-height: 1.5; }
.fr-estrelas { display: flex; gap: 6px; margin-top: 22px; }
.fr-estrelas button { background: none; border: 0; font-size: 38px; line-height: 1; color: rgba(255,255,255,.16) !important; transition: color .15s, transform .2s; padding: 0 2px; }
.fr-estrelas button.on { color: var(--fr-ouro) !important; text-shadow: 0 0 18px rgba(216,190,147,.6); }
.fr-estrelas button:hover { transform: scale(1.15); }
.fr-caixa-t textarea { width: 100%; margin-top: 18px; min-height: 120px; resize: vertical; border-radius: 16px; border: 1px solid rgba(255,255,255,.12); background: rgba(0,0,0,.35); color: #fff; padding: 14px 16px; font: 16px/1.5 'Geist', sans-serif; outline: none; }
.fr-caixa-t textarea:focus { border-color: rgba(216,190,147,.6); }
.fr-caixa-t .fim-t { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 22px; flex-wrap: wrap; }
.fr-obrigado { text-align: center; padding: 20px 0 6px; }
.fr-obrigado .grande-t { font-family: 'Instrument Serif', serif; font-style: italic; font-size: 64px; color: var(--fr-ouro); line-height: 1; }
.fr-obrigado .sub { margin-top: 14px !important; }

/* enquanto há uma janela aberta, a página não mexe e a barra/Guia saem da frente */
body.fr-modal { overflow: hidden; }
body.fr-modal .rl-barra, body.fr-modal .guia-fab { opacity: 0; pointer-events: none; }

/* coluna estreita (tablet/telemóvel): medido pela largura da página, não do ecrã */
@container frc (max-width: 900px) {
  .fr-grid { grid-template-columns: minmax(0, 1fr); }
  .fr-lado { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; margin-top: 26px; }
  .fr-lado .fr-grande { grid-row: span 2; }
  .fr-sub { display: none; }
  .fr-card { border-radius: 12px; }
}
@container frc (max-width: 640px) {
  .fr-lado { grid-template-columns: minmax(0, 1fr); }
  .fr-ficha { padding: 12px 12px 16px; border-radius: 22px; }
  .fr-ficha .cima, .fr-ficha .dados { margin-left: 6px; margin-right: 6px; }
  .fr-ecra { border-radius: 14px; margin-bottom: 16px; }
  .fr-ecra-play { width: 64px; height: 64px; margin: -32px 0 0 -32px; font-size: 20px; }
  .fr-ecra-espera { font-size: 10px; }
  .fr-ficha .cima { display: block; }
  .fr-ficha .botoes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); margin-top: 18px; }
  .fr-ficha .botoes > * { justify-content: center; padding: 13px 10px; white-space: nowrap; }
  .fr-ficha .botoes > :last-child:nth-child(odd) { grid-column: 1 / -1; }
  .fr-ficha .dados { grid-template-columns: minmax(0, 1fr); }
  .fr-ficha .dados > div { padding-right: 0; }
  .fr-ficha .dados > div + div { padding-left: 0; border-left: 0; border-top: 1px solid rgba(255,255,255,.08); }
  .fr-dica { font-size: 10px; letter-spacing: .12em; }
  .fr-sec { padding-top: 48px; }
  .fr-sobre > button { padding: 24px 0; font-size: 22px; }
  .fr-sobre .corpo > div { font-size: 15.5px; }
  .fr-fim { padding: 80px 20px 40px; }
  .fr-num { font-size: 84px; }
  .fr-num.fr-num-txt { font-size: min(52px, 17cqi); }
  .fr-chip { font-size: 10px; padding: 7px 11px; }
}
@media (max-width: 640px) {
  .fr-janela, .fr-folha { padding: 12px; }
  .fr-rodape .nome { font-size: 24px; }
  .fr-rod-bt { display: grid; grid-template-columns: 1fr; width: 100%; }
  .fr-rod-bt > * { justify-content: center; padding: 13px 10px; }
  .fr-caixa-t { padding: 64px 20px 22px; }
  .fr-caixa-t h3 { font-size: 28px; }
}
`
