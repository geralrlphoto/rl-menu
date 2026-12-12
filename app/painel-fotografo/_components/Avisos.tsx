'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePainel, dataPt, portalDe } from './DadosPainel'

/** Avisos da RL por ler (freelancer_notificacoes) */
export function Avisos() {
  const { dados, id, recarregar } = usePainel()
  const [aberto, setAberto] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!aberto) return
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
    document.addEventListener('mousedown', fora); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc) }
  }, [aberto])

  const n = dados?.avisos.porLer ?? 0, lista = dados?.avisos.ultimos ?? []
  const lidas = async () => {
    setOcupado(true)
    await fetch('/api/painel-fotografo/tarefa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ freelancer: id, lidas: lista.map(a => a.id) }) }).catch(() => {})
    await recarregar()
    setOcupado(false)
  }

  return (
    <div className="pf-avisos" ref={caixa}>
      <button type="button" className="pf-sino" aria-expanded={aberto} aria-label={`Avisos: ${n} por ler`} onClick={() => setAberto(a => !a)}>
        <svg viewBox="0 0 24 24" aria-hidden><path d="M6 10a6 6 0 1112 0c0 5 2 6 2 6H4s2-1 2-6zM10 20a2 2 0 004 0" /></svg>
        {n > 0 && <b>{n > 99 ? '99+' : n}</b>}
      </button>
      {aberto && (
        <div className="pf-avisos-lista">
          <div className="cv-ph"><h2>Avisos</h2>{n > 0 && <button type="button" disabled={ocupado} onClick={lidas}>{ocupado ? 'A marcar…' : 'Marcar como lidos'}</button>}</div>
          <div>
            {lista.length === 0 && <p className="pf-vazio">Sem avisos por ler.</p>}
            {lista.map(a => <article key={a.id}><b>{a.titulo}</b><small>{dataPt(a.criado)}</small>{a.texto && <p>{a.texto}</p>}</article>)}
          </div>
          <Link href={portalDe(id)}>{n > lista.length ? `Ver os ${n} no meu portal` : 'Abrir o meu portal'}</Link>
        </div>
      )}
    </div>
  )
}
