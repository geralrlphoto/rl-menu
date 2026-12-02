import { NextRequest, NextResponse } from 'next/server'
import { exigeAdmin } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

/**
 * Ponte entre as páginas de admin e o Supabase (ver lib/supabaseAdmin.ts).
 * Só admin (rl_auth) e só estas tabelas. As tabelas ficam trancadas para a
 * chave pública; aqui usa-se a chave de serviço, que nunca sai do servidor.
 */
const TABELAS = new Set([
  'crm_contacts',
  'crm_status_history',
  'crm_analises_reuniao',
  'crm_planos_melhoria',
  'crm_nps',
  'crm_opinioes',
  'eventos_2026',
  'portal_template_settings',
])

const PEDIDO = ['content-type', 'prefer', 'accept', 'range', 'range-unit', 'accept-profile', 'content-profile']
const RESPOSTA = ['content-type', 'content-range', 'preference-applied']

async function ponte(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const erro = exigeAdmin(req)
  if (erro) return erro

  const { path } = await ctx.params
  if (path.length !== 3 || path[0] !== 'rest' || path[1] !== 'v1' || !TABELAS.has(path[2])) {
    return NextResponse.json({ error: 'tabela_nao_permitida' }, { status: 403 })
  }

  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!chave) return NextResponse.json({ error: 'sem_chave_servico' }, { status: 500 })

  const headers: Record<string, string> = { apikey: chave, Authorization: `Bearer ${chave}` }
  for (const h of PEDIDO) {
    const v = req.headers.get(h)
    if (v) headers[h] = v
  }

  const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path[2]}${req.nextUrl.search}`, {
    method: req.method,
    headers,
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.text(),
    cache: 'no-store',
  })

  const out = new Headers()
  for (const h of RESPOSTA) {
    const v = r.headers.get(h)
    if (v) out.set(h, v)
  }
  const semCorpo = r.status === 204 || req.method === 'HEAD'
  return new NextResponse(semCorpo ? null : await r.arrayBuffer(), { status: r.status, headers: out })
}

export { ponte as GET, ponte as POST, ponte as PATCH, ponte as DELETE, ponte as HEAD }
