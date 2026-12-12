import BlogClient from './BlogClient'
import RailCrm from '../../crm/RailCrm'
import { RAIL_COM } from '../menu'
import '../../crm/crm-vidro.css'
import '../../secao/[id]/menu-vidro.css'
import './blog-vidro.css'

/* /social-media/blog, em vidro. Toda a interatividade (temas, artigos, pedir ao Claude) está em BlogClient. */

export default function BlogPage() {
  return (
    <main className="crm-v ft fn bl">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: 'url(/eventos-hero-2026.webp)' }} /></div>
      <RailCrm ativo="/social-media/blog" itens={RAIL_COM} />
      <div className="cv-wrap"><BlogClient /></div>
    </main>
  )
}
