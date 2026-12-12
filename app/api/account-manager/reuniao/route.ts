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

// GET: últimas ordens e o que a conversa ACCOUNT MANAGER respondeu a cada uma.
// Ao ler, a conversa junta a cada resposta `estado` ('feito' | 'espera_sim' | 'pendente') e `resultado` (texto).
export async function GET(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const [{ data, error }, { data: fecho, error: erroFecho }] = await Promise.all([
    db().from('account_manager_reunioes').select('id, created_at, respostas, notas_livres, lida_em')
      .order('created_at', { ascending: false }).limit(40),
    // último clique em "Fechar o dia"
    db().from('account_manager_reunioes').select('created_at').like('notas_livres', 'Fecha o dia:%')
      .order('created_at', { ascending: false }).limit(1),
  ])
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const ordens = (data ?? []).flatMap(x => {
    const base = { id: x.id, em: x.created_at, lida: x.lida_em }
    const linhas = (Array.isArray(x.respostas) ? x.respostas : []).map((r: any) => ({
      ...base, topico: r.topico ?? null, titulo: r.titulo ?? '', decisao: r.decisao ?? null, ordem: r.resposta ?? '',
      estado: r.estado ?? null, resultado: r.resultado ?? null, link: r.link ?? null,
    }))
    return x.notas_livres ? [...linhas, { ...base, topico: 'Outros', titulo: x.notas_livres, decisao: 'faz_tu', ordem: '', estado: null, resultado: null, link: null }] : linhas
  })
  return NextResponse.json({ ok: true, ordens, fecho: erroFecho ? undefined : fecho?.[0]?.created_at ?? null })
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
