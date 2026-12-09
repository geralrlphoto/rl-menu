// Stories avulsas da conta da RL (só imagem). Aparecem no calendário da Comunicação
// com o botão Aprovar story e o bloco «Vídeo de 15 s com música».
export type StoryRL = { id: string; data: string; titulo: string; ficheiro: string; texto: string; publicado?: boolean }

export const STORIES_RL: StoryRL[] = [
  // Era o carrossel «O que os noivos nos escreveram depois»; o Rui preferiu story em vídeo (não estragar a montra), 2 opiniões por cartão, sem anos.
  { id: 'rl-2026-12-11-opinioes', data: '2026-12-11', titulo: 'O que nos escreveram (vídeo 27 s)', ficheiro: '/instagram/2026-12-11/opinioes.mp4',
    texto: 'Com «Orange Juice» a partir de 1:51. Capa 3 s, depois cada opinião aparece sozinha e a segunda junta-se por baixo (cerca de 6 s por opinião, a contar ~3 palavras por segundo). O Rui agenda.' },
]
