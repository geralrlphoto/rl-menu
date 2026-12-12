'use client'

import { useState } from 'react'

export type Resultado = { key: string; nome: string; tipo: string; cor: string; data: string; procura: string }

const limpo = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Procura por nome, referência ou local. Primeiro o que está para vir, depois o passado mais recente. */
export default function Pesquisa({ itens, hoje, onEscolher }: {
  itens: Resultado[]; hoje: string; onEscolher: (r: Resultado) => void
}) {
  const [q, setQ] = useState('')
  const [ativo, setAtivo] = useState(0)
  const palavras = limpo(q).split(/\s+/).filter(Boolean)
  const achados = q.trim().length < 2 ? [] : itens
    .filter(i => { const t = limpo(i.procura); return palavras.every(p => t.includes(p)) })
    .sort((a, b) => {
      const fa = a.data >= hoje, fb = b.data >= hoje
      if (fa !== fb) return fa ? -1 : 1
      return fa ? a.data.localeCompare(b.data) : b.data.localeCompare(a.data)
    })
    .slice(0, 8)
  const escolher = (r: Resultado) => { setQ(''); setAtivo(0); onEscolher(r) }

  return (
    <div className="cv-search cal-search" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setQ('') }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-4.3-4.3" /></svg>
      <input type="text" value={q} placeholder="Procurar noivos, local ou tarefa…" aria-label="Procurar no calendário"
        onChange={e => { setQ(e.target.value); setAtivo(0) }}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setAtivo(a => Math.min(a + 1, achados.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo(a => Math.max(a - 1, 0)) }
          else if (e.key === 'Enter' && achados[ativo]) { const r = achados[ativo]; e.currentTarget.blur(); escolher(r) }
          else if (e.key === 'Escape') setQ('')
        }} />
      {q && <button onMouseDown={e => e.preventDefault()} onClick={() => setQ('')} aria-label="Limpar pesquisa">×</button>}
      {q.trim().length >= 2 && (
        // mousedown não tira o foco da caixa: senão a lista fechava antes do clique (Safari)
        <div className="cal-achados" onMouseDown={e => e.preventDefault()}>
          {achados.length === 0 && <p>Nada encontrado.</p>}
          {achados.map((r, i) => (
            <button key={r.key} className={i === ativo ? 'on' : ''} style={{ ['--c' as string]: r.cor }}
              onMouseEnter={() => setAtivo(i)} onClick={() => escolher(r)}>
              <i /><span><b>{r.nome}</b><small>{r.tipo}</small></span>
              <em>{new Date(r.data + 'T00:00:00').toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' })}</em>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
