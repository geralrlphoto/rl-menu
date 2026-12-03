import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAdmin } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

// GET /api/evento-vendas-fotos?id=<evento_id>
// Fotografias vendidas aos convidados (photo_orders) de UM casamento, para a
// secção Financeiro da ficha. As encomendas quase nunca trazem a referência do
// casamento, por isso liga-se pela data + nome dos noivos (como o robô das fotos):
//   1. referência igual → é deste casamento;
//   2. mesma data e, entre os eventos dessa data, este é o ÚNICO que partilha
//      mais palavras com o nome escrito na encomenda (ou é o único nessa data).
// Encomendas em "Aguardar" sem comprovativo (por pagar) não contam como vendidas.

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const semAcentos = (s: any) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const normRef = (s: any) => semAcentos(s).replace(/[^a-z0-9]/g, '')
const GENERICAS = new Set(['batizado', 'batismo', 'casamento', 'noivos'])
const palavras = (s: any) => new Set(semAcentos(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !GENERICAS.has(w)))

// Qualquer data ("2026-07-31", "31 / 07 / 2026", "31/07/2026") → "AAAAMMDD".
const dkey = (s: any): string => {
  const g = String(s ?? '').match(/\d+/g)
  if (!g || g.length < 3) return ''
  let y: string, mo: string, d: string
  if (g[0].length === 4) { y = g[0]; mo = g[1]; d = g[2] } else { d = g[0]; mo = g[1]; y = g[2] }
  if (y.length !== 4) return ''
  return y + mo.padStart(2, '0').slice(-2) + d.padStart(2, '0').slice(-2)
}

export async function GET(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'falta id' }, { status: 400 })
  const sb = db()

  const { data: ev } = await sb.from('eventos_2026')
    .select('id, cliente, referencia, data_evento, nome_crianca').eq('id', id).maybeSingle()
  if (!ev) return NextResponse.json({ error: 'evento não encontrado' }, { status: 404 })
  const dk = dkey(ev.data_evento)

  // Outros eventos no mesmo dia (para desempatar quando há vários casamentos).
  let mesmoDia: any[] = [ev]
  if (ev.data_evento) {
    const { data } = await sb.from('eventos_2026')
      .select('id, cliente, nome_crianca').eq('data_evento', ev.data_evento)
    if (data?.length) mesmoDia = data
  }

  const { data: ords } = await sb.from('photo_orders')
    .select('pedido, nome, noivos, data_casamento, referencia, formato, quantidade, subtotal, total, estado, comprovativo_url')
    .limit(2000)

  const refEv = normRef(ev.referencia)
  const doEvento = (o: any): boolean => {
    const ro = normRef(o.referencia)
    if (ro) return !!refEv && ro === refEv
    if (!dk || dkey(o.data_casamento) !== dk) return false
    if (mesmoDia.length <= 1) return true
    const pw = palavras(o.noivos)
    const pontos = mesmoDia.map(e => ({
      id: e.id,
      n: [...palavras(`${e.cliente ?? ''} ${e.nome_crianca ?? ''}`)].filter(w => pw.has(w)).length,
    }))
    const max = Math.max(...pontos.map(p => p.n))
    if (max === 0) return false
    const melhores = pontos.filter(p => p.n === max)
    return melhores.length === 1 && melhores[0].id === ev.id
  }

  const vendidas = (ords ?? [])
    .filter(doEvento)
    .filter(o => !(o.estado === 'Aguardar' && !o.comprovativo_url))

  const num = (v: any) => Number(v) || 0
  return NextResponse.json({
    encomendas: vendidas.length,
    fotos: vendidas.reduce((s, o) => s + num(o.quantidade), 0),
    valor: Math.round(vendidas.reduce((s, o) => s + num(o.subtotal), 0) * 100) / 100,
    lista: vendidas.map(o => ({ pedido: o.pedido, nome: o.nome, formato: o.formato, fotos: num(o.quantidade), valor: num(o.subtotal), estado: o.estado })),
  })
}
