/* ============================================================
   /api/social-datas  (POST)
   Reutilizar uma story do calendário da Comunicação noutro dia.
   body: { item_id, data: 'AAAA-MM-DD' | null }   (null = volta ao dia original)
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
  if (b.data !== null && !/^\d{4}-\d{2}-\d{2}$/.test(String(b.data))) return NextResponse.json({ ok: false, error: 'Escolhe um dia.' }, { status: 400 })
  const { error } = b.data
    ? await db().from('social_datas').upsert({ item_id: id, data: b.data, atualizado_em: new Date().toISOString() })
    : await db().from('social_datas').delete().eq('item_id', id)
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  revalidatePath('/social-media')
  return NextResponse.json({ ok: true })
}
