'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import RailCrm, { type ItemRail } from '../../crm/RailCrm'
import '../../crm/crm-vidro.css'
import '../painel-vidro.css'
import { NotificationBell } from './NotificationBell'
import { MessagesBell } from './MessagesBell'
import { getFotografoId } from '../_data/freelancer-profile'

// Barra da esquerda do painel (mesmo componente do Departamento de Fotografia)
export const RAIL_PAINEL: ItemRail[] = [
  ['/painel-fotografo', 'Início', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/painel-fotografo/novos-projetos', 'Os meus casamentos', 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  ['/painel-fotografo/pagamentos', 'Pagamentos', 'M18 6.5A7 7 0 1018 17.5M4 10.5h9M4 13.5h9'],
  ['/painel-fotografo/tarefas', 'Tarefas', 'M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8'],
  ['/painel-fotografo/calendario', 'Calendário', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
  ['/painel-fotografo/workflow', 'Workflow', 'M4 4h6v6H4zM14 14h6v6h-6zM10 7h7v7'],
  ['/painel-fotografo/edicao-fotos', 'Edição de fotos', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01'],
  ['/painel-fotografo/dados-pessoais', 'Dados pessoais', 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.5-7 8-7s8 3 8 7'],
  ['/painel-fotografo/guia', 'Guia do portal', 'M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14'],
]

const AVATAR_EXEMPLO = 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=200&h=200&fit=crop&crop=face'

/**
 * Moldura das páginas de dentro do painel: câmara em fundo, barra de atalhos, topo com
 * a cara do membro e abertura com título. Vai dentro de <div className="crm-v ft pf pd">;
 * as janelas (modais) ficam fora da moldura, ao lado dela, para taparem a barra.
 */
export function MolduraPainel({ titulo, texto, acoes, lado, children }: {
  titulo: string; texto: string; acoes?: ReactNode; lado?: ReactNode; children: ReactNode
}) {
  const pathname = usePathname()
  const naUrl = useSearchParams()?.get('freelancer') ?? null
  const [membro, setMembro] = useState({ nome: 'Editor', foto: AVATAR_EXEMPLO })

  useEffect(() => {
    const id = getFotografoId(naUrl)
    if (!id) return
    let cancelado = false
    fetch(`/api/painel-editor/perfil?freelancer=${encodeURIComponent(id)}`)
      .then(r => r.json())
      .then(d => {
        if (cancelado) return
        const nome = String(d?.base?.nome ?? '').trim()
        const foto = d?.base?.foto_url || d?.perfil?.foto
        setMembro(m => ({ nome: nome || m.nome, foto: foto || m.foto }))
      })
      .catch(() => {})
    return () => { cancelado = true }
  }, [naUrl])

  const com = (href: string) => naUrl ? `${href}?freelancer=${naUrl}` : href

  return (
    <>
      <div className="ft-fundo" aria-hidden />
      <RailCrm ativo={com(pathname)} itens={RAIL_PAINEL.map(([href, nome, icone]): ItemRail => [com(href), nome, icone])} />

      <main className="cv-wrap">
        <header className="cv-top">
          <Link href={com('/painel-fotografo')} className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <span className="pd-marca">O meu painel</span>
              <p>Equipa · <b>Fotógrafo</b></p>
            </div>
          </Link>
          <div className="cv-sp" />
          <div className="pf-sinos">
            <NotificationBell />
            <MessagesBell />
          </div>
          <Link href={com('/painel-fotografo/dados-pessoais')} className="cv-user">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={membro.foto} alt="" />
            <div><b>{membro.nome.split(/\s+/)[0]}</b><small>Fotógrafo</small></div>
          </Link>
        </header>

        <div className="pd-abre">
          <section className="ft-hero">
            <h1>{titulo}</h1>
            <p>{texto}</p>
            {acoes && <div className="pf-acoes">{acoes}</div>}
          </section>
          {lado}
        </div>

        {children}
      </main>
    </>
  )
}

/** Painel de números à direita da abertura */
export function NumerosPainel({ titulo, nota, itens }: { titulo: string; nota?: string; itens: { l: string; v: ReactNode; cor?: string }[] }) {
  return (
    <section className="cv-panel pd-numeros">
      <h2>{titulo}</h2>
      <div>
        {itens.map(x => (
          <div key={x.l} className="cv-tile"><small>{x.l}</small><b style={{ color: x.cor }}>{x.v}</b></div>
        ))}
      </div>
      {nota && <p>{nota}</p>}
    </section>
  )
}
