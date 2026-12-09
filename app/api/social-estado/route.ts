/* ============================================================
   /api/social-estado  (POST)
   O Rui marca no calendário da Comunicação o estado de um item
   depois de o agendar/publicar no Instagram.
   body: { item_id, estado: 'agendado' | 'publicado' | null }   (null = voltar atrás)
   ============================================================ */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { revalidatePath } from 'next/cache'
import { exigeAdmin } from '@/lib/api-guard'

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function POST(req: NextRequest) {
  const bloqueio = exigeAdmin(req)
  if (bloqueio) return bloqueio
  const b = await req.json().catch(() => ({}))
  const id = typeof b.item_id === 'string' ? b.item_id.slice(0, 160) : ''
  if (!id) return NextResponse.json({ ok: false, error: 'item_id' }, { status: 400 })
  const estado = b.estado === 'agendado' || b.estado === 'publicado' ? b.estado : null
  const q = estado
    ? db().from('social_estado').upsert({ item_id: id, estado, atualizado_em: new Date().toISOString() })
    : db().from('social_estado').delete().eq('item_id', id)
  const { error } = await q
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  revalidatePath('/social-media')
  return NextResponse.json({ ok: true })
}
