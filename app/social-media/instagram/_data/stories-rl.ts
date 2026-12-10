// Stories avulsas da conta da RL (só imagem). Aparecem no calendário da Comunicação
// com o botão Aprovar story e o bloco «Vídeo de 15 s com música».
export type StoryRL = { id: string; data: string; titulo: string; ficheiro: string; texto: string; publicado?: boolean }

export const STORIES_RL: StoryRL[] = [
  // Era o carrossel «O que os noivos nos escreveram depois»; o Rui preferiu story em vídeo (não estragar a montra), 2 opiniões por cartão, sem anos.
  { id: 'rl-2026-12-11-opinioes', data: '2026-12-11', titulo: 'O que nos escreveram (vídeo 27 s)', ficheiro: '/instagram/2026-12-11/opinioes.mp4',
    texto: 'Com «Orange Juice» a partir de 1:51. Capa 3 s, depois cada opinião aparece sozinha e a segunda junta-se por baixo (cerca de 6 s por opinião, a contar ~3 palavras por segundo). O Rui agenda.' },
  // 10/12: era o reel «Do primeiro olá, ao grande dia.» (animação n.º 1); o Rui quer publicá-lo em story.
  { id: 'rl-2026-12-16-processo', data: '2026-12-16', titulo: 'Do primeiro olá, ao grande dia. (animação 31 s)', ficheiro: '/instagram/2026-12-16/processo-story.mp4',
    texto: 'A animação n.º 1 em 9:16: contacto, reunião, proposta, reserva, preparação e o dia, com a linha do tempo por capítulos e o logótipo no fim. Sem música: escolhe-a em baixo e eu junto-a (ou põe-na no Instagram). No telemóvel podes juntar a caixa «Em que passo estão?». A versão 4:5 de reel continua em /instagram/2026-12-16/processo.mp4.' },
  // 10/12: feito sem o Rui (animação), a partir do guião do reel «Não faças isto. Faz isto.» (22/12), para a conta da RL.
  { id: 'rl-2026-12-19-nao-facas', data: '2026-12-19', titulo: 'Não faças isto. Faz isto. (animação 34 s)', ficheiro: '/instagram/2026-12-19/nao-facas-story.mp4',
    texto: 'Story animada 9:16 com as 6 regras do guião (conversa antes de decidir, foto e vídeo juntos, pré-wedding, pôr do sol, lista das pessoas importantes, álbum). Cada regra: «não» riscado, «faz» a dourado e o porquê. Sem música: escolhe-a em baixo e eu junto-a. Se gostares, o reel a falar de 22/12 pode ficar só para a pessoal.' },
  { id: 'rl-2026-12-26-datas', data: '2026-12-26', titulo: 'Datas de 2027 (story animada 17 s)', ficheiro: '/instagram/2026-12-22/datas-2027/datas-story.mp4',
    texto: '2.ª partilha do carrossel «Datas de 2027» (o plano pede 22 e 26): os sábados de abril a outubro aparecem mês a mês, os reservados riscam-se e no fim «18 sábados ainda livres» + «Qual é a vossa data?». Põe a caixa de perguntas por cima no telemóvel. Mesmos números do carrossel: confirma no CRM antes.' },
]
