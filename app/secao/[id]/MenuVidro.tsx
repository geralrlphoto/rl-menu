'use client'

// Menus Geral e Finanças em vidro (mesmo sistema do CRM e das Tarefas): capa, procura e cartões com foto.
// Com mais de uma área (Operação, Clientes…), cada uma tem o seu título e há filtros.

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import RailCrm, { type ItemRail } from '../../crm/RailCrm'
import type { MenuItem } from './MenuGrid'
import '../../crm/crm-vidro.css'
import './menu-vidro.css'

type Grupo = MenuItem['group']
const AREAS: Array<{ g: Grupo; nome: string }> = [
  { g: 'op', nome: 'Operação' },
  { g: 'cli', nome: 'Clientes' },
  { g: 'eq', nome: 'Equipa e metas' },
]

export type CartaoMenu = MenuItem & { foto: string }
export type CapaMenu = { nome: string; sub: [string, string]; titulo: string; texto: string; fundo: string; ativo: string; rail: ItemRail[] }

// Ignora acentos e maiúsculas: "orcamento" encontra "Orçamento"
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function MenuVidro({ itens, capa, children }: { itens: CartaoMenu[]; capa: CapaMenu; children?: React.ReactNode }) {
  const [area, setArea] = useState<Grupo | 'todas'>('todas')
  const [busca, setBusca] = useState('')
  const campo = useRef<HTMLInputElement>(null)

  // Tecla "/" salta para a procura
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key !== '/' || el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return
      e.preventDefault(); campo.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const areas = AREAS.filter(a => itens.some(i => i.group === a.g))
  const visiveis = itens.filter(i => norm(`${i.label} ${i.desc}`).includes(norm(busca.trim())))
  const filas = areas.filter(a => area === 'todas' || a.g === area)
    .map(a => ({ ...a, itens: visiveis.filter(i => i.group === a.g) })).filter(a => a.itens.length > 0)

  return (
    <main className="crm-v ft fn">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: `url(${JSON.stringify(capa.fundo)})` }} /></div>
      <RailCrm ativo={capa.ativo} itens={capa.rail} />

      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>{capa.nome}</h1>
              <p>{capa.sub[0]} · <b>{capa.sub[1]}</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <div className="cv-user"><span>RM</span><div><b>Rui M.</b><small>RL Photo.Video</small></div></div>
        </header>

        <section className="ft-hero">
          <h2>{capa.titulo}</h2>
          <p>{capa.texto}</p>
        </section>

        {children}

        <div className="fn-barra">
          {areas.length > 1 ? (
            <div className="cv-chips">
              {[{ g: 'todas' as const, nome: 'Todas' }, ...areas].map(a => (
                <button key={a.g} type="button" onClick={() => setArea(a.g)} aria-pressed={area === a.g} className={`cv-chip ft-chip${area === a.g ? ' on' : ''}`}>
                  {a.nome} <b>{a.g === 'todas' ? itens.length : itens.filter(i => i.group === a.g).length}</b>
                </button>
              ))}
            </div>
          ) : <h2 className="cv-h2">Secções</h2>}
          <label className="cv-panel fn-procura">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            <input ref={campo} value={busca} onChange={e => setBusca(e.target.value)} placeholder="Procurar secção" aria-label="Procurar secção" onKeyDown={e => { if (e.key === 'Escape') setBusca('') }} />
            <kbd>/</kbd>
          </label>
        </div>

        {filas.length === 0 && <p className="cv-panel cv-vazio">{busca ? `Nenhuma secção com "${busca}"` : 'Sem conteúdo ainda'}</p>}

        {filas.map(f => (
          <section key={f.g} className="fn-area">
            {areas.length > 1 && <h2 className="cv-h2">{f.nome}</h2>}
            <div className={`fn-grelha${areas.length > 1 ? ' varias' : ''}`} style={{ '--n': Math.max(f.itens.length, 3) } as React.CSSProperties}>
              {f.itens.map(it => {
                const dentro = (
                  <>
                    <span className="fn-foto" style={{ backgroundImage: `url(${JSON.stringify(it.foto)})` }} aria-hidden />
                    <span className="fn-texto"><b>{it.label}</b><small>{it.desc}</small></span>
                    <i aria-hidden>{it.internal ? '→' : '↗'}</i>
                  </>
                )
                return it.internal
                  ? <Link key={it.idx} href={it.href} className="fn-cartao">{dentro}</Link>
                  : <a key={it.idx} href={it.href} target="_blank" rel="noopener noreferrer" title="Abre no Notion" className="fn-cartao">{dentro}</a>
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
