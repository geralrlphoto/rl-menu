'use client'

// Página das galerias de fotografia (botão Wfolio dos acessos rápidos do /photo).
// Cola-se o link da galeria, escolhe-se a categoria e aparece um cartão com a capa.
// Separadores: Casamentos, Pré-Wedding e Trash the Dress.

import { useEffect, useState } from 'react'
import { LogoWfolio } from '@/app/components/LogoWfolio'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import { RAIL_FOTOGRAFIA } from '../edicao-fotografia/rail'
import '../crm/crm-vidro.css'
import './galerias.css'

// Atalhos do Departamento de Fotografia, com as Galerias a seguir aos Álbuns
const RAIL: ItemRail[] = [
  ...RAIL_FOTOGRAFIA.slice(0, 3),
  ['/galerias', 'Galerias', 'M4 8h12v12H4zM8 8V4h12v12h-4M4 17l4-4 3 3 2-2 3 3'],
  ...RAIL_FOTOGRAFIA.slice(3),
]

type Categoria = 'casamentos' | 'prewedding' | 'trash'
type Galeria = { id: string; url: string; titulo: string | null; categoria: Categoria; capa: string | null; created_at: string }

const CATEGORIAS: Array<{ id: Categoria; nome: string }> = [
  { id: 'casamentos', nome: 'Casamentos' },
  { id: 'prewedding', nome: 'Pré-Wedding' },
  { id: 'trash', nome: 'Trash the Dress' },
]
const nomeCat = (c: Categoria) => CATEGORIAS.find(x => x.id === c)?.nome ?? c

function dataCurta(iso: string) {
  return new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function GaleriasPage() {
  const [galerias, setGalerias] = useState<Galeria[] | null>(null)
  const [separador, setSeparador] = useState<Categoria | 'todas'>('todas')
  const [url, setUrl] = useState('')
  const [titulo, setTitulo] = useState('')
  const [capa, setCapa] = useState('')
  const [categoria, setCategoria] = useState<Categoria>('casamentos')
  // Janela central de adicionar galeria
  const [modal, setModal] = useState(false)
  const [aGravar, setAGravar] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    fetch('/api/galerias-links').then(r => r.json())
      .then(d => setGalerias(d.galerias ?? []))
      .catch(() => setGalerias([]))
  }, [])

  useEffect(() => {
    if (!modal) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setModal(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modal])

  async function adicionar(e: React.FormEvent) {
    e.preventDefault()
    if (!url.trim() || aGravar) return
    setAGravar(true); setErro('')
    try {
      const r = await fetch('/api/galerias-links', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, titulo, categoria, capa }),
      }).then(x => x.json())
      if (r.error) { setErro(r.error); return }
      setGalerias(g => [r.galeria, ...(g ?? [])])
      setSeparador(categoria)
      setUrl(''); setTitulo(''); setCapa(''); setModal(false)
    } catch {
      setErro('Não consegui gravar. Tenta outra vez.')
    } finally { setAGravar(false) }
  }

  async function apagar(g: Galeria) {
    if (!confirm(`Apagar "${g.titulo || g.url}" desta página?\n\nA galeria continua no Wfolio.`)) return
    setGalerias(lista => (lista ?? []).filter(x => x.id !== g.id))
    await fetch(`/api/galerias-links?id=${encodeURIComponent(g.id)}`, { method: 'DELETE' }).catch(() => {})
  }

  const lista = galerias ?? []
  const contar = (c: Categoria | 'todas') => c === 'todas' ? lista.length : lista.filter(g => g.categoria === c).length
  const visiveis = separador === 'todas' ? lista : lista.filter(g => g.categoria === separador)

  // Capa: a da galeria mais recente (vem do Wfolio, não do Supabase); sem galerias, a foto da temporada
  const capaHero = lista.find(g => g.capa)?.capa ?? '/eventos-hero-2027.webp'

  return (
    <main className="crm-v ft gl">
      <div className="gl-fundo" aria-hidden style={{ backgroundImage: `url(${JSON.stringify(capaHero)})` }} />
      <RailCrm ativo="/galerias" itens={RAIL} />

      <div className="cv-wrap">
        {/* ── TOPO ── */}
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>Galerias</h1>
              <p>Fotografia · <b>Biblioteca</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <div className="cv-user"><span>RM</span><div><b>Rui M.</b><small>RL Photo.Video</small></div></div>
        </header>

        {/* ── Abertura: a capa da galeria mais recente fica à vista ── */}
        <section className="ft-hero">
          <h2>As galerias que entregámos, num só sítio</h2>
          <p>Cola o link e fica aqui um cartão com a capa, pronto a abrir.</p>
          <div className="gl-acoes">
            <button type="button" className="cv-btn ouro" onClick={() => { setErro(''); setModal(true) }}>+ Adicionar galeria</button>
            <a href="https://wfolio.com" target="_blank" rel="noopener noreferrer" className="cv-btn"><LogoWfolio className="w-5 h-5" />Wfolio</a>
          </div>
        </section>

        {/* ── Separadores ── */}
        <div className="cv-filtros">
          <h2 className="cv-h2">{separador === 'todas' ? 'Todas as galerias' : nomeCat(separador)}</h2>
          <div className="cv-chips">
            {([{ id: 'todas' as const, nome: 'Todas' }, ...CATEGORIAS]).map(c => (
              <button key={c.id} type="button" onClick={() => setSeparador(c.id)} className={`cv-chip ft-chip${separador === c.id ? ' on' : ''}`}>
                {c.nome} <b>{galerias === null ? '–' : contar(c.id)}</b>
              </button>
            ))}
          </div>
        </div>

        {galerias !== null && visiveis.length === 0 && (
          <p className="cv-panel cv-vazio">
            {lista.length === 0 ? 'Ainda não há galerias. Cola o primeiro link em Adicionar galeria.' : 'Nenhuma galeria nesta categoria.'}
          </p>
        )}

        {/* ── Cartões ── */}
        <div className="gl-grelha">
          {galerias === null && [0, 1, 2, 3].map(i => <div key={i} className="cv-panel gl-cartao gl-espera" />)}
          {visiveis.map(g => (
            <article key={g.id} className="cv-panel gl-cartao">
              <a href={g.url} target="_blank" rel="noopener noreferrer">
                {g.capa ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.capa} alt="" loading="lazy" />
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" /><circle cx="12" cy="13" r="4" /></svg>
                )}
                <span className="gl-leg">
                  <span>
                    <b>{g.titulo || 'Galeria'}</b>
                    <small>{nomeCat(g.categoria)} · {dataCurta(g.created_at)}</small>
                  </span>
                  <i className="cv-sq" aria-hidden>→</i>
                </span>
              </a>
              <button type="button" onClick={() => apagar(g)} title="Apagar desta página" aria-label={`Apagar ${g.titulo || 'galeria'} desta página`}>✕</button>
            </article>
          ))}
        </div>
      </div>

      {/* ── Janela central: adicionar galeria ── */}
      {modal && (
        <div role="dialog" aria-modal="true" aria-label="Adicionar galeria" className="gl-janela" onClick={() => setModal(false)}>
          <form onSubmit={adicionar} onClick={e => e.stopPropagation()} className="cv-panel">
            <div className="cv-ph">
              <h2>Adicionar galeria</h2>
              <button type="button" className="cv-sq" onClick={() => setModal(false)} aria-label="Fechar">✕</button>
            </div>
            <p className="gl-rot">Categoria</p>
            <div className="cv-chips">
              {CATEGORIAS.map(c => (
                <button type="button" key={c.id} onClick={() => setCategoria(c.id)} className={`cv-chip${categoria === c.id ? ' on' : ''}`}>{c.nome}</button>
              ))}
            </div>
            <label><span className="gl-rot">Link da galeria</span>
              <input autoFocus value={url} onChange={e => setUrl(e.target.value)} type="url" required placeholder="https://…" />
            </label>
            <label><span className="gl-rot">Nome (opcional)</span>
              <input value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Ex.: Ana e Pedro" />
            </label>
            <label><span className="gl-rot">Imagem de capa (opcional)</span>
              <input value={capa} onChange={e => setCapa(e.target.value)} type="url" placeholder="Se ficar vazio, usa a imagem da galeria" />
            </label>
            {erro && <p className="ft-erro">{erro}</p>}
            <div className="gl-fim">
              <button type="button" className="cv-btn" onClick={() => setModal(false)}>Cancelar</button>
              <button type="submit" className="cv-btn ouro" disabled={aGravar || !url.trim()}>{aGravar ? 'A adicionar…' : 'Adicionar'}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  )
}
