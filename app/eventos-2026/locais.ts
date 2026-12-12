// Locais dos eventos: juntar as várias formas de escrever o mesmo sítio e encontrá-lo no mapa
import { legivel, type Evento } from './Pecas'
import { CENTROS, PONTOS } from './mapaPortugal'

export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// "QTA DAVID", "Quinta do David II" e "Quinta do David 1" são o mesmo sítio. Quando há
// igreja e quinta, conta a quinta. Devolve a parte do nome que também serve para procurar.
export function chaveLocal(local: string): string {
  const s = norm(local).replace(/\bqta\b/g, 'quinta')
  const sitio = s.match(/(quinta|herdade|lagus)[^,+(–-]*/)?.[0] ?? s.split(/[,+(–-]/)[0]
  return sitio.trim()
    .replace(/^(quinta|herdade)\s+/, '')
    .replace(/^(d[aeou]s?)\s+/, '')
    .replace(/\s+(resort|palmela|i{1,3}|\d)$/, '')
    .trim()
}

// Nome a mostrar: só o sítio, sem a igreja que vem antes
export const nomeLocal = (local: string) =>
  legivel((local.match(/(quinta|qta|herdade)\b.*/i)?.[0] ?? local).split(/[,+(–-]/)[0]).trim().replace(/^./, c => c.toUpperCase())

const ESCRITAS: Record<string, string> = { 's. braz': 'sao braz', 'sao braz': 'sao braz', 'majar das laranjeiras': 'manjar das laranjeiras', 'igreja cova da piedade': 'sao miguel' }
const CHAVES = Object.keys(PONTOS).sort((a, b) => b.length - a.length)
const CONCELHOS = CENTROS.map(([nome, lat, lon]) => ({ nome: norm(nome), lat, lon })).sort((a, b) => b.nome.length - a.nome.length)
const temPalavra = (texto: string, p: string) => ` ${texto.replace(/[^a-z0-9.]+/g, ' ')} `.includes(` ${p} `)

export type Ponto = { id: string; lat: number; lon: number; aprox: boolean }
// Primeiro o sítio conhecido; se for novo, o concelho escrito no local; senão fica sem ponto
export function pontoLocal(local: string): Ponto | null {
  const chave = chaveLocal(local), texto = norm(local).replace(/\bqta\b/g, 'quinta')
  const k = PONTOS[chave] ? chave
    : ESCRITAS[chave] ?? CHAVES.find(c => temPalavra(chave, c)) ?? CHAVES.find(c => temPalavra(texto, c))
  if (k) return { id: k, lat: PONTOS[k].lat, lon: PONTOS[k].lon, aprox: !!PONTOS[k].aprox }
  const c = CONCELHOS.find(x => temPalavra(texto, x.nome))
  return c ? { id: chave, lat: c.lat, lon: c.lon, aprox: true } : null
}

export type Sitio = { id: string; nome: string; events: Evento[]; ponto: Ponto | null }
export function agruparLocais(events: Evento[]): Sitio[] {
  const m = new Map<string, Sitio & { nomes: Map<string, number> }>()
  events.forEach(e => {
    const chave = chaveLocal(e.local ?? '')
    if (!chave) return
    const ponto = pontoLocal(e.local), id = ponto?.id ?? chave, nome = nomeLocal(e.local)
    const s = m.get(id) ?? { id, nome, events: [], ponto, nomes: new Map<string, number>() }
    s.events.push(e); s.nomes.set(nome, (s.nomes.get(nome) ?? 0) + 1); m.set(id, s)
  })
  return Array.from(m.values(), ({ nomes, ...s }) => ({
    ...s, nome: Array.from(nomes).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0],
  })).sort((a, b) => b.events.length - a.events.length || a.nome.localeCompare(b.nome))
}
