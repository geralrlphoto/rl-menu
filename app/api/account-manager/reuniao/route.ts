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

// DELETE ?id= : o botão "desfazer" apaga a decisão, se o Claude ainda não a leu
export async function DELETE(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const id = req.nextUrl.searchParams.get('id') ?? ''
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'id inválido' }, { status: 400 })
  const { error } = await db().from('account_manager_reunioes').delete().eq('id', id).is('lida_em', null)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

// POST { nota_id, respostas: [{ topico, titulo, decisao, resposta, link }], notas_livres }
// decisao: 'tratado' | 'por_tratar' | 'faz_tu' | 'eu_faco' (botões da página)
const DECISOES = ['tratado', 'por_tratar', 'faz_tu', 'eu_faco']
export async function POST(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const b = await req.json().catch(() => ({}))
  const respostas = (Array.isArray(b.respostas) ? b.respostas : []).slice(0, 300)
    .map((r: any) => ({
      topico: String(r?.topico ?? '').slice(0, 80) || null,
      titulo: String(r?.titulo ?? '').slice(0, 300),
      decisao: DECISOES.includes(r?.decisao) ? r.decisao : null,
      resposta: String(r?.resposta ?? '').trim().slice(0, 4000),
      link: typeof r?.link === 'string' ? r.link.slice(0, 300) : null,
    }))
    .filter((r: { titulo: string; decisao: string | null; resposta: string }) => r.titulo && (r.decisao || r.resposta))
  const notas = String(b.notas_livres ?? '').trim().slice(0, 8000) || null
  if (!respostas.length && !notas) {
    return NextResponse.json({ error: 'A reunião não tem respostas.' }, { status: 400 })
  }
  const { data, error } = await db().from('account_manager_reunioes')
    .insert({ nota_id: b.nota_id || null, respostas, notas_livres: notas })
    .select('id, created_at').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, reuniao: data })
}
