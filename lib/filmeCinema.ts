// Fundo escolhido à mão para O Nosso Filme em versão cinema (FilmeCinema.tsx): uma foto da galeria
// do casal (Wfolio), guardada em public/<pasta>/hero.webp. Os cartões são sempre as capas do Vimeo.
// Portais que não estão aqui usam a capa do Wedding Film no Vimeo ou a foto de início.
type Config = { nomes: [string, string]; pasta: string; alt: string }

export const FILMES_CINEMA: Record<string, Config> = {
  CAS_015_26_RL: { nomes: ['Ana', 'David'], pasta: '/filme-cinema/cas-015-26-7c1e94', alt: 'A Ana e o David debaixo do véu, ao pôr do sol' },
}
