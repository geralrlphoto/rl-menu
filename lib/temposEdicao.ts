// Tempos de entrega dos filmes (/edicao-video).
// Dia da entrega: portal (wedding_film_enviada) ou, sem portal, a mudança para Entregue
// no histórico. Filmes entregues sem data registada não contam para a média.

export type TemposEdicao = {
  n: number                 // filmes com data de entrega
  media: number             // dias de calendário, do casamento à entrega
  prazoMedio: number        // os mesmos 180 dias úteis, em dias de calendário
  dentro: number            // quantos foram entregues até ao prazo
  nFases: number            // filmes com a nomeação do editor registada
  espera: number | null     // dias do casamento à nomeação do editor
  edicao: number | null     // dias da nomeação do editor à entrega
  ultimos30: number         // filmes entregues nos últimos 30 dias
}
type Filme = { data: string; prazo: string; entregueEm: string | null; historico: { estado: string; em: string }[] }

const dias = (a: string, b: string) => Math.round((Date.parse(b.slice(0, 10) + 'T12:00:00Z') - Date.parse(a.slice(0, 10) + 'T12:00:00Z')) / 86400000)
const media = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length

export function temposEdicao(filmes: Filme[], hoje: string): TemposEdicao | null {
  const feitos = filmes.flatMap(f => {
    const em = f.entregueEm ?? f.historico.filter(h => h.estado === 'Entregue').pop()?.em.slice(0, 10)
    if (!em || em > hoje || em < f.data.slice(0, 10)) return []   // estreias marcadas ainda não contam
    return [{ ...f, em, editor: f.historico.find(h => h.estado === 'Editor nomeado')?.em }]
  })
  if (!feitos.length) return null
  const fases = feitos.filter(f => f.editor && dias(f.editor, f.em) >= 0)
  return {
    n: feitos.length,
    media: Math.round(media(feitos.map(f => dias(f.data, f.em)))),
    prazoMedio: Math.round(media(feitos.map(f => dias(f.data, f.prazo)))),
    dentro: feitos.filter(f => f.em <= f.prazo).length,
    nFases: fases.length,
    espera: fases.length ? Math.round(media(fases.map(f => dias(f.data, f.editor!)))) : null,
    edicao: fases.length ? Math.round(media(fases.map(f => dias(f.editor!, f.em)))) : null,
    ultimos30: feitos.filter(f => dias(f.em, hoje) <= 30).length,
  }
}
