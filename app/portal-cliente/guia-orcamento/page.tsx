'use client'

/* O nosso casamento (guia de orçamento) no portal dos noivos. O guia é a aplicação em public/guia-orcamento,
   dentro de uma moldura, para o estilo dela não se misturar com o do portal. */
import { useEffect, useState } from 'react'
import { PortalShell, SidebarCouple, SidebarNav, CaixaBloqueio, type SidebarNavItem } from '../atmosphere/PortalShell'
import { carregarNavPortal, type NavPage } from '@/lib/portalNav'
import { temGuiaOrcamento } from '@/lib/guiaOrcamento'
import { paginaSempreAberta, type FaltaBloqueio } from '@/lib/portalBloqueio'
import './guia-orcamento.css'

const PAGE_ID = '311220116d8a80d29468e817ae7bb79f'

export default function GuiaOrcamentoPage() {
  const [ref, setRef] = useState<string | null>(null)
  const [s, setS] = useState<any>(null)
  const [paginas, setPaginas] = useState<NavPage[]>([])

  // Portal à espera da adjudicação e do contrato assinado: quem decide é o servidor (undefined = ainda a ver)
  const [falta, setFalta] = useState<FaltaBloqueio | null | undefined>(undefined)

  useEffect(() => {
    const r = (new URLSearchParams(window.location.search).get('portalRef') ?? '').toUpperCase()
    setRef(r)
    document.title = 'O nosso casamento · RL Photo Video'
    if (r) fetch(`/api/portais?ref=${encodeURIComponent(r)}`).then(x => x.ok ? x.json() : null).then(async d => {
      const st = d?.portal?.settings ?? {}
      setS(st)
      if (!st.bloqueioAteAdjudicacao) return setFalta(null)
      const a = await fetch(`/api/guia-orcamento?ref=${encodeURIComponent(r)}&acesso=1`)
      setFalta(a.status === 403 ? (await a.json()).falta ?? null : null)
    }).catch(() => { setS((x: any) => x ?? {}); setFalta(null) })
    return carregarNavPortal(PAGE_ID, setPaginas)
  }, [])

  const escondidas: string[] = s?.hiddenNav ?? []
  const itens: SidebarNavItem[] = !ref ? [] : [
    { id: '__inicio__', label: 'Início', href: `/portal-cliente/ref/${encodeURIComponent(ref)}` },
    ...(s ? paginas : []).filter(p => !escondidas.includes(p.id)).map(p => {
      const t = String(s?.pageTitles?.[p.id] ?? p.title).replace(/\s*\(\d+\)\s*$/, '')
      return { id: p.id, label: t, locked: !!falta && !paginaSempreAberta(t), href: `/portal-cliente/${p.id}?${new URLSearchParams({ title: t, portalRef: ref })}` }
    }).filter(i => !i.label.toUpperCase().includes('GUIA DOS NOIVOS')),
  ]

  const hrefDe = (re: RegExp) => itens.find(i => re.test(i.label.toUpperCase()))?.href

  return (
    <div className="pagina-guia-orc">
      <PortalShell sidebar={<>
        <SidebarCouple noiva={s?.noiva} noivo={s?.noivo} data={s?.dataFormatada} fotoUrl={s?.casalFotoUrl} />
        <SidebarNav items={itens} falta={falta ?? undefined} />
      </>}>
        {ref !== null && (temGuiaOrcamento(ref)
          ? falta === undefined ? null
          : falta ? <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
              <CaixaBloqueio falta={falta} hrefContrato={hrefDe(/CONTRATO/)} hrefPagamentos={hrefDe(/PAGAMENTO/)} />
            </div>
          : <iframe className="guia-orc" src={`/guia-orcamento/index.html?ref=${encodeURIComponent(ref)}`} title="O nosso casamento" />
          : <p style={{ padding: '30vh 20px 0', textAlign: 'center' }}>Esta página ainda não está disponível neste portal.</p>)}
      </PortalShell>
    </div>
  )
}
