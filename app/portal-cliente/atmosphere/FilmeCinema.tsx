'use client'

/* "O Nosso Filme" versão cinema (protótipo filme-cinema/, aprovado a 17/12/2026): foto em
   ecrã inteiro com os nomes; passar por um cartão mostra a foto desse filme, clicar escolhe-o
   e o botão dourado toca-o (sem escolha, toca todos seguidos). Em todos os portais desde 17/12/2026:
   os de FILMES_CINEMA têm fotos próprias tiradas dos vídeos; os outros usam a imagem de cada vídeo
   entregue no Vimeo e, nos que faltam, a foto de início (o ecrã principal não muda com esses). Dados e regras iguais ao FilmeRoda. */

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { prazoVideoDias } from '@/lib/crm'
import { FILMES_CINEMA } from '@/lib/filmeCinema'
import { linkDescarregar } from '@/lib/linkDescarregar'
import { embedDe } from '@/lib/videoEmbed'
import type { VideoRL } from './FilmeRL'
import { CSS_RODA, DIAS_DOWNLOAD, Testemunho, dataPt, dia, hojeLx, isoOk, nomeDe, quandoEstreia, somaUteis, tipoDe, uteisEntre, type Tipo } from './FilmeRoda'

const ORDEM: Tipo[] = ['filme', 'sde', 'pre', 'teaser', 'outro']
const tempo = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
type LeitorVimeo = { on: (evento: string, f: () => void) => void }
type ComVimeo = { Vimeo?: { Player: new (el: HTMLIFrameElement) => LeitorVimeo } }

const Traco = ({ d }: { d: string }) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
const ESTRELA = 'm12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.600 9.700l5.800-.8z'

/* Imagem limpa de um filme: a guardada; se ainda não existir, tira-se do vídeo (a 30%) e guarda-se */
const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
async function quadroDe(ref: string, id: string, h: string | undefined, seg?: number): Promise<string | null> {
  const guardada = `${SUPA}/storage/v1/object/public/portal-images/filme-quadros/${ref.toUpperCase()}/${id}.jpg`
  const existe = await new Promise<boolean>(ok => { const im = new Image(); im.onload = () => ok(true); im.onerror = () => ok(false); im.src = guardada })
  if (existe) return guardada
  const q = `ref=${encodeURIComponent(ref)}&v=${id}`
  const v = document.createElement('video')
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = `/api/filme-quadro?${q}${h ? `&h=${h}` : ''}`
  const blob = await new Promise<Blob | null>(ok => {
    const fim = window.setTimeout(() => ok(null), 45000)
    v.onerror = () => { window.clearTimeout(fim); ok(null) }
    v.onloadedmetadata = () => { v.currentTime = Math.min((v.duration || seg || 60) * 0.3, 600) }
    v.onseeked = () => {
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight
      try { c.getContext('2d')!.drawImage(v, 0, 0); c.toBlob(b => { window.clearTimeout(fim); ok(b) }, 'image/jpeg', 0.86) } catch { window.clearTimeout(fim); ok(null) }
    }
  })
  v.removeAttribute('src'); v.load()
  if (!blob) return null
  fetch(`/api/filme-quadro?${q}`, { method: 'POST', body: blob, headers: { 'Content-Type': 'image/jpeg' } }).catch(() => {})
  return URL.createObjectURL(blob)
}

const primeiro = (s?: string | null) => { const w = String(s ?? '').trim().split(/\s+/)[0] ?? ''; return w ? w.charAt(0).toLocaleUpperCase('pt-PT') + w.slice(1).toLocaleLowerCase('pt-PT') : '' }

export function FilmeCinema({ referencia, backHref, videos: todos, dataCasamento, proposta, paginaConvidados, estreia, noiva, noivo, fotoInicio }: {
  referencia: string
  /** Para os portais sem fotos próprias (fora de FILMES_CINEMA) */
  noiva?: string | null
  noivo?: string | null
  fotoInicio?: string | null
  backHref: string
  videos: VideoRL[]
  dataCasamento?: string | null
  proposta?: string | null
  paginaConvidados?: string | null
  estreia?: string | null
}) {
  const proprio = FILMES_CINEMA[referencia] as (typeof FILMES_CINEMA)[string] | undefined
  const nomes = proprio?.nomes ?? [primeiro(noiva), primeiro(noivo)].filter(Boolean)
  const hero = proprio ? `${proprio.pasta}/hero.webp` : (fotoInicio || '/portal-defaults/hero-default.webp')
  const cfg = { cenas: proprio?.cenas ?? {}, alt: proprio?.alt ?? (nomes.length ? `${nomes.join(' e ')} no dia do casamento` : 'Os noivos') }
  // Foto de cada filme: a própria (cartão e versão grande); sem fotos próprias, o cartão leva a foto
  // de início (as capas do portal são o ícone genérico) e o ecrã principal fica sempre com ela
  // Vídeos já entregues (sem fotos próprias): imagem limpa tirada do próprio vídeo (guardada uma vez
  // em portal-images/filme-quadros, ver /api/filme-quadro) e duração do Vimeo. A capa do Vimeo não
  // serve porque costuma ter os nomes escritos.
  const [doVimeo, setDoVimeo] = useState<Record<string, { img: string; seg?: number }>>({})
  const fotoDe = (f: { cena: { foto: string }; v: VideoRL }, grande: boolean) =>
    proprio ? `${proprio.pasta}/${f.cena.foto}${grande ? '-g' : ''}.webp` : (f.v.url && doVimeo[f.v.url]?.img) || fundo
  const hoje = useMemo(hojeLx, [])
  // Estreia marcada: o filme principal fica escondido até à hora
  const emEstreia = Boolean(estreia && Date.parse(estreia) > Date.now())
  const chave = todos.map(v => `${v.titulo}|${v.url ?? ''}|${v.enviadoEm ?? ''}`).join('\n')
  const filmes = useMemo(() => todos
    .map(v => {
      const tipo = tipoDe(v)
      const vv = emEstreia && tipo === 'filme' ? { ...v, url: null } : v
      const seg = vv.url ? doVimeo[vv.url]?.seg : undefined
      return { v: vv, tipo, nome: nomeDe(v.titulo), cena: cfg.cenas[tipo] ?? { foto: 'filme', m: 50, seg } }
    })
    .sort((a, b) => ORDEM.indexOf(a.tipo) - ORDEM.indexOf(b.tipo)),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [chave, emEstreia, proprio, doVimeo])
  const N = filmes.length
  // Fundo: sem fotos próprias, a imagem de um vídeo já entregue (de preferência o Wedding Film),
  // porque muitas fotos de início são a do modelo do portal e não a dos noivos
  const fundo = proprio ? hero : ([...filmes].sort((a, b) => Number(b.tipo === 'filme') - Number(a.tipo === 'filme'))
    .map(f => f.v.url && doVimeo[f.v.url]?.img).find(Boolean) || hero)
  useEffect(() => {
    if (proprio) return
    let vivo = true
    const urls = [...new Set(filmes.map(f => f.v.url).filter((u): u is string => !!u && /vimeo\.com/.test(u)))]
    urls.forEach(async u => {
      const m = u.match(/vimeo\.com\/(?:video\/)?(\d{6,12})(?:\/([a-z0-9]+))?/i); if (!m) return
      const h = m[2] ?? u.match(/[?&]h=([a-z0-9]+)/i)?.[1]
      const d = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(u)}`).then(r => r.ok ? r.json() : null).catch(() => null)
      const seg = Number(d?.duration) || undefined
      if (seg && vivo) setDoVimeo(o => ({ ...o, [u]: { ...o[u], seg } as { img: string; seg?: number } }))
      const img = await quadroDe(referencia, m[1], h, seg).catch(() => null)
      if (img && vivo) setDoVimeo(o => ({ ...o, [u]: { img, seg } }))
    })
    return () => { vivo = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, proprio])

  const casamento = isoOk(dataCasamento) ? dataCasamento!.slice(0, 10) : null
  const dias = prazoVideoDias(proposta)
  const previsto = casamento ? somaUteis(casamento, dias) : null
  const pacote = proposta ? proposta.charAt(0).toUpperCase() + proposta.slice(1).toLowerCase() : 'Foto e vídeo'
  const principal = filmes.find(f => f.tipo === 'filme')
  const entregue = Boolean(principal?.v.url)
  const prontos = filmes.filter(f => f.v.url).length
  const pct = entregue ? 100 : casamento ? Math.round(Math.min(dias, uteisEntre(dia(casamento), hoje)) / dias * 100) : 0
  const falta = previsto ? Math.max(0, Math.ceil((previsto.getTime() - hoje.getTime()) / 864e5)) : 0

  // ativo: ficha em baixo · fixo: escolhido com o clique · cena: foto no ecrã principal (-1 = a do casal)
  const [ativo, setAtivo] = useState(0)
  const [fixo, setFixo] = useState(-1)
  const [cena, setCena] = useState(-1)
  const saida = useRef(0)
  const espreitar = (i: number) => { window.clearTimeout(saida.current); setCena(i) }
  const repor = () => { window.clearTimeout(saida.current); saida.current = window.setTimeout(() => setCena(fixo), 220) }
  const fixar = useCallback((i: number) => { window.clearTimeout(saida.current); setFixo(i); setCena(i); if (i >= 0) setAtivo(i) }, [])

  // A foto nova entra por cima da anterior, que só sai depois de tapada
  const fotos = useRef<(HTMLImageElement | null)[]>([])
  const camada = useRef(0)
  useEffect(() => {
    const ims = fotos.current
    if (cena < 0) { ims.forEach(im => im?.classList.remove('on')); return }
    const im = ims[cena]; if (!im) { ims.forEach(o => o?.classList.remove('on')); return }
    let vivo = true, t = 0
    if (!im.src) im.src = im.dataset.src!
    im.decode().catch(() => {}).then(() => {
      if (!vivo) return
      im.style.zIndex = String(++camada.current); im.classList.add('on')
      t = window.setTimeout(() => ims.forEach((o, k) => { if (k !== cena) o?.classList.remove('on') }), 760)
    })
    return () => { vivo = false; window.clearTimeout(t) }
  }, [cena])
  useEffect(() => {
    const t = window.setTimeout(() => fotos.current.forEach(im => { if (im && !im.src) im.src = im.dataset.src! }), 1800)
    return () => window.clearTimeout(t)
  }, [N])

  // Telemóvel: a foto acompanha o deslizar dos cartões
  const roda = useRef<HTMLDivElement>(null)
  const aoDeslizar = () => {
    const r = roda.current; if (!r || r.children.length < 2 || r.scrollWidth - r.clientWidth < 20) return
    const passo = (r.children[1] as HTMLElement).offsetLeft - (r.children[0] as HTMLElement).offsetLeft
    const perto = r.scrollLeft < 12 ? -1 : r.scrollLeft > r.scrollWidth - r.clientWidth - 12 ? N - 1 : Math.round(r.scrollLeft / passo)
    if (perto !== fixo) setFixo(-1)
    espreitar(perto)
  }

  // Sala de cinema: um filme, ou todos seguidos
  const sala = useRef<HTMLDialogElement>(null)
  const leitor = useRef<HTMLIFrameElement>(null)
  const [fila, setFila] = useState<number[]>([])
  const [pos, setPos] = useState(0)
  const tocarJa = fila.length ? filmes[fila[pos]] : null
  useEffect(() => {
    if ((window as ComVimeo).Vimeo) return
    const s = document.createElement('script'); s.src = 'https://player.vimeo.com/api/player.js'; s.async = true; document.head.appendChild(s)
  }, [])
  const tocar = (lista: number[]) => {
    const da = lista.filter(i => embedDe(filmes[i]?.v.url))
    if (!da.length) { const u = filmes[lista[0]]?.v.url; if (u) window.open(u, '_blank', 'noopener'); return }
    setPos(0); setFila(da); fixar(da[0]); sala.current?.showModal(); document.body.style.overflow = 'hidden'
  }
  const aoFechar = () => { setFila([]); document.body.style.overflow = '' }
  useEffect(() => () => { document.body.style.overflow = '' }, [])
  const ligarLeitor = () => {
    const V = (window as ComVimeo).Vimeo
    if (!V || !leitor.current || !/vimeo/.test(leitor.current.src)) return
    new V.Player(leitor.current).on('ended', () => {
      if (pos < fila.length - 1) { fixar(fila[pos + 1]); setPos(pos + 1) } else sala.current?.close()
    })
  }

  // Testemunho (o mesmo do resto do portal, grava em /api/filme-nota)
  const [teste, setTeste] = useState<{ nota: number; comentario: string } | null>(null)
  const [tAberto, setTAberto] = useState<VideoRL | null>(null)
  useEffect(() => {
    fetch(`/api/filme-nota?ref=${encodeURIComponent(referencia)}`).then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.nota) setTeste({ nota: d.nota, comentario: d.comentario ?? '' }) }).catch(() => {})
  }, [referencia])
  useEffect(() => {
    document.body.classList.toggle('fr-modal', Boolean(tAberto))
    return () => document.body.classList.remove('fr-modal')
  }, [tAberto])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || sala.current?.open) return
      if (tAberto) setTAberto(null); else fixar(-1)
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [tAberto, fixar])

  const [aviso, setAviso] = useState('')
  useEffect(() => { if (!aviso) return; const t = window.setTimeout(() => setAviso(''), 2800); return () => window.clearTimeout(t) }, [aviso])
  async function partilhar(v: VideoRL) {
    const texto = paginaConvidados ? `Olá! Já podem ver o filme do nosso casamento aqui: ${paginaConvidados}` : `Olá! Já podem ver o ${nomeDe(v.titulo)} do nosso casamento: ${v.url}`
    try { if (navigator.share) { await navigator.share({ title: nomeDe(v.titulo), text: texto }); return } } catch { return }
    try { await navigator.clipboard.writeText(texto); setAviso('Mensagem copiada, pronta a enviar aos convidados') } catch { setAviso('Não foi possível copiar') }
  }

  const minutos = (s?: number) => s ? Math.round(s / 60) : 0
  const escolhido = fixo >= 0 && filmes[fixo]?.v.url ? filmes[fixo] : null
  const comVideo = filmes.map((f, i) => f.v.url ? i : -1).filter(i => i >= 0)
  const total = minutos(escolhido ? escolhido.cena.seg : comVideo.reduce((t, i) => t + (filmes[i].cena.seg ?? 0), 0))
  const naCena = cena >= 0 ? filmes[cena] : null
  const legenda = naCena
    ? `${naCena.nome}, ${!naCena.v.url ? 'a aguardar' : naCena.cena.seg ? `${minutos(naCena.cena.seg)} minutos` : 'disponível'}`
    : casamento ? dataPt(dia(casamento)) : '\u00a0'

  const tem = (t: Tipo) => filmes.find(f => f.tipo === t)
  const etapas: { t: string; d: string; feita: boolean }[] = []
  if (tem('pre')) etapas.push({ t: 'Pré-wedding', d: 'Antes do dia', feita: !!tem('pre')!.v.url })
  if (casamento) etapas.push({ t: 'Casamento', d: dataPt(dia(casamento)), feita: dia(casamento) <= hoje })
  if (tem('sde')) etapas.push({ t: 'Same Day Edit', d: 'No próprio dia', feita: !!tem('sde')!.v.url })
  if (tem('teaser')) etapas.push({ t: tem('teaser')!.nome, d: 'Primeira peça', feita: !!tem('teaser')!.v.url })
  if (principal) etapas.push({ t: principal.nome, feita: entregue, d: entregue ? 'Entregue' : emEstreia ? `Estreia: ${quandoEstreia(estreia!)}` : previsto ? `Em edição, até ${dataPt(previsto, false)}` : 'Em edição' })

  return (<>
    <style>{CSS_RODA}</style>
    <div className="fc">
      <style>{CSS_CINEMA}</style>
      <section className="abertura">
        <div className="fundo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fundo} alt={cfg.alt} fetchPriority="high" />
          <div className="cenas" aria-hidden>
            {filmes.map((f, i) => (proprio || (f.v.url && doVimeo[f.v.url]?.img)) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={f.tipo + i} ref={el => { fotos.current[i] = el }} data-src={fotoDe(f, true)} alt="" data-espera={f.v.url ? undefined : ''}
                style={{ '--z': f.cena.zoom ?? 1, '--m': `${f.cena.m}%` } as CSSProperties} />
            ))}
          </div>
        </div>
        <div className="topo">
          <a className="voltar" href={backHref}><Traco d="M20 12H4m6-6-6 6 6 6" /><span>Voltar<span className="largo"> ao portal</span></span></a>
          <span className="chip">{entregue ? `${principal!.nome} entregue` : `${prontos} de ${N} ${N === 1 ? 'vídeo pronto' : 'vídeos prontos'}`}</span>
        </div>
        <div className="nomes">
          {nomes.length === 2
            ? <h1 aria-label={nomes.join(' e ')}><span><b>{nomes[0]}</b></span><i /><span><b>{nomes[1]}</b></span></h1>
            : <h1><span><b>{nomes[0] || 'O nosso filme'}</b></span></h1>}
          <p className="data">{legenda}</p>
          {comVideo.length > 0 && (
            <button type="button" className="tudo" onClick={() => tocar(escolhido ? [fixo] : comVideo)}>
              <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="11" fill="#140f09" /><path d="M9.6 7.6v8.8l7-4.4z" fill="#d8be93" /></svg>
              <span>{escolhido ? `Ver ${escolhido.nome}` : comVideo.length > 1 ? 'Ver tudo' : `Ver ${filmes[comVideo[0]].nome}`}</span>{total > 0 && <small>{total} min</small>}
            </button>
          )}
        </div>
        <div className="filmes" role="group" aria-label="Os vossos filmes" ref={roda} onScroll={aoDeslizar}
          onPointerLeave={e => { if (e.pointerType === 'mouse') repor() }} onBlur={repor}>
          {filmes.map((f, i) => (
            <button key={f.tipo + i} type="button" className={`filme${f.v.url ? '' : ' espera'}`} style={{ '--i': i } as CSSProperties} aria-pressed={i === ativo}
              onPointerEnter={e => { if (e.pointerType === 'mouse') espreitar(i) }}
              onFocus={e => { if (e.currentTarget.matches(':focus-visible')) espreitar(i) }}
              onClick={e => { if (e.detail < 2) fixar(i === fixo ? -1 : i) }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fotoDe(f, false)} alt="" />
              <div><strong>{f.nome}</strong><em>{f.v.url
                ? <>Disponível{f.cena.seg && <u>{tempo(f.cena.seg)}</u>}</>
                : <><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>A aguardar</>}</em></div>
            </button>
          ))}
        </div>
      </section>

      <div className="corpo">
        <div>
          <header className="intro">
            <h2>O vosso dia, contado como um <i>filme</i></h2>
            <p>Cada vídeo aparece aqui assim que fica pronto, e recebem também um aviso por email e no sino do portal.</p>
          </header>
          <section className="ficha" aria-live="polite">{ficha()}</section>
        </div>
        <aside>
          <section className="resumo" aria-label="Ponto de situação do filme">
            <span>{principal?.nome ?? 'Wedding Film'}</span>
            <strong>{entregue ? 'Entregue' : emEstreia ? 'Estreia' : previsto ? `${falta} ${falta === 1 ? 'dia' : 'dias'}` : 'Em breve'}</strong>
            <p>{entregue ? 'Já podem ver e descarregar o vosso filme.' : emEstreia ? quandoEstreia(estreia!) : previsto ? `Até à data prevista, ${dataPt(previsto)}.` : 'A data prevista aparece aqui assim que houver data do casamento.'}</p>
            <div className="prazo"><i style={{ width: `${pct}%` }} /></div>
            <dl><div><dd>{prontos}/{N}</dd><dt>Prontos</dt></div><div><dd>{dias}</dd><dt>Dias úteis</dt></div><div><dd>{pacote}</dd><dt>Pacote</dt></div></dl>
          </section>
          <section className="percurso">
            <h3>O percurso</h3>
            <ol>{etapas.map((e, k) => <li key={k} className={e.feita ? 'feita' : ''}><span>{e.d}</span><b>{e.t}</b></li>)}</ol>
          </section>
        </aside>
      </div>

      <dialog className="sala" ref={sala} aria-label="Sala de cinema" onClose={aoFechar}>
        <div className="barra"><span>{tocarJa?.nome}{fila.length > 1 && <small>{pos + 1} de {fila.length}</small>}</span><button type="button" className="btn" onClick={() => sala.current?.close()}>Fechar</button></div>
        <div className="ecra"><div>{tocarJa && <iframe key={tocarJa.v.url} ref={leitor} src={embedDe(tocarJa.v.url)!} title={tocarJa.nome} onLoad={ligarLeitor} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />}</div></div>
      </dialog>

      <div className={`aviso${aviso ? ' on' : ''}`} role="status">{aviso}</div>
    </div>
    {tAberto && (
        <div className="fr">
          <div className="fr-folha aberta" onClick={e => { if (e.target === e.currentTarget) setTAberto(null) }} role="dialog" aria-modal="true" aria-label="Deixar testemunho">
            <Testemunho v={tAberto} referencia={referencia} antes={teste} onGravado={setTeste} onFechar={() => setTAberto(null)} />
          </div>
        </div>
    )}
  </>)

  // Ficha do vídeo escolhido: entrega, pacote e tempo para download
  function ficha() {
    const f = filmes[Math.min(ativo, N - 1)]; if (!f) return null
    const { v, tipo } = f
    const env = isoOk(v.enviadoEm) ? dia(v.enviadoEm!) : null
    let entrega: ReactNode, down: ReactNode, expirou = false
    if (v.url) {
      entrega = <>{env ? dataPt(env) : 'Entregue'}<small>Já disponível</small></>
      down = <>Disponível<small>{DIAS_DOWNLOAD} dias depois da entrega</small></>
      if (env) {
        const lim = new Date(env); lim.setUTCDate(lim.getUTCDate() + DIAS_DOWNLOAD)
        const n = Math.round((lim.getTime() - hoje.getTime()) / 864e5); expirou = n < 0
        down = expirou
          ? <>Terminou a {dataPt(lim, false)}<small>Podem pedir um novo link no Atendimento</small></>
          : <>{n === 0 ? 'Último dia' : n === 1 ? 'Falta 1 dia' : `Faltam ${n} dias`}<small>Até {dataPt(lim, false)}</small><span className="medidor"><i style={{ width: `${Math.min(100, n / DIAS_DOWNLOAD * 100)}%` }} /></span></>
      }
    } else {
      entrega = tipo === 'filme'
        ? emEstreia ? <>Estreia<small>{quandoEstreia(estreia!)}</small></> : <>{previsto ? `Até ${dataPt(previsto)}` : 'Em edição'}<small>{dias} dias úteis depois do casamento</small></>
        : tipo === 'sde' ? <>No próprio dia<small>Mostrado durante a festa</small></>
        : tipo === 'pre' ? <>Antes do casamento<small>Depois da sessão pré-wedding</small></>
        : <>Em breve<small>Avisamos assim que estiver pronto</small></>
      down = <>{DIAS_DOWNLOAD} dias depois da entrega<small>Avisamos por email e no sino</small></>
    }
    return (
      <div className="troca" key={f.nome}>
        <div className="cima">
          <div><span className={`estado${v.url ? '' : ' esp'}`}>{v.url ? 'Disponível' : 'A aguardar'}</span><h2>{f.nome}</h2></div>
          {v.url && <div className="botoes">
            <button type="button" className="btn cheio" onClick={() => tocar([ativo])}><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M5 2.500v19l16-9.500z" /></svg>Ver</button>
            {!expirou && <a className="btn" href={linkDescarregar(v.url, referencia)} target="_blank" rel="noopener noreferrer"><Traco d="M12 4v12m-5-5 5 5 5-5M5 20h14" />Descarregar</a>}
            <button type="button" className="btn" onClick={() => partilhar(v)}><Traco d="M12 15V4m-4 4 4-4 4 4M6 12v8h12v-8" />Partilhar</button>
            <button type="button" className="btn" onClick={() => setTAberto(v)}><Traco d={ESTRELA} />{teste ? `Testemunho ${teste.nota}/5` : 'Testemunho'}</button>
          </div>}
        </div>
        <dl className="dados">
          <div><dt>Entrega</dt><dd>{entrega}</dd></div>
          <div><dt>No vosso pacote</dt><dd>Incluído<small>Faz parte do vosso pacote</small></dd></div>
          <div><dt>Tempo para download</dt><dd>{down}</dd></div>
        </dl>
      </div>
    )
  }
}

const CSS_CINEMA = `
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@300..600&family=Instrument+Serif:ital@1&family=Playfair+Display:wght@400&display=swap');
.fc {--ouro:#d8be93;--areia:#b89b72;--verde:#8fd6a6;--fundo:#070605;--txt:#f5f1ea;--suave:rgba(245,241,234,.66);--linha:rgba(245,241,234,.14);--lado:clamp(20px,3.6vw,64px);--sai:cubic-bezier(.16,1,.3,1)}
.fc * {box-sizing:border-box;margin:0}
.fc {color:var(--txt);font-family:Geist,system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:clip;min-height:100svh;background:var(--fundo);line-height:normal}
.fc button {font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.fc a {color:inherit;text-decoration:none}
.fc :focus-visible {outline:2px solid var(--ouro);outline-offset:3px}
.fc .so-leitor {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.fc .abertura {position:relative;min-height:100svh;display:flex;flex-direction:column;isolation:isolate}
.fc .fundo {position:absolute;inset:0 0 1px;z-index:-1;overflow:hidden}
.fc .fundo img {width:100%;height:100%;object-fit:cover;object-position:62% 45%;animation:fc-assenta 2.6s var(--sai) both}
.fc .fundo::after {content:"";position:absolute;inset:0;background:
 linear-gradient(180deg,rgba(7,6,5,.5) 0,transparent 24%,transparent 46%,rgba(7,6,5,.72) 80%,var(--fundo) 100%),
 linear-gradient(90deg,rgba(7,6,5,.66) 0,rgba(7,6,5,.3) 42%,transparent 66%)}
@keyframes fc-assenta {from{transform:scale(1.07);filter:brightness(.35)}to{transform:none;filter:none}}
.fc .cenas {position:absolute;inset:0;isolation:isolate}
.fc .cenas img {position:absolute;inset:0;opacity:0;animation:none;object-position:50% 38%;transform-origin:0 42%;transform:scale(calc(var(--z,1) + .045));transition:opacity .7s ease,transform 1.8s var(--sai)}
.fc .cenas img.on {opacity:1;transform:scale(var(--z,1))}
.fc .cenas img[data-espera] {filter:grayscale(1) brightness(.62)}
.fc .topo {display:flex;align-items:center;justify-content:space-between;padding:calc(20px + env(safe-area-inset-top)) var(--lado) 0}
.fc .chip {white-space:nowrap;display:inline-flex;align-items:center;gap:9px;min-height:40px;padding:0 18px;border-radius:99px;font-size:15px;background:rgba(7,6,5,.5);box-shadow:inset 0 0 0 1px rgba(245,241,234,.2)}
.fc .chip::before {content:"";width:7px;height:7px;border-radius:50%;background:var(--ouro)}
.fc .voltar {display:inline-flex;align-items:center;gap:9px;min-height:44px;font-size:15px;color:var(--txt)}
.fc .voltar svg {transition:transform .35s var(--sai)}
.fc .voltar:hover svg {transform:translateX(-4px)}
.fc .nomes {margin-top:auto;padding:44px var(--lado) clamp(36px,9svh,104px)}
.fc h1 {font-family:"Playfair Display",Didot,serif;font-weight:400;font-size:clamp(46px,7.1vw,124px);line-height:1;letter-spacing:-.012em;text-transform:uppercase;display:flex;align-items:center;gap:.22em;text-shadow:0 2px 34px rgba(0,0,0,.35)}
.fc h1 i {width:max(1px,.018em);height:1.02em;background:currentColor;transform-origin:top;animation:fc-risca 1.1s .5s var(--sai) both}
.fc h1 span {overflow:hidden;padding:.06em 0}
.fc h1 b {display:block;font-weight:400;animation:fc-sobe 1.2s .25s var(--sai) both}
.fc h1 span:last-child b {animation-delay:.4s}
@keyframes fc-sobe {from{transform:translateY(105%)}to{transform:none}}
@keyframes fc-risca {from{transform:scaleY(0)}to{transform:none}}
.fc .data {margin-top:16px;font-size:clamp(15px,1.15vw,18px);color:rgba(245,241,234,.86);animation:fc-surge .9s .8s both}
@keyframes fc-surge {from{opacity:0}to{opacity:1}}
.fc .tudo {margin-top:30px;display:inline-flex;align-items:center;gap:13px;height:56px;padding:0 28px 0 20px;border-radius:99px;background:var(--areia);color:#140f09;font-size:17px;font-weight:500;animation:fc-surge .9s .95s both;transition:background .25s,transform .35s var(--sai)}
.fc .tudo:hover {background:var(--ouro)}
.fc .tudo:active {transform:scale(.97)}
.fc .tudo small {font-size:14px;font-weight:400;opacity:.75}
.fc .filmes {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(12px,1.3vw,22px);padding:0 var(--lado) 34px}
.fc .filme {position:relative;display:block;width:100%;aspect-ratio:16/10;border-radius:18px;overflow:hidden;text-align:left;background:#15110d;box-shadow:0 18px 44px rgba(0,0,0,.42);animation:fc-entra 1s var(--sai) both;animation-delay:calc(.75s + var(--i)*.09s)}
@keyframes fc-entra {from{opacity:0;transform:translateY(46px)}to{opacity:1;transform:none}}
.fc .filme img {position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform 1.1s var(--sai)}
.fc .filme:hover img {transform:scale(1.05)}
.fc .filme::after {content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,transparent 38%,rgba(7,6,5,.86));box-shadow:inset 0 0 0 1px var(--linha);transition:box-shadow .3s}
.fc .filme[aria-pressed=true]::after {box-shadow:inset 0 0 0 2px var(--ouro)}
.fc .filme div {position:absolute;z-index:1;left:18px;right:18px;bottom:15px}
.fc .filme strong {display:block;font-size:clamp(16px,1.3vw,20px);font-weight:500;letter-spacing:-.01em}
.fc .filme em {display:flex;align-items:center;gap:8px;margin-top:6px;font-style:normal;font-size:14px;color:var(--ouro)}
.fc .filme em u {margin-left:auto;text-decoration:none;color:var(--suave);font-variant-numeric:tabular-nums}
.fc .filme.espera img {filter:grayscale(1) brightness(.42)}
.fc .filme.espera em, .fc .filme.espera strong {color:rgba(245,241,234,.7)}
.fc .corpo {display:grid;grid-template-columns:minmax(0,1.7fr) minmax(330px,1fr);gap:clamp(36px,5vw,92px);align-items:start;padding:clamp(48px,6vw,96px) var(--lado) 88px}
.fc .intro h2 {margin:0;max-width:11.5em;font-size:clamp(42px,5.2vw,88px);line-height:.98}
.fc .intro h2 i {font-family:"Instrument Serif",serif;font-weight:400;color:var(--ouro);letter-spacing:-.01em;font-size:1.08em;line-height:.8}
.fc .intro p {margin-top:24px;max-width:34em;font-size:clamp(17px,1.25vw,20px);line-height:1.5;color:var(--suave)}
.fc .ficha {margin-top:clamp(40px,4.6vw,76px);padding-top:clamp(30px,3vw,46px);border-top:1px solid var(--linha);scroll-margin-top:10px}
.fc .resumo {padding:clamp(24px,2.2vw,34px);border-radius:26px;background:linear-gradient(155deg,#26211b,#14110d);box-shadow:inset 0 0 0 1px var(--linha)}
.fc .resumo>span {display:flex;align-items:center;gap:9px;font-size:15.5px;color:var(--ouro)}
.fc .resumo>span::before {content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.fc .resumo strong {display:block;margin-top:12px;font-weight:300;font-size:clamp(44px,4.3vw,68px);line-height:1;letter-spacing:-.04em}
.fc .resumo p {margin-top:12px;font-size:16.5px;line-height:1.45;color:var(--suave)}
.fc .prazo {height:4px;margin:24px 0;border-radius:9px;background:var(--linha);overflow:hidden}
.fc .prazo i {display:block;height:100%;background:linear-gradient(90deg,var(--areia),var(--ouro));border-radius:9px}
.fc .resumo dl {display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;gap:16px}
.fc .resumo dl div {display:flex;flex-direction:column}
.fc .resumo dd {margin:0;font-size:22px}
.fc .resumo dt {margin-top:4px;font-size:14.5px}
.fc .cima {display:grid;gap:22px}
.fc .estado {display:inline-flex;align-items:center;gap:8px;font-size:15px;color:var(--verde)}
.fc .estado::before {content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.fc .estado.esp {color:var(--suave)}
.fc h2 {margin-top:8px;font-weight:300;font-size:clamp(34px,3.3vw,52px);line-height:1.02;letter-spacing:-.035em}
.fc .botoes {display:flex;flex-wrap:wrap;gap:10px}
.fc .btn {display:inline-flex;align-items:center;gap:10px;min-height:50px;padding:0 22px;border-radius:99px;font-size:16px;background:rgba(245,241,234,.07);box-shadow:inset 0 0 0 1px var(--linha);transition:background .25s,transform .35s var(--sai)}
.fc .btn:hover {background:rgba(245,241,234,.15)}
.fc .btn:active {transform:scale(.97)}
.fc .btn.cheio {background:var(--txt);color:#120e0a}
.fc .btn.cheio:hover {background:#fff}
.fc .btn svg, .fc .tudo svg, .fc .filme svg {flex:none}
.fc .dados {display:grid;grid-template-columns:repeat(3,1fr);margin-top:34px;border-top:1px solid var(--linha)}
.fc .dados>div {padding:22px 28px 0 0}
.fc .dados>div+div {padding-left:28px;border-left:1px solid var(--linha)}
.fc dt {font-size:14.5px;color:var(--suave)}
.fc dd {margin-top:7px;font-size:clamp(18px,1.55vw,23px);line-height:1.25}
.fc dd small {display:block;margin-top:5px;font-size:14.5px;color:var(--suave)}
.fc .medidor {display:block;height:3px;margin-top:14px;border-radius:9px;background:var(--linha);overflow:hidden}
.fc .medidor i {display:block;height:100%;background:var(--verde);border-radius:9px}
.fc .troca {animation:fc-troca .55s var(--sai)}
@keyframes fc-troca {from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.fc .percurso {margin-top:34px}
.fc .percurso h3 {font-weight:400;font-size:18px;color:var(--suave)}
.fc .percurso ol {list-style:none;padding:0;margin-top:10px}
.fc .percurso li {position:relative;padding:16px 52px 16px 0;border-bottom:1px solid var(--linha);color:rgba(245,241,234,.6)}
.fc .percurso li:last-child {border:0}
.fc .percurso li span {display:block;font-size:14.5px}
.fc .percurso li b {display:block;margin-top:3px;font-weight:400;font-size:19px}
.fc .percurso li.feita {color:var(--suave)}
.fc .percurso li.feita b {color:var(--txt)}
.fc .percurso li::after {content:"";position:absolute;right:0;top:50%;width:34px;height:34px;margin-top:-17px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--linha)}
.fc .percurso li.feita::after {box-shadow:none;background:var(--ouro) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23140f09' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 12.500 4 4 8-9'/%3E%3C/svg%3E") center/19px no-repeat}
.fc dialog {border:0;padding:0;color:inherit;background:none;max-width:none;max-height:none}
.fc dialog::backdrop {background:rgba(4,3,3,.95)}
.fc .sala {width:100vw;height:100dvh}
.fc .sala[open] {display:grid;grid-template-rows:auto 1fr;animation:fc-surge .4s both}
.fc .barra {display:flex;align-items:center;justify-content:space-between;gap:16px;padding:calc(12px + env(safe-area-inset-top)) var(--lado) 10px;font-size:16px}
.fc .barra small {color:var(--suave);font-size:14.5px;margin-left:10px}
.fc .ecra {display:grid;place-items:center;min-height:0;padding:0 var(--lado) max(24px,env(safe-area-inset-bottom))}
.fc .ecra>div {width:min(100%,calc((100dvh - 110px)*16/9));aspect-ratio:16/9;background:#000;border-radius:14px;overflow:hidden}
.fc .ecra iframe {width:100%;height:100%;border:0;display:block}
.fc .aviso {position:fixed;z-index:9;left:50%;bottom:26px;transform:translate(-50%,24px);padding:14px 22px;border-radius:99px;background:var(--txt);color:#120e0a;font-size:15px;opacity:0;pointer-events:none;transition:.4s var(--sai);max-width:calc(100vw - 32px)}
.fc .aviso.on {opacity:1;transform:translate(-50%,0)}
@media (max-width:900px) {
.fc .filmes {grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:min(74vw,320px);overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 var(--lado);scrollbar-width:none;padding-bottom:26px}
.fc .filmes::-webkit-scrollbar {display:none}
.fc .filme {scroll-snap-align:start}
.fc .corpo {grid-template-columns:minmax(0,1fr)}
}
@media (max-width:640px) {
.fc .fundo img {object-position:79% 50%}
.fc .cenas img {--z:1!important;object-position:var(--m) 50%}
.fc .fundo::after {background:linear-gradient(180deg,rgba(7,6,5,.5) 0,transparent 22%,rgba(7,6,5,.12) 38%,rgba(7,6,5,.82) 74%,var(--fundo) 100%)}
.fc .largo {display:none}
.fc .chip {font-size:14px;min-height:36px;padding:0 14px}
.fc h1 {font-size:13.2vw}
.fc .nomes {padding-bottom:32px}
.fc .tudo {margin-top:22px}
.fc .botoes .btn {flex:1 1 calc(50% - 5px);justify-content:center;padding:0 12px}
.fc .dados {grid-template-columns:1fr}
.fc .dados>div, .fc .dados>div+div {padding:18px 0;border-left:0}
.fc .dados>div+div {border-top:1px solid var(--linha)}
}
@media (prefers-reduced-motion:reduce) {
.fc *, .fc *::before, .fc *::after {animation-duration:.01ms!important;animation-delay:0s!important;transition-duration:.01ms!important}
}
`
