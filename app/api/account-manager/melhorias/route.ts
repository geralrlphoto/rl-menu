import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAdmin } from '@/lib/api-guard'

/* Melhoramentos do negócio. As recomendações e as notas são escritas pela
   conversa ACCOUNT MANAGER (tabela account_manager_melhorias); a página só
   mostra e deixa o Rui mudar o estado. */

export const dynamic = 'force-dynamic'

function db() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

export async function GET(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const { data, error } = await db().from('account_manager_melhorias').select('*').order('created_at').limit(200)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, melhorias: data ?? [] })
}

// PATCH { id, estado }
const ESTADOS = ['sugerida', 'aceite', 'em_curso', 'feita', 'recusada']
export async function PATCH(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const b = await req.json().catch(() => ({}))
  if (!/^[0-9a-f-]{36}$/i.test(b?.id ?? '') || !ESTADOS.includes(b?.estado)) return NextResponse.json({ error: 'pedido inválido' }, { status: 400 })
  const { data, error } = await db().from('account_manager_melhorias')
    .update({ estado: b.estado, estado_em: new Date().toISOString() }).eq('id', b.id).select('*').maybeSingle()
  if (error || !data) return NextResponse.json({ error: error?.message ?? 'não encontrado' }, { status: error ? 500 : 404 })
  return NextResponse.json({ ok: true, melhoria: data })
}
