// Imagem limpa (sem o texto da capa) de um filme do portal, para O Nosso Filme em versão cinema.
// A capa do Vimeo costuma ter os nomes escritos e a conta não dá os ficheiros pela API, por isso
// usa-se uma imagem do vídeo gerada pelo Vimeo: uma automática que já exista ou, se não houver,
// uma criada a 30% do vídeo SEM ficar ativa (a capa não muda). Fica guardada uma vez em
// portal-images/filme-quadros/<REF>/<id do Vimeo>.jpg e depois o portal lê-a diretamente.
//
// GET ?ref=CAS_xxx&v=<id> → { img } (só com sessão deste casamento e vídeo no portal)

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAcessoRef } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

type Tam = { width: number; link: string }
type Pic = { uri: string; active: boolean; type?: string; sizes?: Tam[] }
const chave = () => process.env.VIMEO_TOKEN?.trim().replace(/^["']|["']$/g, '').replace(/^bearer\s+/i, '')
const sb = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const valido = (ref: string, id: string) => /^[A-Z]{3}_[0-9A-Z_]{3,30}$/i.test(ref) && /^\d{6,12}$/.test(id)

async function noPortal(ref: string, id: string) {
  const { data: p } = await sb().from('portais').select('settings').ilike('referencia', ref).maybeSingle()
  const s = (p?.settings ?? {}) as Record<string, unknown>
  const porEstrear = String(s.wedding_film_url ?? '').includes(id) && Date.parse(String(s.wedding_film_estreia ?? '')) > Date.now()
  return !porEstrear && new RegExp(`vimeo\\.com/(?:video/)?${id}(?!\\d)`).test(JSON.stringify(s))
}

const maior = (p?: Pic) => p?.sizes?.slice().sort((a, b) => b.width - a.width)[0]?.link

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams
  const ref = (q.get('ref') ?? '').toUpperCase(), id = q.get('v') ?? ''
  if (!valido(ref, id)) return NextResponse.json({ error: 'Vídeo inválido.' }, { status: 400 })
  const negado = await exigeAcessoRef(req, ref, { equipa: true }); if (negado) return negado
  if (!(await noPortal(ref, id))) return NextResponse.json({ error: 'Vídeo não está no portal.' }, { status: 404 })
  const token = chave(); if (!token) return NextResponse.json({ error: 'Sem chave do Vimeo.' }, { status: 500 })
  const H = { Authorization: `bearer ${token}`, Accept: 'application/vnd.vimeo.*+json;version=3.4', 'Content-Type': 'application/json' }

  const r = await fetch(`https://api.vimeo.com/videos/${id}?fields=duration,pictures.uri`, { headers: H, cache: 'no-store' })
  if (!r.ok) return NextResponse.json({ error: `Vimeo ${r.status}` }, { status: 502 })
  const v = await r.json() as { duration?: number }
  const l = await fetch(`https://api.vimeo.com/videos/${id}/pictures?per_page=50`, { headers: H, cache: 'no-store' })
  const lista = l.ok ? ((await l.json()) as { data?: Pic[] }).data ?? [] : []
  // uma imagem automática (do próprio vídeo) que não seja a capa ativa
  let link = maior(lista.find(p => !p.active && p.type === 'default'))
  if (!link) {
    const tempo = Math.max(1, Math.round((v.duration ?? 60) * 0.3))
    const c = await fetch(`https://api.vimeo.com/videos/${id}/pictures`, { method: 'POST', headers: H, body: JSON.stringify({ time: tempo, active: false }) })
    if (!c.ok) return NextResponse.json({ error: `Vimeo (criar imagem) ${c.status}`, detalhe: (await c.text()).slice(0, 300) }, { status: 502 })
    const nova = await c.json() as Pic
    link = maior(nova)
    // o Vimeo pode demorar uns segundos a gerar a imagem
    for (let i = 0; !link && i < 6; i++) {
      await new Promise(ok => setTimeout(ok, 2500))
      const g = await fetch(`https://api.vimeo.com${nova.uri}`, { headers: H, cache: 'no-store' })
      if (g.ok) link = maior(await g.json() as Pic)
    }
  }
  if (!link) return NextResponse.json({ error: 'Sem imagem.' }, { status: 404 })
  const img = await fetch(link.replace(/-d_\d+(x\d+)?/, '-d_1920'), { cache: 'no-store' })
  if (!img.ok) return NextResponse.json({ error: 'Imagem do Vimeo indisponível.' }, { status: 502 })
  const caminho = `filme-quadros/${ref}/${id}.jpg`
  const { error } = await sb().storage.from('portal-images').upload(caminho, Buffer.from(await img.arrayBuffer()), { contentType: 'image/jpeg', upsert: true, cacheControl: '31536000' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ img: sb().storage.from('portal-images').getPublicUrl(caminho).data.publicUrl })
}
