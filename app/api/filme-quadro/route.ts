// Imagem limpa (sem o texto da capa) de um filme do portal, para O Nosso Filme em versão cinema.
// Tira-se uma vez por vídeo no browser dos noivos e fica guardada em
// portal-images/filme-quadros/<REF>/<id do Vimeo>.jpg; depois o portal lê-a diretamente.
//
// GET  ?ref=CAS_xxx&v=<id>&h=<código>  → o ficheiro do vídeo (por esta rota, para o browser poder
//      tirar a imagem), com pedidos por partes. Só com sessão deste casamento e vídeo no portal.
// POST ?ref=CAS_xxx&v=<id>  (corpo: JPEG) → guarda a imagem.

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAcessoRef } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

type Ficheiro = { quality?: string; height?: number; link?: string }
const chave = () => process.env.VIMEO_TOKEN?.trim().replace(/^["']|["']$/g, '').replace(/^bearer\s+/i, '')
const sb = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const valido = (ref: string, id: string) => /^[A-Z]{3}_[0-9A-Z_]{3,30}$/i.test(ref) && /^\d{6,12}$/.test(id)

async function noPortal(ref: string, id: string) {
  const { data: p } = await sb().from('portais').select('settings').ilike('referencia', ref).maybeSingle()
  const s = (p?.settings ?? {}) as Record<string, unknown>
  const porEstrear = String(s.wedding_film_url ?? '').includes(id) && Date.parse(String(s.wedding_film_estreia ?? '')) > Date.now()
  return !porEstrear && new RegExp(`vimeo\\.com/(?:video/)?${id}(?!\\d)`).test(JSON.stringify(s))
}

// Link do ficheiro mais perto de 1080p (guardado uns minutos: o browser pede o vídeo por partes)
const links = new Map<string, { link: string; ate: number }>()
async function linkDe(id: string): Promise<string | null> {
  const c = links.get(id); if (c && c.ate > Date.now()) return c.link
  const token = chave(); if (!token) return null
  const r = await fetch(`https://api.vimeo.com/videos/${id}?fields=download`, {
    headers: { Authorization: `bearer ${token}`, Accept: 'application/vnd.vimeo.*+json;version=3.4' }, cache: 'no-store', signal: AbortSignal.timeout(8000),
  })
  if (!r.ok) return null
  const { download } = (await r.json()) as { download?: Ficheiro[] | null }
  const lista = (download ?? []).filter(f => f.link && f.quality !== 'source' && f.height)
  const f = lista.sort((a, b) => Math.abs((a.height ?? 0) - 1080) - Math.abs((b.height ?? 0) - 1080))[0]
  if (!f?.link) return null
  links.set(id, { link: f.link, ate: Date.now() + 20 * 60e3 })
  return f.link
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams
  const ref = q.get('ref') ?? '', id = q.get('v') ?? ''
  if (!valido(ref, id)) return NextResponse.json({ error: 'Vídeo inválido.' }, { status: 400 })
  const negado = await exigeAcessoRef(req, ref, { equipa: true }); if (negado) return negado
  if (!(await noPortal(ref, id))) return NextResponse.json({ error: 'Vídeo não está no portal.' }, { status: 404 })
  const link = await linkDe(id)
  if (!link) return NextResponse.json({ error: 'Sem ficheiro.' }, { status: 404 })
  const range = req.headers.get('range')
  const up = await fetch(link, { headers: range ? { Range: range } : {}, cache: 'no-store' })
  if (!up.ok && up.status !== 206) return NextResponse.json({ error: 'Vimeo' }, { status: 502 })
  const h = new Headers({ 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, no-store' })
  for (const k of ['content-length', 'content-range']) { const v = up.headers.get(k); if (v) h.set(k, v) }
  return new NextResponse(up.body, { status: up.status, headers: h })
}

export async function POST(req: NextRequest) {
  const q = req.nextUrl.searchParams
  const ref = q.get('ref') ?? '', id = q.get('v') ?? ''
  if (!valido(ref, id)) return NextResponse.json({ error: 'Vídeo inválido.' }, { status: 400 })
  const negado = await exigeAcessoRef(req, ref, { equipa: true }); if (negado) return negado
  const corpo = Buffer.from(await req.arrayBuffer())
  if (corpo.length < 5_000 || corpo.length > 3_000_000 || corpo[0] !== 0xff || corpo[1] !== 0xd8) return NextResponse.json({ error: 'Imagem inválida.' }, { status: 400 })
  if (!(await noPortal(ref, id))) return NextResponse.json({ error: 'Vídeo não está no portal.' }, { status: 404 })
  const { error } = await sb().storage.from('portal-images').upload(`filme-quadros/${ref.toUpperCase()}/${id}.jpg`, corpo, { contentType: 'image/jpeg', upsert: true, cacheControl: '31536000' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
