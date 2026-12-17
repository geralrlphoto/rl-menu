// Download direto dos filmes no portal dos noivos, sem passar pela página do Vimeo.
// GET ?ref=CAS_xxx&v=<id do Vimeo>&h=<código do link privado> → salta para o ficheiro.
// Só dá o ficheiro a quem tem sessão deste casamento (ou RL) e só se o vídeo estiver no
// portal. Em qualquer outro caso, ou se o Vimeo não der o ficheiro, abre a página do vídeo.
//
// Precisa do VIMEO_TOKEN com os âmbitos "public", "private" e "video_files".
// GET ?estado=1 → diz se a chave atual dá acesso aos ficheiros (sem dados de clientes).

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAcessoRef } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

type Ficheiro = { quality?: string; type?: string; height?: number; size?: number; link?: string }

const chave = () => process.env.VIMEO_TOKEN?.trim().replace(/^["']|["']$/g, '').replace(/^bearer\s+/i, '')
const cabecalhos = (token: string) => ({ Authorization: `bearer ${token}`, Accept: 'application/vnd.vimeo.*+json;version=3.4' })

async function ficheiroDe(id: string): Promise<Ficheiro | null> {
  const token = chave()
  if (!token) return null
  const r = await fetch(`https://api.vimeo.com/videos/${id}?fields=download`, {
    headers: cabecalhos(token), cache: 'no-store', signal: AbortSignal.timeout(8000),
  })
  if (!r.ok) { console.error('[filme-descarregar] Vimeo', r.status); return null }
  const { download } = (await r.json()) as { download?: Ficheiro[] | null }
  const lista = (download ?? []).filter(f => f.link)
  // O original; se não existir, a maior versão
  const melhor = lista.find(f => f.quality === 'source') ?? lista.sort((a, b) => (b.height ?? 0) - (a.height ?? 0) || (b.size ?? 0) - (a.size ?? 0))[0]
  if (!melhor) console.error('[filme-descarregar] o Vimeo não devolveu ficheiros (falta o âmbito video_files ou o plano não permite)')
  return melhor ?? null
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams

  if (q.get('estado')) {
    const token = chave()
    if (!token) return NextResponse.json({ chave: false })
    const r = await fetch('https://api.vimeo.com/oauth/verify', { headers: cabecalhos(token), next: { revalidate: 60 } }).catch(() => null)
    const d = r?.ok ? await r.json().catch(() => null) : null
    return NextResponse.json({ chave: !!d, ficheiros: String(d?.scope ?? '').split(' ').includes('video_files') })
  }

  const ref = q.get('ref') ?? ''
  const id = q.get('v') ?? ''
  const h = q.get('h') ?? ''
  if (!/^\d{6,12}$/.test(id) || (h && !/^[a-z0-9]{4,20}$/i.test(h))) return NextResponse.json({ error: 'Vídeo inválido.' }, { status: 400 })
  const pagina = `https://vimeo.com/${id}${h ? `/${h}` : ''}`

  let destino = pagina
  try {
    if (ref && !(await exigeAcessoRef(req, ref, { equipa: true }))) {
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
      const { data: p } = await sb.from('portais').select('settings').eq('referencia', ref).maybeSingle()
      const s = (p?.settings ?? {}) as Record<string, unknown>
      const noPortal = new RegExp(`vimeo\\.com/(?:video/)?${id}(?!\\d)`).test(JSON.stringify(s))
      const porEstrear = String(s.wedding_film_url ?? '').includes(id) && Date.parse(String(s.wedding_film_estreia ?? '')) > Date.now()
      const f = noPortal && !porEstrear ? await ficheiroDe(id) : null
      // &info=1: só diz o que seria descarregado, sem começar o download
      if (q.get('info') === 'vimeo' && noPortal) {
        // diagnóstico: o que o Vimeo responde, sem os links dos ficheiros
        const v = await fetch(`https://api.vimeo.com/videos/${id}?fields=name,status,privacy.download,privacy.view,download,files,user.account`, { headers: cabecalhos(chave() ?? ''), cache: 'no-store' })
        const d = await v.json().catch(() => ({}))
        const resumo = (l: unknown) => Array.isArray(l) ? (l as Ficheiro[]).map(x => ({ qualidade: x.quality, altura: x.height, bytes: x.size, link: !!x.link })) : (l === undefined ? 'ausente' : l)
        return NextResponse.json({ http: v.status, erro: d.error ?? null, codigo: d.error_code ?? null, estado: d.status, privacidade: d.privacy, conta: d.user?.account, download: resumo(d.download), files: resumo(d.files) })
      }
      if (q.get('info')) return NextResponse.json({ direto: !!f, noPortal, porEstrear, qualidade: f?.quality, tipo: f?.type, altura: f?.height, bytes: f?.size })
      destino = f?.link ?? pagina
    }
  } catch (e) {
    console.error('[filme-descarregar]', e)
  }
  const res = NextResponse.redirect(destino, 302)
  res.headers.set('Cache-Control', 'no-store')
  return res
}
