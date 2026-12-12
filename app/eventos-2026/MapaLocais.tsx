'use client'

// Cartão "No mapa": Portugal com um ponto por local e a zona de Lisboa e Setúbal
// ampliada ao lado. O sinal mais abre a janela grande (JanelaMapa.tsx).
import { useState } from 'react'
import dynamic from 'next/dynamic'
import { type Evento } from './Pecas'
import { agruparLocais } from './locais'
import { ALTURA, CONTORNO, DISTRITOS, LARGURA, projetar } from './mapaPortugal'

const JanelaMapa = dynamic(() => import('./JanelaMapa'), { ssr: false })

// Península de Setúbal e Lisboa, onde está a maior parte dos locais
const ZONA = { x: 26, y: 474, l: 78, a: 58 }

export default function MapaLocais({ events, ano }: { events: Evento[]; ano: number }) {
  const [aberto, setAberto] = useState(false)
  const pontos = agruparLocais(events).flatMap(s => {
    if (!s.ponto) return []
    const [x, y] = projetar(s.ponto.lat, s.ponto.lon)
    return [{ id: s.id, nome: s.nome, n: s.events.length, x, y }]
  })
  const naZona = pontos.filter(p => p.x > ZONA.x && p.x < ZONA.x + ZONA.l && p.y > ZONA.y && p.y < ZONA.y + ZONA.a)
  const bolas = (lista: typeof pontos, r: number) => lista.map(p => (
    <circle key={p.id} cx={p.x} cy={p.y} r={r * (1 + Math.min(1.1, Math.sqrt(p.n - 1) * 0.24))}><title>{`${p.nome}: ${p.n} ${p.n === 1 ? 'evento' : 'eventos'}`}</title></circle>
  ))

  return (
    <article className="cv-panel eg-mapa">
      <header>
        <div><h3>No mapa</h3><p>{pontos.length === 0 ? 'Ainda não há locais para mostrar.' : `${pontos.length} ${pontos.length === 1 ? 'local assinalado' : 'locais assinalados'}.`}</p></div>
        <button type="button" className="eg-mais" onClick={() => setAberto(true)} aria-label="Ver o mapa em grande" title="Ver o mapa em grande">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </header>
      <div className="eg-mapas" onClick={() => setAberto(true)}>
        {naZona.length > 1 && (
          <figure>
            <svg viewBox={`${ZONA.x} ${ZONA.y} ${ZONA.l} ${ZONA.a}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Lisboa e Setúbal: ${naZona.length} locais`}>
              <use href="#mapa-terra" className="terra" /><use href="#mapa-distritos" className="distritos" />
              {bolas(naZona, 1.35)}
            </svg>
            <figcaption>Lisboa e Setúbal, {naZona.length} locais</figcaption>
          </figure>
        )}
        <svg className="pais" viewBox={`-6 -6 ${LARGURA + 12} ${ALTURA + 12}`} role="img" aria-label={`Mapa de Portugal com ${pontos.length} locais`}>
          <path id="mapa-terra" className="terra" d={CONTORNO} /><path id="mapa-distritos" className="distritos" d={DISTRITOS} />
          {naZona.length > 1 && <rect className="zona" x={ZONA.x} y={ZONA.y} width={ZONA.l} height={ZONA.a} rx="5" />}
          {bolas(pontos.filter(p => naZona.length < 2 || !naZona.includes(p)), 9)}
          {naZona.length > 1 && bolas(naZona, 4)}
        </svg>
      </div>
      {aberto && <JanelaMapa events={events} ano={ano} onClose={() => setAberto(false)} />}
    </article>
  )
}
