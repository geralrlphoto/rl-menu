'use client'

import { useEffect, useState } from 'react'

/* Botão "Fechar o dia": a partir das 18h fica vermelho a piscar até o Rui clicar,
   e assim continua na manhã seguinte. Até ao meio-dia, o clique fecha o dia anterior. */

const INICIO = '2026-12-12' // primeiro dia em que o botão existe
export const PEDIDO_FECHO = 'Fecha o dia: atualiza os Melhoramentos (tabela account_manager_melhorias, campos estado, nota e nota_em) com o que ficou feito e decidido hoje. Se não houver novidades, não mudes nada.'

const dia = (ms: number) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' })
const horaLx = (ms: number) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', hour: '2-digit', hourCycle: 'h23' }).format(ms))
const vespera = (d: string) => new Date(Date.parse(d) - 86400000).toISOString().slice(0, 10)
// Que dia é fechado por um clique dado nesta altura
const diaFechado = (ms: number) => horaLx(ms) < 12 ? vespera(dia(ms)) : dia(ms)

export default function FecharDia({ ultimo, fechar }: { ultimo: string | null | undefined; fechar: () => Promise<boolean> }) {
  const [agora, setAgora] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    const ver = () => setAgora(Date.now())
    ver()
    const t = setInterval(ver, 20000)
    return () => clearInterval(t)
  }, [])
  if (!agora || ultimo === undefined) return null // ainda a ler: nunca pisca por engano

  const fechado = ultimo ? diaFechado(Date.parse(ultimo)) : ''
  const devido = horaLx(agora) >= 18 ? dia(agora) : vespera(dia(agora)) // último dia que já devia estar fechado
  const falta = devido >= INICIO && fechado < devido
  const feito = fechado >= diaFechado(agora)
  const ontem = diaFechado(agora) !== dia(agora)
  return (
    <button type="button" disabled={feito || ocupado} className={`cv-btn am-fechar${falta ? ' falta' : ''}`}
      onClick={async () => { setOcupado(true); await fechar(); setAgora(Date.now()); setOcupado(false) }}>
      {feito ? 'Dia fechado' : ocupado ? 'A fechar…' : ontem ? 'Fechar o dia de ontem' : 'Fechar o dia'}
    </button>
  )
}
