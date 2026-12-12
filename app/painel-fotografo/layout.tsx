import { Suspense } from 'react'
import { SidebarMobileToggle } from '@/app/components/SidebarMobileToggle'
import '@/app/components/painel-novo.css'
import { ProvedorPainel } from './_components/DadosPainel'

// O hamburger vive no layout para servir as páginas do painel sem repetir código em
// cada uma. Em desktop está escondido por CSS. Os dados do membro também: um só
// pedido serve todas as páginas.
export default function PainelFotografoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="painel-novo font-cond text-white">
      <SidebarMobileToggle />
      <Suspense fallback={null}><ProvedorPainel>{children}</ProvedorPainel></Suspense>
    </div>
  )
}
