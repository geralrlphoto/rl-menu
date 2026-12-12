'use client'

// Dados reais do painel, lidos uma vez no layout e partilhados por todas as páginas.
// O membro chega sempre com ?freelancer=<o seu id> (middleware); o admin escolhe de
// quem quer ver o painel.

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import type { DadosPainel as Dados } from '@/lib/painelFotografo'
import { getFotografoId, rememberFotografoId } from '../_data/freelancer-profile'

type Painel = {
  id: string | null
  dados: Dados | null
  equipa: { id: string; nome: string }[]   // só o admin a recebe
  erro: string
  pronto: boolean
  recarregar: () => Promise<void>
  escolher: (id: string) => void
  com: (href: string) => string
}
const Contexto = createContext<Painel | null>(null)
const VALIDADE = 5 * 60_000   // ao voltar ao separador só relê passados 5 minutos (egress)

export function ProvedorPainel({ children }: { children: ReactNode }) {
  const naUrl = useSearchParams()?.get('freelancer') ?? null
  const pathname = usePathname(), router = useRouter()
  const [id, setId] = useState<string | null>(null)
  const [dados, setDados] = useState<Dados | null>(null)
  const [equipa, setEquipa] = useState<{ id: string; nome: string }[]>([])
  const [erro, setErro] = useState('')
  const [pronto, setPronto] = useState(false)
  const lido = useRef(0), pedido = useRef(0)

  const ler = useCallback(async (de: string | null) => {
    const n = ++pedido.current
    try {
      const r = await fetch(`/api/painel-fotografo/dados${de ? `?freelancer=${encodeURIComponent(de)}` : ''}`, { cache: 'no-store' })
      const d = await r.json()
      if (n !== pedido.current) return
      if (!r.ok) throw new Error(r.status === 401 ? 'A tua sessão terminou. Entra outra vez.' : d.error)
      setDados(d.dados ?? null); setEquipa(d.equipa ?? []); setErro(''); lido.current = Date.now()
    } catch (e) {
      if (n !== pedido.current) return
      setErro((e as Error).message || 'Não foi possível carregar os dados.')
    } finally { if (n === pedido.current) setPronto(true) }
  }, [])

  useEffect(() => {
    const novo = getFotografoId(naUrl)
    if (naUrl) rememberFotografoId(naUrl)
    setId(novo); setDados(d => d?.membro.id === novo ? d : null); setPronto(false)
    ler(novo)
  }, [naUrl, ler])

  useEffect(() => {
    const voltar = () => { if (!document.hidden && Date.now() - lido.current > VALIDADE) ler(id) }
    document.addEventListener('visibilitychange', voltar)
    return () => document.removeEventListener('visibilitychange', voltar)
  }, [id, ler])

  return (
    <Contexto.Provider value={{
      id, dados, equipa, erro, pronto,
      recarregar: () => ler(id),
      escolher: novo => { rememberFotografoId(novo); router.push(`${pathname}?freelancer=${novo}`) },
      com: href => naUrl ? `${href}?freelancer=${naUrl}` : href,
    }}>{children}</Contexto.Provider>
  )
}

export function usePainel(): Painel {
  const p = useContext(Contexto)
  if (!p) throw new Error('usePainel fora do ProvedorPainel')
  return p
}

/** Enquanto não há dados: a carregar, erro, ou a escolha do fotógrafo (admin) */
export function EstadoPainel() {
  const { dados, erro, pronto, equipa, escolher, recarregar } = usePainel()
  if (dados) return null
  if (!pronto) return <p className="pf-espera" role="status">A carregar…</p>
  if (erro) return <section className="cv-panel pf-aviso"><p>{erro}</p><button type="button" className="cv-btn" onClick={recarregar}>Tentar de novo</button></section>
  return (
    <section className="cv-panel pf-aviso">
      <h2>De quem queres ver o painel?</h2>
      <div className="cv-chips">{equipa.map(f => <button key={f.id} type="button" className="cv-chip" onClick={() => escolher(f.id)}>{f.nome}</button>)}</div>
    </section>
  )
}

/** Só para o admin: mudar de fotógrafo */
export function TrocarMembro() {
  const { equipa, id, dados, escolher } = usePainel()
  if (!equipa.length || !dados) return null
  return (
    <select className="pf-trocar" aria-label="Ver o painel de" value={id ?? ''} onChange={e => escolher(e.target.value)}>
      {!equipa.some(f => f.id === id) && <option value={id ?? ''}>{dados.membro.nome}</option>}
      {equipa.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
    </select>
  )
}

// ── Formatos ──
export const OURO = '#d8be93', VERDE = '#9db58b', CORAL = '#e3a090', AZUL = '#a9b8c4', LILAS = '#c3afd0'
export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
export const isoDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const hojeISO = () => isoDe(new Date())
export const dataPt = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
export const diasAte = (iso: string) => Math.round((new Date(iso.slice(0, 10) + 'T12:00:00Z').getTime() - new Date(hojeISO() + 'T12:00:00Z').getTime()) / 86400000)
export const euros = (n: number) => n.toLocaleString('pt-PT', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2, useGrouping: 'always' } as Intl.NumberFormatOptions) + ' €'
export function textoDias(d: number | null): string {
  if (d === null) return 'Sem prazo'
  if (d < 0) return `${-d} ${d === -1 ? 'dia' : 'dias'} de atraso`
  return d === 0 ? 'Hoje' : d === 1 ? 'Amanhã' : `Faltam ${d} dias`
}
export const corTom = (dias: number | null) => dias === null ? undefined : dias < 0 ? CORAL : dias <= 5 ? '#e6c98f' : undefined

/** Quadrado com o dia e o mês */
export function Dia({ iso }: { iso: string | null }) {
  return <span className="pf-data">{iso ? <><b>{+iso.slice(8, 10)}</b><small>{MESES[+iso.slice(5, 7) - 1].slice(0, 3)}</small></> : <b>–</b>}</span>
}

// ── O que falta fazer: entregas dos casamentos e tarefas enviadas pela RL ──
export type Fazer = { id: string; titulo: string; sub: string; prazo: string | null; dias: number | null; tarefa?: string; descricao?: string; noPortal: boolean }
export function oQueFalta(d: Dados): Fazer[] {
  const dos = d.casamentos.flatMap(c => c.acoes.map((a): Fazer => ({ id: `${c.referencia}-${a.tipo}`, titulo: a.texto, sub: c.noivos ?? c.referencia, prazo: a.prazo, dias: a.dias, noPortal: true })))
  const rl = d.tarefas.filter(t => t.estado === 'Pendente').map((t): Fazer => ({ id: t.id, titulo: t.titulo, sub: 'Tarefa da RL', descricao: t.descricao, prazo: t.prazo, dias: t.prazo ? diasAte(t.prazo) : null, tarefa: t.id, noPortal: false }))
  return [...dos, ...rl].sort((a, b) => (a.prazo ?? '9999').localeCompare(b.prazo ?? '9999'))
}
export const portalDe = (id: string | null) => `/freelancers/${id}?view=freelancer`
