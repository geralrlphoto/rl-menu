'use client'

// Página dos vídeos (botão Vimeo dos acessos rápidos do /photo).
// Cola-se o link do Vimeo (ou YouTube) e aparece um cartão com a capa. O cartão abre
// o vídeo numa janela, aqui mesmo, com copiar link, abrir no Vimeo e apagar.

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import '../crm/crm-vidro.css'
import './videos-vidro.css'

type Video = { id: string; url: string; titulo: string | null; thumb: string | null; duracao_seg: number | null; created_at: string }

const PASTA_VIMEO = 'https://vimeo.com/user/203067096/folder/30665349'
const FUNDO = '/videos-aliancas.webp'   // as mãos dos noivos com as alianças
const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/videos', 'Vídeos', 'M4 5h16v14H4zM10 9l5 3-5 3z'],
  ['/edicao-video', 'Edição de Vídeo', 'M3 7h12v10H3zM15 11l6-3.5v9L15 13'],
  ['/edicao-fotografia', 'Dep. de Fotografia', 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  ['/casamentos', 'Casamentos', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
  ['/portais-clientes', 'Portais', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/social-media', 'Comunicação', 'M4 10v4h4l7 5V5l-7 5zM18 9a4 4 0 010 6'],
  ['/crm', 'CRM', 'M4 20h16M7 16V10M12 16V5M17 16v-4'],
]

const semAcentos = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const duracao = (s: number | null) => s && s > 0 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : ''
const dataCurta = (iso: string) => new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })

const TIPOS: [RegExp, string][] = [
  [/^teaser\b/i, 'Teaser'], [/^trailer\b/i, 'Trailer'], [/^(same day edit|sde)\b/i, 'Same Day Edit'],
  [/^(v[ií]deo\s+)?pr[eé][\s-]?wedding\b/i, 'Pré-wedding'], [/^(wedding film|filme)\b/i, 'Filme'],
]
/** "TRAILER ANA | SIMÃO" → { tipo: 'Trailer', nome: 'Ana e Simão' }; o que não segue este padrão fica como está */
function lerTitulo(v: Video): { tipo: string; nome: string } {
  const t = (v.titulo ?? '').trim()
  const par = TIPOS.find(([r]) => r.test(t))
  let nome = (par ? t.replace(par[0], '').replace(/^[\s|:·-]+/, '') : t) || t || 'Vídeo'
  if (nome === nome.toUpperCase()) nome = nome.toLocaleLowerCase('pt-PT').replace(/(^|[\s|&-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('pt-PT')).replace(/ E /g, ' e ')
  return { tipo: par?.[1] ?? 'Outros', nome: nome.replace(/\s*[|&]\s*/g, ' e ') }
}
/** Filas sempre cheias, seja qual for o número de vídeos: primeiro as de dois, depois as de três */
function emFilas(l: Video[]): Video[][] {
  const pares = l.length % 3 === 0 ? 0 : l.length % 3 === 2 ? 1 : 2
  const filas: Video[][] = []
  for (let i = 0; i < l.length;) { const n = filas.length < pares ? 2 : 3; filas.push(l.slice(i, i + n)); i += n }
  return filas
}
/** Endereço do leitor: no Vimeo os vídeos não listados levam a chave que vem no link */
function leitor(url: string): string | null {
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`
  const vm = url.match(/vimeo\.com\/(?:video\/|manage\/videos\/)?(\d+)(?:\/([0-9a-f]+))?/i)
  if (!vm) return null
  const h = vm[2] ?? url.match(/[?&]h=([0-9a-f]+)/i)?.[1]
  return `https://player.vimeo.com/video/${vm[1]}?${h ? `h=${h}&` : ''}autoplay=1&title=0&byline=0&portrait=0&dnt=1`
}

/** Capas gravadas em 4:3 trazem barras pretas dos lados: se as margens forem pretas, a imagem é ampliada */
function temBarras(img: HTMLImageElement): boolean {
  try {
    const c = document.createElement('canvas'); c.width = 40; c.height = 20
    const x = c.getContext('2d', { willReadFrequently: true })!
    x.drawImage(img, 0, 0, 40, 20)
    const media = (de: number, l: number) => { const d = x.getImageData(de, 0, l, 20).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i] + d[i + 1] + d[i + 2]; return t / (d.length / 4) / 3 }
    return media(0, 3) < 10 && media(37, 3) < 10 && media(12, 16) > 24
  } catch { return false }
}

const Icone = ({ d, t = 17 }: { d: string; t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
)
const Play = ({ t }: { t: number }) => <svg width={t} height={t} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5.5v13l11-6.5z" /></svg>

function Janela({ nome, classe, onFechar, children }: { nome: string; classe: string; onFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const raiz = document.documentElement, antes = raiz.style.overflow
    if (!ref.current?.open) ref.current?.showModal()
    raiz.style.overflow = 'hidden'
    return () => { raiz.style.overflow = antes }
  }, [])
  return (
    <dialog ref={ref} className={`vi-janela ${classe}`} aria-label={nome} onClose={onFechar}
      onClick={e => { if (e.target === ref.current && classe === 'vi-ver') ref.current?.close() }}>
      <div>
        <header>
          <h2>{nome}</h2>
          <button type="button" className="cv-sq" aria-label="Fechar" onClick={() => ref.current?.close()}><Icone d="M6 6l12 12M18 6L6 18" t={16} /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

function CopiarLink({ url }: { url: string }) {
  const [feito, setFeito] = useState(false)
  return (
    <button type="button" className="cv-btn" onClick={async () => {
      try { await navigator.clipboard.writeText(url.replace(/[?&]share=copy/, '')) } catch { window.prompt('Copia o link:', url); return }
      setFeito(true); setTimeout(() => setFeito(false), 2000)
    }}>{feito ? 'Link copiado' : 'Copiar link'}</button>
  )
}

function VerVideo({ v, onFechar, onApagar }: { v: Video; onFechar: () => void; onApagar: () => Promise<boolean> }) {
  const [confirmar, setConfirmar] = useState(false)
  const [erro, setErro] = useState(false)
  const { tipo, nome } = lerTitulo(v), src = leitor(v.url)
  return (
    <Janela nome={tipo === 'Outros' ? nome : `${tipo} · ${nome}`} classe="vi-ver" onFechar={onFechar}>
      <div className="vi-ecra">
        {src ? <iframe src={src} title={nome} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
          : <p>Este link só abre no site de origem.</p>}
      </div>
      <footer>
        {confirmar ? <>
          <p>{erro ? 'Não foi possível apagar. Tenta outra vez.' : 'Apagar desta página? O vídeo continua no Vimeo.'}</p>
          <button type="button" className="cv-btn" onClick={() => setConfirmar(false)}>Voltar</button>
          <button type="button" className="cv-btn vi-mau" onClick={async () => setErro(!(await onApagar()))}>Apagar</button>
        </> : <>
          <p>Adicionado a {dataCurta(v.created_at)}</p>
          <button type="button" className="cv-btn vi-mau" onClick={() => setConfirmar(true)}>Apagar</button>
          <CopiarLink url={v.url} />
          <a className="cv-btn" href={v.url} target="_blank" rel="noopener noreferrer">{/youtu/i.test(v.url) ? 'Abrir no YouTube' : 'Abrir no Vimeo'} ↗</a>
        </>}
      </footer>
    </Janela>
  )
}

function Adicionar({ onFechar, onFeito }: { onFechar: () => void; onFeito: (v: Video) => void }) {
  const [url, setUrl] = useState('')
  const [titulo, setTitulo] = useState('')
  const [aGravar, setAGravar] = useState(false)
  const [erro, setErro] = useState('')
  async function adicionar(e: FormEvent) {
    e.preventDefault()
    if (!url.trim() || aGravar) return
    setAGravar(true); setErro('')
    try {
      const r = await fetch('/api/videos-vimeo', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url, titulo }),
      }).then(x => x.json())
      if (r.video) { onFeito(r.video); return }
      setErro(r.error || 'Não foi possível guardar. Tenta outra vez.')
    } catch { setErro('Não foi possível guardar. Tenta outra vez.') }
    setAGravar(false)
  }
  return (
    <Janela nome="Adicionar vídeo" classe="vi-novo" onFechar={onFechar}>
      <form onSubmit={adicionar}>
        <label>Link do Vimeo ou do YouTube<input autoFocus type="url" required value={url} onChange={e => setUrl(e.target.value)} placeholder="https://vimeo.com/…" /></label>
        <label>Título (opcional)<input value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Ex.: Trailer Ana | Simão" /><small>Se ficar vazio, usa o título do vídeo.</small></label>
        {erro && <p className="vi-erro" role="alert">{erro}</p>}
        <button type="submit" className="cv-btn ouro" disabled={aGravar || !url.trim()}>{aGravar ? 'A adicionar…' : 'Adicionar'}</button>
      </form>
    </Janela>
  )
}

export default function VideosPage() {
  const [videos, setVideos] = useState<Video[] | null>(null)
  const [erro, setErro] = useState(false)
  const [busca, setBusca] = useState('')
  const [tipo, setTipo] = useState('Todos')
  const [novo, setNovo] = useState(false)
  const [aVer, setAVer] = useState<Video | null>(null)
  const [barras, setBarras] = useState<Record<string, boolean>>({})

  useEffect(() => {
    fetch('/api/videos-vimeo').then(r => r.json())
      .then(d => { if (!d.videos) throw new Error(); setVideos(d.videos) })
      .catch(() => setErro(true))
  }, [])

  async function apagar(v: Video) {
    const ok = await fetch(`/api/videos-vimeo?id=${encodeURIComponent(v.id)}`, { method: 'DELETE' }).then(r => r.ok).catch(() => false)
    if (ok) { setVideos(l => (l ?? []).filter(x => x.id !== v.id)); setAVer(null) }
    return ok
  }

  const todos = videos ?? []
  const contas = new Map<string, number>()
  for (const v of todos) { const t = lerTitulo(v).tipo; contas.set(t, (contas.get(t) ?? 0) + 1) }
  const ativo = contas.has(tipo) ? tipo : 'Todos'
  const q = semAcentos(busca.trim())
  const visiveis = todos.filter(v => (ativo === 'Todos' || lerTitulo(v).tipo === ativo) && (!q || semAcentos(`${v.titulo ?? ''} ${lerTitulo(v).nome} ${v.url}`).includes(q)))
  const ultimo = todos[0]

  return (
    <main className="crm-v ft vi">
      <div className="vi-fundo" aria-hidden><span style={{ backgroundImage: `url(${FUNDO})` }} /></div>
      <RailCrm ativo="/videos" itens={RAIL} />
      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo" aria-hidden><Icone d={RAIL[1][2]} t={21} /></span>
            <div><h1>Vídeos</h1><p>Produção</p></div>
          </div>
          <span className="cv-sp" />
          <a className="cv-btn" href={PASTA_VIMEO} target="_blank" rel="noopener noreferrer">Pasta no Vimeo ↗</a>
          <button type="button" className="cv-btn ouro" onClick={() => setNovo(true)}>Adicionar vídeo</button>
        </header>

        <div className="ft-hero">
          <h2>Os nossos filmes</h2>
          <p>Teasers, trailers e filmes entregues, num só sítio.</p>
          {ultimo && <button type="button" className="vi-play" onClick={() => setAVer(ultimo)}><i><Play t={20} /></i><span><small>O mais recente</small>{lerTitulo(ultimo).nome}</span></button>}
        </div>

        {erro && <p className="cv-panel vi-vazio" role="alert">Não foi possível ler os vídeos. Recarrega a página.</p>}
        {!videos && !erro && <p className="cv-panel vi-vazio">A carregar os vídeos…</p>}
        {videos && !videos.length && <p className="cv-panel vi-vazio">Ainda não há vídeos. Carrega em «Adicionar vídeo» e cola o primeiro link.</p>}

        {todos.length > 0 && <>
          <div className="vi-barra">
            <h2 className="cv-h2">{todos.length} {todos.length === 1 ? 'vídeo' : 'vídeos'}</h2>
            {contas.size > 1 && <div className="cv-chips">
              {[['Todos', todos.length] as const, ...contas].map(([t, n]) => (
                <button key={t} type="button" className={`cv-chip${ativo === t ? ' on' : ''}`} aria-pressed={ativo === t} onClick={() => setTipo(t)}>{t} {n}</button>
              ))}
            </div>}
            {todos.length > 6 && <label className="cv-filtros vi-procura"><Icone d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4" /><input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Procurar casal" aria-label="Procurar casal" /></label>}
          </div>
          {!visiveis.length && <p className="cv-panel vi-vazio">Nenhum vídeo encontrado.</p>}
          <div className={`vi-grelha${visiveis.length % 2 ? ' impar' : ''}`}>
            {emFilas(visiveis).map((fila, i) => <div key={i} className={`vi-fila f${fila.length}`}>{fila.map(v => {
              const t = lerTitulo(v)
              return (
                <button key={v.id} type="button" onClick={() => setAVer(v)} aria-label={`Ver ${t.tipo === 'Outros' ? '' : t.tipo + ' '}${t.nome}`}>
                  {v.thumb && <img src={v.thumb} alt="" loading="lazy" crossOrigin="anonymous" className={barras[v.thumb] ? 'barras' : ''}
                    onLoad={e => { if (temBarras(e.currentTarget)) setBarras(b => ({ ...b, [v.thumb!]: true })) }} />}
                  <i><Play t={20} /></i>
                  <span className="vi-texto"><b>{t.nome}</b><small>{[t.tipo === 'Outros' ? '' : t.tipo, duracao(v.duracao_seg)].filter(Boolean).join(' · ')}</small></span>
                </button>
              )
            })}</div>)}
          </div>
        </>}
      </div>

      {novo && <Adicionar onFechar={() => setNovo(false)} onFeito={v => { setVideos(l => [v, ...(l ?? [])]); setNovo(false) }} />}
      {aVer && <VerVideo v={aVer} onFechar={() => setAVer(null)} onApagar={() => apagar(aVer)} />}
    </main>
  )
}
