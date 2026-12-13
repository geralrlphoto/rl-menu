import MolduraVidro from '../../crm/MolduraVidro'
import { RAIL_COM } from '../menu'
import WhatsappClient from './WhatsappClient'
import './whatsapp.css'

/* ============================================================
   /social-media/whatsapp (Departamento de Comunicação)
   Respostas sugeridas aos clientes. O Claude Code lê a conversa no
   WhatsApp Web e deixa aqui a sugestão; o Rui ajusta, copia ou abre
   no WhatsApp e envia. Custo zero (sem API).
   ============================================================ */

export const metadata = { title: 'WhatsApp · Comunicação' }

// Foto de fundo: Michal Sapiton, Unsplash (licença Unsplash, uso livre)
export default function WhatsappPage() {
  return (
    <MolduraVidro classe="wh" ativo="/social-media/whatsapp" rail={RAIL_COM} fundo="/whatsapp-hero.webp"
      icone="M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-4-1z" titulo="WhatsApp" sub="Respostas sugeridas aos clientes">
      <WhatsappClient />
    </MolduraVidro>
  )
}
