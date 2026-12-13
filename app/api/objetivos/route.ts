import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAdmin } from '@/lib/api-guard'
import { medirAno } from '@/lib/objetivos'
import { METRICAS } from '@/app/objetivos/metricas'

export const dynamic = 'force-dynamic'

// Objetivos do ano (tabela objetivos) e os números reais que os medem (lib/objetivos.ts).
//   GET ?ano=2026 · POST { ano, metrica, label, target, unidade?, valor_manual? } · PATCH { id, ... } · DELETE ?id=

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const CAMPOS = 'id, label, target, ano, metrica, unidade, valor_manual'
const erro = (msg: string, status = 400) => NextResponse.json({ error: msg }, { status })

/** Campos validados de um objetivo, ou a mensagem de erro. */
function ler(b: any) {
  const label = String(b.label ?? '').trim().slice(0, 80)
  const target = Number(b.target)
  if (!label) return 'Falta o nome do objetivo.'
  if (!(target > 0)) return 'A meta tem de ser maior do que zero.'
  if (b.metrica !== 'manual' && !METRICAS.some(m => m.id === b.metrica)) return 'Escolhe o que queres medir.'
  const manual = b.metrica === 'manual'
  return {
    label, target, metrica: b.metrica as string,
    unidade: manual ? (['eur', 'pct'].includes(b.unidade) ? b.unidade : 'num') : null,
    valor_manual: manual ? Number(b.valor_manual) || 0 : null,
    updated_at: new Date().toISOString(),
  }
}

export async function GET(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const ano = Number(req.nextUrl.searchParams.get('ano')) || new Date().getFullYear()
  try {
    const sb = db()
    const [{ data, error }, medido] = await Promise.all([
      sb.from('objetivos').select(CAMPOS).eq('ano', ano).order('created_at').order('id'),
      medirAno(sb, ano),
    ])
    if (error) throw new Error(error.message)
    return NextResponse.json({ ano, objetivos: data, ...medido })
  } catch (e: any) {
    console.error('[objetivos GET]', e)
    return erro(e?.message ?? 'erro interno', 500)
  }
}

export async function POST(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const b = await req.json(), linha = ler(b), ano = Number(b.ano)
  if (typeof linha === 'string') return erro(linha)
  if (!(ano >= 2026 && ano <= 2100)) return erro('Ano inválido.')
  const { data, error } = await db().from('objetivos').insert({ ...linha, id: crypto.randomUUID(), ano }).select(CAMPOS).single()
  return error ? erro(error.message, 500) : NextResponse.json({ objetivo: data })
}

export async function PATCH(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const b = await req.json(), linha = ler(b)
  if (!b.id) return erro('Falta o id.')
  if (typeof linha === 'string') return erro(linha)
  const { data, error } = await db().from('objetivos').update(linha).eq('id', b.id).select(CAMPOS).single()
  return error ? erro(error.message, 500) : NextResponse.json({ objetivo: data })
}

export async function DELETE(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return erro('Falta o id.')
  const { error } = await db().from('objetivos').delete().eq('id', id)
  return error ? erro(error.message, 500) : NextResponse.json({ ok: true })
}
