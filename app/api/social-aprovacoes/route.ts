/* ============================================================
   /api/social-aprovacoes  (POST)
   O Rui aprova no calendário da Comunicação itens que não vivem
   na BD (ex.: stories do podcast, id «pc-AAAA-MM-DD»). Depois eu
   agendo-os no Meta Business Suite e gravo agendado_para/musica.
   body: { item_id, decisao: 'aprovado' | 'recusado' | null, alteracoes? }  (ou o antigo { aprovar })
   Serve para todos os itens do calendário: «Não aprovar» guarda as alterações pedidas.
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
  // decisao: 'aprovado' | 'recusado' (com alteracoes) | null (limpa). Compatível com o antigo { aprovar: boolean }.
  const dec = b.decisao === 'aprovado' || b.decisao === 'recusado' ? b.decisao : b.decisao === null ? null : b.aprovar === true ? 'aprovado' : b.aprovar === false ? null : undefined
  if (dec === undefined) return NextResponse.json({ ok: false, error: 'decisao' }, { status: 400 })
  const alt = typeof b.alteracoes === 'string' ? b.alteracoes.trim().slice(0, 4000) : ''
  if (dec === 'recusado' && !alt) return NextResponse.json({ ok: false, error: 'Escreve o que queres mudar.' }, { status: 400 })
  const q = dec
    ? db().from('social_aprovacoes').upsert({ item_id: id, approved_at: new Date().toISOString(), decisao: dec, alteracoes: dec === 'recusado' ? alt : null, alteracoes_feitas_em: null })
    : db().from('social_aprovacoes').delete().eq('item_id', id)
  const { error } = await q
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  revalidatePath('/social-media')
  return NextResponse.json({ ok: true })
}
