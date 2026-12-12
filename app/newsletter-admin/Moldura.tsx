import RailCrm from '../crm/RailCrm'
import { RAIL_COM } from '../social-media/menu'
import '../crm/crm-vidro.css'
import '../secao/[id]/menu-vidro.css'
import './newsletter.css'

/** Fundo, barra de atalhos e cabeçalho em vidro, iguais nas três páginas da Newsletter. */
export default function Moldura({ titulo, sub, acoes, children }: {
  titulo: string; sub?: React.ReactNode; acoes?: React.ReactNode; children: React.ReactNode
}) {
  return (
    <main className="crm-v ft fn nl">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: 'url(/testemunho-catarina-ruben-2400.webp)' }} /></div>
      <RailCrm ativo="/newsletter-admin" itens={RAIL_COM} />
      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✉</span>
            <div><h1>{titulo}</h1>{sub && <p>{sub}</p>}</div>
          </div>
          <div className="cv-sp" />
          {acoes}
        </header>
        {children}
      </div>
    </main>
  )
}

export const CATEGORIAS: Record<string, string> = {
  dicas: 'Dicas', tendencias: 'Tendências', bastidores: 'Bastidores',
  checklists: 'Checklists', inspiracao: 'Inspiração', historias: 'Histórias',
}
