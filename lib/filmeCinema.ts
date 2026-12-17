import type { Tipo } from '@/app/portal-cliente/atmosphere/FilmeRoda'

// Portais com fotos próprias (tiradas dos vídeos) na versão cinema de O Nosso Filme (FilmeCinema.tsx).
// Desde 17/12/2026 a versão cinema está em todos os portais; os que não estão aqui usam as capas e a foto de início.
/** Por tipo de vídeo: nome da foto (<foto>.webp no cartão, <foto>-g.webp em grande), zoom no
 *  computador, enquadramento horizontal no telemóvel (%) e duração em segundos. */
type Cena = { foto: string; zoom?: number; m: number; seg?: number }
type Config = { nomes: [string, string]; pasta: string; alt: string; cenas: Partial<Record<Tipo, Cena>> }

export const FILMES_CINEMA: Record<string, Config> = {
  CAS_015_26_RL: {
    nomes: ['Ana', 'David'], pasta: '/filme-cinema/cas-015-26-7c1e94', alt: 'A Ana e o David debaixo do véu, ao pôr do sol',
    cenas: {
      filme: { foto: 'filme', zoom: 1.28, m: 53, seg: 2102 },
      sde: { foto: 'sde', zoom: 1.14, m: 62, seg: 489 },
      pre: { foto: 'pre', m: 70 },
      teaser: { foto: 'teaser', m: 65 },
    },
  },
}
