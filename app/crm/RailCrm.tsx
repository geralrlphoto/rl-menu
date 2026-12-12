import Link from 'next/link'

// Barra da esquerda das páginas do CRM em vidro (estatísticas, o que melhorar…)
export type ItemRail = [href: string, nome: string, icone: string]

const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/crm', 'CRM', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/crm/nova', 'Nova Lead', 'M12 5v14M5 12h14'],
  ['/crm/follow-up', 'Follow Up', 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z'],
  ['/crm/stats', 'Estatísticas', 'M4 20h16M7 16V10M12 16V5M17 16v-4'],
  ['/crm/portais', 'Portais', 'M4 5a1 1 0 011-1h5v7H4V5zM14 4h5a1 1 0 011 1v4h-6V4zM14 13h6v6a1 1 0 01-1 1h-5v-7zM4 15h6v5H5a1 1 0 01-1-1v-4z'],
  ['/crm/analises', 'Análise Reuniões', 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6'],
  ['/crm/melhorar', 'O que melhorar', 'M3 17 9 11l4 4 8-8M15 7h6v6'],
  ['/crm/nps', 'NPS', 'M12 17.3l-5.5 3.2 1.5-6.2L3 10.1l6.4-.5L12 3.7l2.6 5.9 6.4.5-5 4.2 1.5 6.2z'],
]

export default function RailCrm({ ativo, itens = RAIL }: { ativo: string; itens?: ItemRail[] }) {
  return (
    <nav className="cv-rail" aria-label="Atalhos">
      {itens.map(([href, tip, d], i) => [
        <Link key={href} href={href} data-tip={tip} className={href === ativo ? 'on' : ''}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
        </Link>,
        i === 0 ? <span key="sep" className="cv-rail-sep" /> : null,
      ])}
    </nav>
  )
}
