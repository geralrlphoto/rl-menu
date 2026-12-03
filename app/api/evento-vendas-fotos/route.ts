import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAdmin } from '@/lib/api-guard'
import { ligarEncomendas, resumoVendas, CAMPOS_ENCOMENDA, CAMPOS_EVENTO, type Encomenda, type EventoMin } from '@/lib/vendasFotos'

export const dynamic = 'force-dynamic'

// Fotografias vendidas aos convidados, ligadas aos eventos (lib/vendasFotos.ts).
//   GET ?id=<evento_id>  → vendas de UM evento (ficha, secção Financeiro)
//   GET ?ano=2026        → vendas de todos os eventos do ano (/financas-gerais)

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const id = req.nextUrl.searchParams.get('id')
  const ano = req.nextUrl.searchParams.get('ano')
  if (!id && !ano) return NextResponse.json({ error: 'falta id ou ano' }, { status: 400 })
  const sb = db()

  // Eventos a considerar. Para um só evento, juntam-se os do mesmo dia (desempate).
  let eventos: EventoMin[] = []
  if (id) {
    const { data: ev } = await sb.from('eventos_2026').select(CAMPOS_EVENTO).eq('id', id).maybeSingle()
    if (!ev) return NextResponse.json({ error: 'evento não encontrado' }, { status: 404 })
    eventos = [ev as EventoMin]
    if (ev.data_evento) {
      const { data } = await sb.from('eventos_2026').select(CAMPOS_EVENTO).eq('data_evento', ev.data_evento)
      if (data?.length) eventos = data as EventoMin[]
    }
  } else {
    const { data } = await sb.from('eventos_2026').select(CAMPOS_EVENTO)
      .gte('data_evento', `${ano}-01-01`).lte('data_evento', `${ano}-12-31`)
    eventos = (data ?? []) as EventoMin[]
  }

  const { data: ords } = await sb.from('photo_orders').select(CAMPOS_ENCOMENDA).limit(5000)
  const ligadas = ligarEncomendas(eventos, (ords ?? []) as Encomenda[])

  if (id) {
    const lista = ligadas.get(id) ?? []
    return NextResponse.json({
      ...resumoVendas(lista),
      lista: lista.map(o => ({ pedido: o.pedido, nome: o.nome, formato: o.formato, fotos: Number(o.quantidade) || 0, valor: Number(o.subtotal) || 0, estado: o.estado })),
    })
  }

  const porEvento = eventos
    .map(e => ({ evento_id: e.id, cliente: e.cliente, referencia: e.referencia, data_evento: e.data_evento, ...resumoVendas(ligadas.get(e.id) ?? []) }))
    .filter(r => r.encomendas > 0)
  return NextResponse.json({ eventos: porEvento })
}
