/* ============================================================
   /api/social-aprovacoes  (POST)
   O Rui aprova no calendário da Comunicação itens que não vivem
   na BD (ex.: stories do podcast, id «pc-AAAA-MM-DD»). Depois eu
   agendo-os no Meta Business Suite e gravo agendado_para/musica.
   body: { item_id, aprovar: boolean }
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
  const id = typeof b.item_id === 'string' ? b.item_id.slice(0, 120) : ''
  if (!id) return NextResponse.json({ ok: false, error: 'item_id' }, { status: 400 })
  const q = b.aprovar
    ? db().from('social_aprovacoes').upsert({ item_id: id, approved_at: new Date().toISOString() })
    : db().from('social_aprovacoes').delete().eq('item_id', id)
  const { error } = await q
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  revalidatePath('/social-media')
  return NextResponse.json({ ok: true })
}
