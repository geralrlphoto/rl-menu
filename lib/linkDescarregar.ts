/** Link do botão Descarregar: vídeos do Vimeo passam pela rota que dá logo o ficheiro; os outros links ficam iguais. */
export function linkDescarregar(url: string, referencia?: string | null): string {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d{6,12})(?:\/([a-z0-9]+))?/i)
  if (!m || !referencia) return url
  const h = m[2] ?? url.match(/[?&]h=([a-z0-9]+)/i)?.[1]
  return `/api/filme-descarregar?ref=${encodeURIComponent(referencia)}&v=${m[1]}${h ? `&h=${h}` : ''}`
}
