import { NextRequest, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { createClient } from '@supabase/supabase-js'
import { eventoPreparacao } from '@/lib/preparacao'

// Registo das mensagens de WhatsApp enviadas a partir da ficha do evento
// (e do /photo). GET diz o que já foi enviado; POST regista um envio.
const EVENTOS = ['reuniao_preparacao', 'lembrete_briefing', 'lembrete_preparacao', 'prewedding_link', 'lembrete_marcar_prewedding', 'lembrete_prewedding', 'pedir_contrato', 'lembrete_contrato']
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const sb = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(req: NextRequest) {
  const eventoId = req.nextUrl.searchParams.get('eventoId') ?? ''
  if (!UUID_RE.test(eventoId)) return NextResponse.json({ error: 'eventoId inválido' }, { status: 400 })
  const ev = await eventoPreparacao(eventoId)
  if (!ev) return NextResponse.json({ ok: true, envios: [] })
  const { data, error } = await sb().from('eventos_whatsapp_envios').select('evento, created_at').eq('evento_id', ev.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, envios: data ?? [] })
}

export async function POST(req: NextRequest) {
  const { eventoId, evento } = await req.json().catch(() => ({}))
  if (!UUID_RE.test(eventoId ?? '') || !EVENTOS.includes(evento)) {
    return NextResponse.json({ error: 'pedido inválido' }, { status: 400 })
  }
  const ev = await eventoPreparacao(eventoId)
  if (!ev) return NextResponse.json({ error: 'evento não encontrado' }, { status: 404 })
  const { error } = await sb().from('eventos_whatsapp_envios')
    .upsert({ evento_id: ev.id, evento, created_at: new Date().toISOString() }, { onConflict: 'evento_id,evento' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  // Pedidos do contrato assinado: cada envio fica no histórico do evento
  // (eventos_whatsapp_envios só guarda o último de cada tipo)
  const HIST: Record<string, string> = {
    pedir_contrato: 'Pedido do contrato assinado enviado por WhatsApp',
    lembrete_contrato: 'Lembrete do contrato assinado enviado por WhatsApp',
  }
  if (HIST[evento]) {
    await sb().from('evento_historico')
      .insert({ evento_id: ev.id, referencia: ev.referencia ?? null, tipo: 'contrato', titulo: HIST[evento] })
      .then(({ error: e }) => { if (e) console.error('[evento-whatsapp] histórico', e.message) })
  }
  revalidateTag('photo-whatsapp', { expire: 0 })
  return NextResponse.json({ ok: true })
}
