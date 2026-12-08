'use client'

/* "Fotografias" em roda (versão nova, em teste num portal): as galerias num arco 3D
   parado, a ficha da galeria escolhida (capa ou mosaico da seleção, estado, prazo e
   ações) e, à direita, o ponto de situação das fotografias. Mesmo aspeto do FilmeRoda
   (usa o CSS_RODA dele) e os mesmos dados do FotografiasView: capas por /api/link-preview,
   seleção por /api/fotos-selecao-galeria, galeria de seleção e maqueta do álbum. */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useBatizado, useTemaRL } from './PortalShell'
import { CSS_RODA } from './FilmeRoda'
import { ComoEscolherButton, type FotografiasCard } from './FotografiasView'
import { SelecaoGaleria, type EstadoSelecao } from './SelecaoGaleria'
import { ehGaleriaWfolio } from '@/lib/wfolioGaleria'
import { linkPublico } from '@/lib/site-url'

const PASSO = 20
const dia = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z')
const hojeLx = () => new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date()) + 'T12:00:00Z')
function somaUteis(iso: string, n: number) { const d = dia(iso); let k = 0; while (k < n) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) k++ } return d }
const dataPt = (d: Date, ano = true) => d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', ...(ano ? { year: 'numeric' } : {}), timeZone: 'UTC' })

/* Portais de teste (exemplo): galerias de outros noivos, só neste ecrã e sem gravar nada.
   A Galeria para Seleção continua a ser a do próprio portal (a escolha é dele). */
const EXEMPLO = {
  sneakpeek: 'https://geral-rlphoto.wfolio.pro/disk/seakpeek-m5hq6b',
  prewedding: 'https://geral-rlphoto.wfolio.pro/disk/filipa-jo-o-t06gm4',
  galerias: 'https://geral-rlphoto.wfolio.pro/disk/maria-ruben-jzzfkx',
  editadas: 'https://geral-rlphoto.wfolio.pro/disk/soraia-filipe-kl9h6b',
}
function comExemplo(cards: FotografiasCard[]): FotografiasCard[] {
  const out = cards.map(c => {
    const u = EXEMPLO[c.key as keyof typeof EXEMPLO]
    if (!u || c.url) return c
    return { ...c, url: u, footnote: c.key === 'editadas' ? 'Faltam 25 dias para download' : c.footnote }
  })
  if (!out.some(c => c.key === 'sneakpeek')) out.unshift({ key: 'sneakpeek', title: 'SNEAK PEEK', heading: 'Sneak Peek', mark: 'S', url: EXEMPLO.sneakpeek })
  return out
}

type Galeria = {
  key: string
  nome: string
  rotulo: string
  sobre: string
  url: string | null
  footnote?: string | null
}
type Estado = { estado: string; nota?: string; tom: 'ok' | 'agora' | 'info' | 'esp' | 'alerta' }
type FotoW = { n: string; t: string; g: string }

function Conta({ ate, atraso = 400 }: { ate: number; atraso?: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let raf = 0; const t0 = performance.now() + atraso
    const f = (t: number) => { const p = Math.max(0, Math.min(1, (t - t0) / 1600)); setN(Math.round(ate * (1 - Math.pow(1 - p, 4)))); if (p < 1) raf = requestAnimationFrame(f) }
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf)
  }, [ate, atraso])
  return <>{n}</>
}

const cadeado = <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.3"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>

export function FotosRoda(props: {
  title: string
  heroUrl?: string | null
  backHref: string
  cards: FotografiasCard[]
  convidadosUrl?: string | null
  enviarFotosUrl: string
  portalRef: string
  maqueteUrl?: string | null
  dataCasamento?: string | null
  estadoEdicao?: string | null
  proposta?: string | null
  /** Portal de teste: preenche as galerias em falta com as de outros noivos */
  exemplo?: boolean
  /** Serviços de fotografia da ficha (eventos_2026.servico_foto); null = ainda sem ficha */
  servicosFoto?: string[] | null
}) {
  // Sneak Peek, Pré-wedding e Álbum só aparecem a quem os contratou (ficha do cliente).
  // Uma galeria já entregue no portal aparece sempre; as de exemplo só se o serviço existir.
  const servicos = props.servicosFoto
  // no portal de teste (exemplo) mostra-se o Pré-wedding e o Álbum mesmo sem o serviço; o Sneak Peek segue a ficha
  const contratou = (re: RegExp, teste = true) => (teste && !!props.exemplo) || servicos == null || servicos.some(x => re.test(String(x)))
  const urlReal = (k: string) => { const u = props.cards.find(c => c.key === k)?.url; return !!u && u !== EXEMPLO[k as keyof typeof EXEMPLO] }
  const temSneak = contratou(/sneak\s*pe[ae]k/i, false), temPre = contratou(/pr[ée][\s-]?wedding/i), temAlb = contratou(/[áa]lbum/i)
  const sneakReal = urlReal('sneakpeek'), preReal = urlReal('prewedding')
  if (props.exemplo) props = { ...props, cards: comExemplo(props.cards), convidadosUrl: props.convidadosUrl || (props.convidadosUrl === '' ? EXEMPLO.galerias : props.convidadosUrl) }
  const temaRL = useTemaRL()
  const batizado = useBatizado()
  const evento = batizado ? 'batizado' : 'casamento'
  const casamento = /^\d{4}-\d{2}-\d{2}/.test(props.dataCasamento ?? '') ? props.dataCasamento!.slice(0, 10) : null
  const hoje = hojeLx()
  const pacote = props.proposta ? String(props.proposta).replace(/^proposta\s*/i, 'Proposta ').trim() : null

  const urlDe = (k: string) => { const u = props.cards.find(c => c.key === k)?.url; return u && u.length > 0 ? u : null }
  const urlSelecao = urlDe('selecao')
  const urlEditadas = urlDe('editadas')
  const urlConvidados = props.convidadosUrl ? props.convidadosUrl : null

  // ── Galerias, por ordem do percurso ──
  const galerias: Galeria[] = []
  const sneak = props.cards.find(c => c.key === 'sneakpeek')
  if (sneakReal || temSneak) galerias.push({ key: 'sneakpeek', nome: 'Sneak Peek', rotulo: 'Primeiras fotos', sobre: 'As primeiras fotografias do vosso dia', url: sneak?.url || null })
  if (preReal || temPre) galerias.push({ key: 'prewedding', nome: 'Pré-wedding', rotulo: 'Antes do dia', sobre: 'A sessão que fizemos antes do grande dia', url: urlDe('prewedding') })
  galerias.push(props.convidadosUrl != null
    ? { key: 'convidados', nome: 'Fotos para Convidados', rotulo: 'Para todos', sobre: `Vocês e os convidados podem adquirir fotografias do ${evento}. Digital em 15 dias úteis, papel em 30 por carta registada.`, url: urlConvidados }
    : { key: 'galerias', nome: 'Galeria Online', rotulo: 'Para todos', sobre: 'A vista completa do dia, para partilharem com família e amigos', url: urlDe('galerias') })
  galerias.push({ key: 'selecao', nome: 'Galeria para Seleção', rotulo: 'A vossa escolha', sobre: temAlb ? 'Escolham as preferidas. É dessa escolha que nasce o vosso álbum.' : 'Escolham as preferidas. São essas que editamos uma a uma.', url: urlSelecao })
  galerias.push({ key: 'editadas', nome: 'Fotos Editadas', rotulo: 'Edição', sobre: 'A seleção final, tratada uma a uma e pronta para imprimir', url: urlEditadas, footnote: props.cards.find(c => c.key === 'editadas')?.footnote })
  // o Álbum "abre" com a Galeria para Seleção (é a partir dela que se escolhem as fotos do álbum)
  if (temAlb) galerias.push({ key: 'album', nome: 'Álbum', rotulo: 'Atelier', sobre: '12 folhas (24 páginas) incluídas. Personalizam vocês a capa e as páginas, ou deixam connosco.', url: urlSelecao ? '#album' : null })
  const N = galerias.length

  // ── Seleção dentro do portal (Wfolio) ──
  const selecaoInterna = ehGaleriaWfolio(urlSelecao) && !!props.portalRef
  const [galeriaAberta, setGaleriaAberta] = useState<false | true | 'album'>(false)
  const [estadoSel, setEstadoSel] = useState<EstadoSelecao | null>(null)
  const [temAlbum, setTemAlbum] = useState(false)
  // Álbum: personalizam os noivos (capa + folhas) ou deixam à RL; quando a RL o partilha, os noivos só o veem
  const [albumFeito, setAlbumFeito] = useState<{ escolha: 'noivos' | 'rl' | null; personalizado: { atualizado: string | null; enviado: string | null } | null; partilhado: string | null } | null>(null)
  useEffect(() => {
    if (!selecaoInterna) return
    let vivo = true
    fetch(`/api/fotos-selecao-galeria?ref=${encodeURIComponent(props.portalRef)}&estado=1`)
      .then(r => r.json()).then(d => { if (vivo && d?.estado) setEstadoSel(d.estado); if (vivo) setTemAlbum(d?.temAlbum === true); if (vivo && d?.albumFeito) setAlbumFeito(d.albumFeito) }).catch(() => {})
    return () => { vivo = false }
  }, [selecaoInterna, props.portalRef])
  useEffect(() => {
    if (selecaoInterna && window.location.hash === '#selecao') setGaleriaAberta(true)
    if (selecaoInterna && window.location.hash === '#album') setGaleriaAberta('album')
  }, [selecaoInterna])
  const nSel = estadoSel?.sel.length ?? 0
  const enviada = estadoSel?.enviada ?? null

  // ── Capas (og:image do Wfolio); convidados usam a da Galeria Online ──
  const [capas, setCapas] = useState<Record<string, string>>({})
  const chaveCapas = props.cards.map(c => `${c.key}:${c.url ?? ''}`).join('|')
  useEffect(() => {
    const alvos = props.cards.filter(c => c.url)
    if (!alvos.length) return
    let vivo = true
    Promise.all(alvos.map(async c => {
      try { const d = await fetch(`/api/link-preview?url=${encodeURIComponent(c.url!)}`).then(r => r.json()); return d?.image ? [c.key, String(d.image).replace(/&amp;/g, '&')] as const : null } catch { return null }
    })).then(rows => { if (!vivo) return; const n: Record<string, string> = {}; for (const r of rows) if (r) n[r[0]] = r[1]; setCapas(n) })
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveCapas])
  // ── Amostra de cada galeria (3 fotos que vão trocando + número de fotos), como no protótipo ──
  const fonteDe = (g: Galeria) => g.key === 'album' ? (ehGaleriaWfolio(urlSelecao) ? urlSelecao : null) : ehGaleriaWfolio(g.url) ? g.url! : g.key === 'convidados' && g.url ? (ehGaleriaWfolio(urlDe('galerias')) ? urlDe('galerias') : props.exemplo ? EXEMPLO.galerias : null) : null
  const [amostras, setAmostras] = useState<Record<string, { n: number; fotos: string[] }>>({})
  const chaveAmostras = galerias.map(g => `${g.key}:${fonteDe(g) ?? ''}`).join('|')
  useEffect(() => {
    let vivo = true
    for (const g of galerias) {
      const u = fonteDe(g)
      if (!u) continue
      fetch(`/api/fotos-selecao-amostra?url=${encodeURIComponent(u)}`).then(r => r.json()).then(d => {
        if (vivo && d?.ok && d.fotos?.length) setAmostras(a => ({ ...a, [g.key]: { n: d.n, fotos: d.fotos } }))
      }).catch(() => {})
    }
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveAmostras])
  const [tic, setTic] = useState(0)
  useEffect(() => { const t = setInterval(() => setTic(k => k + 1), 2600); return () => clearInterval(t) }, [])

  const capaDe = (g: Galeria) => capas[g.key] ?? (g.key === 'convidados' ? capas.galerias : undefined) ?? (g.key === 'album' ? capas.selecao : undefined) ?? props.heroUrl ?? null

  // ── Estado de cada galeria (mesmas regras do FotografiasView) ──
  const estadoDe = (g: Galeria): Estado => {
    const ok = !!g.url
    if (g.key === 'selecao') {
      if (urlEditadas) return { estado: 'Concluída', tom: 'ok' }
      if (ok && enviada) return { estado: 'Seleção enviada', nota: `${nSel} fotografias · recebida a ${dataPt(new Date(enviada), false)}`, tom: 'info' }
      if (ok && nSel > 0) return { estado: 'Em seleção', nota: `${nSel} ${nSel === 1 ? 'fotografia escolhida' : 'fotografias escolhidas'} · falta enviar`, tom: 'agora' }
      if (ok && /envia|edi|entreg/i.test(props.estadoEdicao ?? '')) return { estado: 'Seleção recebida', nota: 'Em edição', tom: 'info' }
      if (ok) return { estado: 'Por escolher', nota: 'Escolham as fotografias e enviem a seleção', tom: 'agora' }
      return { estado: 'A aguardar', nota: casamento ? `Prevista até ${dataPt(somaUteis(casamento, 30))}` : `Até 30 dias úteis depois do ${evento}`, tom: 'esp' }
    }
    if (g.key === 'album') {
      const pz = albumFeito?.personalizado
      if (albumFeito?.partilhado) return { estado: 'Álbum pronto', nota: 'Já o podem ver e folhear aqui no portal', tom: 'agora' }
      if (pz?.enviado) return { estado: 'Álbum enviado', nota: `Recebido a ${dataPt(new Date(pz.enviado), false)} · em produção`, tom: 'info' }
      if (albumFeito?.escolha === 'rl') return { estado: 'Feito por nós', nota: 'Avisamos quando estiver pronto para o verem', tom: 'info' }
      if (!ok) return { estado: 'A aguardar', nota: 'Abre com a Galeria para Seleção', tom: 'esp' }
      if (pz?.atualizado) return { estado: 'Em personalização', nota: 'Continuem quando quiserem: fica tudo guardado', tom: 'agora' }
      return { estado: 'Por fazer', nota: 'Personalizem a capa e montem as páginas, ou deixem connosco', tom: 'agora' }
    }
    if (ok) {
      if (g.key === 'editadas' && g.footnote) return { estado: 'Disponível', nota: g.footnote, tom: /expirado/i.test(g.footnote) ? 'alerta' : 'ok' }
      return { estado: 'Disponível', tom: 'ok' }
    }
    if (g.key === 'galerias' || g.key === 'convidados') return { estado: 'A aguardar', nota: casamento ? `Prevista até ${dataPt(somaUteis(casamento, 7))}` : `Até 7 dias úteis depois do ${evento}`, tom: 'esp' }
    if (g.key === 'editadas') return { estado: 'A aguardar', nota: enviada ? `Prevista até ${dataPt(somaUteis(enviada.slice(0, 10), 30))}` : '30 dias úteis depois de nos enviarem a seleção', tom: enviada ? 'info' : 'esp' }
    if (g.key === 'prewedding') return { estado: 'A aguardar', nota: 'Depois da sessão pré-wedding', tom: 'esp' }
    if (g.key === 'sneakpeek') return { estado: 'A aguardar', nota: `Logo a seguir ao ${evento}`, tom: 'esp' }
    return { estado: 'A aguardar', tom: 'esp' }
  }
  const prazoDe = (g: Galeria): ReactNode => {
    switch (g.key) {
      case 'sneakpeek': return <>Logo a seguir ao {evento}<small>Uma pequena amostra</small></>
      case 'prewedding': return <>Antes do {evento}<small>Depois da sessão pré-wedding</small></>
      case 'galerias': case 'convidados': return <>7 dias úteis<small>{casamento ? `Depois do ${evento} · até ${dataPt(somaUteis(casamento, 7), false)}` : `Depois do ${evento}`}</small></>
      case 'selecao': return enviada ? <>Enviada<small>A {dataPt(new Date(enviada))}</small></> : <>30 dias úteis<small>{casamento ? `Depois do ${evento} · até ${dataPt(somaUteis(casamento, 30), false)}` : `Depois do ${evento}`}</small></>
      case 'editadas': return <>30 dias úteis<small>{enviada ? `Depois da seleção · até ${dataPt(somaUteis(enviada.slice(0, 10), 30), false)}` : 'Depois de nos enviarem a seleção'}</small></>
      case 'album': return albumFeito?.partilhado
        ? <>Pronto<small>A {dataPt(new Date(albumFeito.partilhado))}</small></>
        : <>30 dias úteis<small>{albumFeito?.escolha === 'rl' ? 'Para o montarmos, depois da vossa seleção' : 'Depois de nos enviarem o álbum'}</small></>
    }
    return null
  }
  const disponiveis = galerias.filter(g => g.key !== 'album' && g.url).length
  const totalGal = galerias.filter(g => g.key !== 'album').length

  // Galeria escolhida: a que está a decorrer (seleção/álbum), senão a última aberta
  const [ativo, setAtivo] = useState(() => {
    const k = galerias.findIndex(g => g.key === 'selecao' && g.url)
    if (k >= 0) return k
    const abertas = galerias.map((g, i) => g.url ? i : -1).filter(i => i >= 0)
    return abertas.length ? abertas[abertas.length - 1] : 0
  })
  const g = galerias[Math.min(ativo, N - 1)]

  // Fotografias escolhidas (mosaico da ficha da seleção): lê a galeria só quando é precisa
  const [fotosSel, setFotosSel] = useState<FotoW[] | null>(null)
  useEffect(() => {
    if (g.key !== 'selecao' || !selecaoInterna || fotosSel) return
    let vivo = true
    fetch(`/api/fotos-selecao-galeria?ref=${encodeURIComponent(props.portalRef)}`).then(r => r.json()).then(d => {
      if (!vivo || !d?.ok) return
      const cdn = String(d.cdn ?? '')
      const abs = (u: string) => u.startsWith('//') ? 'https:' + u : u.startsWith('http') ? u : cdn + u
      const todas: FotoW[] = (d.pastas ?? []).flatMap((p: { fotos: FotoW[] }) => p.fotos ?? []).map((f: FotoW) => ({ n: f.n, t: abs(f.t), g: abs(f.g) }))
      const sel: string[] = d.estado?.sel ?? []
      const escolhidas = todas.filter(f => sel.includes(f.n))
      setFotosSel((escolhidas.length >= 3 ? escolhidas : [...escolhidas, ...todas.filter(f => !sel.includes(f.n))]).slice(0, 5))
    }).catch(() => {})
    return () => { vivo = false }
  }, [g.key, selecaoInterna, props.portalRef, fotosSel])

  // ── Arco 3D: cartões com tamanho mínimo; se não couberem, o arco desliza para o lado ──
  const palco = useRef<HTMLDivElement>(null)
  const pista = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLDivElement | null)[]>([])
  const ativoRef = useRef(ativo); ativoRef.current = ativo
  const geo = useRef({ R: 300, W: 0 })
  const [rola, setRola] = useState(false)
  // põe o cartão i no meio da faixa visível
  const centrar = (i: number, suave = true) => {
    const el = palco.current; if (!el) return
    const a = (i - (N - 1) / 2) * PASSO * Math.PI / 180
    const x = geo.current.W / 2 + Math.sin(a) * geo.current.R
    el.scrollTo({ left: x - el.clientWidth / 2, behavior: suave ? 'smooth' : 'auto' })
  }
  useEffect(() => {
    const el = palco.current, pi = pista.current; if (!el || !pi) return
    const FOLGA = 18
    const medir = () => {
      const w = el.clientWidth
      const cw = w < 560 ? 128 : Math.max(150, Math.min(184, (w - 40 - (N - 1) * FOLGA) / N))
      const R = (cw + FOLGA) / (2 * Math.sin(PASSO * Math.PI / 360))
      const meio = R * Math.sin(((N - 1) / 2) * PASSO * Math.PI / 180) + cw / 2
      const W = Math.max(w, Math.ceil(2 * meio + 70))
      geo.current = { R, W }
      el.style.setProperty('--cw', cw + 'px')
      pi.style.width = W + 'px'
      setRola(W > w + 2)
    }
    medir(); centrar(ativoRef.current, false)
    const ro = new ResizeObserver(() => { medir(); centrar(ativoRef.current, false) }); ro.observe(el)
    const destaque = galerias.map(() => 0)
    let ultimo = performance.now(), raf = 0
    const desenhar = (agora: number) => {
      const dt = Math.min(.05, (agora - ultimo) / 1000); ultimo = agora
      const R = geo.current.R
      // a câmara acompanha o deslizar: o cartão do meio do ecrã é visto de frente
      pi.style.perspectiveOrigin = `${el.scrollLeft + el.clientWidth / 2}px 48%`
      cards.current.forEach((c, i) => {
        if (!c) return
        destaque[i] += ((i === ativoRef.current ? 1 : 0) - destaque[i]) * Math.min(1, dt * 8)
        const p = destaque[i], a = (i - (N - 1) / 2) * PASSO, rad = a * Math.PI / 180
        c.style.transform = `translate3d(${Math.sin(rad) * R}px, ${(1 - Math.cos(rad)) * 46 - p * 20}px, ${-Math.cos(rad) * R + R * .5 + p * 60}px) rotateY(${-a * (1 - p * .6)}deg)`
        c.style.opacity = String(.66 + .34 * p)
        c.style.zIndex = String(Math.round(p * 10))
      })
      raf = requestAnimationFrame(desenhar)
    }
    raf = requestAnimationFrame(desenhar)
    // rato: arrastar para o lado (no telemóvel já desliza com o dedo)
    let arr: { x: number; l: number; mexeu: boolean } | null = null
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse') arr = { x: e.clientX, l: el.scrollLeft, mexeu: false } }
    const move = (e: PointerEvent) => { if (!arr) return; const d = e.clientX - arr.x; if (Math.abs(d) > 5) arr.mexeu = true; if (arr.mexeu) el.scrollLeft = arr.l - d }
    const up = () => { if (arr?.mexeu) { const bloq = (ev: Event) => { ev.stopPropagation(); ev.preventDefault() }; el.addEventListener('click', bloq, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', bloq, { capture: true }), 50) } arr = null }
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [N])

  const info = useRef<HTMLDivElement>(null)
  const escolher = (i: number) => {
    setAtivo(i); centrar(i)
    requestAnimationFrame(() => { const e = info.current; if (!e) return; const r = e.getBoundingClientRect(); if (r.top > window.innerHeight * .8) e.scrollIntoView({ behavior: 'smooth', block: 'start' }) })
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement
      if (galeriaAberta || alvo?.closest?.('input, textarea, [contenteditable], [role="dialog"]')) return
      if (e.key === 'ArrowRight') { const n = Math.min(N - 1, ativoRef.current + 1); setAtivo(n); centrar(n) }
      if (e.key === 'ArrowLeft') { const n = Math.max(0, ativoRef.current - 1); setAtivo(n); centrar(n) }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [N, galeriaAberta])

  // Partilhar uma galeria (ou a página dos convidados)
  const [copiado, setCopiado] = useState<string | null>(null)
  async function partilhar(x: Galeria) {
    const url = x.url!.startsWith('/') ? linkPublico(x.url!) : x.url!   // sempre portal.rlphotovideo.pt, mesmo aberto pela Vercel
    const texto = x.key === 'convidados'
      ? `Olá! Já podem ver e adquirir as fotografias do nosso ${evento} aqui: ${url}`
      : `Olá! Já podem ver as fotografias do nosso ${evento} aqui: ${url}`
    try { if (navigator.share) { await navigator.share({ title: x.nome, text: texto }); return } } catch { return }
    try { await navigator.clipboard.writeText(texto); setCopiado(x.key); setTimeout(() => setCopiado(null), 3000) } catch {}
  }

  // ── Ponto de situação ──
  const gSel = galerias.find(x => x.key === 'selecao')!
  const prevSel = casamento ? somaUteis(casamento, 30) : null
  const faltaSel = prevSel ? Math.max(0, Math.ceil((prevSel.getTime() - hoje.getTime()) / 864e5)) : 0
  const etapas: { t: string; d: string; feita: boolean; agora?: boolean }[] = []
  const gPre = galerias.find(x => x.key === 'prewedding')
  if (gPre?.url) etapas.push({ t: 'Pré-wedding', d: 'Antes do dia', feita: true })
  if (casamento) etapas.push({ t: batizado ? 'Batizado' : 'Casamento', d: dataPt(dia(casamento)), feita: dia(casamento) <= hoje })
  const gConv = galerias.find(x => x.key === 'convidados' || x.key === 'galerias')!
  etapas.push({ t: gConv.nome, d: gConv.url ? 'Galeria online' : estadoDe(gConv).nota ?? 'Em breve', feita: !!gConv.url })
  const selFeita = !!urlEditadas || !!enviada || /envia|edi|entreg/i.test(props.estadoEdicao ?? '')
  etapas.push({ t: 'Seleção', d: selFeita ? 'Enviada' : gSel.url ? (nSel > 0 ? `${nSel} escolhidas · falta enviar` : 'Por escolher') : 'Em breve', feita: selFeita, agora: !selFeita && !!gSel.url })
  etapas.push({ t: 'Fotos Editadas', d: urlEditadas ? 'Entregues' : selFeita ? 'Em edição · 30 dias úteis' : '30 dias úteis depois da seleção', feita: !!urlEditadas, agora: selFeita && !urlEditadas })
  const gAlb = galerias.find(x => x.key === 'album')
  const eAlb = gAlb ? estadoDe(gAlb) : null
  const albFeito = !!albumFeito?.partilhado || !!albumFeito?.personalizado?.enviado || albumFeito?.escolha === 'rl'
  if (eAlb) etapas.push({ t: 'Álbum', d: eAlb.estado === 'A aguardar' ? 'Personalizam vocês ou deixam connosco' : eAlb.estado, feita: albFeito, agora: eAlb.tom === 'agora' })

  let grande: ReactNode
  if (urlEditadas) grande = <><div className="fr-num fr-num-txt">Entregues</div><div className="fr-rod">As vossas fotografias editadas já estão prontas.</div></>
  else if (selFeita) grande = <><div className="fr-num fr-num-txt">Em edição</div><div className="fr-rod">Recebemos a vossa seleção{enviada ? <> a <b>{dataPt(new Date(enviada), false)}</b></> : null}.<br />A edição demora 30 dias úteis.</div></>
  else if (gSel.url) grande = <><div className="fr-num"><Conta ate={nSel} /><small>{nSel === 1 ? 'escolhida' : 'escolhidas'}</small></div><div className="fr-rod">{nSel > 0 ? <>fotografias na vossa seleção · <b>falta enviar</b></> : <>Abram a galeria e escolham as <b>preferidas</b>.</>}</div></>
  else if (prevSel) grande = <><div className="fr-num"><Conta ate={faltaSel} /><small>{faltaSel === 1 ? 'dia' : 'dias'}</small></div><div className="fr-rod">até à galeria para seleção · <b>{dataPt(prevSel)}</b></div></>
  else grande = <><div className="fr-num fr-num-txt">Em breve</div><div className="fr-rod">Avisamos por email e no sino do portal.</div></>
  const pctTopo = Math.round(etapas.filter(e => e.feita).length / Math.max(1, etapas.length) * 100)

  return (
    <div className="fr fo">
      <style>{CSS_RODA + CSS_FOTOS}</style>
      <div className="fr-c">
        {props.exemplo && <div className="fr-demo fr-mono">Pré-visualização · galerias de exemplo de outros noivos, só neste ecrã</div>}
        <section className="fr-hero">
          <div className="fr-amb" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {capaDe(g) && <img key={capaDe(g)!} src={capaDe(g)!} alt="" referrerPolicy="no-referrer" />}
          </div>
          <div className="fr-topo">
            <a className="fr-voltar" href={props.backHref}>← Voltar</a>
            <span className="fr-chip fr-mono"><span className="fr-ponto" />{disponiveis} de {totalGal} {totalGal === 1 ? 'galeria aberta' : 'galerias abertas'}</span>
          </div>

          <div className="fr-grid">
            <div className="fr-principal">
              <div className="fr-titulo">
                <div className="fr-mono fr-rot">{props.title ? props.title.charAt(0) + props.title.slice(1).toLowerCase() : 'Fotografias'}</div>
                <h1><span className="l"><span>Cada momento,</span></span><span className="l"><span>guardado em <em>fotografias</em></span></span></h1>
                <p>Cada galeria abre aqui assim que fica pronta, e recebem também um aviso por email e no sino do portal.</p>
              </div>

              <div className="fo-palco-caixa">
              <button type="button" className="fo-seta esq" aria-label="Galeria anterior" disabled={ativo === 0} onClick={() => escolher(Math.max(0, ativo - 1))}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
              </button>
              <button type="button" className="fo-seta dir" aria-label="Galeria seguinte" disabled={ativo === N - 1} onClick={() => escolher(Math.min(N - 1, ativo + 1))}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
              </button>
              <div className={`fr-palco fo-palco${rola ? ' rola' : ''}`} ref={palco}>
                <div className="fo-pista" ref={pista}>
                <div className="fr-anel">
                  {galerias.map((x, i) => {
                    const e = estadoDe(x)
                    const capa = capaDe(x)
                    return (
                      <div key={x.key} ref={el => { cards.current[i] = el }} role="button" tabIndex={0} aria-label={x.nome}
                        className={`fr-card fo-card${x.url ? '' : ' espera'}${e.tom === 'agora' ? ' agora' : ''}${i === ativo ? ' ativo' : ''}`}
                        onClick={() => escolher(i)} onKeyDown={ev => { if (ev.key === 'Enter') escolher(i) }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {amostras[x.key]
                          ? <div className="fo-pilha">{amostras[x.key].fotos.map((f, k, l) => <img key={f} src={f} alt="" draggable={false} referrerPolicy="no-referrer" className={!x.url || k === (tic + i) % l.length ? 'on' : ''} />)}</div>
                          : capa ? <img src={capa} alt="" draggable={false} referrerPolicy="no-referrer" /> : <div className="fr-sem-capa" />}
                        {!x.url && <div className="fr-cadeado">{cadeado}</div>}
                        <div className="fr-tag"><b>{x.nome}{x.url && amostras[x.key]?.n ? <small>{amostras[x.key].n} fotos</small> : null}</b><span className="fr-bolinha" /></div>
                      </div>
                    )
                  })}
                </div>
                </div>
              </div>
              </div>

              <div className="fr-info" ref={info}>
                <div key={g.key} className="fr-troca" style={{ width: '100%' }}>{ficha(g)}</div>
                <div className="fr-pontos">{galerias.map((x, k) => <button key={k} type="button" aria-label={x.nome} className={k === ativo ? 'on' : ''} onClick={() => escolher(k)} />)}</div>
                <div className="fr-mono fr-dica">{rola ? 'Deslizem para o lado e toquem numa galeria' : 'Toquem numa galeria para ver os detalhes'}</div>
              </div>
            </div>

            <aside className="fr-lado">
              <div className="fr-cartao fr-grande" style={{ animationDelay: '.15s' }}>
                <div className="fr-mono fr-rot fr-topo-c"><span className="fr-ponto" />{urlEditadas ? 'Fotos editadas' : 'A vossa seleção'}</div>
                {grande}
                <div className="fr-barra"><i style={{ ['--w' as string]: pctTopo + '%' }} /></div>
                {gSel.url && !selFeita && (
                  selecaoInterna
                    ? <button type="button" className="fr-btn peq fo-acao" onClick={() => setGaleriaAberta(true)}><span>{nSel > 0 ? 'Continuar a escolher' : 'Começar a escolher'}</span><span>→</span></button>
                    : <a className="fr-btn peq fo-acao" href={gSel.url} target="_blank" rel="noopener noreferrer"><span>Abrir a galeria</span><span>↗</span></a>
                )}
                <div className="fr-mini">
                  <div><b><Conta ate={disponiveis} />/{totalGal}</b><span>Abertas</span></div>
                  <div><b><Conta ate={30} /></b><span>Dias úteis</span></div>
                  <div><b>{pacote ?? '—'}</b><span>Pacote</span></div>
                </div>
              </div>
              <div className="fr-mono fr-rot fr-sub">O percurso</div>
              <div className="fr-percurso">
                {etapas.map((e, k) => (
                  <div key={e.t + k} className={`fr-cartao fr-etapa ${e.feita ? 'feita' : e.agora ? 'agora' : 'futura'}`} style={{ animationDelay: `${.25 + k * .07}s` }}>
                    <div><div className="d">{e.d}</div><div className="t">{e.t}</div></div>
                    <span className="marca">{e.feita ? '✓' : ''}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </section>

        {/* Álbum: os dois caminhos (personalizam os noivos ou faz a RL) e os prazos */}
        {/* só quando o Álbum está escolhido no arco */}
        {gAlb && g.key === 'album' && <section key="album" className="fo-album fr-troca" id="album-maqueta">
          <div className="fr-mono fr-rot">Atelier</div>
          <h2>O vosso <em>álbum</em></h2>
          <p>O álbum nasce da vossa seleção e inclui 12 folhas (24 páginas). Podem fazê-lo vocês aqui no portal ou deixá-lo connosco.</p>
          <div className="fo-caminhos">
            <div><b>Personalizam vocês</b><span>No separador Álbum da Galeria para Seleção escolhem as fotografias, a capa (revestimento, stamping ou impressão UV) e montam as folhas. Fica tudo guardado; quando estiver pronto, carregam em Enviar.</span></div>
            <div><b>Deixam connosco</b><span>Ao enviar a seleção, digam que preferem que seja a RL Photo.Video a fazer. Montamos o álbum e, quando estiver pronto, aparece aqui para o verem.</span></div>
          </div>
          {casamento && (
            <ul className="fo-prazos">
              <li><b>Fotos para o álbum</b><span>Enviem-nas até {dataPt(dia(`${casamento.slice(0, 4)}-10-15`))} para manter o valor apresentado na reunião.</span></li>
              <li><b>Folhas extra</b><span>Cada folha além das 12 incluídas custa 15 €.</span></li>
              <li><b>Revisão</b><span>Depois de concluído, têm direito a uma revisão. O álbum é impresso depois do pagamento total.</span></li>
            </ul>
          )}
        </section>}
      </div>

      {galeriaAberta && selecaoInterna && (
        <SelecaoGaleria
          portalRef={props.portalRef}
          tipo={evento}
          temaRL={temaRL}
          inicio={galeriaAberta === 'album' ? 'album' : undefined}
          onClose={() => {
            setGaleriaAberta(false)
            if (window.location.hash === '#selecao' || window.location.hash === '#album') history.replaceState(null, '', window.location.pathname + window.location.search)
          }}
          onEstado={e => { setEstadoSel(e); setFotosSel(null) }}
        />
      )}
    </div>
  )

  // ── Ficha da galeria escolhida ──
  function ficha(x: Galeria) {
    const e = estadoDe(x)
    const capa = capaDe(x)
    const aberta = !!x.url
    const estado = <span className={`fr-estado ${e.tom === 'ok' ? 'ok' : e.tom === 'esp' ? 'esp' : 'fo-agora'}`}>{e.tom === 'ok' ? '● ' : e.tom === 'agora' ? '● ' : ''}{e.estado}</span>

    // visor: mosaico das escolhidas (seleção) ou a capa da galeria
    const mosaico = x.key === 'selecao' && aberta && fotosSel && fotosSel.length >= 3
    const visor = (
      <div className={`fo-visor${aberta ? '' : ' espera'}`}>
        {mosaico
          ? <div className="fo-mosaico">{fotosSel!.map(f => (
              <div key={f.n} className="f">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.g || f.t} alt="" referrerPolicy="no-referrer" />
                {estadoSel?.sel.includes(f.n) && <span className="coracao">✓</span>}
              </div>))}</div>
          : capa
            // eslint-disable-next-line @next/next/no-img-element
            ? <img className="fo-capa" src={capa} alt="" referrerPolicy="no-referrer" />
            : <div className="fr-sem-capa" />}
        <div className="fr-ecra-sombra" />
        {aberta
          ? <div className="fo-visor-rod"><span>{x.key === 'selecao' && nSel > 0 ? `✓ ${nSel} ${nSel === 1 ? 'escolhida' : 'escolhidas'}` : x.nome}</span>{e.tom === 'agora' && <span className="fr-estado fo-agora fo-vidro">{x.key === 'selecao' && nSel > 0 ? 'Falta enviar' : e.estado}</span>}</div>
          : <div className="fr-ecra-espera">{cadeado}<span>{e.nota ?? 'Disponível em breve'}</span></div>}
      </div>
    )

    let botoes: ReactNode
    if (!aberta) botoes = <button className="fr-btn vidro peq" disabled><span>Aguardar</span></button>
    else if (x.key === 'selecao') botoes = <>
      {selecaoInterna
        ? <button className="fr-btn peq" onClick={() => setGaleriaAberta(true)}><span>{urlEditadas || enviada ? 'Ver a seleção' : nSel > 0 ? 'Continuar a escolher' : 'Começar a escolher'}</span><span>→</span></button>
        : <a className="fr-btn peq" href={x.url!} target="_blank" rel="noopener noreferrer"><span>Abrir galeria</span><span>↗</span></a>}
      {!selecaoInterna && !urlEditadas && <a className="fr-btn vidro peq" href={props.enviarFotosUrl} target="_blank" rel="noopener noreferrer"><span>Enviar seleção</span><span>↗</span></a>}
      <ComoEscolherButton className="fr-btn vidro peq" enviarUrl={props.enviarFotosUrl} onAbrirGaleria={selecaoInterna ? () => setGaleriaAberta(true) : undefined}><span>Como escolher</span></ComoEscolherButton>
      {selecaoInterna && temAlbum && <button className="fr-btn vidro peq" onClick={() => setGaleriaAberta('album')}><span>Álbum</span></button>}
    </>
    else if (x.key === 'album') {
      const verAlbum = `/portal-cliente/personalizar-album/index.html?ref=${encodeURIComponent(props.portalRef)}`
      const comoFunciona = <button className="fr-btn vidro peq" onClick={() => document.getElementById('album-maqueta')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><span>Como funciona</span></button>
      botoes = albumFeito?.partilhado ? <>
          <a className="fr-btn peq" href={verAlbum} target="_blank" rel="noopener noreferrer"><span>Ver o álbum</span><span>↗</span></a>
          <a className="fr-btn vidro peq" href={`/portal-cliente/album-alteracao?ref=${encodeURIComponent(props.portalRef)}`}><span>Pedir alterações</span></a>
        </>
        : albumFeito?.personalizado?.enviado ? <>
          <a className="fr-btn peq" href={verAlbum} target="_blank" rel="noopener noreferrer"><span>Ver o vosso álbum</span><span>↗</span></a>
          {comoFunciona}
        </>
        : albumFeito?.escolha === 'rl' ? comoFunciona
        : <>
          {selecaoInterna && temAlbum
            ? <button className="fr-btn peq" onClick={() => setGaleriaAberta('album')}><span>{albumFeito?.personalizado?.atualizado ? 'Continuar o álbum' : 'Personalizar o álbum'}</span><span>→</span></button>
            : <a className="fr-btn peq" href={verAlbum} target="_blank" rel="noopener noreferrer"><span>Personalizar o álbum</span><span>↗</span></a>}
          {comoFunciona}
        </>
    }
    else botoes = <>
      <a className="fr-btn peq" href={x.url!} target="_blank" rel="noopener noreferrer"><span>{x.key === 'convidados' ? 'Ver página dos convidados' : 'Abrir galeria'}</span><span>↗</span></a>
      <button className="fr-btn vidro peq" onClick={() => partilhar(x)}><span>{copiado === x.key ? 'Copiado ✓' : 'Partilhar'}</span><span>↗</span></button>
    </>
    if (!aberta && x.key === 'album') botoes = <button className="fr-btn vidro peq" onClick={() => document.getElementById('album-maqueta')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><span>Como funciona</span></button>

    return (
      <div className="fr-ficha fo-ficha">
        {visor}
        <div className="cima">
          <div><div className="fr-linha"><span className="fr-mono fr-rot">{x.rotulo}</span>{estado}</div><div className="nome">{x.nome}</div></div>
          <div className="botoes">{botoes}</div>
        </div>
        <div className="dados">
          <div><div className="k">Estado</div><div className="val">{e.estado}{e.nota ? <small>{e.nota}</small> : <small>{aberta ? 'Podem abrir quando quiserem' : 'Avisamos por email e no sino'}</small>}</div></div>
          <div><div className="k">Prazo</div><div className="val">{prazoDe(x)}</div></div>
          <div><div className="k">Sobre</div><div className="val fo-sobre"><small>{x.sobre}</small></div></div>
        </div>
      </div>
    )
  }
}

const CSS_FOTOS = `
.fo .fo-palco { height: calc(var(--cw, 180px) * 1.46 + 76px); perspective: none; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; overscroll-behavior-x: contain; -webkit-overflow-scrolling: touch; }
.fo .fo-palco::-webkit-scrollbar { display: none; }
.fo .fo-palco.rola { cursor: grab; -webkit-mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent); mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent); }
.fo .fo-palco-caixa { position: relative; }
.fo .fo-seta { position: absolute; z-index: 20; top: 50%; width: 46px; height: 46px; margin-top: -23px; border-radius: 50%; display: grid; place-items: center; border: 1px solid rgba(255,255,255,.22); background: rgba(12,12,12,.6); backdrop-filter: blur(12px); color: #fff !important; box-shadow: 0 10px 30px -10px rgba(0,0,0,.8); transition: background .3s, color .3s, opacity .3s, transform .3s; }
.fo .fo-seta.esq { left: 2px; } .fo .fo-seta.dir { right: 2px; }
.fo .fo-seta:hover { background: var(--fr-ouro); color: #0a0a0a !important; transform: scale(1.06); }
.fo .fo-seta[disabled] { opacity: .25; pointer-events: none; }
@container frc (max-width: 640px) { .fo .fo-seta { width: 40px; height: 40px; margin-top: -20px; } }
.fo .fo-pista { position: relative; height: 100%; margin: 0 auto; perspective: 900px; perspective-origin: 50% 48%; }
.fo .fo-card .fr-tag b { font-size: clamp(14px, calc(var(--cw, 180px) * .105), 19px); }
.fo .fo-card .fr-tag { left: 10%; right: 10%; bottom: 8%; }
.fo .fo-pilha img { opacity: 0; transition: opacity 1.2s; }
.fo .fo-pilha img.on { opacity: 1; }
.fo .fo-card .fr-tag small { display: block; margin-top: 4px; font: 500 clamp(9px, calc(var(--cw, 180px) * .058), 11px) 'Geist Mono', ui-monospace, monospace; letter-spacing: .14em; text-transform: uppercase; color: rgba(255,255,255,.6); }
.fo .fo-card.agora .fr-bolinha { background: var(--fr-ouro); box-shadow: 0 0 10px var(--fr-ouro); animation: fr-pulsar 2s infinite; }
.fo .fr-estado.fo-agora { color: var(--fr-ouro); border-color: rgba(216,190,147,.45); background: rgba(216,190,147,.08); }
.fo .fo-vidro { background: rgba(0,0,0,.45) !important; backdrop-filter: blur(8px); }
.fo .fo-ficha { padding: 14px 14px 20px; }
.fo .fo-ficha .cima, .fo .fo-ficha .dados { margin-left: 10px; margin-right: 10px; }
.fo .fo-ficha .dados { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.fo .fo-ficha .dados > div { min-width: 0; }
.fo .fo-sobre small { margin-top: 0 !important; font-size: 14px !important; line-height: 1.45; }
.fo .fo-visor { position: relative; aspect-ratio: 3 / 2; border-radius: 18px; overflow: hidden; background: #0c0c0c; margin-bottom: 20px; box-shadow: 0 0 0 1px rgba(216,190,147,.25), 0 30px 70px -30px rgba(0,0,0,.9); }
.fo .fo-capa { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; animation: fo-respirar 14s ease-in-out infinite alternate, fr-ap .8s both; }
.fo .fo-visor.espera .fo-capa { filter: grayscale(1) brightness(.4); animation: fr-ap .8s both; }
@keyframes fo-respirar { from { transform: scale(1.02); } to { transform: scale(1.1); } }
.fo .fo-mosaico { position: absolute; inset: 0; display: grid; grid-template-columns: 1.3fr 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 4px; }
.fo .fo-mosaico .f { position: relative; overflow: hidden; background: #111; }
.fo .fo-mosaico .f:first-child { grid-row: span 2; }
.fo .fo-mosaico img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; animation: fr-ap .8s both; }
.fo .fo-mosaico .coracao { position: absolute; z-index: 2; top: 8px; right: 8px; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: rgba(216,190,147,.95); color: #0a0a0a; font-size: 12px; font-weight: 600; box-shadow: 0 6px 16px rgba(0,0,0,.4); }
.fo .fo-visor-rod { position: absolute; z-index: 3; left: 0; right: 0; bottom: 0; padding: 40px 18px 14px; background: linear-gradient(180deg, transparent, rgba(0,0,0,.7)); display: flex; justify-content: space-between; align-items: end; gap: 12px; font-size: 13px; color: rgba(255,255,255,.85); }
.fo .fo-acao { width: 100%; justify-content: center; margin-top: 16px; }
.fo .fo-album { padding: 20px 4px 10px; }
.fo .fo-album h2 { font-weight: 300; font-size: clamp(34px, 4vw, 56px); letter-spacing: -.035em; line-height: 1; margin: 12px 0 0; color: #fff; font-family: 'Geist', system-ui, sans-serif; }
.fo .fo-album > p { margin: 16px 0 0; color: var(--fr-t); font-size: 16px; line-height: 1.6; max-width: 62ch; }
.fo .fo-prazos { list-style: none; margin: 26px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.fo .fo-prazos li { border-radius: 20px; padding: 16px 18px; background: linear-gradient(160deg, rgba(255,255,255,.08), rgba(255,255,255,.02)); border: 1px solid rgba(255,255,255,.11); display: flex; flex-direction: column; gap: 6px; }
.fo .fo-prazos b { font-weight: 500; color: var(--fr-ouro); font-size: 14px; }
.fo .fo-prazos span { color: var(--fr-t); font-size: 14px; line-height: 1.5; }
.fo .fo-caminhos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 24px; max-width: 900px; }
.fo .fo-caminhos > div { padding: 18px 20px; border-radius: 18px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.03); }
.fo .fo-caminhos b { display: block; font-weight: 500; font-size: 17px; color: #fff; margin-bottom: 8px; }
.fo .fo-caminhos span { color: var(--fr-t); font-size: 14.5px; line-height: 1.55; }
@media (max-width: 640px) { .fo .fo-caminhos { grid-template-columns: minmax(0, 1fr); } }
@container frc (max-width: 900px) {
  .fo .fr-lado .fr-grande { grid-row: span 3; }
  .fo .fo-prazos { grid-template-columns: minmax(0, 1fr); }
}
@container frc (max-width: 640px) {
  .fo .fo-ficha { padding: 10px 10px 16px; }
  .fo .fo-ficha .cima, .fo .fo-ficha .dados { margin-left: 6px; margin-right: 6px; }
  .fo .fo-visor { aspect-ratio: 4 / 3; border-radius: 14px; margin-bottom: 16px; }
  .fo .fo-ficha .dados { grid-template-columns: minmax(0, 1fr); }
  .fo .fr-ficha .botoes > :last-child:nth-child(odd) { grid-column: auto; }
  .fo .fr-ficha .botoes > :first-child { grid-column: 1 / -1; }
  .fo .fr-ficha .botoes > :nth-child(n+2):last-child:nth-child(even) { grid-column: 1 / -1; }
  .fo .fr-ficha .botoes > * > * { overflow: hidden; text-overflow: ellipsis; }
}
`
