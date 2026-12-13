import MolduraVidro from '../../crm/MolduraVidro'
import { RAIL_COM } from '../menu'
import GuioesClient from './GuioesClient'
import StoriesClient from './StoriesClient'
import './doze.css'

/* ============================================================
   /social-media/12-meses-12-videos
   Pasta do projecto "12 Meses, 12 Vídeos": um vídeo por mês,
   de setembro de 2026 a agosto de 2027.
   Meses + guião do mês (estado, link e teleponto) + stories de 1 minuto.
   ============================================================ */

export default function DozeMesesDozeVideosPage() {
  return (
    <MolduraVidro classe="dm" ativo="/social-media/12-meses-12-videos" rail={RAIL_COM} fundo="/eventos-hero-2027.webp"
      icone="M3 7h12v10H3zM15 11l6-3v8l-6-3" titulo="12 Meses, 12 Vídeos" sub="De setembro de 2026 a agosto de 2027">
      <div className="pv-pilha">
        <GuioesClient />
        <StoriesClient />
      </div>
    </MolduraVidro>
  )
}
