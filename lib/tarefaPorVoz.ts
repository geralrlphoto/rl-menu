// Transforma o que foi dito ao microfone numa tarefa: título, descrição e prazo.
// Ex.: "lembra-me de enviar as fotos à Ana até sexta" → "Enviar as fotos à Ana", sexta-feira

const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const NUMEROS: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, quinze: 15 }
const N = `\\d{1,2}|${Object.keys(NUMEROS).join('|')}`
const num = (s: string) => NUMEROS[s] ?? Number(s)

// Sem acentos e em minúsculas, mas com o mesmo número de letras (as posições continuam a bater certo)
const simples = (s: string) => Array.from(s, c => {
  const b = c.normalize('NFD')[0].toLowerCase()
  return b.length === c.length ? b : c
}).join('')

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const mais = (hoje: Date, n: number) => new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + n)

// O "até", "para o", "na próxima"… que vem antes da data sai do título com ela
const ANTES = '(?:\\b(?:ate|para|no|na|em|ao|a|o|este|esta|proximo|proxima)\\s+){0,3}'

// Dia do mês: sem mês (ou ano) dito, é a próxima vez que esse dia aparece
function diaDoMes(dia: number, mes: number | null, ano: number | null, hoje: Date): Date | null {
  for (let i = 0; i <= 12; i++) {
    const d = mes === null ? new Date(hoje.getFullYear(), hoje.getMonth() + i, dia) : new Date(ano ?? hoje.getFullYear() + i, mes, dia)
    if (d.getDate() === dia && (mes === null || d.getMonth() === mes) && (ano !== null || d >= hoje)) return d
  }
  return null
}

const diaSemana = (nome: string, hoje: Date) => mais(hoje, ((DIAS.indexOf(nome) - hoje.getDay() + 7) % 7) || 7)

type Regra = [RegExp, (m: RegExpMatchArray, hoje: Date) => Date | null]
const REGRAS: Regra[] = [
  [new RegExp(`${ANTES}\\bdepois de amanha\\b`), (_, h) => mais(h, 2)],
  [new RegExp(`${ANTES}\\bamanha\\b`), (_, h) => mais(h, 1)],
  [new RegExp(`${ANTES}\\bhoje\\b`), (_, h) => h],
  [new RegExp(`\\bdaqui a (${N}) (dias?|semanas?)\\b`), (m, h) => mais(h, num(m[1]) * (m[2].startsWith('s') ? 7 : 1))],
  [new RegExp(`(?:\\bpara a semana\\b|${ANTES}\\bproxima semana\\b|${ANTES}\\bsemana que vem\\b)`), (_, h) => mais(h, 7)],
  [new RegExp(`${ANTES}(?:\\bdia )?\\b(\\d{1,2}) de (${MESES.join('|')})(?: de (\\d{4}))?\\b`), (m, h) => diaDoMes(+m[1], MESES.indexOf(m[2]), m[3] ? +m[3] : null, h)],
  [new RegExp(`${ANTES}(?:\\bdia )?\\b(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}))?\\b`), (m, h) => diaDoMes(+m[1], +m[2] - 1, m[3] ? +m[3] : null, h)],
  [new RegExp(`${ANTES}\\bdia (${N})\\b(?! de )`), (m, h) => diaDoMes(num(m[1]), null, null, h)],
  // "segunda-feira", "sábado" ou "até segunda". "Segunda via" e "Quinta da Ria" não são dias.
  [new RegExp(`${ANTES}\\b(?:(segunda|terca|quarta|quinta|sexta)[- ]feira|(sabado|domingo))\\b`), (m, h) => diaSemana(m[1] ?? m[2], h)],
  [/\b(?:ate|para|na|esta|proxima)\s+(?:(?:a|esta|proxima)\s+){0,2}(segunda|terca|quarta|quinta|sexta)\b(?=\s*(?:$|[.,;!?]|as \d|de manha|a tarde|a noite))/, (m, h) => diaSemana(m[1], h)],
]

const INICIO = /^(?:(?:ola|ok|olha|entao|por favor)[, ]+)*(?:(?:(?:cria|criar|adiciona|adicionar|regista|registar|aponta|apontar)\s+)?(?:uma\s+)?(?:nova\s+)?tarefa\b\s*(?:para\s+|de\s+|:\s*)?|(?:lembra|lembrar|lembre)(?:[- ]me)?\s+(?:de\s+|que\s+)?|nao (?:me )?(?:posso )?esquecer(?:[- ]me)?\s+(?:de\s+|que\s+)?|(?:eu )?(?:tenho|preciso)\s+(?:de|que)\s+)/

export function tarefaPorVoz(dito: string, agora = new Date()): { titulo: string; descricao: string; prazo: string } {
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  let texto = dito.normalize('NFC').replace(/\s+/g, ' ').trim()
  let prazo = ''

  for (const [re, calcular] of REGRAS) {
    const limpo = simples(texto)
    // "a festa de domingo" e "o casamento do dia 20" falam do evento, não do prazo
    const m = Array.from(limpo.matchAll(new RegExp(re.source, 'g'))).find(x => !/\b(?:de|do|da)\s*$/.test(limpo.slice(0, x.index)))
    const d = m && calcular(m, hoje)
    if (!m || !d) continue
    prazo = iso(d)
    texto = `${texto.slice(0, m.index)} ${texto.slice(m.index! + m[0].length)}`
    break
  }

  const limpar = (s: string) => s.replace(/\s+/g, ' ').replace(/\s+([.,;!?])/g, '$1').replace(/^[\s.,;:]+|[\s.,;:]+$/g, '')
  texto = limpar(texto)
  const ini = simples(texto).match(INICIO)
  if (ini) texto = limpar(texto.slice(ini[0].length))
  if (!texto) return { titulo: '', descricao: '', prazo }
  texto = texto[0].toUpperCase() + texto.slice(1)

  if (texto.length <= 80) return { titulo: texto, descricao: '', prazo }
  // Áudio comprido: título curto e o texto todo na descrição
  const corte = texto.slice(0, 70)
  return { titulo: `${corte.slice(0, Math.max(corte.lastIndexOf(' '), 40))}…`, descricao: texto, prazo }
}
