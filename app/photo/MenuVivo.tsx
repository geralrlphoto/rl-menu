'use client'

// Cartões do Menu do /photo: foto fixa, luz na borda que segue o rato (passa
// também nos cartões vizinhos) e uma linha com dados do dia, já calculados no servidor (page.tsx). Estilos: photo-vidro.css (mn-*).

import Link from 'next/link'
import { useRef, type PointerEvent } from 'react'

export type Area = { id: string; href: string; titulo: string; img: string; foco?: string; sub: string; vivo?: string | null }

export default function MenuVivo({ areas }: { areas: Area[] }) {
  const grelha = useRef<HTMLDivElement>(null)

  // Só mexe em variáveis CSS, sem re-render. Todos os cartões recebem a posição,
  // para a luz passar também na borda dos vizinhos.
  const mover = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || !grelha.current) return
    for (const c of Array.from(grelha.current.children) as HTMLElement[]) {
      const r = c.getBoundingClientRect()
      c.style.setProperty('--mx', `${e.clientX - r.left}px`)
      c.style.setProperty('--my', `${e.clientY - r.top}px`)
    }
  }

  return (
    <div ref={grelha} onPointerMove={mover} className="mn-grelha">
      {areas.map(a => (
        <Link key={a.id} href={a.href} className="mn">
          <span className="mn-foto" style={{ backgroundImage: `url(${a.img})`, backgroundPosition: a.foco }} />
          <span className="mn-borda" />
          <span className="mn-texto">
            <b>{a.titulo}</b>
            <small>{a.sub}</small>
          </span>
          {a.vivo && <span className="mn-vivo"><i />{a.vivo}</span>}
        </Link>
      ))}
    </div>
  )
}
