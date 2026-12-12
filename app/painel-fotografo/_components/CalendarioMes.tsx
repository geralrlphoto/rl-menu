'use client'

import { useMemo, useState } from 'react'
import type { DadosPainel } from '@/lib/painelFotografo'
import { oQueFalta, hojeISO, isoDe, dataPt, euros, textoDias, MESES, OURO, AZUL, LILAS, CORAL } from './DadosPainel'

type Tipo = 'casamento' | 'prazo' | 'tarefa' | 'pagamento'
type Evento = { data: string; tipo: Tipo; titulo: string; sub: string }
const TIPOS: { k: Tipo; t: string; cor: string }[] = [
  { k: 'casamento', t: 'Casamento', cor: OURO }, { k: 'prazo', t: 'Entrega', cor: CORAL },
  { k: 'tarefa', t: 'Tarefa', cor: LILAS }, { k: 'pagamento', t: 'Pagamento', cor: AZUL },
]
const COR = Object.fromEntries(TIPOS.map(t => [t.k, t.cor])) as Record<Tipo, string>

function eventosDe(d: DadosPainel): Evento[] {
  return [
    ...d.casamentos.map((c): Evento => ({ data: c.data, tipo: 'casamento', titulo: c.noivos ?? c.referencia, sub: [c.hora, c.local].filter(Boolean).join(' · ') })),
    ...oQueFalta(d).filter(a => a.prazo).map((a): Evento => ({ data: a.prazo!, tipo: a.tarefa ? 'tarefa' : 'prazo', titulo: a.titulo, sub: `${a.sub} · ${textoDias(a.dias)}` })),
    ...d.pagamentos.flatMap((p): Evento[] => {
      const data = p.recebido ? p.pago : p.prevista
      return data ? [{ data, tipo: 'pagamento', titulo: `${euros(p.valor)} ${p.recebido ? 'recebidos' : 'por receber'}`, sub: p.casamento ?? p.local ?? p.descricao ?? '' }] : []
    }),
  ].map(e => ({ ...e, data: e.data.slice(0, 10) }))
}

/** Mês com os casamentos, prazos, tarefas e pagamentos. `grande` escreve os nomes nos dias. */
export function CalendarioMes({ dados, grande }: { dados: DadosPainel; grande?: boolean }) {
  const [mes, setMes] = useState(() => hojeISO().slice(0, 7))
  const [dia, setDia] = useState(hojeISO)
  const [ver, setVer] = useState<Tipo | null>(null)
  const eventos = useMemo(() => eventosDe(dados), [dados])
  const porDia = useMemo(() => {
    const m = new Map<string, Evento[]>()
    for (const e of eventos) if (!ver || e.tipo === ver) m.set(e.data, [...(m.get(e.data) ?? []), e])
    return m
  }, [eventos, ver])

  const [a, m] = mes.split('-').map(Number)
  const antes = (new Date(a, m - 1, 1).getDay() + 6) % 7   // semana a começar à segunda
  const total = Math.ceil((antes + new Date(a, m, 0).getDate()) / 7) * 7
  const dias = Array.from({ length: total }, (_, i) => isoDe(new Date(a, m - 1, 1 - antes + i)))
  const andar = (n: number) => setMes(isoDe(new Date(a, m - 1 + n, 1)).slice(0, 7))
  const doDia = porDia.get(dia) ?? []

  return (
    <div className={grande ? 'pf-cal grande' : 'pf-cal'}>
      <section className="cv-panel">
        <div className="cv-ph">
          <h2>{MESES[m - 1]} {a}</h2>
          <div className="pf-mes">
            <button type="button" className="cv-chip" onClick={() => { setMes(hojeISO().slice(0, 7)); setDia(hojeISO()) }}>Hoje</button>
            <button type="button" className="cv-sq" aria-label="Mês anterior" onClick={() => andar(-1)}>‹</button>
            <button type="button" className="cv-sq" aria-label="Mês seguinte" onClick={() => andar(1)}>›</button>
          </div>
        </div>
        <div className="pf-dias">
          {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(d => <small key={d}>{d}</small>)}
          {dias.map(iso => {
            const ev = porDia.get(iso) ?? []
            return (
              <button key={iso} type="button" onClick={() => setDia(iso)} aria-pressed={iso === dia}
                aria-label={`${dataPt(iso)}${ev.length ? `: ${ev.map(e => e.titulo).join(', ')}` : ''}`}
                className={`pf-dia${iso.slice(0, 7) === mes ? '' : ' fora'}${iso === hojeISO() ? ' hoje' : ''}${iso === dia ? ' sel' : ''}${ev.length ? ' com' : ''}`}>
                <em>{+iso.slice(8)}</em>
                {ev.length > 0 && <span>{[...new Set(ev.map(e => e.tipo))].map(t => <i key={t} style={{ background: COR[t] }} />)}</span>}
                {grande && ev.slice(0, 2).map((e, i) => <small key={i} style={{ borderColor: COR[e.tipo] }}>{e.titulo}</small>)}
                {grande && ev.length > 2 && <small className="mais">mais {ev.length - 2}</small>}
              </button>
            )
          })}
        </div>
        <div className="pf-leg">
          {TIPOS.map(t => (
            <button key={t.k} type="button" aria-pressed={ver === t.k} className={ver && ver !== t.k ? 'off' : ''} onClick={() => setVer(v => v === t.k ? null : t.k)}>
              <i style={{ background: t.cor }} />{t.t}
            </button>
          ))}
        </div>
      </section>

      <section className="cv-panel">
        <div className="cv-ph"><h2>{dia === hojeISO() ? 'Hoje' : dataPt(dia)}</h2></div>
        {doDia.length === 0 ? <p className="pf-vazio">Nada marcado neste dia.</p> : doDia.map((e, i) => (
          <div key={i} className="pf-comp"><i style={{ background: COR[e.tipo] }} /><span><b>{e.titulo}</b>{e.sub && <small>{e.sub}</small>}</span></div>
        ))}
      </section>
    </div>
  )
}
