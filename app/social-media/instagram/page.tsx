import RailCrm from '../../crm/RailCrm'
import { RAIL_COM } from '../menu'
import PlanoClient from './PlanoClient'
import '../../crm/crm-vidro.css'
import '../../secao/[id]/menu-vidro.css'
import './instagram.css'

/* /social-media/instagram, em vidro: calendário editorial do Instagram pessoal do Rui
   (@rui_goncalves_rl). Conteúdo em _data/plano.ts. */

export default function InstagramPage() {
  return (
    <main className="crm-v ft fn ig">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: 'url(/casamentos-2028.webp)' }} /></div>
      <RailCrm ativo="/social-media/instagram" itens={RAIL_COM} />
      <div className="cv-wrap"><PlanoClient /></div>
    </main>
  )
}
