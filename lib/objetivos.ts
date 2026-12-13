// Contas dos Objetivos (/objetivos). A faturação e o lucro usam a mesma regra de
// /financas-gerais, para os números baterem certo nos dois sítios (e no Account Manager).

import { ligarEncomendas, resumoVendas, CAMPOS_ENCOMENDA, type Encomenda, type EventoMin } from './vendasFotos'

type Linha = Record<string, any>
const num = (v: any) => Number(v) || 0
const doze = () => Array<number>(12).fill(0)
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

/** Mês 0 a 11 se a data for desse ano, senão -1. */
const mesDe = (data: any, ano: number) => {
  const s = String(data ?? '')
  const m = Number(s.slice(5, 7)) - 1
  return s.startsWith(`${ano}-`) && m >= 0 && m < 12 ? m : -1
}

export const ehCasamento = (e: Linha) => /casamento/i.test(String(e.tipo_evento ?? ''))

const CAMPOS = 'id, cliente, referencia, nome_crianca, data_evento, tipo_evento, valor_video, valor_liquido, video_estado'

/** Faturação, lucro e fotografias vendidas por mês, com os eventos desse ano em diante. */
export async function contasDoAno(sb: any, ano: number) {
  const [evs, portais, ords, fin] = await Promise.all([
    sb.from('eventos_2026').select(CAMPOS).gte('data_evento', `${ano}-01-01`).order('data_evento'),
    sb.from('portais').select('referencia, f:settings->>valor_fotografo, v:settings->>valor_videografo, ed:settings->>valor_editor_video, po:settings->>valor_portes_fotos, im:settings->>valor_impressao_fotos'),
    sb.from('photo_orders').select(CAMPOS_ENCOMENDA).limit(5000),
    sb.from('financas_gerais').select('tipo, mes, valor').eq('ano', ano),
  ])
  for (const r of [evs, portais, ords, fin]) if (r.error) throw new Error(r.error.message)

  const custos = new Map<string, Linha>((portais.data as Linha[]).map(p => [String(p.referencia ?? '').toUpperCase(), p]))
  const receitaDe = (e: Linha) => {
    const c = custos.get(String(e.referencia ?? '').toUpperCase())
    const pago = num(c?.f) + num(c?.v) + num(c?.ed)
    const equipa = pago || Math.max(0, num(e.valor_video) - num(e.valor_liquido))
    const liquido = e.valor_liquido ?? num(e.valor_video) - equipa
    return { receita: Math.max(0, num(liquido) + equipa), equipa, fotos: num(c?.po) + num(c?.im) }
  }

  const eventos = evs.data as Linha[]
  const doAno = eventos.filter(e => mesDe(e.data_evento, ano) >= 0)
  const faturacao = doze(), lucro = doze(), fotos = doze()
  for (const e of doAno) {
    const m = mesDe(e.data_evento, ano), r = receitaDe(e)
    faturacao[m] += r.receita
    lucro[m] += r.receita - r.equipa - r.fotos
  }
  const vendas = ligarEncomendas(doAno as EventoMin[], ords.data as Encomenda[])
  for (const e of doAno) {
    const v = resumoVendas(vendas.get(e.id) ?? []).valor, m = mesDe(e.data_evento, ano)
    fotos[m] += v; faturacao[m] += v; lucro[m] += v
  }
  for (const f of fin.data as Linha[]) {
    const m = MESES.indexOf(f.mes)
    if (m < 0) continue
    if (f.tipo === 'receita') { faturacao[m] += num(f.valor); lucro[m] += num(f.valor) }
    else lucro[m] -= num(f.valor)
  }
  return { eventos, doAno, faturacao, lucro, fotos, receitaDe }
}

/** Uma medida: valores por mês. Com `d`, é uma razão (n a dividir por d). */
export type Medida = { n: number[]; d?: number[] }

// Junta as várias maneiras de escrever a origem da lead ("Casamentos.pt (email)", "Instagram/Facebook"...)
const origem = (s: any) => {
  const t = String(s ?? '').toLowerCase()
  if (/indica|recomenda/.test(t)) return 'Indicação'
  if (/casamentos\.pt/.test(t)) return 'Casamentos.pt'
  if (/instagram|facebook|tiktok/.test(t)) return 'Redes sociais'
  if (/web|site|google/.test(t)) return 'Site'
  return 'Outra'
}

export async function medirAno(sb: any, ano: number) {
  const [contas, pag, crm, hist, alb] = await Promise.all([
    contasDoAno(sb, ano),
    sb.from('pagamentos_noivos').select('valor_liquidado, fase_pagamento, data_pagamento, data_casamento, created_at'),
    sb.from('crm_contacts').select('status, data_entrada, data_fecho, data_casamento, como_chegou'),
    sb.from('video_estado_historico').select('referencia, criado_em').eq('estado', 'Entregue').order('criado_em'),
    sb.from('albuns_casamento').select('status'),
  ])
  for (const r of [pag, crm, hist, alb]) if (r.error) throw new Error(r.error.message)
  const { eventos, doAno, faturacao, lucro, fotos, receitaDe } = contas

  const recebido = doze(), casamentos = doze(), valorCasamentos = doze(), leads = doze(), leadsFechadas = doze(), contratos = doze(), videos = doze()
  // Conversão: leads com casamento neste ano, seja quando for que entraram
  const paraOAno = doze(), paraOAnoFechadas = doze()
  const fases: Record<string, number> = {}
  for (const p of pag.data as Linha[]) {
    const m = mesDe(p.data_pagamento ?? p.created_at, ano)
    if (m < 0) continue
    recebido[m] += num(p.valor_liquidado)
    const f = String(p.fase_pagamento ?? '').toUpperCase()   // a coluna é uma lista
    const k = f.includes('ADJ') ? 'Adjudicação' : f.includes('REFOR') ? 'Reforço' : f.includes('FINAL') ? 'Final' : 'Sem fase'
    fases[k] = (fases[k] ?? 0) + num(p.valor_liquidado)
  }
  for (const e of doAno.filter(ehCasamento)) {
    const m = mesDe(e.data_evento, ano)
    casamentos[m]++
    valorCasamentos[m] += receitaDe(e).receita
  }
  const origens: Record<string, { leads: number; fechadas: number }> = {}
  for (const l of crm.data as Linha[]) {
    const fechou = l.status === 'Fechou', m = mesDe(l.data_entrada, ano)
    if (m >= 0) {
      leads[m]++
      if (fechou) leadsFechadas[m]++
      const o = origens[origem(l.como_chegou)] ??= { leads: 0, fechadas: 0 }
      o.leads++
      if (fechou) o.fechadas++
    }
    const c = mesDe(l.data_casamento, ano)
    if (c >= 0) { paraOAno[c]++; if (fechou) paraOAnoFechadas[c]++ }
    const f = fechou ? mesDe(l.data_fecho ?? l.data_entrada, ano) : -1
    if (f >= 0) contratos[f]++
  }
  // Vídeos dos eventos do ano já entregues, no mês da entrega (sem registo da data, no mês do evento)
  const entregueEm = new Map<string, string>()
  for (const h of hist.data as Linha[]) entregueEm.set(String(h.referencia).toUpperCase(), h.criado_em)
  const comVideo = doAno.filter(e => e.video_estado !== 'S/SERVIÇO' && (num(e.valor_video) > 0 || e.video_estado))
  const entregues = comVideo.filter(e => e.video_estado === 'Entregue')
  for (const e of entregues) {
    const m = mesDe(entregueEm.get(String(e.referencia).toUpperCase()), ano)
    videos[m >= 0 ? m : mesDe(e.data_evento, ano)]++
  }

  const medidas: Record<string, Medida> = {
    faturacao: { n: faturacao }, lucro: { n: lucro }, recebido: { n: recebido }, fotos: { n: fotos },
    casamentos: { n: casamentos }, valor_medio: { n: valorCasamentos, d: casamentos },
    leads: { n: leads }, contratos: { n: contratos }, conversao: { n: paraOAnoFechadas.map(x => x * 100), d: paraOAno },
    videos: { n: videos },
  }

  const anos: Record<string, { n: number; valor: number }> = {}
  for (const e of eventos.filter(ehCasamento)) {
    const a = anos[String(e.data_evento).slice(0, 4)] ??= { n: 0, valor: 0 }
    a.n++
    a.valor += receitaDe(e).receita
  }
  return {
    medidas,
    negocio: {
      fases, origens, anos, leadsFechadas,
      videos: { feitos: entregues.length, total: comVideo.length },
      albuns: { feitos: (alb.data as Linha[]).filter(a => a.status === 'ENTREGUE').length, total: alb.data.length },
    },
  }
}
