// Contrato CPS versão 2: que cláusulas e alíneas aparecem conforme os serviços
// contratados. Usado no contrato de cada evento (/eventos-2026/[id]/contrato) e na
// página dos modelos (/modelos-contrato), para os dois mostrarem sempre o mesmo texto.
// A numeração das cláusulas mantém-se (as referências entre cláusulas ficam certas).

export type ServicosContrato = {
  foto: boolean; video: boolean; prewedding: boolean; preweddingFoto: boolean
  album: boolean; drone: boolean; sde: boolean; batizado: boolean
}

/* Cláusulas inteiras que só aparecem com um serviço */
export const CLAUSULA_SO_SE: Record<string, keyof ServicosContrato> = {
  '9': 'foto', '10': 'foto', '11': 'foto', '12': 'prewedding', '13': 'video', '16': 'album', '22': 'drone', '28': 'batizado',
}

/* Alíneas e linhas que dependem de um serviço (início da linha → serviços necessários) */
const LINHA_SO_SE: [RegExp, (keyof ServicosContrato)[]][] = [
  [/^8\.4 /, ['foto']], [/^8\.5 /, ['foto']], [/^8\.6 /, ['video']],
  [/^13\.7 /, ['sde']], [/^13\.8 /, ['sde']],
  [/^18\.5 /, ['video']], [/^19\.6 /, ['foto']],
  [/^• \((a|b|c|d)\) /, ['foto']], [/^• \(e\) fotografias da sessão pré-wedding/, ['foto', 'prewedding']],
  [/^• \(f\) vídeo/, ['video']], [/^• \(g\) álbum/, ['album']],
  [/^• fotografias editadas adicionais|^• edição de todas as fotografias|^• Sneak Peek/, ['foto']],
  [/^• nova sessão pré-wedding/, ['prewedding']],
  [/^• folha adicional do álbum|^• revisão adicional do álbum/, ['album']],
]

/* Serviços a partir das listas do evento (servico_foto, servico_video, servico_extra, servico_oferta) */
export function servicosDoEvento(foto: string[], video: string[], extra: string[], tipoEvento: string[] | null | undefined, oferta: string[] = []): ServicosContrato {
  const todos = [...foto, ...video, ...extra, ...oferta].map(s => String(s))
  const pw = (l: string[]) => l.some(s => /PR[ÉE]-?WEDDING/i.test(String(s)))
  return {
    foto: foto.length > 0,
    video: video.length > 0,
    prewedding: pw(foto) || pw(video) || pw(oferta),
    preweddingFoto: pw(foto) || pw(oferta.filter(s => !/V[IÍ]DEO/i.test(s))),
    album: [...foto, ...extra].some(s => /[ÁA]LBUM/i.test(String(s))),
    drone: todos.some(s => /DRONE/i.test(s)),
    sde: todos.some(s => /\bSDE\b|SAME DAY/i.test(s)),
    batizado: (tipoEvento ?? []).some(t => /BATIZ/i.test(String(t))),
  }
}

/* Sem fotografia nem vídeo na lista (lista por preencher): mostra o contrato completo */
export const deveFiltrar = (s: ServicosContrato) => s.foto || s.video

export const clausulaVisivel = (key: string, s: ServicosContrato) =>
  !deveFiltrar(s) || !CLAUSULA_SO_SE[key] || s[CLAUSULA_SO_SE[key]]

export function textoVisivel(texto: string, s: ServicosContrato): string {
  if (!deveFiltrar(s)) return texto
  return texto.split('\n').filter(l => {
    const regra = LINHA_SO_SE.find(([re]) => re.test(l.trim()))
    return !regra || regra[1].every(k => s[k])
  }).map(l => {
    // 12.2 pré-wedding: só a parte da fotografia ou do vídeo, conforme o pack
    if (!/^12\.2 /.test(l.trim())) return l
    const [fotoParte, videoParte] = l.split(' Quando o vídeo da sessão está incluído')
    if (!s.preweddingFoto && videoParte) return `12.2 O vídeo da sessão tem${videoParte.replace(/^, tem/, '')}`
    if (!s.video) return fotoParte
    return l
  }).join('\n')
}

/* A cláusula dos batizados não conta: num casamento não faz sentido avisar que saiu */
export const algoRetirado = (s: ServicosContrato) =>
  deveFiltrar(s) && Object.keys(CLAUSULA_SO_SE).some(k => k !== '28' && !clausulaVisivel(k, s))
