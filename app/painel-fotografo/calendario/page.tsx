'use client'

// Painel do Fotógrafo › Calendário: casamentos, prazos de entrega, tarefas e pagamentos reais.

import { MolduraPainel } from '../_components/MolduraPainel'
import { CalendarioMes } from '../_components/CalendarioMes'
import { usePainel } from '../_components/DadosPainel'

export default function Calendario() {
  const { dados } = usePainel()
  return (
    <div className="crm-v ft pf pd">
      <MolduraPainel titulo="Calendário" texto="Casamentos, prazos de entrega, tarefas e pagamentos. Carrega num dia para veres o que tem.">
        {dados && <CalendarioMes dados={dados} grande />}
      </MolduraPainel>
    </div>
  )
}
