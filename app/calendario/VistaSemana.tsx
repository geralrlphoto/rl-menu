'use client'

import { useEffect, useRef, useState } from 'react'
import type { AgendaItem } from './CalendarClient'

const ALT_HORA = 46
const min = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const duracao = (it: AgendaItem) => it.tipo === 'tarefa' ? 30 : 60

// Itens à mesma hora ficam lado a lado
function emFaixas(itens: AgendaItem[]) {
  const out: { it: AgendaItem; faixa: number; total: number }[] = []
  let grupo: typeof out = []
  let fins: number[] = []
  const fechar = () => { grupo.forEach(g => { g.total = fins.length }); out.push(...grupo); grupo = []; fins = [] }
  for (const it of itens) {
    const ini = min(it.hora!)
    if (fins.length && ini >= Math.max(...fins)) fechar()
    let f = fins.findIndex(x => x <= ini)
    if (f < 0) f = fins.length
    fins[f] = ini + duracao(it)
    grupo.push({ it, faixa: f, total: 1 })
  }
  fechar()
  return out
}

export default function VistaSemana({ dias, hoje, diaSel, agenda, cor, cartao, onHora, onDia, arrastavel, onPegar, aArrastar, onLargar }: {
  dias: string[]
  hoje: string
  diaSel: string
  agenda: (iso: string) => AgendaItem[]
  cor: (it: AgendaItem) => string
  cartao: (it: AgendaItem) => React.ReactNode
  onHora: (iso: string, hora: string) => void
  onDia: (iso: string) => void
  arrastavel: (it: AgendaItem) => boolean
  onPegar: (it: AgendaItem | null) => void
  aArrastar: () => boolean
  onLargar: (iso: string, hora: string | null) => void
}) {
  const [alvo, setAlvo] = useState<string | null>(null)   // 'iso' (dia inteiro) ou 'iso 15:30'
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setAgora(new Date()), 60000); return () => clearInterval(t) }, [])

  // No telemóvel a semana desliza para o lado: começa no dia escolhido
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const c = caixa.current
    if (c) c.scrollLeft = (c.scrollWidth - 44) / 7 * Math.max(0, dias.indexOf(diaSel))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dias[0], diaSel])

  const porDia = dias.map(iso => {
    const todos = agenda(iso)
    return { iso, inteiros: todos.filter(i => !i.hora), comHora: todos.filter(i => i.hora) }
  })
  const todasHoras = porDia.flatMap(d => d.comHora)
  const primeira = Math.min(8, ...todasHoras.map(i => Math.floor(min(i.hora!) / 60)))
  const ultima = Math.max(21, ...todasHoras.map(i => Math.ceil((min(i.hora!) + duracao(i)) / 60)))
  const horas = Array.from({ length: ultima - primeira }, (_, i) => primeira + i)
  const minAgora = agora.getHours() * 60 + agora.getMinutes()

  const horaEm = (e: React.MouseEvent) => {
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top
    const m = primeira * 60 + Math.floor(y / ALT_HORA * 2) * 30
    return hhmm(Math.max(primeira * 60, Math.min(m, ultima * 60 - 30)))
  }

  return (
    <div className="cal-sv" ref={caixa} onDragEnd={() => setAlvo(null)}>
      <div className="cal-sv-in">
        <div className="cal-sv-lin cal-sv-topo">
          <span />
          {porDia.map(({ iso }, i) => (
            <button key={iso} onClick={() => onDia(iso)} className={`${iso === hoje ? 'hoje' : ''} ${iso === diaSel ? 'sel' : ''} ${i > 4 ? 'fds' : ''}`}>
              {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][i]}<b>{Number(iso.slice(8))}</b>
            </button>
          ))}
        </div>
        <div className="cal-sv-lin cal-sv-int">
          <span>Dia</span>
          {porDia.map(({ iso, inteiros }) => (
            <div key={iso} className={alvo === iso ? 'alvo' : ''}
              onDragOver={e => { if (aArrastar()) { e.preventDefault(); if (alvo !== iso) setAlvo(iso) } }}
              onDrop={e => { e.preventDefault(); setAlvo(null); onLargar(iso, null) }}>
              {inteiros.map(cartao)}
            </div>
          ))}
        </div>
        <div className="cal-sv-lin cal-sv-corpo" style={{ height: horas.length * ALT_HORA, ['--h' as string]: `${ALT_HORA}px` }}>
          <div className="cal-sv-h">{horas.map(h => <span key={h}>{h}h</span>)}</div>
          {porDia.map(({ iso, comHora }, i) => (
            <div key={iso} className={`cal-sv-col ${i > 4 ? 'fds' : ''} ${iso === hoje ? 'hoje' : ''}`}
              onClick={e => onHora(iso, horaEm(e))}
              onDragOver={e => { if (aArrastar()) { e.preventDefault(); const a = `${iso} ${horaEm(e)}`; if (a !== alvo) setAlvo(a) } }}
              onDrop={e => { e.preventDefault(); const h = horaEm(e); setAlvo(null); onLargar(iso, h) }}>
              {alvo?.startsWith(iso + ' ') && (
                <div className="cal-sv-alvo" style={{ top: (min(alvo.slice(11)) - primeira * 60) / 60 * ALT_HORA }}>{alvo.slice(11)}</div>
              )}
              {iso === hoje && minAgora >= primeira * 60 && minAgora <= ultima * 60 && (
                <div className="cal-sv-agora" style={{ top: (minAgora - primeira * 60) / 60 * ALT_HORA }} />
              )}
              {emFaixas(comHora).map(({ it, faixa, total }) => (
                <div key={it.key} className={`cal-sv-it ${it.feito ? 'feito' : ''} ${it.tipo}`} title={`${it.hora} ${it.label}`}
                  role="button" tabIndex={0}
                  draggable={arrastavel(it)}
                  onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', it.key); onPegar(it) }}
                  onDragEnd={() => onPegar(null)}
                  onClick={e => { e.stopPropagation(); it.abrir() }}
                  onKeyDown={e => { if (e.key === 'Enter') it.abrir() }}
                  style={{
                    ['--c' as string]: cor(it),
                    top: (min(it.hora!) - primeira * 60) / 60 * ALT_HORA,
                    height: duracao(it) / 60 * ALT_HORA - 2,
                    left: `calc(${faixa / total * 100}% + 2px)`, width: `calc(${100 / total}% - 4px)`,
                  }}>
                  <em>{it.hora}</em> {it.curto}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
