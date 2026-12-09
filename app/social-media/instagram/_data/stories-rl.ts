// Stories avulsas da conta da RL (só imagem). Aparecem no calendário da Comunicação
// com o botão Aprovar story e o bloco «Vídeo de 15 s com música».
export type StoryRL = { id: string; data: string; titulo: string; ficheiro: string; texto: string; publicado?: boolean }

export const STORIES_RL: StoryRL[] = [
  // Era o carrossel «O que os noivos nos escreveram depois»; o Rui preferiu stories (não estragar a montra), 2 opiniões por story.
  { id: 'rl-2026-12-11-1', data: '2026-12-11', titulo: 'O que nos escreveram (1/2)', ficheiro: '/instagram/2026-12-11/story-01.jpg',
    texto: 'Opiniões reais do Casamentos.pt: Ana & Mário e Iara. Sem autocolantes; se quiseres, um link para a página de opiniões do Casamentos.pt.' },
  { id: 'rl-2026-12-11-2', data: '2026-12-11', titulo: 'O que nos escreveram (2/2)', ficheiro: '/instagram/2026-12-11/story-02.jpg',
    texto: 'Opiniões reais do Casamentos.pt: Débora & Bruno e Patrícia. Publicar logo a seguir à 1/2.' },
]
