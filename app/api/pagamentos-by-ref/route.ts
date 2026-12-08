import { NextResponse } from 'next/server'
import { exigeAcessoRef, ehAdmin } from '@/lib/api-guard'
import { createClient } from '@supabase/supabase-js'

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

function refVariants(ref: string): string[] {
  const variants = new Set<string>([ref])
  variants.add(ref.replace(/_(\d{2})_RL/, (_: string, yr: string) => `_0${yr}_RL`))
  variants.add(ref.replace(/_0(\d{2})_RL/, (_: string, yr: string) => `_${yr}_RL`))
  return Array.from(variants)
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const ref = searchParams.get('ref')
  if (!ref) return NextResponse.json({ payments: [] })
  const bloqueio = await exigeAcessoRef(req, ref) // admin ou os próprios noivos
  if (bloqueio) return bloqueio

  const variants = refVariants(ref)

  const { data, error } = await db()
    .from('pagamentos_noivos')
    .select('id, nome_noivos, referencia, data_casamento, data_pagamento, fase_pagamento, metodo_pagamento, valor_liquidado, atualizado, confirmado, created_at')
    .in('referencia', variants)
    .order('created_at', { ascending: true })

  if (error) return NextResponse.json({ payments: [] })

  // Os noivos só veem (e o portal só conta) os pagamentos já confirmados por nós.
  // ?pendentes=1 (página Registar Pagamento): também os por confirmar, marcados
  // com confirmado=false, para não os voltarem a registar a pensar que falhou.
  const comPendentes = searchParams.get('pendentes') === '1'
  const visiveis = ehAdmin(req) || comPendentes ? (data ?? []) : (data ?? []).filter(row => row.confirmado)
  const payments = visiveis.map(row => ({
    id:               row.id,
    nome_noivos:      row.nome_noivos,
    referencia:       row.referencia,
    data_casamento:   row.data_casamento,
    data_pagamento:   row.data_pagamento,
    fase_pagamento:   Array.isArray(row.fase_pagamento) ? row.fase_pagamento : (row.fase_pagamento ? [row.fase_pagamento] : []),
    metodo_pagamento: Array.isArray(row.metodo_pagamento) ? row.metodo_pagamento : (row.metodo_pagamento ? [row.metodo_pagamento] : []),
    valor_liquidado:  row.valor_liquidado,
    atualizado:       row.atualizado,
    confirmado:       row.confirmado ?? false,
    created_at:       row.created_at,
  }))

  return NextResponse.json({ payments })
}
