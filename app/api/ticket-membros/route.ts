import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { podeUsarTicket } from '@/lib/ticketAcessoApi'

export const dynamic = 'force-dynamic'

// GET: fotógrafos e videógrafos para escolher o responsável pela venda.
// Só id e nome: quem entra com a palavra-passe do ticket não precisa de mais.
export async function GET(req: NextRequest) {
  const barrado = await podeUsarTicket(req)
  if (barrado) return barrado
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const { data, error } = await sb.from('freelancers').select('id, nome, status').order('order_index').order('nome')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const todos = data ?? []
  const campo = todos.filter(f => ['FOTOGRAFO', 'VIDEOGRAFO'].includes(String(f.status ?? '').toUpperCase()))
  return NextResponse.json({ membros: (campo.length ? campo : todos).map(f => ({ id: f.id, nome: f.nome })) })
}
