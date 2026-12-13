'use client'

import JornadaMapa from '@/app/crm/follow-up/JornadaMapa'
import type { CfgMapa } from '@/app/crm/follow-up/config'
import RailCrm from '@/app/crm/RailCrm'
import { FASES_EDICAO, SEPARADORES_EDICAO } from '@/lib/edicaoFluxo'
import { RAIL_VIDEO } from '../menu'
import '@/app/crm/crm-vidro.css'
import '@/app/secao/[id]/menu-vidro.css'
import './fluxo.css'

const CFG: CfgMapa = {
  fases: FASES_EDICAO,
  separadores: SEPARADORES_EDICAO,
  api: '/api/edicao-video/fluxo',
  voltar: { href: '/edicao-video', label: '‹ Edição de Vídeo' },
  prazos: false,
  nomeTour: 'Percorrer o fluxo',
  titulo: 'Fases do vídeo',
}

export default function FluxoEdicao() {
  return (
    <main className="crm-v ft fn fv">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: 'url(/video/timeline.webp)' }} /></div>
      <RailCrm ativo="/edicao-video/fluxo" itens={RAIL_VIDEO} />
      <JornadaMapa cfg={CFG} />
    </main>
  )
}
