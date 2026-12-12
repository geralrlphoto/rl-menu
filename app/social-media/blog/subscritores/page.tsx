import SubscritoresClient from './SubscritoresClient'
import RailCrm from '../../../crm/RailCrm'
import { RAIL_COM } from '../../menu'
import '../../../crm/crm-vidro.css'
import '../../../secao/[id]/menu-vidro.css'
import '../blog-vidro.css'

/* /social-media/blog/subscritores, em vidro: gerir quem subscreveu o blog. */

export default function BlogSubscritoresPage() {
  return (
    <main className="crm-v ft fn bl">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: 'url(/eventos-hero-2026.webp)' }} /></div>
      <RailCrm ativo="/social-media/blog" itens={RAIL_COM} />
      <div className="cv-wrap"><SubscritoresClient /></div>
    </main>
  )
}
