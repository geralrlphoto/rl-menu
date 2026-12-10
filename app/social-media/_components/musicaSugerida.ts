/* Sugestão de música para cada item do calendário (da biblioteca social_musicas).
   Regras por tema/tom do título e do texto; a primeira é a recomendada, a segunda a alternativa.
   «inicio» é o ponto onde já sabemos que a música entra bem (mm:ss); sem ele, procurar o refrão. */

export type Sugestao = { titulo: string; autor: string; inicio?: string; porque: string }

const M = {
  smallSteps: { titulo: 'Small Steps', autor: 'Tom Gregory', inicio: '2:23' },
  holdMoment: { titulo: 'Hold This Moment', autor: 'My Boy Arlo' },
  goodFeeling: { titulo: 'Good Feeling (feat. Rhys Lewis)', autor: 'Bakermat, Rhys Lewis' },
  orangeJuice: { titulo: 'Orange Juice', autor: 'Noah Kahan', inicio: '1:51' },
  whyNotToday: { titulo: 'Why Not Today', autor: 'All We Hold', inicio: '1:11' },
  dublin: { titulo: 'Dublin Lights', autor: 'Myles Smith' },
  heavenly: { titulo: 'Heavenly', autor: 'Chance Peña' },
  comingHome: { titulo: 'Coming Home', autor: 'River Cain' },
  blinkTwice: { titulo: 'Blink Twice', autor: 'Shaboozey, Myles Smith' },
  letEmKnow: { titulo: "Let 'Em Know", autor: 'Shaboozey', inicio: '0:16' },
  lifeCity: { titulo: 'Life In The City', autor: 'The Lumineers' },
  tranquility: { titulo: 'Tranquility', autor: 'Joe Cole' },
} as const

type Regra = { teste: RegExp; s: [Sugestao, Sugestao] }
const REGRAS: Regra[] = [
  { teste: /natal|obrigad|ano novo|último dia|fim do ano|casais de 2026|balanço/i,
    s: [{ ...M.comingHome, porque: 'Quente e acústica, soa a casa e a agradecimento. Não abafa o texto.' },
        { ...M.holdMoment, porque: 'Mais emotiva, para fechar o ano com arrepio.' }] },
  { teste: /escreveram|opini|testemunh|lágrimas|pais|segundo casal|ainda casados|retrato|anos casados|nunca tiveram/i,
    s: [{ ...M.holdMoment, porque: 'Emotiva e lenta: dá tempo para ler e deixa o peso nas palavras.' },
        { ...M.heavenly, porque: 'Voz quente, crescendo suave. Boa para histórias de casais.' }] },
  { teste: /datas de 2027|livre|reserv|2028|contador|agenda/i,
    s: [{ ...M.whyNotToday, porque: 'Otimista e com urgência leve: «porque não hoje?» casa com «a vossa data está livre?».' },
        { ...M.blinkTwice, porque: 'Ritmo alegre, acompanha os sábados a aparecer.' }] },
  { teste: /não faças|faz isto|dicas|regras|erros|primeiros 7 dias|pedida|passos/i,
    s: [{ ...M.smallSteps, porque: 'Pop otimista com batida marcada; o título («passo a passo») fala com a lista.' },
        { ...M.goodFeeling, porque: 'Groove mais dinâmico, para animações rápidas.' }] },
  { teste: /primeiro olá|processo|portefólio|grelha|site|bastidor|estúdio|equipa/i,
    s: [{ ...M.goodFeeling, porque: 'Groove leve e moderno: combina com interface e animação.' },
        { ...M.smallSteps, porque: 'Mais pop, mantém o ritmo dos cortes.' }] },
  { teste: /podcast|conversa|antes do sim/i,
    s: [{ ...M.dublin, porque: 'Folk calmo e próximo, como uma conversa. Não compete com o texto.' },
        { ...M.orangeJuice, porque: 'Intimista; resultou bem nas stories de opiniões.' }] },
  { teste: /sondagem|caixa|vertical|horizontal|animal|praia|campo|cortavas|achas que/i,
    s: [{ ...M.lifeCity, porque: 'Leve e bem-disposta, para perguntas descontraídas.' },
        { ...M.letEmKnow, porque: 'Mais energia, se quiseres que a story salte.' }] },
]
const PADRAO: [Sugestao, Sugestao] = [
  { ...M.dublin, porque: 'Folk quente e versátil: serve para quase tudo o que é para noivos.' },
  { ...M.smallSteps, porque: 'Se quiseres mais energia.' },
]

export function sugerirMusica(it: { titulo: string; texto?: string; tipo: string; post?: { serie?: string; stories?: string; titulo?: string } }): [Sugestao, Sugestao] {
  const txt = [it.titulo, it.post?.titulo, it.post?.serie, it.texto, it.post?.stories].filter(Boolean).join(' · ')
  return REGRAS.find(r => r.teste.test(txt))?.s ?? PADRAO
}
