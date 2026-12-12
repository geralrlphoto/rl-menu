'use client'

import { useEffect } from 'react'

/* Corre o JavaScript do plano uma vez, depois de o React montar a página. Injetado no HTML
   mexia no plano antes disso (erro de hidratação) e nem corria quando se chegava cá pela
   barra de atalhos, que deixava a lista de episódios do plano vazia. */
export default function PlanoScript({ codigo }: { codigo: string }) {
  useEffect(() => {
    const eps = document.getElementById('eps')
    if (!eps || eps.childElementCount > 0) return
    const s = document.createElement('script')
    s.textContent = codigo
    document.body.appendChild(s)
    return () => s.remove()
  }, [codigo])
  return null
}
