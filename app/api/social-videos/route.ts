/* ============================================================
   /api/social-videos — pedidos de vídeo de 15 s a partir de uma story
   (imagem + intervalo de música escolhido pelo Rui no calendário).
   GET ?item_id= · POST { item_id, imagem, musica_id, inicio_seg }
   O vídeo é feito no PC (rui insta - graficos/story_video/fazer_videos.py),
   que sobe o mp4 para o bucket social-videos e marca estado='feito'.
   ============================================================ */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAdmin } from '@/lib/api-guard'

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const CAMPOS = 'item_id, imagem, musica_id, inicio_seg, duracao_seg, estado, video_url, erro, pedido_em, feito_em'

export async function GET(req: NextRequest) {
  const b = exigeAdmin(req); if (b) return b
  const item = req.nextUrl.searchParams.get('item_id')
  if (!item) return NextResponse.json({ ok: false }, { status: 400 })
  const { data } = await db().from('social_videos_pedidos').select(CAMPOS).eq('item_id', item).maybeSingle()
  return NextResponse.json({ ok: true, pedido: data })
}

export async function POST(req: NextRequest) {
  const b = exigeAdmin(req); if (b) return b
  const x = await req.json().catch(() => ({}))
  const item = typeof x.item_id === 'string' ? x.item_id.slice(0, 160) : ''
  const imagem = typeof x.imagem === 'string' ? x.imagem.slice(0, 400) : ''
  const inicio = Math.max(0, Number(x.inicio_seg) || 0)
  if (!item || !imagem || !x.musica_id) return NextResponse.json({ ok: false, error: 'dados em falta' }, { status: 400 })
  const { data, error } = await db().from('social_videos_pedidos').upsert({
    item_id: item, imagem, musica_id: x.musica_id, inicio_seg: inicio, duracao_seg: Math.min(90, Math.max(3, Math.round(Number(x.duracao_seg) || 15))),   // intervalo escolhido pelo Rui (início → fim)
    estado: 'pedido', video_url: null, erro: null, pedido_em: new Date().toISOString(), feito_em: null,
  }).select(CAMPOS).single()
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, pedido: data })
}
