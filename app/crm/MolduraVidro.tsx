import RailCrm, { type ItemRail } from './RailCrm'
import './crm-vidro.css'
import '../secao/[id]/menu-vidro.css'
import './pagina-vidro.css'

/** Fundo, barra de atalhos e cabeçalho em vidro para páginas da gestão (estilos em pagina-vidro.css). */
export default function MolduraVidro({ classe = '', ativo, rail, fundo, icone, titulo, sub, acoes, children }: {
  classe?: string; ativo: string; rail?: ItemRail[]; fundo: string
  icone: string   // desenho (path) do quadrado dourado
  titulo: string; sub?: React.ReactNode; acoes?: React.ReactNode; children: React.ReactNode
}) {
  return (
    <main className={`crm-v ft fn pv ${classe}`}>
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: `url(${fundo})` }} /></div>
      <RailCrm ativo={ativo} itens={rail} />
      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo" aria-hidden>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icone} /></svg>
            </span>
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
