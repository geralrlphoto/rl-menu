'use client'

// Menu Finanças em vidro (mesmo sistema do CRM e das Tarefas): capa, procura e cartões com foto

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import RailCrm, { type ItemRail } from '../../crm/RailCrm'
import type { MenuItem } from './MenuGrid'
import '../../crm/crm-vidro.css'
import './financas-vidro.css'

const ESTA = '/secao/657aa823-19f0-4bc8-a1a1-a0a712f6d6e0'
const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  [ESTA, 'Menu Finanças', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/financas', 'Pagamentos Noivos', 'M17 7a5 5 0 00-9 3v4a5 5 0 009 3M5 11h8M5 14h8'],
  ['/financas-gerais', 'Finanças Gerais', 'M4 20h16M7 16V10M12 16V5M17 16v-4'],
  ['/registar-pagamento', 'Registar Pagamento', 'M3 6h18v12H3zM3 10h18M7 15h3'],
  ['/media/financas', 'Finanças RL PROD', 'M3 7h12v10H3zM15 11l6-3v8l-6-3'],
  ['/orcamento-deslocacao', 'Orçamento de Deslocação', 'M12 21s-6-5-6-11a6 6 0 0112 0c0 6-6 11-6 11zM12 12a2 2 0 100-4 2 2 0 000 4z'],
  ['/orcamento-servico', 'Orçamento Serviço', 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01'],
]

// Ignora acentos e maiúsculas: "orcamento" encontra "Orçamento"
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function FinancasVidro({ itens, fotos, children }: { itens: MenuItem[]; fotos: string[]; children?: React.ReactNode }) {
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

  const visiveis = itens.map((it, i) => ({ it, foto: fotos[i] })).filter(({ it }) => norm(`${it.label} ${it.desc}`).includes(norm(busca.trim())))

  return (
    <main className="crm-v ft fn">
      <div className="fn-fundo" aria-hidden />
      <RailCrm ativo={ESTA} itens={RAIL} />

      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>Finanças</h1>
              <p>Gestão · <b>Operação</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <div className="cv-user"><span>RM</span><div><b>Rui M.</b><small>RL Photo.Video</small></div></div>
        </header>

        <section className="ft-hero">
          <h2>O dinheiro do estúdio, num só sítio</h2>
          <p>Pagamentos dos noivos, receitas e despesas, e orçamentos.</p>
        </section>

        {children}

        <div className="fn-barra">
          <h2 className="cv-h2">Secções</h2>
          <label className="cv-panel fn-procura">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            <input ref={campo} value={busca} onChange={e => setBusca(e.target.value)} placeholder="Procurar secção" aria-label="Procurar secção" onKeyDown={e => { if (e.key === 'Escape') setBusca('') }} />
            <kbd>/</kbd>
          </label>
        </div>

        {visiveis.length === 0 && <p className="cv-panel cv-vazio">{busca ? `Nenhuma secção com "${busca}"` : 'Sem conteúdo ainda'}</p>}

        <div className="fn-grelha">
          {visiveis.map(({ it, foto }) => {
            const dentro = (
              <>
                <span className="fn-foto" style={{ backgroundImage: `url(${JSON.stringify(foto)})` }} aria-hidden />
                <span className="fn-texto"><b>{it.label}</b><small>{it.desc}</small></span>
                <i aria-hidden>→</i>
              </>
            )
            return it.internal
              ? <Link key={it.href + it.label} href={it.href} className="fn-cartao">{dentro}</Link>
              : <a key={it.href + it.label} href={it.href} target="_blank" rel="noopener noreferrer" className="fn-cartao">{dentro}</a>
          })}
        </div>
      </div>
    </main>
  )
}
