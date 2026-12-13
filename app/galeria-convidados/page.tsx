import Link from 'next/link'
import MolduraVidro from '../crm/MolduraVidro'
import { CAPA_CLIENTES } from '../secao/[id]/menusVidro'
import PedidosFotos from './PedidosFotos'
import EnviarFormularioWhatsApp from './EnviarFormularioWhatsApp'
import './galeria.css'

// Fotos Convidados: painel de pedidos de fotografias (admin), em vidro.
export default function GaleriaConvidadosPage() {
  return (
    <MolduraVidro classe="gc" ativo="/galeria-convidados" rail={CAPA_CLIENTES.rail} fundo="/eventos-hero-2028.webp"
      icone="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01" titulo="Fotos Convidados" sub="Pedidos, impressão e entrega"
      acoes={<>
        <Link href="/apoio-fotografias" target="_blank" className="cv-btn">Apoio ao cliente</Link>
        <Link href="/ticket-fotos-dia" target="_blank" className="cv-btn">Ticket</Link>
        <EnviarFormularioWhatsApp />
      </>}>
      <PedidosFotos />
    </MolduraVidro>
  )
}
