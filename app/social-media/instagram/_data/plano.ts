// Calendário editorial do Instagram pessoal do Rui (@rui_goncalves_rl).
// Desde 2026-11-29 segue o método do Eclipse by Órbita (Bia Peixe): fachada do perfil, funil semanal
// (alcance → conexão → conversão), produção em blocos e métricas no dia 1. Editar aqui para mudar a página.
// As publicações já feitas (campo `publicado`) foram lidas do perfil público (última leitura: 3/12/2026).

export type Funil = 'alcance' | 'conexão' | 'conversão'

export type Post = {
  data: string; tipo: 'reel' | 'carrossel' | 'foto'; serie: string; ep: string
  apareces: 'a falar' | 'voz off' | 'não' | 'em foto'; duracao: string; pronto?: boolean
  funil: Funil
  titulo: string; gancho: string; guiao: string[]; visual: string; legenda: string
  cta: string; stories: string; nota: string; ficheiros?: string[]; storiesFicheiros?: string[]
  publicado?: { url: string; gostos: number; comentarios: number }
  /** onde sai: só na pessoal (por defeito), em colab com a empresa, ou só na conta da empresa */
  conta?: 'pessoal' | 'colab' | 'empresa'
}

/** Séries que saem em colab com a conta da empresa (quando o post não diz `conta`). */
export const SERIES_COLAB = ['Para noivos', 'Contador 2027', 'Ouvi numa reunião', 'Mesmos Noivos, 3 Editores', 'Telemóvel vs. Cinema']
export const contaDe = (p: Post) => p.conta ?? (SERIES_COLAB.includes(p.serie) ? 'colab' : 'pessoal')

export const PLANO = {
  mes: 'até ao fim do ano',
  inicio: '2026-11-16', fim: '2026-12-31',
  ideia: 'Novembro já está publicado (6 publicações, lidas do teu perfil). Dezembro segue o método da Bia Peixe: segunda e quarta para chegar a gente nova (alcance), quinta e sábado para criar ligação (conexão), domingo para pedir contacto (conversão). Stories todos os dias. Regra do tom: não ensinar, contar. «Eu fiz isto e aprendi aquilo» em vez de «faz isto». A conta da empresa (@rlphoto_fotografia.video) estava parada desde 2 nov: em dezembro volta a publicar com as colabs (tudo o que é para noivos sai nas duas contas) e com 1 publicação por semana só dela, feita de arquivo, à terça ou sexta. Série nova «Ouvi numa reunião»: frases reais dos noivos, contadas por ti, sem nomes. Atenção: nas reuniões dizes «5 anos à espera das fotos», no reel de 2/12 disseste 4 (2017 a 2021). Usar sempre 4.',
  series: ['Contador 2027', 'Ouvi numa reunião', 'Ainda Casados', 'Mesmos Noivos, 3 Editores', 'A Foto Que Nunca Tiveram', 'Eu de 2016 vs. Eu de 2026'],
  gravacoes: [
    ['Até ter 1 dez', 'Dar aos 3 editores o mesmo material (5 min de um casamento autorizado), entrega até ter 8 dez.'],
    ['Qua 2 + qui 3 dez · gravar', 'Escritório, mesma roupa e enquadramento: opinião «escolher pelo Instagram», «Ouvi numa reunião» ep. 01, 02 e 03 (ouvir antes os minutos nas gravações), Contador 2027 ep. 01, 02 e 03, reação «casamentos para o TikTok», chamada da Foto Que Nunca Tiveram.'],
    ['Sex 4 dez · editar', 'Montar o 2016 vs. 2026 ep. 01 e o Telemóvel vs. Cinema (arquivo). Pedir a um casal antigo o vídeo do telemóvel de um convidado. Para a empresa: versões verticais (9:16) do «Ana | Rui» e do «Ana & Simão».'],
    ['Sáb 12 dez · manhã', 'Rua: Ainda Casados ep. 01 e 02 (Mercado do Livramento, Setúbal). Câmara, lapela, tripé pequeno, cartões de autorização.'],
    ['Até 15 dez', 'Pedir aos teus pais as fotos ou o VHS do casamento deles (para o dia 23).'],
    ['Qua 16 + qui 17 dez · gravar', 'Contador ep. 04 (último dia do ano), «pedida no Natal», atualização da Foto Que Nunca Tiveram.'],
  ],
}

// A fachada do perfil (checklist da Bia). estado: 'ok' já está, 'meio' existe mas falta algo, 'falta'.
export const FACHADA: { item: string; estado: 'ok' | 'meio' | 'falta'; agora: string; fazer: string }[] = [
  { item: 'Foto de perfil', estado: 'ok', agora: 'Tu, com a ponte ao fundo.', fazer: 'Manter. Cara bem visível mesmo em pequeno.' },
  { item: 'Nome', estado: 'meio', agora: '«Rui Gonçalves»', fazer: 'O campo nome também é pesquisável: «Rui Gonçalves | Filmes de casamento».' },
  { item: 'Biografia', estado: 'meio', agora: '🎬 Fundador RL · 80+ casamentos/ano · Pai e família primeiro · Bastidores de um negócio criativo ↓ @rlphoto_fotografia.video', fazer: 'Quem és e diferencial já lá estão. Falta o CTA na última linha: «Casas em 2027? Escreve DATA ↓»' },
  { item: 'Destaques', estado: 'meio', agora: '«RL PHOTO.VIDEO» e «NÓS».', fazer: 'Juntar os 3 da Bia: Prova social («NOIVOS», testemunhos autorizados), Autoridade («ZANKYOU», vídeo oficial, SDE), História («COMO COMEÇOU», o estúdio há um ano).' },
  { item: 'Posts fixados', estado: 'falta', agora: 'Confirmar no telemóvel (o perfil público não mostra os fixados).', fazer: 'Autoridade: reel do Zankyou de 21 nov (o teu melhor: 42 gostos, 10 comentários). Serviço: o same day edit. História: «Exatamente há um ano» de 23 nov.' },
  { item: 'Link', estado: 'falta', agora: 'Só a menção à conta da empresa.', fazer: 'Página simples na app para recolher contactos de noivos de 2027 (nome, data, local). Faço-a quando quiseres.' },
  { item: 'Stories todos os dias', estado: 'meio', agora: 'Irregulares.', fazer: 'Obrigatório: pelo menos 1 por dia. Ver «stories fixas da semana» no fim da página.' },
]

// Produção em blocos (método da Bia): cada dia da semana tem uma só tarefa.
export const BLOCOS: [string, string][] = [
  ['Segunda', 'Pesquisa: ideias e temas quentes da semana (eu trago-tas).'],
  ['Terça', 'Guiões (eu escrevo, tu ajustas a tua maneira de falar).'],
  ['Quarta', 'Gravar.'],
  ['Quinta', 'Gravar.'],
  ['Sexta', 'Editar (legendas e capas por mim).'],
]

// Métricas: medir no dia 1 de cada mês. `base` = o ponto de partida lido a 29/11/2026.
export const METRICAS = {
  base: [['406', 'seguidores'], ['6', 'publicações em novembro'], ['133', 'gostos nessas 6'], ['21', 'comentários nessas 6']] as [string, string][],
  medir: ['Número de publicações', 'Tipo de publicações (reel, carrossel, foto)', 'Alcance total', 'Novos seguidores', 'Pedidos de noivos vindos do Instagram', 'Taxa de conversão (do conteúdo ao pedido)', 'Intuito vs. resultado de cada publicação'],
  proxima: '1 de janeiro: medir dezembro e comparar com esta base.',
}

const IG = 'https://www.instagram.com/rui_goncalves_rl/'

export const POSTS: Post[] = ([
  // ---------- novembro: já publicado (lido do perfil a 29/11) ----------
  { data: '2026-11-17', tipo: 'foto', serie: 'Bastidores', ep: '', apareces: 'em foto', duracao: 'foto', funil: 'conexão',
    titulo: 'Zankyou Wedding Club: estar nos sítios certos', gancho: '«Crescer também é isto: sair da zona de conforto…»',
    guiao: ['Publicado.'], visual: 'Fotos do evento.', legenda: 'Crescer também é isto: sair da zona de conforto, estar nos sítios certos e rodear-nos de quem nos inspira…',
    cta: '', stories: '', nota: '', publicado: { url: IG + 'p/Df1ybO8kfXx/', gostos: 23, comentarios: 4 } },
  { data: '2026-11-20', tipo: 'reel', serie: 'Mentoria', ep: '', apareces: 'a falar', duracao: 'reel', funil: 'conexão',
    titulo: 'Mentoria seag.up: posto à prova', gancho: '«Hoje foi mais um dia de mentoria…»',
    guiao: ['Publicado.'], visual: '', legenda: 'Hoje foi mais um dia de mentoria com a @seag.up e mais um dia de desbloqueio…',
    cta: '', stories: '', nota: 'O de menor alcance do mês (4 gostos): o tema «formação» sozinho não puxa. Junta-lhe sempre uma história tua.', publicado: { url: IG + 'reel/Df-NZc2xd6P/', gostos: 4, comentarios: 1 } },
  { data: '2026-11-21', tipo: 'reel', serie: 'Um Dia Como CEO', ep: 'ep. 01', apareces: 'a falar', duracao: '76 s', funil: 'alcance',
    titulo: 'Desta vez não fui eu a filmar', gancho: '«Hoje não venho filmar. Venho representar a equipa.»',
    guiao: ['Publicado.'], visual: 'Vídeo do Zankyou com legendas Montserrat.', legenda: 'Desta vez não fui eu a filmar. Na XIX edição do Zankyou Wedding Club…',
    cta: '', stories: '', nota: 'O melhor do mês (42 gostos, 10 comentários). Candidato a post fixado.', publicado: { url: IG + 'reel/DgADOitRtW2/', gostos: 42, comentarios: 10 } },
  { data: '2026-11-23', tipo: 'foto', serie: 'História', ep: '', apareces: 'em foto', duracao: 'carrossel', funil: 'conexão',
    titulo: 'Exatamente há um ano', gancho: '«Exatamente há um ano, jamais imaginaria estar aqui.»',
    guiao: ['Publicado.'], visual: 'O estúdio vazio, paredes por acabar.', legenda: 'Exatamente há um ano, jamais imaginaria estar aqui…',
    cta: '', stories: '', nota: 'Boa história, 0 comentários: faltou uma pergunta no fim. Candidato a fixado (história).', publicado: { url: IG + 'p/DgGjvaZkcyF/', gostos: 22, comentarios: 0 } },
  { data: '2026-11-26', tipo: 'foto', serie: 'Vida', ep: '39 anos', apareces: 'em foto', duracao: 'foto', funil: 'conexão',
    titulo: 'Um roast deste último ano (feito pela minha IA)', gancho: '«Parabéns, Rui! 39 anos. Vamos a isto, sem anestesia.»',
    guiao: ['Publicado.'], visual: '', legenda: 'UM ROAST DESTE ÚLTIMO ANO (feito pela minha IA)…',
    cta: '', stories: '', nota: 'Humor funciona (30 gostos). Repetir o formato de vez em quando.', publicado: { url: IG + 'p/DgN9kldxN4b/', gostos: 30, comentarios: 3 } },
  { data: '2026-11-28', tipo: 'reel', serie: 'Bastidores', ep: 'dia de órbita', apareces: 'a falar', duracao: '155 s', funil: 'alcance',
    titulo: 'Um dia de formação: marca pessoal', gancho: '«8h30 da manhã, nevoeiro cerrado…»',
    guiao: ['Publicado.'], visual: 'Vlog do Eclipse by Órbita, capa «um dia de formação / marca pessoal».', legenda: '8h30 da manhã, nevoeiro cerrado e eu a caminho de um dia inteiro de formação em marca pessoal…',
    cta: '', stories: '', nota: '155 s é longo para alcance: os próximos de alcance até 45 s.', publicado: { url: IG + 'reel/DgTnPaNNEmx/', gostos: 14, comentarios: 3 } },

  // ---------- semana 1 · 30 nov a 6 dez ----------
  { data: '2026-12-01', tipo: 'carrossel', serie: 'Opinião', ep: 'Pergunta séria', apareces: 'não', duracao: '4 slides', funil: 'alcance',
    titulo: 'O teu cliente não tem 30 minutos para uma reunião', gancho: '«O teu cliente não tem 30 minutos para uma reunião. Mas tu vais estar lá 8, 10 ou 12 horas…»',
    guiao: ['Publicado.'], visual: 'Carrossel escuro «Pergunta séria», contador 01/04.', legenda: 'O teu cliente não tem 30 minutos para uma reunião… Concordas ou achas exagero? 👇',
    cta: '«Concordas ou achas exagero?»', stories: 'Na véspera: pergunta nas stories sobre o tema (feito).',
    nota: 'Fora do plano, mas segue o método: pergunta nas stories, opinião, pergunta no fim. 7 gostos, 2 comentários ao fim de 1 dia (lido a 2/12).', publicado: { url: IG + 'p/DgX54QAEb5-/', gostos: 7, comentarios: 2 } },

  { data: '2026-12-11', tipo: 'reel', serie: 'Eu de 2016 vs. Eu de 2026', ep: 'ep. 01', apareces: 'voz off', duracao: '30 s', funil: 'alcance',
    titulo: '10 anos depois',
    gancho: 'Ecrã dividido: «2016» / «2026». Mesma entrada de igreja.',
    guiao: [
      'Voz off: «A primeira entrada de igreja que filmei. E a última.»',
      '«Em 2016 eu tinha uma câmara e muita vontade.»',
      '«Hoje tenho uma equipa. E aprendi que o mais importante nunca foi a câmara.»',
      '«Foi saber esperar pelo momento.»',
    ],
    visual: 'Arquivo antigo (sem vergonha) vs. um filme recente.',
    legenda: 'A primeira entrada de igreja que filmei vs. a última. 10 anos. Muita coisa mudou, outra não. Qual foi a tua primeira vez a fazer o que fazes hoje?',
    cta: 'Pergunta no fim da legenda (puxa comentários).',
    stories: 'Uma foto tua antiga com «2016» e uma de agora.',
    nota: 'Só arquivo: monta-se sem gravar. Estava para 30/11 e não saiu; passou para ter 8 dez e depois para sex 11 dez (o 8/12 ficou para o reel do 2028).' },

  { data: '2026-12-02', tipo: 'reel', serie: 'História', ep: 'o meu casamento', apareces: 'a falar', duracao: '50 a 60 s', funil: 'conexão',
    titulo: 'Esperei 4 anos pelas fotos do meu casamento',
    gancho: '«Casei em 2017. As fotos do meu casamento chegaram em 2021.»',
    guiao: [
      '(0 a 5 s) «Casei em 2017. As fotos do meu casamento chegaram em 2021.» (no ecrã: «4 anos»)',
      '(5 a 20 s) «Durante esses 4 anos, perguntei muitas vezes quando é que chegavam. Primeiro eram semanas. Depois meses. A certa altura, deixei de perguntar.»',
      '(20 a 35 s) «Quando finalmente chegaram…» (diz tu, com as tuas palavras, o que sentiste nesse momento. É o coração do vídeo.)',
      '(35 a 50 s) «Hoje, do outro lado, lembro-me disso em cada casamento que fazemos. Os nossos noivos veem as primeiras fotos logo no dia, ou nos dias a seguir. E em 30 dias já estão a escolher as fotos do casamento deles. Porque ninguém devia ter de perguntar onde estão as memórias do dia mais importante da vida.»',
      '(50 a 55 s) «E tu, quanto tempo esperaste pelas fotos do teu casamento?»',
    ],
    visual: 'Tu a falar para a câmara, vertical. Se a tua mulher autorizar, 2 ou 3 fotos do vosso casamento de 2017 pelo meio. Texto grande «2017 → 2021» no início.',
    legenda: 'Casei em 2017. As fotos do meu casamento chegaram em 2021. Quatro anos à espera das memórias do dia mais importante da nossa vida. Hoje, do outro lado, lembro-me disso em cada casamento que fazemos: os nossos noivos veem as primeiras fotos logo no dia ou nos dias a seguir, e em 30 dias já estão a escolher as fotos do casamento deles. Quanto tempo esperaste tu pelas fotos do teu casamento? 👇',
    cta: 'Pergunta no fim (vídeo e legenda): «Quanto tempo esperaste pelas fotos do teu casamento?»',
    stories: 'Sondagem: «Recebeste as fotos do teu casamento a tempo?» Sim / Não. (Junto às stories de opinião de hoje.)',
    nota: 'História pessoal + momento vulnerável + valores (marca pessoal). NUNCA dizer nem insinuar quem foi o fotógrafo: a história é sobre ti, não sobre um colega. O contraste 4 anos vs. 30 dias fica numa só frase (não vender). «A escolher as fotos» e não «fotos finais»: a edição final vem depois da seleção. Gravar e publicar qua 2 na conta pessoal. Publicado a 2/12: 1130 visualizações, 14 gostos, 1 comentário ao fim de 1 dia (lido a 3/12). Saiu só na pessoal: experimenta no telemóvel (…, Editar) convidar a @rlphoto_fotografia.video como colaboradora, é uma história que interessa aos noivos.', publicado: { url: IG + 'reel/DgdSDkdC4wQ/', gostos: 14, comentarios: 1 }, conta: 'colab' },

  { data: '2026-12-02', tipo: 'reel', serie: 'Opinião', ep: 'stories', apareces: 'a falar', duracao: '50 s · stories', funil: 'alcance',
    titulo: 'O Instagram mostra 30 segundos. O resto também conta.',
    gancho: '«Vou dizer uma coisa que talvez não devesse dizer aqui, no Instagram.»',
    guiao: [
      '(0 a 8 s) «Vou dizer uma coisa que talvez não devesse dizer aqui, no Instagram.»',
      '(8 a 20 s) «A maior parte dos noivos escolhe quem vai filmar o casamento por aqui. E eu percebo, eu também escolho muita coisa assim.»',
      '(20 a 35 s) «Mas o que se vê aqui são os 30 melhores segundos de um dia de 14 horas. O que ninguém vê é o resto: a chuva que não estava prevista, o atraso de uma hora, o padre que não deixa filmar.»',
      '(35 a 45 s) «E é aí que eu acho que se percebe com quem se está. Não no vídeo bonito. No que se faz quando as coisas não correm como planeado.»',
      '(45 a 50 s) «É isso que eu tento ser no dia. E tu, escolheste ou vais escolher assim? Responde aqui.»',
    ],
    visual: 'Tu no escritório, plano médio, vertical, uma só tomada (ou 2 cortes). Legendas Montserrat. Pode entrar 1 ou 2 planos rápidos de bastidores num dia de chuva ou de atraso.',
    legenda: '(Stories: sem legenda longa. Texto no ecrã no início: «Uma opinião que talvez não devesse dar aqui».)',
    cta: 'Autocolante de sondagem no último ecrã: «Escolheste (ou vais escolher) quem filma o casamento pelo Instagram?» Sim / Não.',
    stories: 'É o próprio conteúdo do dia: 50 s nas stories da conta pessoal. Se o Instagram cortar, fica em 2 stories (0 a 25 s e 25 a 50 s).',
    nota: 'Opinião sobre o setor (marca pessoal), no tom «a minha visão», sem dar ordens aos noivos. Gravar e publicar qua 2 na conta pessoal @rui_goncalves_rl.' },

  { data: '2026-12-03', tipo: 'reel', serie: 'Mesmos Noivos, 3 Editores', ep: 'ep. 01', apareces: 'não', duracao: '45 s', funil: 'conexão',
    titulo: 'Os mesmos 5 minutos, 3 filmes diferentes',
    gancho: 'Texto no ecrã: «3 editores. As mesmas imagens. 2 horas. Qual escolhias?»',
    guiao: [
      'Cartão «Editor A»: 12 s do corte dele.',
      'Cartão «Editor B»: 12 s.',
      'Cartão «Editor C»: 12 s.',
      'Os três lado a lado, 3 s.',
      'Cartão: «Vota nas stories. O vencedor escolhe a música do próximo episódio.»',
    ],
    visual: 'Só os cortes, sem rostos da equipa (revelas quem é quem no ep. 02).',
    legenda: 'Dei o mesmo material de um casamento a 3 editores da minha equipa. 2 horas. Ninguém viu o trabalho dos outros. Qual escolhias para o teu casamento? Vota nas stories.',
    cta: '«Vota nas stories.»',
    stories: '3 stories, uma com cada corte, e uma sondagem final A / B / C. Votação aberta até sábado.',
    nota: 'Bastidores e equipa. Os noivos do material têm de autorizar. Se os cortes não chegarem a tempo, troca com o dia 10.' },

  { data: '2026-12-05', tipo: 'reel', serie: 'Ouvi numa reunião', ep: 'ep. 01', apareces: 'a falar', duracao: '30 a 35 s', funil: 'conexão',
    titulo: 'Quando me chatear com ele, ponho o filme do casamento',
    gancho: '«Numa reunião, um noivo disse-me a coisa mais honesta que já ouvi sobre casamentos.»',
    guiao: [
      '«Perguntei-lhe porque é que queria um filme do casamento.»',
      '«E ele respondeu: no fim do dia, quando me chatear, ponho o filme, penso que foi bonito e que ainda vale a pena.»',
      '«Não é para mostrar aos amigos. Não é para o Instagram.»',
      '«É para os dias maus.»',
      '«E vocês? Para que é que querem o vosso?»',
    ],
    visual: 'Tu a falar para a câmara, plano médio, no escritório (o mesmo enquadramento em todos os episódios da série). A frase do noivo aparece no ecrã como citação. Planos de arquivo de um casal a rir a meio. Legendas dinâmicas no estilo aprovado (pedir «legenda ns conta» na sessão Editor Reels).',
    legenda: 'Numa reunião, um noivo disse-me para que queria o filme do casamento. Ainda não me esqueci da resposta. E vocês, para que querem o vosso?',
    cta: 'Pergunta no fim do vídeo e da legenda.',
    stories: 'Caixa de pergunta: «Para que queres o filme do teu casamento?» Partilhar as melhores respostas (sem nomes, se pedirem).',
    nota: 'Série nova: frases reais ouvidas nas reuniões (lista com os noivos e o minuto na sessão ACCOUNT MANAGER, 3/12). Origem: frase n.º 8 dessa lista. Nunca dizer nomes nem contar a vida deles: só a frase. Ouvir o minuto na gravação antes de gravar, a transcrição é automática.' },

  { data: '2026-12-06', tipo: 'carrossel', serie: 'Para noivos', ep: '', apareces: 'não', duracao: '8 slides', pronto: true, funil: 'conversão',
    titulo: 'Vais casar em 2027? Não faças isto nos próximos 2 meses',
    gancho: 'Slide 1: «Vais casar em 2027? Não faças isto nos próximos 2 meses.»',
    guiao: [
      'Slide 2: «1. Não marques a quinta antes de saberes quantos convidados querem.»',
      'Slide 3: «2. Não peças 30 orçamentos. Escolhe 3 pessoas de quem gostas do trabalho e fala com elas.»',
      'Slide 4: «3. Não deixes a foto e o vídeo para o fim. As boas datas de verão fecham primeiro.»',
      'Slide 5: «4. Não escolhas só pelo Instagram. Marquem uma conversa e percebam se confiam em quem vai estar convosco o dia todo.»',
      'Slide 6: «5. Não decidas sozinha. Data, convidados e orçamento decidem-se a dois.»',
      'Slide 7: «A ordem certa: data, convidados, espaço, foto e vídeo.»',
      'Slide 8: «Guarda e envia ao teu par.»',
    ],
    visual: 'Já feito (refeito a 7/12 no estilo das legendas dos reels): fundo castanho, Montserrat em minúsculas, palavras-chave a negrito e dourado, separadores «o erro 1/5». Sem fotos e sem noivos. 8 imagens 1080×1350 (4:5), com tudo dentro do quadrado do meio para não cortar ao publicar (abaixo, para descarregar). Publicar por esta ordem.',
    ficheiros: Array.from({ length: 8 }, (_, i) => `/instagram/2026-12-06/${String(i + 1).padStart(2, '0')}.jpg`),
    legenda: 'Dezembro é o mês com mais pedidos de casamento. 💍

Se vais casar em 2027, guarda isto: são os erros que mais vejo nos primeiros meses de planeamento.

Já tens data? Escreve DATA nos comentários e eu digo-te se ainda está livre.

#casamento2027 #noivos2027 #casamentoportugal #fotografiadecasamento #videodecasamento',
    cta: '«Escreve DATA nos comentários.» Responde a cada um por mensagem privada.',
    stories: 'Partilha o carrossel + caixa de pergunta: «Vais casar em 2027? Qual é a tua maior dúvida?» (fundo pronto abaixo).',
    storiesFicheiros: ['/instagram/stories/2026-11-19.jpg'],
    nota: 'Estava para 19 nov e não saiu: passa a ser o primeiro domingo de conversão. Só na conta pessoal, sem colab: carrossel de texto não entra na grelha da RL (decidido a 6/12).', conta: 'pessoal' },

  // ---------- semana 2 · 7 a 13 dez ----------
  { data: '2026-12-07', tipo: 'reel', serie: 'Telemóvel vs. Cinema', ep: 'ep. 01', apareces: 'voz off', duracao: '30 s', funil: 'alcance',
    titulo: 'A primeira dança, duas vezes',
    gancho: 'Ecrã dividido. Texto: «O telemóvel do tio vs. o filme.»',
    guiao: [
      'Voz off: «Este é o vídeo que o tio fez da primeira dança.»',
      '«Este é o nosso. Mesmo momento, mesma música.»',
      '«Não é a câmara. É a luz, o som e saber onde estar.»',
      '«O vídeo do tio também é precioso. Mas não é um filme.»',
    ],
    visual: 'Ecrã dividido em cima/baixo. Som do telemóvel de um lado, música limpa do outro.',
    legenda: 'Pedi a um convidado o vídeo que fez da primeira dança. Mesmo momento, duas memórias muito diferentes. Envia a quem acha que basta o telemóvel.',
    cta: '«Envia a quem acha que basta o telemóvel.» (partilhas = alcance)',
    stories: '«Obrigado ao tio __» + sondagem: «Já viste os vídeos do teu casamento feitos pelos convidados?»',
    nota: 'Autorização do convidado e dos noivos. Nunca gozar com o vídeo dele.' },

  { data: '2026-12-09', tipo: 'reel', serie: 'Contador 2027', ep: 'ep. 01', apareces: 'a falar', duracao: '35 s', funil: 'alcance',
    titulo: 'Hoje começo a contar',
    gancho: 'Contador no ecrã: «DATAS DE 2027: __ / 40»',
    guiao: [
      '«Este número vai aparecer em todos os vídeos desta série.»',
      '«São as datas de 2027 que já estão fechadas. __ de quarenta.»',
      '«Vou mostrar como se enche uma agenda de casamentos. As reuniões, as datas que ganho, as que perco. Sem preços.»',
      '«Se casam em 2027, este número interessa-vos mais do que pensam.»',
    ],
    visual: 'Tu sentado no escritório, plano médio, luz de janela. Contador grande no canto (Montserrat).',
    legenda: 'Episódio 01. Vou contar aqui como se enche uma agenda de casamentos para 2027. Datas, decisões, erros. Sem preços. Segue para veres o número a mexer.',
    cta: '«Segue para veres o número a mexer.»',
    stories: 'Partilha + caixa: «O que queres que eu mostre nesta série?» (fundo pronto abaixo).',
    storiesFicheiros: ['/instagram/stories/2026-11-21.jpg'],
    nota: 'Usa o número real. Gravar qua 2 ou qui 3.' },

  { data: '2026-12-10', tipo: 'reel', serie: 'Mesmos Noivos, 3 Editores', ep: 'ep. 02', apareces: 'não', duracao: '35 s', funil: 'conexão',
    titulo: 'Quem ganhou',
    gancho: 'Texto: «Votaram __ pessoas. Ganhou o Editor __.»',
    guiao: [
      'Percentagens da votação.',
      'A cara dos 3 editores pela primeira vez, cada um com uma frase: «Eu fui pelo…» (o estilo deles).',
      'Cartão: «Episódio 03 no fim do mês. Música escolhida pelo vencedor.»',
    ],
    visual: 'Planos dos editores no escritório a ver o resultado (reação real).',
    legenda: 'Ganhou o Editor __ (o ___). Cada um viu o mesmo casamento de forma diferente. É por isso que trabalhamos em equipa.',
    cta: 'Sem pedido.',
    stories: 'Bastidores da reação + «obrigado a quem votou».',
    nota: 'Usa o número real da votação.' },

  { data: '2026-12-12', tipo: 'reel', serie: 'Contador 2027', ep: 'ep. 02', apareces: 'a falar', duracao: '35 s', funil: 'conexão',
    titulo: 'A data que perdi',
    gancho: 'Contador: «DATAS DE 2027: __ / 40» + «Esta semana perdi uma.»',
    guiao: [
      '«Estas semanas fechei __ datas. E perdi uma.»',
      '«Um casal escolheu outra empresa. Está tudo bem.»',
      '«Aprendi uma coisa: quando a primeira conversa é sobre preço, raramente fecha. Quando é sobre o dia deles, quase sempre.»',
      '«__ de quarenta. Até ao próximo episódio.»',
    ],
    visual: 'Mesmo enquadramento do ep. 01 (a repetição é intencional). 2 planos de reuniões com noivos.',
    legenda: 'Contador 2027, episódio 02. Datas fechadas, uma perdida. E o que aprendi com isso.',
    cta: 'Sem pedido.',
    stories: 'Sondagem: «Já escolheste um fornecedor só pelo preço?» Sim / Não (fundo pronto abaixo).',
    storiesFicheiros: ['/instagram/stories/2026-12-03.jpg'],
    nota: 'Momento vulnerável (marca pessoal). Se a realidade mudar, regrava a frase do número.' },

  { data: '2026-12-13', tipo: 'reel', serie: 'Para noivos', ep: '', apareces: 'não', duracao: '21 s', pronto: true, funil: 'conversão',
    titulo: 'Foste pedida? Os primeiros 7 dias',
    gancho: 'Cartão 1: «foste pedida? os primeiros 7 dias»',
    guiao: [
      'Cartão «dia 1»: «Não digas nada a ninguém durante umas horas. É vosso.»',
      'Cartão «dia 2»: «Contem à família. Combinem antes por que ordem.»',
      'Cartão «dia 3»: «Definam o tipo de casamento: grande, pequeno, igreja, civil.»',
      'Cartão «dias 4 e 5»: «2 ou 3 datas possíveis e uma lista rápida de convidados.»',
      'Cartão «dias 6 e 7»: «Visitem 2 espaços. Só depois falem com fotografia e vídeo.»',
      'Cartão final: «guarda, para o dia em que te pedirem.»',
    ],
    visual: 'Já feito: reel de cartões (1080×1920, 21 s, sem música). No Instagram, escolhe um áudio calmo em tendência e usa a capa abaixo.',
    ficheiros: ['/instagram/2026-12-17/reel.mp4', '/instagram/2026-12-17/capa.jpg'],
    legenda: 'Para quem for pedida nas próximas semanas: os primeiros 7 dias, sem pânico. Já foste pedida? Escreve PEDIDA nos comentários e envio-te as datas de 2027 que ainda temos livres.',
    cta: '«Escreve PEDIDA nos comentários.» Responde por mensagem privada.',
    stories: 'Caixa: «Foste pedida este ano? Conta como foi.»',
    nota: 'Já está feito: podes agendá-lo já. Colab com a conta da empresa.' },

  { data: '2026-12-08', tipo: 'reel', serie: 'Para noivos', ep: '2028', apareces: 'a falar', duracao: '40 s', funil: 'conversão',
    titulo: 'Já estamos a fechar casamentos para 2028. Sabes porquê?',
    gancho: 'Tu a olhar para a câmara, primeira frase logo no 1.º segundo. Texto no ecrã: «já estamos a fechar 2028.»',
    guiao: [
      '«Já estamos a fechar casamentos para 2028. E eu sei o que estás a pensar: é cedo demais.»',
      '«Não é. Os fornecedores de que mais gostam só fazem um casamento por dia. Eu também.»',
      '«E em 2028 há vinte e dois sábados entre maio e setembro. Vinte e dois, para todos os casais que querem casar no verão.»',
      '«Por isso, o que eu digo aos noivos é isto: data flexível, fornecedores fixos.»',
      '«Escolham duas ou três datas. Perguntem aos fornecedores de sonho por essas mesmas datas. E fechem onde estão os que mais querem.»',
      '«E reservar cedo não é pagar tudo já. É estratégia. É garantir hoje as pessoas que querem no vosso dia.»',
      '«Casam em 2028? Escrevam 2028 nos comentários e eu digo-vos que datas ainda temos.»',
    ],
    visual: 'Escritório, plano médio, luz de janela (mesmo enquadramento dos outros reels a falar). Legendas no estilo aprovado (Montserrat Light + Bold em minúsculas). Palavras a destacar: «2028», «um casamento por dia», «22 sábados», «data flexível, fornecedores fixos», «é estratégia». Capa: a imagem abaixo (corredor da cerimónia + «já estamos a fechar 2028.»). Os outros 7 slides do carrossel ficam na pasta para usar nas stories, se quiseres.',
    ficheiros: ['/instagram/2028-reservas/01.jpg'],
    legenda: 'Já estamos a fechar casamentos para 2028. Não é pressa: os fornecedores de que mais gostam só fazem um casamento por dia, e em 2028 há 22 sábados entre maio e setembro. Se querem mesmo aquelas pessoas no vosso dia, comecem pelas datas delas. Casam em 2028? Escreve 2028 nos comentários e eu digo-te que datas ainda temos.',
    cta: '«Escrevam 2028 nos comentários.» Responder a cada um por mensagem privada.',
    stories: 'Partilha + sondagem: «Já sabem o ano do vosso casamento? 2027 / 2028 / ainda não».',
    nota: 'Era o carrossel de 13/12; a 7/12 decidimos fazer em reel a falar e passou para seg 8 dez. Gravar de manhã e publicar ao fim do dia (18h–20h). Sai em colab com a empresa. Confirma o número de datas livres antes de responder aos comentários.' },

  // ---------- semana 3 · 14 a 20 dez ----------
  { data: '2026-12-14', tipo: 'reel', serie: 'Reação', ep: '', apareces: 'a falar', duracao: '35 s', funil: 'alcance',
    titulo: 'Casamentos filmados para o TikTok?',
    gancho: '«Há noivos a pedir que o casamento seja filmado na vertical, para o TikTok. Vou dar a minha opinião.»',
    guiao: [
      '«Percebo. É onde vocês vivem.»',
      '«Mas daqui a 20 anos não vão abrir o TikTok para ver o vosso casamento.»',
      '«Nós fazemos as duas coisas: o filme para guardar e os vídeos curtos para partilhar na semana a seguir.»',
      '«Vertical ou horizontal? Diz-me o que preferias.»',
    ],
    visual: 'Tu a falar, com o ecrã a rodar entre vertical e horizontal no meio do vídeo.',
    legenda: 'Vertical para o TikTok ou horizontal para a televisão? Já me pediram as duas coisas no mesmo casamento. O que preferias?',
    cta: 'Pergunta direta (opiniões dividem: alcance).',
    stories: 'Sondagem: «Vertical / Horizontal».',
    nota: 'Reação a um tema quente (marca pessoal). Gravar qua 2 ou qui 3.' },

  { data: '2026-12-16', tipo: 'reel', serie: 'Ouvi numa reunião', ep: 'ep. 02', apareces: 'a falar', duracao: '25 a 30 s', funil: 'alcance',
    titulo: 'Ela tem 13 anos e vai levar as alianças',
    gancho: '«Perguntei a uns noivos quem ia levar as alianças. A resposta tem 13 anos e quatro patas.»',
    guiao: [
      '«É a cadela deles. Tem 13 anos.»',
      '«Não é a mais rápida. Se calhar para a meio do corredor para cheirar alguém.»',
      '«E é exatamente isso que eu quero filmar.»',
      '«Os planos perfeitos esquecem-se. Os que correm mal são os que vocês vão ver mil vezes.»',
      '«Quem leva as vossas alianças?»',
    ],
    visual: 'Mesmo enquadramento do ep. 01. A meio, planos de arquivo de um cão num casamento (só de casais que autorizaram). Legendas dinâmicas no estilo aprovado.',
    legenda: 'A pessoa mais importante do corredor tem 13 anos e quatro patas. Quem leva as vossas alianças?',
    cta: '«Quem leva as vossas alianças?» (comentários e partilhas = alcance)',
    stories: 'Sondagem: «Animal no casamento: sim ou não?»',
    nota: 'Origem: frase n.º 10 da lista. Sem nomes. Se o casal autorizar, no dia do casamento filma-se a cadela e faz-se o ep. «o que aconteceu». O «2016 vs. 2026 ep. 02» que estava neste dia passa para janeiro.' },

  { data: '2026-12-17', tipo: 'reel', serie: 'Ainda Casados', ep: 'ep. 01', apareces: 'voz off', duracao: '40 s', funil: 'conexão',
    titulo: '«Há quantos anos estão casados?»',
    gancho: 'Primeira resposta do casal, sem música: «Quarenta e dois anos.»',
    guiao: [
      'Tu (fora de plano): «Há quantos anos estão casados?»',
      'Casal responde (deixa respirar, sem cortes rápidos).',
      'Tu: «O que é que ninguém vos disse antes de casar?»',
      'Casal responde.',
      'Tu: «Posso fazer-vos uma fotografia?» e o retrato a preto e branco a ecrã inteiro, 2 segundos, silêncio.',
      'Cartão final: «Ainda Casados · ep. 01 · Setúbal»',
    ],
    visual: 'Câmara à altura dos olhos, lapela no casal, rua com vida ao fundo. O retrato P&B é a assinatura de todos os episódios.',
    legenda: 'O Sr. ___ e a D. ___, casados há __ anos. Perguntei-lhes o que ninguém lhes disse antes de casar. Ainda Casados, episódio 01.',
    cta: '«Envia a quem está casado há muitos anos.»',
    stories: 'Bastidores (foto tua com o casal, com autorização) + sondagem: «Conheces um casal que devia aparecer aqui?»',
    nota: 'Gravado sáb 12. Autorização por escrito e foto impressa para o casal.' },

  { data: '2026-12-19', tipo: 'foto', serie: 'Ainda Casados', ep: 'retrato', apareces: 'não', duracao: '1 foto', funil: 'conexão',
    titulo: 'O retrato a preto e branco',
    gancho: 'A foto só, sem texto por cima.',
    guiao: [
      'Legenda longa ao estilo Humans of New York: a história do casal nas palavras deles (4 a 6 linhas, entre aspas).',
      'Fechas com uma linha tua: «Dei-lhes esta fotografia impressa. Ficou na sala.»',
    ],
    visual: 'O melhor retrato P&B, em 4:5.',
    legenda: '«[as palavras deles].» Dei-lhes esta fotografia impressa. Ficou na sala.',
    cta: 'Sem pedido.',
    stories: 'Nenhuma extra.',
    nota: 'Uma foto única dá respiração à grelha.' },

  { data: '2026-12-20', tipo: 'reel', serie: 'Contador 2027', ep: 'ep. 03', apareces: 'a falar', duracao: '30 s', funil: 'conversão',
    titulo: 'A época dos pedidos',
    gancho: 'Contador: «DATAS DE 2027: __ / 40» + «Começou a época dos pedidos.»',
    guiao: [
      '«Dezembro é o mês com mais pedidos de casamento.»',
      '«Nas próximas semanas vão ser pedidas centenas de pessoas. E em janeiro todas vão procurar data, espaço e fotógrafo ao mesmo tempo.»',
      '«__ de quarenta. Se já têm data, escrevam DATA nos comentários. Eu digo-vos se ainda está livre.»',
    ],
    visual: 'Mesmo enquadramento. Fecho com um plano de um pedido (de um pré-wedding autorizado).',
    legenda: 'Contador 2027, episódio 03. Começou a época dos pedidos. Já têm data? Escrevam DATA nos comentários e eu digo-vos se ainda está livre.',
    cta: '«Escreve DATA nos comentários.»',
    stories: 'Sondagem: «Achas que vais ser pedida este Natal?» (tom leve).',
    nota: 'Colab com a conta da empresa.' },

  // ---------- semana 4 · 21 a 27 dez ----------
  { data: '2026-12-21', tipo: 'reel', serie: 'A Foto Que Nunca Tiveram', ep: 'chamada', apareces: 'a falar', duracao: '30 s', funil: 'alcance',
    titulo: 'Procuro um casal',
    gancho: '«Procuro um casal que nunca teve fotografias do casamento.»',
    guiao: [
      '«Casaram à pressa, emigraram, não havia dinheiro. Há muitos assim.»',
      '«Quero dar-lhes a sessão que nunca tiveram. E o álbum.»',
      '«Se conheces um casal assim, os teus pais, avós, vizinhos, escreve-me.»',
      '«Em janeiro conto-vos a história deles.»',
    ],
    visual: 'Tu, plano próximo, fundo neutro. Fecha com fotos antigas de casamentos de família.',
    legenda: 'Procuro um casal que nunca teve fotografias do casamento. Quero dar-lhes a sessão e o álbum que nunca tiveram. Conheces alguém? Identifica nos comentários.',
    cta: '«Identifica nos comentários ou envia-me mensagem.»',
    stories: 'Partilha 3 vezes ao longo da semana com a caixa «Nomeia um casal».',
    nota: 'O post para ser muito partilhado: pede aos amigos para partilhar.' },

  { data: '2026-12-23', tipo: 'reel', serie: 'Remasterizamos o Casamento dos Teus Pais', ep: 'ep. 01', apareces: 'voz off', duracao: '45 s', funil: 'alcance',
    titulo: 'O casamento dos meus pais',
    gancho: 'Foto antiga gasta: «O casamento dos meus pais.»',
    guiao: [
      'Voz off: «Estas são as únicas fotografias do casamento dos meus pais.»',
      '«Restaurei-as e montei o filme que eles nunca tiveram.»',
      'O filme (fotos restauradas com movimento suave, música da época).',
      'Fecho com a reação deles a ver (se conseguires gravar).',
    ],
    visual: 'Antes/depois do restauro, depois o filme, depois a reação.',
    legenda: 'Restaurei as fotografias do casamento dos meus pais e fiz-lhes o filme que nunca tiveram. Em que ano casaram os teus?',
    cta: 'Pergunta na legenda.',
    stories: 'Bastidor do restauro + caixa: «Em que ano casaram os teus pais?»',
    nota: 'Precisa das fotos até 15 dez. Se não houver, troca com o 2016 vs. 2026.' },

  { data: '2026-12-24', tipo: 'reel', serie: 'Ouvi numa reunião', ep: 'ep. 03', apareces: 'a falar', duracao: '30 a 35 s', funil: 'conversão',
    titulo: 'Cortaram em tudo. Na foto e no vídeo, não.',
    gancho: '«Numa reunião, um casal fez as contas do casamento à minha frente.»',
    guiao: [
      '«A maquilhagem, o vestido, o ramo, as lembranças. Tudo caro.»',
      '«E disseram: há coisas que podemos cortar.»',
      '«Mas a foto e o vídeo é o último que vamos cortar. Porque é aí que vão ficar as nossas lembranças.»',
      '«Na memória também ficam. Mas rever é diferente.»',
      '«Se estão a fazer contas para 2027, escrevam DATA. Eu digo-vos se a vossa ainda está livre.»',
    ],
    visual: 'Mesmo enquadramento da série. Se o casal autorizar por escrito, usar a voz real do noivo (0:14 a 0:31 do corte que já está na pasta ganchos reunioes) por cima de planos do casamento deles; senão, contas tu. Legendas dinâmicas no estilo aprovado.',
    legenda: 'Fizeram as contas do casamento à minha frente e disseram o que nunca iam cortar. Estão a fazer contas para 2027? Escrevam DATA nos comentários.',
    cta: '«Escrevam DATA nos comentários.» Responder a cada um por mensagem privada.',
    stories: 'Sondagem: «Onde cortavas primeiro: lembranças ou flores?» (tom leve).',
    nota: 'Origem: frase n.º 11 da lista. Véspera de Natal é quando se fazem contas: bom dia para conversão. Sem autorização escrita, nada da voz nem da imagem deles.' },

  { data: '2026-12-25', tipo: 'foto', serie: 'Vida', ep: 'Natal', apareces: 'em foto', duracao: '1 foto', funil: 'conexão',
    titulo: 'Feliz Natal',
    gancho: 'Uma foto real tua com a família ou a equipa (não encenada).',
    guiao: ['Legenda curta e pessoal, 2 a 3 linhas. Sem venda.'],
    visual: 'Foto tua, tirada por alguém da família.',
    legenda: 'Este ano filmámos muitos dias importantes dos outros. Hoje é o nosso. Feliz Natal.',
    cta: 'Sem pedido.',
    stories: '1 ou 2 do teu dia, simples.',
    nota: '«Pai e família primeiro» está na tua bio: este post prova-o.' },

  { data: '2026-12-26', tipo: 'reel', serie: 'Ainda Casados', ep: 'ep. 02', apareces: 'voz off', duracao: '40 s', funil: 'conexão',
    titulo: 'O segundo casal',
    gancho: 'A frase mais forte da resposta deles, logo no início.',
    guiao: [
      'Mesma estrutura do ep. 01 (as 2 perguntas e a foto).',
      'Se o casal for diferente do primeiro (mais novo, casado há 5 anos), melhor.',
    ],
    visual: 'Igual ao ep. 01. A repetição é o que faz a série.',
    legenda: 'Ainda Casados, episódio 02. Fiz as mesmas duas perguntas a mais um casal.',
    cta: '«Envia a quem está casado.»',
    stories: 'Sticker «Adicionar o teu»: «Há quantos anos estão casados os teus pais?»',
    nota: 'Gravado sáb 12.' },

  { data: '2026-12-27', tipo: 'reel', serie: 'Para noivos', ep: 'Natal', apareces: 'a falar', duracao: '25 s', funil: 'conversão',
    titulo: 'Foste pedida no Natal?',
    gancho: '«Se foste pedida este Natal: parabéns. Agora respira.»',
    guiao: [
      '«Nos próximos dias toda a gente te vai perguntar a data.»',
      '«Não marques nada esta semana. Primeiro, quantos convidados querem.»',
      '«Quando tiverem uma data possível, escreve-me. Digo-te logo se está livre.»',
    ],
    visual: 'Tu, curto, tom leve. Fecho com um plano de um pedido autorizado.',
    legenda: 'Foste pedida no Natal? Parabéns. Escreve DATA nos comentários quando tiverem uma data em mente.',
    cta: '«Escreve DATA nos comentários.»',
    stories: 'Caixa: «Foste pedida este Natal? Mostra o anel.»',
    nota: 'Gravar qua 16 ou qui 17. Colab com a conta da empresa.' },

  // ---------- semana 5 · 28 a 31 dez ----------
  { data: '2026-12-28', tipo: 'carrossel', serie: 'Balanço', ep: '2026', apareces: 'em foto', duracao: '10 slides', funil: 'alcance',
    titulo: '2026 em números',
    gancho: 'Slide 1: «2026 em números (sem preços).»',
    guiao: [
      'Slide 2: «80+ casamentos.»',
      'Slide 3: «__ quilómetros.»',
      'Slide 4: «__ horas de edição.»',
      'Slide 5: «__ pessoas na equipa (comecei sozinho).»',
      'Slide 6: «1 erro que não repito: ___.»',
      'Slide 7: «1 momento que não esqueço: ___.» (com foto)',
      'Slide 8: «O estúdio novo.» (foto do «há um ano» vs. agora)',
      'Slide 9: «Em 2027: ___.»',
      'Slide 10: «Obrigado a quem confiou em nós.»',
    ],
    visual: 'Números grandes em Montserrat sobre fotos do ano. Slide 5 com foto da equipa.',
    legenda: 'O nosso 2026 em números. O que mais me orgulha não cabe num número: as pessoas que confiaram em nós. Obrigado.',
    cta: '«Guarda para comparares com 2027.»',
    stories: 'Partilha + sondagem: «2026 foi um bom ano para ti?»',
    nota: 'Preenche com os números reais (o /photo tem os dados). Eu faço as imagens.' },

  { data: '2026-12-30', tipo: 'reel', serie: 'A Foto Que Nunca Tiveram', ep: 'atualização', apareces: 'a falar', duracao: '25 s', funil: 'conexão',
    titulo: 'Recebi __ nomeações',
    gancho: '«Recebi __ mensagens de casais que nunca tiveram fotografias do casamento.»',
    guiao: ['«Li todas. Algumas fizeram-me parar.»', '«Escolhi um casal. Em janeiro vão conhecê-los.»', '«Obrigado a quem partilhou.»'],
    visual: 'Tu, curto. Planos de mensagens recebidas (nomes tapados).',
    legenda: 'Recebi __ nomeações. Escolhi um casal e em janeiro começamos. Obrigado a quem partilhou.',
    cta: 'Sem pedido.',
    stories: '«Continuam a chegar nomeações: guardo todas para 2027.»',
    nota: 'Usa o número real. Gravar qua 16 ou qui 17.' },

  { data: '2026-12-31', tipo: 'reel', serie: 'Contador 2027', ep: 'ep. 04', apareces: 'a falar', duracao: '30 s', funil: 'conversão',
    titulo: 'Último dia do ano',
    gancho: 'Contador: «DATAS DE 2027: __ / 40»',
    guiao: [
      '«Último episódio do ano.»',
      '«Começámos a contar com __ datas. Acabamos com __.»',
      '«Se foste pedida esta semana: parabéns. Em janeiro a agenda mexe muito depressa.»',
      '«Bom ano. Até 2027.»',
    ],
    visual: 'Mesmo enquadramento dos outros episódios. Fecho com fogo de artifício de um casamento.',
    legenda: 'Contador 2027, episódio 04. O ano acaba aqui, a agenda de 2027 não. Datas de 2027: escreve-me. Bom ano.',
    cta: '«Datas de 2027: escreve-me.»',
    stories: 'Contagem decrescente + mensagem de ano novo.',
    nota: 'Regrava a frase do número no próprio dia.' },
  // ---------- só na conta da empresa (@rlphoto_fotografia.video): 1 por semana, de arquivo ----------
  { data: '2026-12-04', conta: 'empresa', tipo: 'reel', serie: 'Arquivo RL', ep: 'Ana | Rui', apareces: 'não', duracao: '20 a 25 s', funil: 'alcance',
    titulo: 'Casam em 2027? (Ana | Rui na vertical)',
    gancho: 'Texto nos primeiros 2 s: «Casam em 2027?» sobre o plano mais forte do espelho.',
    guiao: ['O melhor reel orgânico da empresa (16,7 mil visualizações) remontado em 9:16 e encurtado para 20 a 25 s.', 'Fecho: cartão «Datas de 2027 abertas. Escrevam-nos.»'],
    visual: 'Vertical de raiz (não o horizontal numa moldura). Mesma música do original.',
    legenda: 'Ana e Rui. Um dia que ainda nos arrepia. Casam em 2027? Escrevam DATA nos comentários e dizemos-vos se ainda está livre.',
    cta: '«Escrevam DATA nos comentários.» Responder a cada um por mensagem privada.',
    stories: 'Partilhar o reel na conta da empresa e na pessoal.',
    nota: 'Só empresa. É o mesmo material do próximo anúncio: se o orgânico correr bem, é sinal para o anúncio.' },

  { data: '2026-12-11', conta: 'empresa', tipo: 'carrossel', serie: 'Arquivo RL', ep: 'mensagens', apareces: 'não', duracao: '6 slides', funil: 'conexão',
    titulo: 'O que os noivos nos escreveram depois',
    gancho: 'Slide 1: «O que os noivos nos escrevem quando recebem o filme.»',
    guiao: ['Slides 2 a 5: uma mensagem por slide (texto limpo, sem nomes completos), com uma foto do casamento ao lado.', 'Slide 6: «Obrigado por confiarem em nós. 2027: escrevam-nos.»'],
    visual: 'Fundo escuro, mensagem em letra grande, foto pequena do casal.',
    legenda: 'Há mensagens que valem mais do que qualquer prémio. Estas chegaram depois da entrega do filme. Obrigado a todos os nossos casais.',
    cta: 'Sem pedido forte: «Guarda para leres no dia em que receberes o teu.»',
    stories: 'Uma mensagem por story, ao longo do dia.',
    nota: 'Só empresa. Só com noivos que autorizaram. As mensagens vêm do WhatsApp ou das satisfações do portal.' },

  { data: '2026-12-15', conta: 'empresa', tipo: 'reel', serie: 'Arquivo RL', ep: 'Ana & Simão', apareces: 'não', duracao: '20 s', funil: 'alcance',
    titulo: 'Sesimbra, o mar ali ao lado (vertical)',
    gancho: 'Primeiro plano: o mar e o casal, com o texto «Um casamento com o mar ao lado.»',
    guiao: ['O segundo melhor reel da empresa (5953 visualizações) em 9:16 e 20 s.', 'Fecho: «Casamentos em Sesimbra, Setúbal e Alentejo · 2027»'],
    visual: 'Vertical de raiz. Corte mais rápido do que o original.',
    legenda: 'Ana e Simão, Sesimbra. O mar ali ao lado o dia todo. Vão casar perto do mar em 2027? Contem-nos onde.',
    cta: '«Contem-nos onde vão casar.»',
    stories: 'Partilhar com sondagem: «Casamento na praia ou no campo?»',
    nota: 'Só empresa.' },

  { data: '2026-12-18', conta: 'empresa', tipo: 'reel', serie: 'Arquivo RL', ep: 'same day edit', apareces: 'não', duracao: '30 s', funil: 'conexão',
    titulo: 'O filme que passou no jantar',
    gancho: 'Texto: «Filmado de manhã. Mostrado no jantar.»',
    guiao: ['Plano dos convidados a ver o same day edit no ecrã (reação).', '15 s do próprio filme.', 'Os noivos a ver: a cara deles é o fecho.'],
    visual: 'Reação primeiro, filme depois. Sem música por cima da reação: som real da sala.',
    legenda: 'Filmado de manhã, editado durante o dia, mostrado no jantar. A cara deles diz tudo.',
    cta: 'Sem pedido.',
    stories: 'Bastidor: o editor a trabalhar no carro ou na sala ao lado durante o casamento.',
    nota: 'Só empresa. Só com noivos que autorizaram (ver o projeto SDE Mauro e Bruna).' },

  { data: '2026-12-22', conta: 'empresa', tipo: 'carrossel', serie: 'Para noivos', ep: 'datas 2027', apareces: 'não', duracao: '5 slides', funil: 'conversão',
    titulo: 'Datas de 2027: o que ainda está livre',
    gancho: 'Slide 1: «Datas de 2027: o que ainda está livre.»',
    guiao: ['Slides 2 a 4: meses de 2027 com o número de sábados ainda livres (ex.: «junho: 2 sábados»).', 'Slide 5: «Escrevam DATA e dizemos-vos já se a vossa está livre.»'],
    visual: 'Calendário limpo, dourado e escuro, um mês por linha. Sem preços.',
    legenda: 'Antes de o ano acabar: estas são as datas de 2027 que ainda temos. Os sábados de verão são os primeiros a fechar. Escrevam DATA nos comentários.',
    cta: '«Escrevam DATA nos comentários.»',
    stories: 'Partilhar 2 vezes (22 e 26) com a caixa «Qual é a vossa data?»',
    nota: 'Só empresa. Usar os números reais da agenda (o mesmo número do Contador 2027).' },

  { data: '2026-12-29', conta: 'empresa', tipo: 'reel', serie: 'Arquivo RL', ep: 'casais de 2026', apareces: 'não', duracao: '30 s', funil: 'alcance',
    titulo: 'Os nossos casais de 2026',
    gancho: 'Texto: «2026 em 30 segundos.»',
    guiao: ['Um plano de cada casamento do ano (só casais que autorizaram), ao ritmo da música.', 'Fecho: «Obrigado. Venha 2027.»'],
    visual: 'Vertical, cortes no tempo da música, sem texto pelo meio.',
    legenda: 'Um plano de cada casamento que filmámos em 2026. Obrigado a todos os casais que confiaram em nós. Venha 2027.',
    cta: '«Identifica os teus amigos que casaram este ano.»',
    stories: 'Partilhar e pedir aos casais para repartilharem.',
    nota: 'Só empresa. Complementa o «2026 em números» da pessoal (28 dez).' },
] satisfies Post[]).sort((a, b) => a.data.localeCompare(b.data)) // ordem por data, mesmo que se mova uma publicação de dia

export const STORIES_FICHEIROS: Record<string, string[]> = {
  Quarta: ['/instagram/stories/quarta.jpg'],
  Sexta: ['/instagram/stories/sexta-1.jpg', '/instagram/stories/sexta-2.jpg'],
}

export const STORIES: [string, string][] = [
  ['Todos os dias', 'Pelo menos 1 story (regra da Bia). Mesmo sem nada de especial: o café no estúdio, o ecrã de edição, a estrada para um casamento.'],
  ['Segunda', 'Bastidores do escritório: o que a equipa está a editar esta semana (ecrã com timeline, sem nomes de clientes).'],
  ['Quarta', 'Caixa de pergunta sobre casamentos. Respondes às 3 melhores na sexta, em vídeo de 15 s.'],
  ['Sexta', 'Respostas às perguntas de quarta + sondagem leve («praia ou campo?», «dia ou noite?»).'],
  ['Fim de semana com casamento', '5 a 8 stories do dia: briefing, preparação, um detalhe, o pôr do sol. Nunca a cara dos noivos antes de eles verem.'],
  ['Sempre', 'Partilhar o post do dia nas stories 1 a 2 horas depois de publicar, com uma pergunta ou sondagem.'],
]
