import { createClient } from '@supabase/supabase-js'
import AnunciosClient, { type Anuncio } from './AnunciosClient'
import RailCrm from '../../crm/RailCrm'
import { RAIL_COM } from '../menu'
import '../../crm/crm-vidro.css'
import '../../secao/[id]/menu-vidro.css'
import '../../financas-gerais/[ano]/fin-rl.css'
import './anuncios.css'

/* ============================================================
   /social-media/anuncios — anúncios pagos do Instagram/Facebook.
   Os números vêm da tabela social_anuncios (atualizados à mão
   aqui, ou pelo Claude depois de ler as Ferramentas para
   anúncios do Instagram).
   ============================================================ */

export const dynamic = 'force-dynamic'

export default async function AnunciosPage() {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const { data } = await supabase.from('social_anuncios').select('*')
    .order('fim', { ascending: false, nullsFirst: true })

  const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' })

  return (
    <main className="crm-v ft fn fin-rl an-p">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1800&q=70&auto=format&fit=crop)' }} /></div>
      <RailCrm ativo="/social-media/anuncios" itens={RAIL_COM} />
      <div className="cv-wrap"><AnunciosClient inicial={(data ?? []) as Anuncio[]} hoje={hoje} /></div>
    </main>
  )
}
