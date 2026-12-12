'use client'

import { useState } from 'react'
import { linkPublico } from '@/lib/site-url'

/** Copia o link público de um portal a partir do caminho */
export default function CopiarLinkButton({ url, nome }: { url: string; nome: string }) {
  const [copiado, setCopiado] = useState(false)

  function copiar() {
    navigator.clipboard.writeText(linkPublico(url)).then(() => {
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    })
  }

  return (
    <button type="button" onClick={copiar} className={`pc-copiar ${copiado ? 'ok' : ''}`} aria-label={`Copiar link de ${nome}`}>
      <span aria-live="polite">{copiado ? 'Copiado' : 'Copiar link'}</span>
    </button>
  )
}
