'use client'

/* O nosso casamento (guia de orçamento) no portal dos noivos. O guia é a aplicação em public/guia-orcamento,
   dentro de uma moldura, para o estilo dela não se misturar com o do portal. */
import { useEffect, useState } from 'react'
import { PortalShell, SidebarCouple, SidebarNav, type SidebarNavItem } from '../atmosphere/PortalShell'
import { carregarNavPortal, type NavPage } from '@/lib/portalNav'
import { temGuiaOrcamento } from '@/lib/guiaOrcamento'
import './guia-orcamento.css'

const PAGE_ID = '311220116d8a80d29468e817ae7bb79f'

export default function GuiaOrcamentoPage() {
  const [ref, setRef] = useState<string | null>(null)
  const [s, setS] = useState<any>(null)
  const [paginas, setPaginas] = useState<NavPage[]>([])

  useEffect(() => {
    const r = (new URLSearchParams(window.location.search).get('portalRef') ?? '').toUpperCase()
    setRef(r)
    document.title = 'O nosso casamento · RL Photo Video'
    if (r) fetch(`/api/portais?ref=${encodeURIComponent(r)}`).then(x => x.ok ? x.json() : null).then(d => setS(d?.portal?.settings ?? {})).catch(() => setS({}))
    return carregarNavPortal(PAGE_ID, setPaginas)
  }, [])

  const escondidas: string[] = s?.hiddenNav ?? []
  const itens: SidebarNavItem[] = !ref ? [] : [
    { id: '__inicio__', label: 'Início', href: `/portal-cliente/ref/${encodeURIComponent(ref)}` },
    ...(s ? paginas : []).filter(p => !escondidas.includes(p.id)).map(p => {
      const t = String(s?.pageTitles?.[p.id] ?? p.title).replace(/\s*\(\d+\)\s*$/, '')
      return { id: p.id, label: t, href: `/portal-cliente/${p.id}?${new URLSearchParams({ title: t, portalRef: ref })}` }
    }).filter(i => !i.label.toUpperCase().includes('GUIA DOS NOIVOS')),
  ]

  return (
    <div className="pagina-guia-orc">
      <PortalShell sidebar={<>
        <SidebarCouple noiva={s?.noiva} noivo={s?.noivo} data={s?.dataFormatada} fotoUrl={s?.casalFotoUrl} />
        <SidebarNav items={itens} />
      </>}>
        {ref !== null && (temGuiaOrcamento(ref)
          ? <iframe className="guia-orc" src={`/guia-orcamento/index.html?ref=${encodeURIComponent(ref)}`} title="O nosso casamento" />
          : <p style={{ padding: '30vh 20px 0', textAlign: 'center' }}>Esta página ainda não está disponível neste portal.</p>)}
      </PortalShell>
    </div>
  )
}
