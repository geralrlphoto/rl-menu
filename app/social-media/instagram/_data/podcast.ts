// Stories do podcast «Antes do Sim» ainda por publicar (feitas a 19/11/2026, pasta podcast-antes-do-sim/stories/para publicar).
// Saem na conta da RL. A «insight 04» (Quem vamos ouvir) já foi usada e não entra.
// Entram no calendário da Comunicação (/social-media) como stories, com a imagem para descarregar.

export type StoryPodcast = { data: string; titulo: string; ficheiro: string; texto: string; publicado?: boolean }

const F = (n: string) => `/instagram/podcast/${n}.jpg`

export const PODCAST_STORIES: StoryPodcast[] = [
  { data: '2026-12-10', titulo: 'Podcast · Anúncio', ficheiro: F('01'),
    texto: 'Primeira story da série: anuncia o podcast «Antes do Sim».\nAutocolante de contagem decrescente («Antes do Sim») para quem quiser ser avisado.' },
  { data: '2026-12-12', titulo: 'Podcast · Como nasceu', ficheiro: F('02'),
    texto: 'Conta como nasceu o podcast (o desafio que aceitámos).\nSem autocolantes: deixar o texto respirar.' },
  { data: '2026-12-14', titulo: 'Podcast · Uma conversa por mês', ficheiro: F('03'),
    texto: 'O formato: um convidado, um tema, 45 minutos.\nAutocolante de sondagem: «Ouvias no carro?» Sim / Claro.' },
  { data: '2026-12-16', titulo: 'Podcast · Para quem está a planear', ficheiro: F('04'),
    texto: 'Para quem é o podcast.\nAutocolante de pergunta: «Em que fase do planeamento estás?»' },
  { data: '2026-12-18', titulo: 'Podcast · Sem publicidade disfarçada', ficheiro: F('05'),
    texto: 'A promessa: números reais, prazos concretos, respostas francas.\nSem autocolantes.' },
  { data: '2026-12-20', titulo: 'Podcast · A temporada', ficheiro: F('07'),
    texto: 'A temporada, do pedido ao dia seguinte.\nAutocolante de sondagem: «Que episódio querias primeiro?» O início / O dia.' },
  { data: '2026-12-22', titulo: 'Podcast · Do que vamos falar', ficheiro: F('08'),
    texto: 'Alguns temas (custo, visita ao espaço, vestido e fato, flores).\nAutocolante de pergunta: «Que tema falta aqui?»' },
  { data: '2026-12-27', titulo: 'Podcast · Cada tema vem de um dia assim', ficheiro: F('09'),
    texto: 'De onde vêm os temas: do que vemos nos casamentos e do que os noivos nos perguntam.\nSem autocolantes.' },
  { data: '2026-12-29', titulo: 'Podcast · 3 conselhos no fim', ficheiro: F('10'),
    texto: 'Como acaba cada episódio: três conselhos para quem está a planear.\nAutocolante de reação (emoji) para medir interesse.' },
  { data: '2027-01-02', titulo: 'Podcast · Um episódio por mês', ficheiro: F('11'),
    texto: 'Marca na agenda: um episódio por mês, em áudio e em vídeo.\nAutocolante de lembrete/contagem decrescente.' },
  { data: '2027-01-05', titulo: 'Podcast · O que gostavas de perguntar?', ficheiro: F('12'),
    texto: 'Pôr o autocolante de PERGUNTA dentro da caixa vazia da imagem: «Deixa aqui a tua dúvida sobre o casamento».\nAs melhores perguntas vão para a conversa.' },
  { data: '2027-01-07', titulo: 'Podcast · Convidada Mariana (Halus Stories)', ficheiro: F('13'),
    texto: 'Apresenta a convidada. Mencionar a conta da Halus Stories (autocolante de menção) para ela partilhar.\nSó publicar com o episódio confirmado.' },
  { data: '2027-01-09', titulo: 'Podcast · Convidado DJ Cachapa', ficheiro: F('14'),
    texto: 'Apresenta o convidado. Mencionar a conta do DJ Cachapa para ele partilhar.\nSó publicar com o episódio confirmado.' },
]
