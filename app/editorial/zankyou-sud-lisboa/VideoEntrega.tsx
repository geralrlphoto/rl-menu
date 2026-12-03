'use client'
import { useState } from 'react'

// Uma entrega com vídeo: a capa com o botão de play; ao tocar, o vídeo do Vimeo abre ali mesmo,
// sem ter de ir ao email. O link "Abrir no Vimeo" fica para quem quiser descarregar.

// vimeo.com/<id>[/<hash>] → player.vimeo.com/video/<id>?h=<hash>
export function playerVimeo(link: string) {
  const m = link.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]+))?/i)
  if (!m) return null
  const q = new URLSearchParams({ autoplay: '1', title: '0', byline: '0', portrait: '0', dnt: '1' })
  if (m[2]) q.set('h', m[2])
  return `https://player.vimeo.com/video/${m[1]}?${q}`
}

export default function VideoEntrega({ nome, meta, link, capa, vertical }: {
  nome: string; meta: string; link: string; capa: string; vertical: boolean
}) {
  const [aTocar, setATocar] = useState(false)
  const src = playerVimeo(link)
  return (
    <div className={`vd${vertical ? ' vert' : ''}`}>
      <div className="vd-ecra">
        {aTocar && src
          ? <iframe src={src} title={nome} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
          : (
            <button type="button" className="vd-capa" onClick={() => (src ? setATocar(true) : window.open(link, '_blank', 'noopener'))} aria-label={`Ver ${nome}`}>
              <img src={capa} alt={`Capa: ${nome}`} loading="lazy" />
              <span className="vd-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
            </button>
          )}
      </div>
      <div className="vd-t">
        <span><b>{nome}</b><span>{meta}</span></span>
        <a className="est" href={link} target="_blank" rel="noopener noreferrer">Vimeo ↗</a>
      </div>
    </div>
  )
}
