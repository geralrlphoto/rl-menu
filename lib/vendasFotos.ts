// Liga as encomendas de fotografias dos convidados (photo_orders) ao evento
// (eventos_2026) a que pertencem. Fonte única para a ficha (Financeiro) e para
// /financas-gerais, para os números baterem certo nos dois sítios.
//
// As encomendas quase nunca trazem a referência do casamento, por isso:
//   1. referência igual → é desse evento;
//   2. mesma data e, entre os eventos dessa data, o ÚNICO que partilha mais
//      palavras com o nome escrito na encomenda (ou o único evento nesse dia).
// Encomendas em "Aguardar" sem comprovativo (por pagar) não contam como vendidas.
// Valor = subtotal (só as fotografias, sem portes).

const semAcentos = (s: any) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const normRef = (s: any) => semAcentos(s).replace(/[^a-z0-9]/g, '')
const GENERICAS = new Set(['batizado', 'batismo', 'casamento', 'noivos'])
const palavras = (s: any) => new Set(semAcentos(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !GENERICAS.has(w)))

/** Qualquer data ("2026-07-31", "31 / 07 / 2026", "31/07/2026") → "AAAAMMDD". */
export const dkey = (s: any): string => {
  const g = String(s ?? '').match(/\d+/g)
  if (!g || g.length < 3) return ''
  let y: string, mo: string, d: string
  if (g[0].length === 4) { y = g[0]; mo = g[1]; d = g[2] } else { d = g[0]; mo = g[1]; y = g[2] }
  if (y.length !== 4) return ''
  return y + mo.padStart(2, '0').slice(-2) + d.padStart(2, '0').slice(-2)
}

export type EventoMin = { id: string; cliente?: string | null; referencia?: string | null; data_evento?: string | null; nome_crianca?: string | null }
export type Encomenda = { pedido: string; nome?: string | null; noivos?: string | null; data_casamento?: string | null; referencia?: string | null; formato?: string | null; quantidade?: any; subtotal?: any; estado?: string | null; comprovativo_url?: string | null }

export const CAMPOS_ENCOMENDA = 'pedido, nome, noivos, data_casamento, referencia, formato, quantidade, subtotal, estado, comprovativo_url'
export const CAMPOS_EVENTO = 'id, cliente, referencia, data_evento, nome_crianca'

const vendida = (o: Encomenda) => !(o.estado === 'Aguardar' && !o.comprovativo_url)

/** Devolve, para cada encomenda vendida, o id do evento a que pertence (ou nada). */
export function ligarEncomendas(eventos: EventoMin[], encomendas: Encomenda[]): Map<string, Encomenda[]> {
  const porRef = new Map<string, string>()
  const porData = new Map<string, { id: string; pal: Set<string> }[]>()
  for (const e of eventos) {
    const r = normRef(e.referencia)
    if (r) porRef.set(r, e.id)
    const dk = dkey(e.data_evento)
    if (!dk) continue
    const l = porData.get(dk) ?? []
    l.push({ id: e.id, pal: palavras(`${e.cliente ?? ''} ${e.nome_crianca ?? ''}`) })
    porData.set(dk, l)
  }
  const out = new Map<string, Encomenda[]>()
  for (const o of encomendas) {
    if (!vendida(o)) continue
    let id: string | undefined
    const ro = normRef(o.referencia)
    if (ro) id = porRef.get(ro)
    else {
      const lista = porData.get(dkey(o.data_casamento)) ?? []
      if (lista.length === 1) id = lista[0].id
      else if (lista.length > 1) {
        const pw = palavras(o.noivos)
        const pts = lista.map(e => ({ id: e.id, n: [...e.pal].filter(w => pw.has(w)).length }))
        const max = Math.max(...pts.map(p => p.n))
        const melhores = pts.filter(p => p.n === max)
        if (max > 0 && melhores.length === 1) id = melhores[0].id
      }
    }
    if (!id) continue
    const l = out.get(id) ?? []
    l.push(o)
    out.set(id, l)
  }
  return out
}

const num = (v: any) => Number(v) || 0
export function resumoVendas(lista: Encomenda[]) {
  return {
    encomendas: lista.length,
    fotos: lista.reduce((s, o) => s + num(o.quantidade), 0),
    valor: Math.round(lista.reduce((s, o) => s + num(o.subtotal), 0) * 100) / 100,
  }
}
