import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAdmin } from '@/lib/api-guard'

/* ============================================================
   /api/account-manager/reuniao
   Ata da reunião por voz do Account Manager (sem custos: a voz e o
   ditado são do próprio browser). O Claude Code lê as atas por ler
   quando o Rui diz "lê a reunião" e executa o que lá estiver.
   ============================================================ */

export const dynamic = 'force-dynamic'

function db() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

// GET: última ata (para a página mostrar se já foi lida)
export async function GET(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const { data, error } = await db().from('account_manager_reunioes')
    .select('id, created_at, respostas, notas_livres, lida_em')
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, reuniao: data ?? null })
}

// POST { nota_id, respostas: [{ titulo, resposta }], notas_livres }
export async function POST(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const b = await req.json().catch(() => ({}))
  const respostas = (Array.isArray(b.respostas) ? b.respostas : [])
    .map((r: any) => ({ titulo: String(r?.titulo ?? '').slice(0, 300), resposta: String(r?.resposta ?? '').trim().slice(0, 4000) }))
    .filter((r: { titulo: string }) => r.titulo)
  const notas = String(b.notas_livres ?? '').trim().slice(0, 8000) || null
  if (!respostas.some((r: { resposta: string }) => r.resposta) && !notas) {
    return NextResponse.json({ error: 'A reunião não tem respostas.' }, { status: 400 })
  }
  const { data, error } = await db().from('account_manager_reunioes')
    .insert({ nota_id: b.nota_id || null, respostas, notas_livres: notas })
    .select('id, created_at').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, reuniao: data })
}
