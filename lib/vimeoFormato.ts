// Formato real (vertical ou não) de um vídeo do Vimeo, para escolher a capa e a moldura certas no portal.
// Usa a API com o VIMEO_TOKEN (só existe na Vercel) ou, sem token, o oEmbed; se falhar devolve null e quem
// chama usa o formato escrito na entrega ("9:16 …").

export async function vimeoVertical(link: string): Promise<boolean | null> {
  const id = link.match(/vimeo\.com\/(?:video\/)?(\d+)/i)?.[1]
  const token = process.env.VIMEO_TOKEN?.trim().replace(/^["']|["']$/g, '').replace(/^bearer\s+/i, '')
  if (!id) return null
  try {
    // Com token: a API; sem token: o oEmbed público (aceita links privados com o código)
    const r = token
      ? await fetch(`https://api.vimeo.com/videos/${id}?fields=width,height`, {
          headers: { Authorization: `bearer ${token}`, Accept: 'application/vnd.vimeo.*+json;version=3.4' },
          next: { revalidate: 3600 },
        })
      : await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(link.split('?')[0])}`, { next: { revalidate: 3600 } })
    if (!r.ok) return null
    const v = (await r.json()) as { width?: number; height?: number }
    return v.width && v.height ? v.height > v.width : null
  } catch {
    return null
  }
}
