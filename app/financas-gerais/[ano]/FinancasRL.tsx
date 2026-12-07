'use client'

// Novo layout das Finanças (estilo das páginas do admin: /crm, /photo).
// Capa com foto a preto e branco, separadores fixos no topo e o painel Resumo.
// Cores dos gráficos validadas (skill dataviz, fundo #111): receitas #B8963E, despesas #C95B6E.

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, AreaChart, Area, CartesianGrid } from 'recharts'

export const COR_REC = '#B8963E'
export const COR_DESP = '#C95B6E'
const OURO = '#C9A84C'
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

export type MesResumo = { mes: string; receitas: number; despesas: number }

export const eur = (n: number, dec = 0) =>
  `${n.toLocaleString('pt-PT', { minimumFractionDigits: dec, maximumFractionDigits: dec })} €`

/** Número que sobe até ao valor (anima quando o valor muda). */
export function useContador(valor: number, ms = 900) {
  const [v, setV] = useState(0)
  const de = useRef(0)
  useEffect(() => {
    // Separador escondido: o requestAnimationFrame não corre, mostra logo o valor
    if (typeof document !== 'undefined' && document.hidden) { setV(valor); de.current = valor; return }
    const inicio = performance.now(); const a = de.current
    let raf = 0
    const passo = (t: number) => {
      const p = Math.min(1, (t - inicio) / ms)
      const e = 1 - Math.pow(1 - p, 3)
      const atual = a + (valor - a) * e
      setV(atual)
      if (p < 1) raf = requestAnimationFrame(passo)
      else de.current = valor
    }
    raf = requestAnimationFrame(passo)
    return () => { cancelAnimationFrame(raf); de.current = valor }
  }, [valor, ms])
  return v
}

function Contador({ valor, sinal }: { valor: number; sinal?: boolean }) {
  const v = useContador(valor)
  return <>{sinal && v > 0.5 ? '+' : ''}{eur(Math.round(v))}</>
}

const tooltipEstilo = {
  contentStyle: { background: '#111', border: '1px solid rgba(201,168,76,0.3)', borderRadius: 14, fontSize: 12, fontFamily: '"Roboto Condensed", sans-serif' },
  labelStyle: { color: 'rgba(255,255,255,0.55)', marginBottom: 4 },
  itemStyle: { color: '#fff' },
}

/* ─────────────────────────── CAPA ─────────────────────────── */

export function CapaFinancas({ ano, anos, totalReceitas, totalDespesas, resumo12, projSaldo, podeProjetar, carregado, onAdd }: {
  ano: number
  anos: number[]
  totalReceitas: number
  totalDespesas: number
  resumo12: MesResumo[]
  projSaldo: number
  podeProjetar: boolean
  carregado: boolean
  onAdd: (tipo: 'receita' | 'despesa') => void
}) {
  const saldo = totalReceitas - totalDespesas
  const margem = totalReceitas > 0 ? Math.round((saldo / totalReceitas) * 100) : 0
  let acc = 0
  const serie = resumo12.map(m => { acc += m.receitas - m.despesas; return { mes: m.mes.slice(0, 3), saldo: Math.round(acc) } })
  const ultimoComDados = resumo12.reduce((u, m, i) => (m.receitas || m.despesas ? i : u), -1)
  const serieVisivel = serie.slice(0, Math.max(ultimoComDados + 1, 1))

  return (
    <section className="relative min-h-[620px] lg:min-h-[80vh] flex flex-col overflow-hidden">
      <div className="absolute inset-y-0 right-0 w-full lg:w-[64%]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/boas-vindas-camera.webp" alt="" className="absolute inset-0 w-full h-full object-cover object-[center_45%] grayscale opacity-35 lg:opacity-50 fin-zoom" />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, #070707 0%, rgba(7,7,7,0.75) 30%, rgba(7,7,7,0.15) 70%, rgba(7,7,7,0.5) 100%)' }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(0deg, #070707 0%, transparent 35%, transparent 75%, rgba(7,7,7,0.6) 100%)' }} />
      </div>
      <div className="absolute top-0 bottom-0 left-6 sm:left-10 lg:left-14 w-px bg-[#C9A84C]/45" />
      <p className="hidden md:block absolute right-6 top-1/2 -translate-y-1/2 text-[11px] tracking-[0.4em] uppercase text-white/30 [writing-mode:vertical-rl]">
        Receitas · Despesas · Saldo · {ano}
      </p>
      <span className="hidden lg:block absolute left-[34%] top-[24%] w-2.5 h-2.5 rounded-full bg-[#C9A84C] fin-pulse" />
      <span className="hidden lg:block absolute left-[33.2%] top-[29%] w-11 h-11 rounded-full border border-[#C9A84C]/45" />

      <div className="relative flex-1 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_360px] gap-10 items-end pl-11 sm:pl-16 lg:pl-24 pr-5 sm:pr-16 pt-14 lg:pt-8 pb-12 lg:pb-16">
        <div className="min-w-0 flex flex-col h-full">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <Link href="/photo" className="text-[14px] text-white/45 hover:text-[#C9A84C] transition-colors">‹ Menu principal</Link>
            {/* Trocar de ano */}
            <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/40 backdrop-blur-md p-1">
              {anos.map(a => (
                <Link key={a} href={`/financas-gerais/${a}`}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold tracking-[0.12em] transition-all ${a === ano ? 'bg-[#C9A84C] text-black' : 'text-white/55 hover:text-white'}`}>
                  {a}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-auto pt-16 fin-sobe">
            <p className="text-[13px] sm:text-[18px] font-bold tracking-[0.55em] uppercase text-[#C9A84C]">RL Photo.Video</p>
            <h1 className="font-bold uppercase text-white leading-[0.88] text-[64px] sm:text-[110px] lg:text-[120px] xl:text-[150px] mt-2">
              Finanças
              <span className="block text-transparent [-webkit-text-stroke:1.5px_#C9A84C] sm:[-webkit-text-stroke:2px_#C9A84C]">{ano}</span>
            </h1>
            <div className="flex items-center gap-4 mt-5">
              <span className="hidden sm:block w-12 h-px bg-[#C9A84C]" />
              <p className="text-[13px] sm:text-[17px] tracking-[0.22em] uppercase text-white/70">
                Entra · Sai · <span className="text-[#C9A84C]">Fica</span>
              </p>
            </div>
            <p className="font-light text-white/55 text-[15px] sm:text-[17px] leading-relaxed mt-5 max-w-xl">
              {!carregado ? 'A carregar os números…' : totalReceitas === 0 && totalDespesas === 0
                ? 'Ainda não há movimentos neste ano.'
                : <>Entraram <b className="font-semibold text-white">{eur(totalReceitas)}</b>, saíram <b className="font-semibold text-white">{eur(totalDespesas)}</b>.
                  {' '}Ficam <b className={`font-semibold ${saldo >= 0 ? 'text-[#C9A84C]' : 'text-[#e88a98]'}`}>{eur(saldo)}</b>{totalReceitas > 0 && <> · margem de {margem}%</>}.</>}
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-8">
              <button onClick={() => onAdd('receita')}
                className="inline-flex items-center gap-2.5 border border-[#C9A84C]/70 bg-[#C9A84C]/15 hover:bg-[#C9A84C]/30 px-7 py-3.5 text-[15px] font-semibold tracking-[0.18em] uppercase text-white transition-all shadow-[0_0_34px_-12px_rgba(201,168,76,0.7)]">
                Receita
                <svg viewBox="0 0 24 24" fill="none" stroke="#C9A84C" strokeWidth="2.4" strokeLinecap="round" className="w-4 h-4" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
              </button>
              <button onClick={() => onAdd('despesa')}
                className="inline-flex items-center gap-2 border border-white/15 hover:border-white/35 bg-black/30 px-6 py-3.5 text-[15px] font-semibold tracking-[0.18em] uppercase text-white/85 transition-all">
                / Despesa
              </button>
            </div>
          </div>
        </div>

        {/* Saldo do ano */}
        <aside className="rounded-[22px] border border-[#C9A84C]/30 bg-[#111111]/80 backdrop-blur-xl p-5 shadow-[0_0_48px_-22px_rgba(201,168,76,0.5)] fin-sobe [animation-delay:120ms]">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-white/85">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C9A84C] shadow-[0_0_8px_#C9A84C]" />
            Saldo do ano
          </p>
          <p className={`font-semibold text-[40px] leading-none mt-3 tabular-nums ${saldo >= 0 ? 'text-white' : 'text-[#e88a98]'}`}>
            <Contador valor={saldo} sinal />
          </p>
          <p className="text-[11px] text-white/40 mt-1.5">saldo acumulado mês a mês</p>
          <div className="h-[70px] -mx-1 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={serieVisivel} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
                <defs>
                  <linearGradient id="finSaldo" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={OURO} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={OURO} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Tooltip {...tooltipEstilo} formatter={(v: number) => [eur(v), 'Saldo acumulado']} cursor={{ stroke: 'rgba(201,168,76,0.4)' }} />
                <ReferenceLine y={0} stroke="rgba(255,255,255,0.15)" />
                <Area type="monotone" dataKey="saldo" stroke={OURO} strokeWidth={2} fill="url(#finSaldo)" dot={false} activeDot={{ r: 4, fill: OURO, stroke: '#111', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 mt-3 border-t border-white/[0.07]">
            {[
              { l: 'Receitas', v: eur(totalReceitas), cor: COR_REC },
              { l: 'Despesas', v: eur(totalDespesas), cor: COR_DESP },
              { l: 'Margem', v: totalReceitas > 0 ? `${margem}%` : '—' },
              { l: podeProjetar ? 'Fecho previsto' : ano < new Date().getFullYear() ? 'Resultado final' : 'Saldo até hoje', v: eur(podeProjetar ? projSaldo : saldo), ouro: true },
            ].map((x, i) => (
              <div key={x.l} className={`py-3 min-w-0 ${i % 2 === 0 ? 'pr-3 border-r border-white/[0.07]' : 'pl-3'} ${i < 2 ? 'border-b border-white/[0.07]' : ''}`}>
                <p className="flex items-center gap-1.5 text-[11px] text-white/50 truncate">
                  {x.cor && <span className="w-2 h-2 rounded-[2px]" style={{ background: x.cor }} />}{x.l}
                </p>
                <p className={`font-semibold text-[19px] leading-none mt-1.5 truncate tabular-nums ${x.ouro ? 'text-[#C9A84C]' : 'text-white'}`}>{x.v}</p>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </section>
  )
}

/* ─────────────────────────── SEPARADORES ─────────────────────────── */

export type TabId = 'resumo' | 'receitas' | 'despesas' | 'comparação' | 'estratégia' | 'crescimento'

const ICON_TAB: Record<TabId, string> = {
  resumo: 'M4 13h4v7H4zM10 8h4v12h-4zM16 4h4v16h-4z',
  receitas: 'M12 19V5M6 11l6-6 6 6',
  despesas: 'M12 5v14M6 13l6 6 6-6',
  'comparação': 'M7 4v16M17 4v16M3 8h8M13 16h8',
  'estratégia': 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7a5 5 0 100 10 5 5 0 000-10zM12 11a1 1 0 100 2 1 1 0 000-2z',
  crescimento: 'M3 17l6-6 4 4 8-8M15 7h6v6',
}

export function TabsFinancas({ tabs, ativo, onChange }: {
  tabs: { id: TabId; label: string; n?: number }[]
  ativo: TabId
  onChange: (t: TabId) => void
}) {
  return (
    <nav className="sticky top-0 z-30 bg-[#070707]/85 backdrop-blur-xl border-y border-white/[0.06]">
      <div className="max-w-[1200px] mx-auto pl-[64px] pr-3 sm:pr-6 lg:px-6 flex gap-2 overflow-x-auto py-3 [scrollbar-width:none]">
        {tabs.map((t, i) => {
          const on = t.id === ativo
          return (
            <button key={t.id} onClick={() => { onChange(t.id); window.scrollTo({ top: Math.min(window.scrollY, document.getElementById('fin-conteudo')?.offsetTop ?? 0) - 70, behavior: 'smooth' }) }}
              className={`group shrink-0 inline-flex items-center gap-2.5 rounded-full border pl-2 pr-4 py-1.5 transition-all duration-300 ${on
                ? 'border-[#C9A84C]/70 bg-[#C9A84C]/15 shadow-[0_0_26px_-12px_rgba(201,168,76,0.8)]'
                : 'border-white/[0.08] bg-white/[0.02] hover:border-[#C9A84C]/40'}`}>
              <span className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${on ? 'bg-[#C9A84C] text-black' : 'bg-[#C9A84C]/10 text-[#C9A84C]'}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5"><path d={ICON_TAB[t.id]} /></svg>
              </span>
              <span className="text-[11px] tracking-[0.15em] text-[#C9A84C]/60">{String(i + 1).padStart(2, '0')}</span>
              <span className={`text-[14px] font-semibold uppercase tracking-[0.1em] ${on ? 'text-white' : 'text-white/60 group-hover:text-white'}`}>{t.label}</span>
              {t.n !== undefined && <span className="text-[11px] text-white/35 tabular-nums">{t.n}</span>}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

/* ─────────────────────────── BLOCOS ─────────────────────────── */

export function TituloSecao({ etiqueta, titulo, sub, direita }: { etiqueta: string; titulo: string; sub?: string; direita?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 flex-wrap mb-4">
      <div>
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#C9A84C]">{etiqueta}</p>
        <h2 className="font-semibold text-white text-[26px] sm:text-[28px] leading-tight mt-1">{titulo}</h2>
        {sub && <p className="text-[13px] text-white/40 mt-1">{sub}</p>}
      </div>
      {direita}
    </div>
  )
}

const cartao = 'rounded-[22px] border border-[#C9A84C]/[0.14] bg-[#111111]/90'

/* ─────────────────────────── PAINEL RESUMO ─────────────────────────── */

export function PainelResumo({ ano, resumo12, receitas, despesas, metaMensal, metaAnual, mesAtualIdx, anoAtual, proj, onMes, onAdd }: {
  ano: number
  resumo12: MesResumo[]
  receitas: { tipo: string; valor: number; mes: string; data?: string; info?: string; _eventoId?: string }[]
  despesas: { item: string; valor: number; mes: string; data?: string; notas?: string; _eventoId?: string }[]
  metaMensal: number
  metaAnual: number
  mesAtualIdx: number
  anoAtual: number
  proj: { receitas: number; despesas: number; saldo: number; avgRec: number; avgDesp: number; mesesFuturos: number; mesesDecorridos: number } | null
  onMes: (mes: string) => void
  onAdd: (tipo: 'receita' | 'despesa', mes?: string) => void
}) {
  const [verTabela, setVerTabela] = useState(false)
  // Mês aberto no painel (só esse mês, por cima do Resumo)
  const [mesAberto, setMesAberto] = useState<string | null>(null)
  useEffect(() => {
    if (!mesAberto) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMesAberto(null) }
    window.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [mesAberto])
  const totalRec = resumo12.reduce((s, m) => s + m.receitas, 0)
  const totalDesp = resumo12.reduce((s, m) => s + m.despesas, 0)
  const saldo = totalRec - totalDesp
  const maxMes = Math.max(1, ...resumo12.map(m => Math.max(m.receitas, m.despesas)))
  const comDados = resumo12.filter(m => m.receitas || m.despesas)
  const melhor = comDados.length ? comDados.reduce((a, b) => (b.receitas - b.despesas > a.receitas - a.despesas ? b : a)) : null
  const pior = comDados.length ? comDados.reduce((a, b) => (b.receitas - b.despesas < a.receitas - a.despesas ? b : a)) : null
  const nEventos = new Set(receitas.filter(r => r._eventoId).map(r => r._eventoId)).size
  const estado = (i: number) => (ano < anoAtual ? 'passado' : ano > anoAtual ? 'futuro' : i < mesAtualIdx ? 'passado' : i === mesAtualIdx ? 'agora' : 'futuro')

  // De onde vem / para onde vai
  const porTipo = Object.entries(receitas.reduce<Record<string, number>>((m, r) => { m[r.tipo] = (m[r.tipo] ?? 0) + r.valor; return m }, {}))
    .map(([nome, valor]) => ({ nome, valor })).filter(d => d.valor > 0).sort((a, b) => b.valor - a.valor)
  const normaItem = (s: string) => (s || 'Outros').replace(/\s*[-–·(].*$/, '').trim().toUpperCase() || 'OUTROS'
  const porItemTodos = Object.entries(despesas.reduce<Record<string, number>>((m, d) => { const k = normaItem(d.item); m[k] = (m[k] ?? 0) + d.valor; return m }, {}))
    .map(([nome, valor]) => ({ nome, valor })).filter(d => d.valor > 0).sort((a, b) => b.valor - a.valor)
  const porItem = porItemTodos.length > 7
    ? [...porItemTodos.slice(0, 6), { nome: `Outros (${porItemTodos.length - 6})`, valor: porItemTodos.slice(6).reduce((s, d) => s + d.valor, 0) }]
    : porItemTodos

  // Meta líquida do ano (vem dos Objetivos da Estratégia)
  const pctMeta = metaAnual > 0 ? Math.max(0, Math.min(100, (saldo / metaAnual) * 100)) : 0
  const pctProj = metaAnual > 0 && proj ? Math.max(0, Math.min(100, (proj.saldo / metaAnual) * 100)) : 0

  const dadosGrafico = resumo12.map(m => ({ mes: m.mes.slice(0, 3), Receitas: Math.round(m.receitas), Despesas: Math.round(m.despesas) }))

  return (
    <div className="space-y-12">

      {/* ── Leitura rápida ── */}
      <section className="fin-sobe">
        <TituloSecao etiqueta="Leitura rápida" titulo="O ano em quatro números" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { l: 'Melhor mês', v: melhor ? melhor.mes : '—', s: melhor ? `${eur(melhor.receitas - melhor.despesas)} de saldo` : 'Sem dados' },
            { l: 'Mês mais fraco', v: pior ? pior.mes : '—', s: pior ? `${eur(pior.receitas - pior.despesas)} de saldo` : 'Sem dados' },
            { l: 'Média por mês', v: comDados.length ? eur(totalRec / comDados.length) : '—', s: `de receita em ${comDados.length} ${comDados.length === 1 ? 'mês' : 'meses'}` },
            { l: nEventos > 0 ? 'Eventos com receita' : 'Movimentos', v: nEventos > 0 ? String(nEventos) : String(receitas.length + despesas.length), s: nEventos > 0 ? `${eur(totalRec / nEventos)} em média` : 'receitas e despesas' },
          ].map((x, i) => (
            <div key={x.l} className={`${cartao} px-5 py-4 border-l-2 border-l-[#C9A84C]/40 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C9A84C]/45`} style={{ animationDelay: `${i * 60}ms` }}>
              <p className="text-[11px] tracking-[0.15em] uppercase text-white/45">{x.l}</p>
              <p className="font-semibold text-[24px] text-white leading-tight mt-1.5 truncate">{x.v}</p>
              <p className="text-[12px] text-white/35 mt-0.5 truncate">{x.s}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 12 meses ── */}
      <section className="fin-sobe">
        <TituloSecao etiqueta="Mês a mês" titulo="Os 12 meses de relance" sub="Toca num mês para ver o que entrou e saiu nesse mês."
          direita={<div className="flex items-center gap-4 text-[12px] text-white/50">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: COR_REC }} />Receitas</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: COR_DESP }} />Despesas</span>
          </div>} />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {resumo12.map((m, i) => {
            const s = m.receitas - m.despesas
            const e = estado(i)
            const vazio = !m.receitas && !m.despesas
            const bateuMeta = metaMensal > 0 && m.receitas >= metaMensal
            return (
              <button key={m.mes} onClick={() => (vazio ? onAdd('receita', m.mes) : setMesAberto(m.mes))}
                className={`group relative text-left rounded-[18px] border p-4 transition-all duration-300 hover:-translate-y-1 overflow-hidden ${
                  e === 'agora' ? 'border-[#C9A84C]/70 bg-[#C9A84C]/[0.08] shadow-[0_0_34px_-16px_rgba(201,168,76,0.9)]'
                  : vazio ? 'border-dashed border-white/[0.08] bg-transparent hover:border-[#C9A84C]/35'
                  : 'border-white/[0.07] bg-[#111111]/90 hover:border-[#C9A84C]/45'}`}>
                <span className="fin-brilho" />
                <div className="flex items-center justify-between">
                  <span className={`text-[12px] font-semibold tracking-[0.2em] uppercase ${e === 'futuro' && vazio ? 'text-white/30' : 'text-white/75'}`}>{m.mes.slice(0, 3)}</span>
                  {e === 'agora' && <span className="text-[9px] font-bold tracking-[0.15em] uppercase bg-[#C9A84C] text-black rounded-full px-2 py-0.5">Agora</span>}
                  {bateuMeta && e !== 'agora' && <span className="text-[10px] text-[#C9A84C]" title="Bateu a meta mensal">✓ meta</span>}
                </div>
                {vazio ? (
                  <p className="mt-6 mb-1 text-[13px] text-white/25 group-hover:text-[#C9A84C] transition-colors">{e === 'futuro' ? 'Por vir' : 'Sem movimentos'} <span className="opacity-0 group-hover:opacity-100">· +</span></p>
                ) : (
                  <>
                    <p className={`font-semibold text-[20px] leading-none mt-3 tabular-nums ${s >= 0 ? 'text-white' : 'text-[#e88a98]'}`}>{s > 0 ? '+' : ''}{eur(s)}</p>
                    <div className="mt-3 space-y-1.5">
                      {[{ v: m.receitas, c: COR_REC, l: 'Receitas' }, { v: m.despesas, c: COR_DESP, l: 'Despesas' }].map(b => (
                        <div key={b.l} className="h-[5px] rounded-full bg-white/[0.05] overflow-hidden" title={`${b.l}: ${eur(b.v, 2)}`}>
                          <div className="h-full rounded-full fin-barra" style={{ width: `${(b.v / maxMes) * 100}%`, background: b.c }} />
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-white/35 mt-2 tabular-nums truncate">{eur(m.receitas)} · {eur(m.despesas)}</p>
                  </>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* ── Gráfico entradas e saídas ── */}
      <section className="fin-sobe">
        <TituloSecao etiqueta="Gráfico" titulo="Entradas e saídas por mês"
          sub={metaMensal > 0 ? `Linha tracejada: meta mensal de ${eur(metaMensal)}` : 'Define uma meta mensal no separador Receitas para a ver aqui.'} />
        <div className={`${cartao} p-4 sm:p-6`}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dadosGrafico} barGap={2} barCategoryGap="28%" margin={{ top: 10, right: 6, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="mes" tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }} axisLine={false} tickLine={false} width={48}
                tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v))} />
              <Tooltip {...tooltipEstilo} cursor={{ fill: 'rgba(201,168,76,0.06)' }}
                formatter={(v: number, n: string) => [eur(v), n]} />
              {metaMensal > 0 && <ReferenceLine y={metaMensal} stroke="rgba(201,168,76,0.6)" strokeDasharray="5 4" />}
              <Bar dataKey="Receitas" fill={COR_REC} radius={[4, 4, 0, 0]} maxBarSize={22} />
              <Bar dataKey="Despesas" fill={COR_DESP} radius={[4, 4, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex items-center justify-center gap-5 mt-2 text-[12px] text-white/55">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: COR_REC }} />Receitas</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: COR_DESP }} />Despesas</span>
          </div>
        </div>
      </section>

      {/* ── De onde vem / Para onde vai ── */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 fin-sobe">
        {[
          { etiqueta: 'Receitas', titulo: 'De onde vem o dinheiro', dados: porTipo, total: totalRec, cor: COR_REC, add: 'receita' as const },
          { etiqueta: 'Despesas', titulo: 'Para onde vai', dados: porItem, total: totalDesp, cor: COR_DESP, add: 'despesa' as const },
        ].map(b => (
          <div key={b.titulo} className={`${cartao} p-5 sm:p-6`}>
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#C9A84C]">{b.etiqueta}</p>
                <h3 className="font-semibold text-white text-[21px] leading-tight mt-1">{b.titulo}</h3>
              </div>
              <button onClick={() => onAdd(b.add)}
                className="shrink-0 w-9 h-9 rounded-full border border-[#C9A84C]/30 text-[#C9A84C] hover:bg-[#C9A84C]/15 transition-colors text-lg leading-none" title={`Adicionar ${b.add}`}>+</button>
            </div>
            {b.dados.length === 0 ? <p className="text-[13px] text-white/30">Sem dados ainda.</p> : (
              <div className="space-y-3.5">
                {b.dados.map((d, i) => {
                  const pct = b.total > 0 ? (d.valor / b.total) * 100 : 0
                  return (
                    <div key={d.nome} className="group">
                      <div className="flex items-baseline justify-between gap-3 text-[13px]">
                        <span className="text-white/80 truncate uppercase tracking-[0.06em]">{d.nome}</span>
                        <span className="shrink-0 text-white tabular-nums">{eur(d.valor)} <span className="text-white/35 text-[12px]">· {Math.round(pct)}%</span></span>
                      </div>
                      <div className="h-[6px] mt-1.5 rounded-full bg-white/[0.05] overflow-hidden">
                        <div className="h-full rounded-full fin-barra transition-opacity group-hover:opacity-100" style={{ width: `${pct}%`, background: b.cor, opacity: 1 - i * 0.08, animationDelay: `${i * 70}ms` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </section>

      {/* ── Meta + previsão ── */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-6 fin-sobe">
        <div className={`${cartao} p-5 sm:p-6`}>
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#C9A84C]">Objetivo</p>
          <h3 className="font-semibold text-white text-[21px] leading-tight mt-1">Meta líquida do ano</h3>
          <p className="text-[13px] text-white/40 mt-1">{eur(metaAnual)} · muda-se no separador Estratégia</p>
          <div className="mt-6 flex items-end justify-between gap-3">
            <p className="font-semibold text-[44px] leading-none text-white tabular-nums">{Math.round(pctMeta)}<span className="text-[22px] text-white/40">%</span></p>
            <p className="text-[13px] text-white/50 text-right">{saldo >= metaAnual ? 'Meta cumprida' : <>Faltam <b className="text-white">{eur(Math.max(0, metaAnual - saldo))}</b></>}</p>
          </div>
          <div className="relative h-3 mt-4 rounded-full bg-white/[0.06] overflow-visible">
            {proj && pctProj > pctMeta && (
              <div className="absolute inset-y-0 left-0 rounded-full border border-dashed border-[#C9A84C]/50" style={{ width: `${pctProj}%` }} title={`Previsão de fecho: ${eur(proj.saldo)}`} />
            )}
            <div className="absolute inset-y-0 left-0 rounded-full fin-barra" style={{ width: `${pctMeta}%`, background: `linear-gradient(90deg, ${COR_REC}, ${OURO})`, boxShadow: '0 0 18px -4px rgba(201,168,76,0.7)' }} />
          </div>
          <div className="flex justify-between text-[11px] text-white/35 mt-2">
            <span>0 €</span>
            {proj && <span className="text-[#C9A84C]/70">tracejado = previsão de fecho ({eur(proj.saldo)})</span>}
            <span>{eur(metaAnual)}</span>
          </div>
        </div>

        {proj ? (
          <div className={`${cartao} p-5 sm:p-6`}>
            <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#C9A84C]">Previsão</p>
            <h3 className="font-semibold text-white text-[21px] leading-tight mt-1">Como fecha o ano</h3>
            <p className="text-[13px] text-white/40 mt-1">Média dos últimos {proj.mesesDecorridos} {proj.mesesDecorridos === 1 ? 'mês' : 'meses'}, aplicada aos {proj.mesesFuturos} que faltam</p>
            <div className="mt-5 divide-y divide-white/[0.06]">
              {[
                { l: 'Receitas previstas', v: proj.receitas, s: `${eur(proj.avgRec)}/mês`, cor: COR_REC },
                { l: 'Despesas previstas', v: proj.despesas, s: `${eur(proj.avgDesp)}/mês`, cor: COR_DESP },
              ].map(x => (
                <div key={x.l} className="flex items-center justify-between py-3">
                  <span className="flex items-center gap-2 text-[14px] text-white/70"><span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: x.cor }} />{x.l}</span>
                  <span className="text-right"><span className="block text-white font-semibold tabular-nums">{eur(x.v)}</span><span className="block text-[11px] text-white/35">{x.s}</span></span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-4">
                <span className="text-[13px] tracking-[0.15em] uppercase text-white/60">Saldo previsto</span>
                <span className={`font-semibold text-[28px] tabular-nums ${proj.saldo >= 0 ? 'text-[#C9A84C]' : 'text-[#e88a98]'}`}>{proj.saldo > 0 ? '+' : ''}{eur(proj.saldo)}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className={`${cartao} p-6 flex flex-col items-center justify-center text-center`}>
            <span className="w-12 h-12 rounded-full bg-[#C9A84C]/15 text-[#C9A84C] flex items-center justify-center text-xl">✓</span>
            <p className="font-semibold text-white text-[21px] mt-3">{ano < anoAtual ? 'Ano completo' : ano > anoAtual ? 'Ano por começar' : 'Último mês do ano'}</p>
            <p className="text-[13px] text-white/40 mt-1">{ano > anoAtual ? 'A previsão aparece quando o ano começar.' : <>{ano < anoAtual ? 'Resultado final' : 'Saldo até hoje'}: <b className={saldo >= 0 ? 'text-[#C9A84C]' : 'text-[#e88a98]'}>{eur(saldo)}</b></>}</p>
          </div>
        )}
      </section>

      {/* ── Tabela ── */}
      <section className="fin-sobe">
        <button onClick={() => setVerTabela(v => !v)}
          className="w-full flex items-center justify-between rounded-[18px] border border-white/[0.08] bg-[#111111]/90 px-5 py-4 hover:border-[#C9A84C]/40 transition-colors">
          <span className="text-left">
            <span className="block text-[11px] font-medium tracking-[0.2em] uppercase text-[#C9A84C]">Tabela</span>
            <span className="block font-semibold text-white text-[18px]">Todos os meses em números</span>
          </span>
          <span className={`text-[#C9A84C] text-xl transition-transform duration-300 ${verTabela ? 'rotate-180' : ''}`}>⌄</span>
        </button>
        {verTabela && (
          <div className={`${cartao} mt-3 overflow-x-auto`}>
            <table className="w-full text-[14px] tabular-nums">
              <thead>
                <tr className="border-b border-white/[0.07] text-[11px] tracking-[0.18em] uppercase text-white/45">
                  <th className="text-left px-5 py-3 font-medium">Mês</th>
                  <th className="text-right px-5 py-3 font-medium">Receitas</th>
                  <th className="text-right px-5 py-3 font-medium">Despesas</th>
                  <th className="text-right px-5 py-3 font-medium">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {comDados.map(r => {
                  const s = r.receitas - r.despesas
                  return (
                    <tr key={r.mes} onClick={() => setMesAberto(r.mes)} className="border-b border-white/[0.04] hover:bg-[#C9A84C]/[0.05] cursor-pointer transition-colors">
                      <td className="px-5 py-3 text-white/80">{r.mes}</td>
                      <td className="px-5 py-3 text-right text-white/80">{eur(r.receitas, 2)}</td>
                      <td className="px-5 py-3 text-right text-white/80">{eur(r.despesas, 2)}</td>
                      <td className={`px-5 py-3 text-right font-semibold ${s >= 0 ? 'text-[#C9A84C]' : 'text-[#e88a98]'}`}>{s > 0 ? '+' : ''}{eur(s, 2)}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="bg-white/[0.03] font-semibold">
                  <td className="px-5 py-3 text-[11px] tracking-[0.2em] uppercase text-white/55">Total</td>
                  <td className="px-5 py-3 text-right text-white">{eur(totalRec, 2)}</td>
                  <td className="px-5 py-3 text-right text-white">{eur(totalDesp, 2)}</td>
                  <td className={`px-5 py-3 text-right ${saldo >= 0 ? 'text-[#C9A84C]' : 'text-[#e88a98]'}`}>{saldo > 0 ? '+' : ''}{eur(saldo, 2)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      {/* ── Painel do mês ── */}
      {mesAberto && (() => {
        const rec = receitas.filter(r => r.mes === mesAberto).sort((a, b) => b.valor - a.valor)
        const desp = despesas.filter(d => d.mes === mesAberto).sort((a, b) => b.valor - a.valor)
        const tr = rec.reduce((s, r) => s + r.valor, 0)
        const td = desp.reduce((s, d) => s + d.valor, 0)
        const sm = tr - td
        const idx = MESES.indexOf(mesAberto)
        const vizinho = (d: number) => {
          for (let i = idx + d; i >= 0 && i < 12; i += d) {
            const m = resumo12[i]; if (m && (m.receitas || m.despesas)) return MESES[i]
          }
          return null
        }
        const ant = vizinho(-1), seg = vizinho(1)
        const Linha = ({ titulo, sub, valor, cor, eventoId }: { titulo: string; sub?: string; valor: number; cor: string; eventoId?: string }) => {
          const corpo = (
            <>
              <span className="w-1 self-stretch rounded-full shrink-0" style={{ background: cor }} />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] text-white truncate">{titulo}</span>
                {sub && <span className="block text-[12px] text-white/40 truncate">{sub}</span>}
              </span>
              <span className="shrink-0 text-[14px] font-semibold text-white tabular-nums">{eur(valor, 2)}</span>
              {eventoId && <span className="shrink-0 text-white/25 group-hover:text-[#C9A84C]">→</span>}
            </>
          )
          const cls = 'group flex items-center gap-3 px-3 py-2.5 rounded-[12px] hover:bg-white/[0.03] transition-colors'
          return eventoId
            ? <Link href={`/eventos-2026/${eventoId}?ano=${ano}`} className={cls}>{corpo}</Link>
            : <div className={cls}>{corpo}</div>
        }
        return (
          <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:px-4" style={{ margin: 0 }} role="dialog" aria-modal="true" aria-label={`${mesAberto} ${ano}`}>
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setMesAberto(null)} />
            <div className="fin-sobe relative w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-[22px] sm:rounded-[22px] border border-[#C9A84C]/30 bg-[#0d0d0d] shadow-[0_0_60px_-20px_rgba(201,168,76,0.5)] font-cond">
              {/* Topo */}
              <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-white/[0.07]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button disabled={!ant} onClick={() => ant && setMesAberto(ant)} className="w-8 h-8 rounded-full border border-white/10 text-white/60 hover:text-[#C9A84C] hover:border-[#C9A84C]/40 disabled:opacity-25 transition-colors" aria-label="Mês anterior">‹</button>
                    <button disabled={!seg} onClick={() => seg && setMesAberto(seg)} className="w-8 h-8 rounded-full border border-white/10 text-white/60 hover:text-[#C9A84C] hover:border-[#C9A84C]/40 disabled:opacity-25 transition-colors" aria-label="Mês seguinte">›</button>
                  </div>
                  <button onClick={() => setMesAberto(null)} className="w-9 h-9 rounded-full text-white/50 hover:text-white hover:bg-white/[0.06] text-2xl leading-none" aria-label="Fechar">×</button>
                </div>
                <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#C9A84C] mt-3">{ano}</p>
                <h3 className="font-bold uppercase text-white text-[40px] sm:text-[52px] leading-none">{mesAberto}</h3>
                <div className="grid grid-cols-3 gap-3 mt-4">
                  {[
                    { l: 'Receitas', v: tr, cor: COR_REC },
                    { l: 'Despesas', v: td, cor: COR_DESP },
                    { l: 'Saldo', v: sm },
                  ].map(x => (
                    <div key={x.l} className="rounded-[14px] border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] text-white/45">{x.cor && <span className="w-2 h-2 rounded-[2px]" style={{ background: x.cor }} />}{x.l}</p>
                      <p className={`font-semibold text-[17px] sm:text-[20px] tabular-nums mt-0.5 ${x.l === 'Saldo' ? (sm >= 0 ? 'text-[#C9A84C]' : 'text-[#e88a98]') : 'text-white'}`}>{x.l === 'Saldo' && sm > 0 ? '+' : ''}{eur(x.v)}</p>
                    </div>
                  ))}
                </div>
              </div>
              {/* Listas */}
              <div className="overflow-y-auto px-3 sm:px-5 py-4 grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  { t: 'Receitas', n: rec.length, tipo: 'receita' as const, linhas: rec.map((r, i) => <Linha key={i} titulo={r.info || r.tipo} sub={[r.tipo, r.data].filter(Boolean).join(' · ')} valor={r.valor} cor={COR_REC} eventoId={r._eventoId} />) },
                  { t: 'Despesas', n: desp.length, tipo: 'despesa' as const, linhas: desp.map((d, i) => <Linha key={i} titulo={d.item} sub={[d.notas, d.data].filter(Boolean).join(' · ')} valor={d.valor} cor={COR_DESP} eventoId={d._eventoId} />) },
                ].map(c => (
                  <div key={c.t}>
                    <div className="flex items-center justify-between px-3 mb-1">
                      <p className="text-[12px] font-semibold tracking-[0.18em] uppercase text-white/70">{c.t} <span className="text-white/30">{c.n}</span></p>
                      <button onClick={() => { const m = mesAberto; setMesAberto(null); onAdd(c.tipo, m) }}
                        className="text-[12px] tracking-[0.12em] uppercase text-[#C9A84C] hover:text-white transition-colors">+ Adicionar</button>
                    </div>
                    {c.linhas.length ? c.linhas : <p className="px-3 py-2 text-[13px] text-white/30">Nada neste mês.</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}

export { MESES }
