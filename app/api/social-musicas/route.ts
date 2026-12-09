/* ============================================================
   /api/social-musicas — biblioteca de músicas do Rui (links do YouTube)
   para os vídeos de 15 s das stories (calendário da Comunicação).
   GET: lista · POST { url }: junta (título/autor pelo oEmbed) · DELETE ?id=
   `livre`: null = por verificar; true = posso usar no vídeo; false = tem
   direitos comerciais (fica só para ouvir, não entra em vídeos).
   ============================================================ */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAdmin } from '@/lib/api-guard'

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

function youtubeId(url: string): string | null {
  const m = url.trim().match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/) || url.trim().match(/^([\w-]{11})$/)
  return m ? m[1] : null
}

export async function GET(req: NextRequest) {
  const b = exigeAdmin(req); if (b) return b
  const { data, error } = await db().from('social_musicas').select('id, youtube_id, titulo, autor, livre, nota').order('created_at', { ascending: false })
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, musicas: data })
}

export async function POST(req: NextRequest) {
  const b = exigeAdmin(req); if (b) return b
  const body = await req.json().catch(() => ({}))
  const id = youtubeId(String(body.url ?? ''))
  if (!id) return NextResponse.json({ ok: false, error: 'Link do YouTube inválido' }, { status: 400 })
  let titulo: string | null = null, autor: string | null = null
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`)
    if (r.ok) { const j = await r.json(); titulo = j.title ?? null; autor = j.author_name ?? null }
  } catch {}
  const { data, error } = await db().from('social_musicas').upsert({ youtube_id: id, titulo, autor }, { onConflict: 'youtube_id' }).select('id, youtube_id, titulo, autor, livre, nota').single()
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, musica: data })
}

export async function DELETE(req: NextRequest) {
  const b = exigeAdmin(req); if (b) return b
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ ok: false }, { status: 400 })
  const { error } = await db().from('social_musicas').delete().eq('id', id)
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
