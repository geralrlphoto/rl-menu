import { NextResponse } from 'next/server'
import { ehGaleriaWfolio, lerGaleriaWfolio, WFOLIO_CDN } from '@/lib/wfolioGaleria'

// Amostra de uma galeria do Wfolio para os cartões do arco das Fotografias:
// número de fotografias + 3 miniaturas (vão trocando no cartão).
//  GET ?url=https://xxx.wfolio.pro/disk/...  → { ok, n, fotos: [url, url, url] }
// Só aceita galerias do Wfolio. As imagens são servidas pelo Wfolio; a resposta
// fica em cache na Vercel 1 h.

export const maxDuration = 30

export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get('url') ?? ''
  if (!ehGaleriaWfolio(url)) return NextResponse.json({ ok: false, n: 0, fotos: [] }, { status: 400 })
  try {
    const { pastas } = await lerGaleriaWfolio(url)
    const todas = pastas.flatMap(p => p.fotos)
    const abs = (u: string) => u.startsWith('//') ? 'https:' + u : u.startsWith('http') ? u : WFOLIO_CDN + u
    // de preferência fotografias ao alto (o cartão é vertical), espalhadas pela galeria
    const altas = todas.filter(f => f.r < 1)
    const base = altas.length >= 3 ? altas : todas
    const passo = Math.max(1, Math.floor(base.length / 3))
    const fotos = [0, 1, 2].map(k => base[k * passo]).filter(Boolean).map(f => abs(f.t))
    return NextResponse.json({ ok: true, n: todas.length, fotos }, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    })
  } catch {
    return NextResponse.json({ ok: false, n: 0, fotos: [] }, { headers: { 'Cache-Control': 'public, s-maxage=300' } })
  }
}
