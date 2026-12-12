'use client'

// Finanças de um ano em vidro (sistema do /crm e do calendário): topo, separadores e painel Resumo.

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { COR_REC, COR_DESP, eur, Arcos, Barras, Linha, MeioAnel, Pontos } from './Graficos'

const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

export type MesResumo = { mes: string; receitas: number; despesas: number }
const comSinal = (n: number, dec = 0) => `${n > 0 ? '+' : ''}${eur(n, dec)}`

/* ─────────────────────────── TOPO ─────────────────────────── */

export function TopoFinancas({ ano, anos, saldo, margem, carregado, onAdd }: {
  ano: number
  anos: number[]
  saldo: number
  margem: number | null
  carregado: boolean
  onAdd: (tipo: 'receita' | 'despesa') => void
}) {
  return (
    <header className="cv-top">
      <div className="cv-brand">
        <span className="cv-logo">€</span>
        <div>
          <h1>Finanças {ano}</h1>
          <p>{!carregado ? 'A carregar' : <>Saldo <b>{comSinal(Math.round(saldo))}</b>{margem !== null && <> · margem {margem}%</>}</>}</p>
        </div>
      </div>
      <div className="cv-sp" />
      <nav className="cv-anos" aria-label="Ano">
        {anos.map(a => <Link key={a} href={`/financas-gerais/${a}`} className={a === ano ? 'on' : ''} aria-current={a === ano ? 'page' : undefined}>{a}</Link>)}
      </nav>
      <button type="button" className="cv-btn" onClick={() => onAdd('despesa')}>Nova despesa</button>
      <button type="button" className="cv-btn ouro" onClick={() => onAdd('receita')}>Nova receita</button>
    </header>
  )
}

/* ─────────────────────────── SEPARADORES ─────────────────────────── */

export type TabId = 'resumo' | 'receitas' | 'despesas' | 'comparação' | 'estratégia' | 'crescimento'

export function TabsFinancas({ tabs, ativo, onChange }: {
  tabs: { id: TabId; label: string; n?: number }[]
  ativo: TabId
  onChange: (t: TabId) => void
}) {
  return (
    <nav className="cv-filtros fg-tabs" aria-label="Separadores">
      {tabs.map(t => (
        <button key={t.id} type="button" onClick={() => onChange(t.id)} aria-pressed={t.id === ativo} className={`cv-chip ${t.id === ativo ? 'on' : ''}`}>
          {t.label}{!!t.n && <small>{t.n}</small>}
        </button>
      ))}
    </nav>
  )
}

/* ─────────────────────────── PAINEL RESUMO ─────────────────────────── */

type Serie = 'receitas' | 'despesas' | 'saldo'
const SERIES: { k: Serie; l: string }[] = [{ k: 'receitas', l: 'Receitas' }, { k: 'despesas', l: 'Despesas' }, { k: 'saldo', l: 'Saldo' }]

export function PainelResumo({ ano, resumo12, receitas, despesas, metaMensal, metaAnual, proj, onAdd }: {
  ano: number
  resumo12: MesResumo[]
  receitas: { tipo: string; valor: number; mes: string; data?: string; info?: string; _eventoId?: string }[]
  despesas: { item: string; valor: number; mes: string; data?: string; notas?: string; _eventoId?: string }[]
  metaMensal: number
  metaAnual: number
  proj: { receitas: number; despesas: number; saldo: number; avgRec: number; avgDesp: number; mesesFuturos: number; mesesDecorridos: number } | null
  onAdd: (tipo: 'receita' | 'despesa', mes?: string) => void
}) {
  const [serie, setSerie] = useState<Serie>('receitas')
  // Mês aberto no painel (só esse mês, por cima do Resumo)
  const [mesAberto, setMesAberto] = useState<string | null>(null)
  useEffect(() => {
    if (!mesAberto) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMesAberto(null) }
    window.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [mesAberto])

  const meses = resumo12.map(m => ({ ...m, l: m.mes.slice(0, 3), saldo: m.receitas - m.despesas }))
  const totalRec = meses.reduce((s, m) => s + m.receitas, 0)
  const totalDesp = meses.reduce((s, m) => s + m.despesas, 0)
  const saldo = totalRec - totalDesp
  const comDados = meses.filter(m => m.receitas || m.despesas)
  const melhor = comDados.length ? comDados.reduce((a, b) => (b.saldo > a.saldo ? b : a)) : null
  const pior = comDados.length ? comDados.reduce((a, b) => (b.saldo < a.saldo ? b : a)) : null
  const nEventos = new Set(receitas.filter(r => r._eventoId).map(r => r._eventoId)).size
  const iMaisReceita = meses.reduce((m, x, i) => (x.receitas > meses[m].receitas ? i : m), 0)

  let acc = 0
  const acumulado = meses.map(m => { acc += m.saldo; return { l: m.l, v: acc } })
    .slice(0, meses.reduce((u, m, i) => (m.receitas || m.despesas ? i : u), 0) + 1)

  // De onde vem / para onde vai
  const somar = <T extends { valor: number }>(l: T[], chave: (x: T) => string) =>
    Object.entries(l.reduce<Record<string, number>>((m, x) => { const k = chave(x); m[k] = (m[k] ?? 0) + x.valor; return m }, {})).map(([l, v]) => ({ l, v }))
  const bonito = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
  const porTipo = somar(receitas, r => bonito(r.tipo || 'Outros'))
  const porItem = somar(despesas, d => bonito((d.item || '').replace(/\s*[-–·(].*$/, '').trim() || 'Outros'))

  const pctMeta = metaAnual > 0 ? (saldo / metaAnual) * 100 : 0

  return (
    <div className="fg-resumo">
      <div className="fg-topo">
        {/* ── Mês a mês ── */}
        <section className="cv-panel">
          <div className="cv-ph fg-ph">
            <div>
              <h2>Mês a mês</h2>
              <p>Clica num mês para ver os movimentos.{serie === 'receitas' && metaMensal > 0 && ` Tracejado: meta de ${eur(metaMensal)}.`}</p>
            </div>
            <div className="cv-anos">
              {SERIES.map(s => <button key={s.k} type="button" className={serie === s.k ? 'on' : ''} aria-pressed={serie === s.k} onClick={() => setSerie(s.k)}>{s.l}</button>)}
            </div>
          </div>
          <Barras key={serie} nome={`${SERIES.find(s => s.k === serie)!.l} por mês em ${ano}`}
            cor={serie === 'despesas' ? COR_DESP : COR_REC}
            meta={serie === 'receitas' ? metaMensal : 0}
            dados={meses.map(m => ({ l: m.l, v: m[serie], dica: [['Receitas', eur(m.receitas)], ['Despesas', eur(m.despesas)], ['Saldo', comSinal(m.saldo)]] }))}
            onClick={i => (meses[i].receitas || meses[i].despesas ? setMesAberto(meses[i].mes) : onAdd('receita', meses[i].mes))} />
        </section>

        {/* ── Visão geral ── */}
        <section className="cv-panel">
          <div className="cv-ph"><h2>Visão geral</h2></div>
          <div className="fg-quatro">
            <div className="cv-tile">
              <p className="cv-tl">Saldo do ano</p>
              <p className="fg-v"><b className={saldo < 0 ? 'neg' : ''}>{eur(Math.round(saldo))}</b></p>
              <Linha id="fgSaldo" dados={acumulado} mancha />
            </div>
            <div className="cv-tile">
              <p className="cv-tl">Despesas</p>
              <p className="fg-v"><b>{eur(Math.round(totalDesp))}</b></p>
              <Pontos dados={meses.map(m => ({ l: m.l, v: m.despesas }))} />
            </div>
            <div className="cv-tile">
              <p className="cv-tl">Receitas</p>
              <p className="fg-v"><b>{eur(Math.round(totalRec))}</b></p>
              <Linha id="fgRec" dados={meses.map(m => ({ l: m.l, v: m.receitas }))} ponto={iMaisReceita} />
            </div>
            <div className="cv-tile">
              <p className="cv-tl" title="A meta muda-se no separador Estratégia">Meta do ano: {eur(metaAnual)}</p>
              <MeioAnel pct={pctMeta} nota={saldo >= metaAnual ? 'meta cumprida' : `faltam ${eur(Math.round(metaAnual - saldo))}`} />
            </div>
          </div>
        </section>
      </div>

      {/* ── De onde vem / Para onde vai ── */}
      <div className="cv-duas cv-bloco">
        {[
          { titulo: 'De onde vem o dinheiro', sub: 'Receitas por tipo de trabalho', partes: porTipo, add: 'receita' as const },
          { titulo: 'Para onde vai', sub: 'Despesas por categoria', partes: porItem, add: 'despesa' as const },
        ].map(b => (
          <section key={b.titulo} className="cv-panel">
            <div className="cv-ph fg-ph">
              <div><h2>{b.titulo}</h2><p>{b.sub}</p></div>
              <button type="button" className="cv-sq" onClick={() => onAdd(b.add)} title={`Adicionar ${b.add}`} aria-label={`Adicionar ${b.add}`}>+</button>
            </div>
            <Arcos partes={b.partes} />
          </section>
        ))}
      </div>

      <div className="fg-topo">
        {/* ── Tabela ── */}
        <section className="cv-panel">
          <div className="cv-ph"><h2>Todos os meses em números</h2></div>
          <div className="cv-tabela-scroll fg-tabela">
            <table className="cv-tabela">
              <thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th><th>Saldo</th></tr></thead>
              <tbody>
                {comDados.map(m => (
                  <tr key={m.mes} onClick={() => setMesAberto(m.mes)}>
                    <td><button type="button">{m.mes}</button>{metaMensal > 0 && m.receitas >= metaMensal && <em title={`Passou a meta de ${eur(metaMensal)}`}>meta</em>}</td>
                    <td>{eur(m.receitas, 2)}</td>
                    <td>{eur(m.despesas, 2)}</td>
                    <td className={m.saldo >= 0 ? 'pos' : 'neg'}>{comSinal(m.saldo, 2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td>Total</td><td>{eur(totalRec, 2)}</td><td>{eur(totalDesp, 2)}</td><td className={saldo >= 0 ? 'pos' : 'neg'}>{comSinal(saldo, 2)}</td></tr></tfoot>
            </table>
          </div>
        </section>

        <div className="fg-lado">
          <section className="cv-panel">
            <div className="cv-ph"><h2>Leitura rápida</h2></div>
            <div className="fg-quatro">
              {[
                { l: 'Melhor mês', v: melhor?.mes ?? '–', s: melhor ? `${comSinal(Math.round(melhor.saldo))} de saldo` : 'Sem dados' },
                { l: 'Mês mais fraco', v: pior?.mes ?? '–', s: pior ? `${comSinal(Math.round(pior.saldo))} de saldo` : 'Sem dados' },
                { l: 'Receita média por mês', v: comDados.length ? eur(Math.round(totalRec / comDados.length)) : '–', s: `em ${comDados.length} ${comDados.length === 1 ? 'mês' : 'meses'}` },
                nEventos > 0
                  ? { l: 'Eventos com receita', v: String(nEventos), s: `${eur(Math.round(totalRec / nEventos))} em média` }
                  : { l: 'Movimentos', v: String(receitas.length + despesas.length), s: 'receitas e despesas' },
              ].map(x => (
                <div key={x.l} className="cv-tile"><p className="cv-tl">{x.l}</p><p className="cv-tv">{x.v}</p><p className="cv-ts">{x.s}</p></div>
              ))}
            </div>
          </section>

          {proj && (
            <section className="cv-panel">
              <div className="cv-ph fg-ph">
                <div><h2>Como fecha o ano</h2><p>Média de {proj.mesesDecorridos} {proj.mesesDecorridos === 1 ? 'mês' : 'meses'}, aplicada aos {proj.mesesFuturos} que faltam.</p></div>
              </div>
              <dl className="fg-proj">
                <div><dt><i style={{ background: COR_REC }} />Receitas</dt><dd>{eur(proj.receitas)}<small>{eur(proj.avgRec)} por mês</small></dd></div>
                <div><dt><i style={{ background: COR_DESP }} />Despesas</dt><dd>{eur(proj.despesas)}<small>{eur(proj.avgDesp)} por mês</small></dd></div>
                <div className="fim"><dt>Saldo previsto</dt><dd className={proj.saldo < 0 ? 'neg' : ''}>{comSinal(proj.saldo)}</dd></div>
              </dl>
            </section>
          )}
        </div>
      </div>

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
              {eventoId && <span className="shrink-0 text-white/25 group-hover:text-[#d8be93]">→</span>}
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
            <div className="fin-sobe relative w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-[22px] sm:rounded-[22px] border border-[#d8be93]/30 bg-[#17130e] shadow-[0_0_60px_-20px_rgba(216,190,147,0.5)] font-cond">
              {/* Topo */}
              <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-white/[0.07]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button disabled={!ant} onClick={() => ant && setMesAberto(ant)} className="w-8 h-8 rounded-full border border-white/10 text-white/60 hover:text-[#d8be93] hover:border-[#d8be93]/40 disabled:opacity-25 transition-colors" aria-label="Mês anterior">‹</button>
                    <button disabled={!seg} onClick={() => seg && setMesAberto(seg)} className="w-8 h-8 rounded-full border border-white/10 text-white/60 hover:text-[#d8be93] hover:border-[#d8be93]/40 disabled:opacity-25 transition-colors" aria-label="Mês seguinte">›</button>
                  </div>
                  <button onClick={() => setMesAberto(null)} className="w-9 h-9 rounded-full text-white/50 hover:text-white hover:bg-white/[0.06] text-2xl leading-none" aria-label="Fechar">×</button>
                </div>
                <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#d8be93] mt-3">{ano}</p>
                <h3 className="font-semibold text-white text-[32px] sm:text-[40px] leading-none">{mesAberto}</h3>
                <div className="grid grid-cols-3 gap-3 mt-4">
                  {[
                    { l: 'Receitas', v: tr, cor: COR_REC },
                    { l: 'Despesas', v: td, cor: COR_DESP },
                    { l: 'Saldo', v: sm },
                  ].map(x => (
                    <div key={x.l} className="rounded-[14px] border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] text-white/45">{x.cor && <span className="w-2 h-2 rounded-[2px]" style={{ background: x.cor }} />}{x.l}</p>
                      <p className={`font-semibold text-[17px] sm:text-[20px] tabular-nums mt-0.5 ${x.l === 'Saldo' ? (sm >= 0 ? 'text-[#d8be93]' : 'text-[#e3a090]') : 'text-white'}`}>{x.l === 'Saldo' && sm > 0 ? '+' : ''}{eur(x.v)}</p>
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
                        className="text-[12px] tracking-[0.12em] uppercase text-[#d8be93] hover:text-white transition-colors">+ Adicionar</button>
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
