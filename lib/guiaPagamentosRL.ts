// O que o guia de orçamento mostra da RL: o valor contratado e os pagamentos, lidos do portal.
// Mesmas regras da página Pagamentos (PagamentosRL.tsx): só contam os confirmados; adjudicação 400 €,
// reforço 80% do resto até 2 dias antes, final os restantes 20%; o total pago preenche as fases por ordem.

const ADJ = 400
const cent = (n: number) => Math.round(n * 100) / 100
const NOMES: Record<string, string> = { 'ADJUDICAÇÃO': 'Adjudicação', 'REFORÇO': 'Reforço', 'FINAL': 'Pagamento final' }

export type PagamentoGuia = { n: string; v: number; d: string; ok: boolean; q?: string }
export type GuiaRL = { valor: number; certo: boolean; foto: boolean; video: boolean; pag: PagamentoGuia[] }

export function guiaPagamentosRL(x: {
  total: number; foto: boolean; video: boolean; dataEvento: string
  pagamentos: { fase_pagamento: string[] | string | null; valor_liquidado: number | string | null; data_pagamento: string | null }[]
}): GuiaRL | null {
  const feitos: PagamentoGuia[] = x.pagamentos.filter(p => Number(p.valor_liquidado)).map(p => {
    const fases = Array.isArray(p.fase_pagamento) ? p.fase_pagamento : p.fase_pagamento ? [p.fase_pagamento] : []
    return { n: fases.map(f => NOMES[f] ?? f).join(' e ') || 'Pagamento', v: Number(p.valor_liquidado), d: String(p.data_pagamento ?? '').slice(0, 10), ok: true }
  })
  const pago = cent(feitos.reduce((s, p) => s + p.v, 0))
  if (!(x.total > 0) && !(pago > 0)) return null

  const pag = [...feitos]
  if (x.total > 0) {
    const adj = Math.min(ADJ, x.total), resto = Math.max(0, x.total - adj), reforco = cent(resto * 0.8)
    let limite = ''
    if (/^\d{4}-\d{2}-\d{2}$/.test(x.dataEvento)) { const d = new Date(x.dataEvento + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 2); limite = d.toISOString().slice(0, 10) }
    let cobre = pago
    for (const f of [
      { n: 'Adjudicação', v: adj, d: '', q: 'na assinatura do contrato' },
      { n: 'Reforço', v: reforco, d: limite, q: 'até 2 dias antes' },
      { n: 'Pagamento final', v: cent(resto - reforco), d: '', q: 'no final' },
    ]) {
      const falta = cent(f.v - Math.max(0, cobre)); cobre -= f.v
      if (falta > 0) pag.push({ ...f, v: falta, ok: false })
    }
  }
  // Sem valor total no portal, conta o que já pagaram
  return { valor: Math.max(x.total, pago), certo: x.total > 0, foto: x.foto, video: x.video, pag }
}
