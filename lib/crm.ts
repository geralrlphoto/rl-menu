// Regras partilhadas do CRM (quadro /crm, ficha /crm/[id], sino do admin e estatísticas).
import { linkPublico } from '@/lib/site-url'

export const STATUSES = ['Por Contactar','Iniciar','Contactado','Agendar Reunião','Reunião Agendada','Proposta Enviada','Negociação','Follow Up 1','Follow Up 2','Follow Up 3','Fechou','NÃO FECHOU','Sem resposta','Encerrado','Cancelado']

export type ColunaKey = 'nova' | 'reuniao' | 'proposta' | 'follow' | 'encerrada'
export const REUNIAO_STATUSES = ['Reunião Agendada']
// Proposta enviada: coluna própria no quadro; conta como follow up para os lembretes de WhatsApp
export const PROPOSTA_STATUSES = ['Proposta Enviada']
export const FOLLOW_STATUSES = ['Proposta Enviada', 'Negociação', 'Follow Up 1', 'Follow Up 2', 'Follow Up 3']
export const ENCERRADA_STATUSES = ['Fechou', 'NÃO FECHOU', 'Sem resposta', 'Encerrado', 'Cancelado']

// Status aplicado quando um cartão é largado numa coluna (Encerrada pergunta ao utilizador)
export const DROP_STATUS: Record<Exclude<ColunaKey, 'encerrada'>, string> = {
  nova: 'Por Contactar',
  reuniao: 'Reunião Agendada',
  proposta: 'Proposta Enviada',
  follow: 'Negociação',
}

export function colunaDe(status: string | null | undefined): ColunaKey {
  const s = status ?? ''
  if (REUNIAO_STATUSES.includes(s)) return 'reuniao'
  if (PROPOSTA_STATUSES.includes(s)) return 'proposta'
  if (FOLLOW_STATUSES.includes(s)) return 'follow'
  if (ENCERRADA_STATUSES.includes(s)) return 'encerrada'
  return 'nova'
}

/* Nova lead sem reunião aceite pela RL: o portal da reunião (/r, /b) fica fechado.
   Sem pedido mostra o calendário; com pedido mostra-o a aguardar confirmação. */
export function portalFechado(c: { status?: string | null; reuniao_data?: string | null }): boolean {
  return colunaDe(c.status) === 'nova' && !c.reuniao_data
}

/* A RL já apresentou a proposta (PDF gerado ou lead depois da reunião): os valores podem ir para
   o portal. Antes disso só saem com a password, em /api/lead-page/proposta-acesso. */
/* Lead do Casamentos.pt por email que ainda não preencheu o formulário: o portal pede-lhe que o faça */
export function pedirFormulario(c: { como_chegou?: string | null; orcamento?: string | null }): boolean {
  return c.como_chegou === COMO_CHEGOU_MAIL && !c.orcamento
}

export function propostaLiberada(c: { status?: string | null; proposta_pdf_url?: string | null }): boolean {
  const coluna = colunaDe(c.status)
  return !!c.proposta_pdf_url || coluna === 'proposta' || coluna === 'follow' || coluna === 'encerrada'
}

export const MOTIVOS_NAO_FECHOU = ['Preço', 'Data ocupada', 'Escolheram outro fornecedor', 'Sem resposta', 'Desistiram do serviço', 'Outro']

// Dias parado no mesmo passo do Follow Up sem próxima ação agendada
export const FOLLOW_PARADO_DIAS = 5

export function daysSince(dateStr: string | null | undefined): number {
  if (!dateStr) return 0
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return 0
  return Math.floor((Date.now() - d.getTime()) / 86400000)
}

export function hojeISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// 'atrasada' | 'hoje' | 'futura' | null
export function estadoAcao(data: string | null | undefined): 'atrasada' | 'hoje' | 'futura' | null {
  if (!data) return null
  const hoje = hojeISO()
  const d = data.slice(0, 10)
  return d < hoje ? 'atrasada' : d === hoje ? 'hoje' : 'futura'
}

export function fmtDataCurta(data: string | null | undefined): string {
  if (!data) return ''
  const d = new Date(data.length === 10 ? data + 'T00:00:00' : data)
  if (isNaN(d.getTime())) return data
  return d.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' })
}

export function parseOrcamento(v: string | null | undefined): number {
  // Escalões do formulário: valor de referência (o topo, ou 3.000 € no último)
  const escalao = ['1.000 € a 2.000 €', '2.000 € a 2.500 €', '2.500 € a 3.000 €', 'Mais de 3.000 €', '1.000 € a 1.500 €', '1.500 € a 2.000 €'].indexOf((v ?? '').trim())
  if (escalao !== -1) return [2000, 2500, 3000, 3000, 1500, 2000][escalao]
  // Texto livre ("2000€-2500€", "1.500€", "800/1200", "2,5 mil"): lê cada número e conta o mais alto.
  // Antes juntava todos os algarismos ("2000€-2500€" dava 20 milhões).
  const t = (v ?? '').toString()
  const valores: number[] = []
  for (const m of t.matchAll(/(\d+(?:[.,]\d+)?)\s*(k|mil)\b/gi)) valores.push(parseFloat(m[1].replace(',', '.')) * 1000)
  for (const m of t.matchAll(/\d[\d.,]*/g)) {
    const bruto = m[0].replace(/[.,]$/, '')
    const n = /^\d{1,3}([.,]\d{3})+$/.test(bruto) ? parseFloat(bruto.replace(/[.,]/g, '')) : parseFloat(bruto.replace(',', '.'))
    if (!isNaN(n)) valores.push(n)
  }
  // Fora de 100 € a 20.000 € é engano de escrita (ex.: "2000-23000", "rewf3")
  const validos = valores.filter(n => n >= 100 && n <= 20000)
  return validos.length ? Math.max(...validos) : 0
}

// ── Qualificação automática da lead (orçamento + data) ─────────────────────
// Escalões do formulário de nova lead. Os orçamentos antigos em texto livre
// ("2000", "1200€", "2000-3000", "2,5 mil") também são lidos: conta o valor mais alto.
export const ESCALOES_ORCAMENTO = ['1.000 € a 2.000 €', '2.000 € a 2.500 €', '2.500 € a 3.000 €', 'Mais de 3.000 €']
// Escalões mostrados no /nova-lead conforme o que pretendem: fotografia E vídeo
// ou só um dos dois (fotografia ou vídeo têm os mesmos intervalos).
export const ESCALOES_FOTO_VIDEO = ['1.500 € a 2.000 €', '2.000 € a 2.500 €', '2.500 € a 3.000 €', 'Mais de 3.000 €']
export const ESCALOES_UM_SERVICO = ['1.000 € a 1.500 €', '1.500 € a 2.000 €']
export type Qualificacao ='QUENTE' | 'MORNA' | 'FRIA'

/* Índice do escalão (0 a 3) ou null quando não há valor (ex.: "Não sei") */
export function escalaoOrcamento(v: string | null | undefined): number | null {
  const t = (v ?? '').trim()
  const exato = ESCALOES_ORCAMENTO.indexOf(t)
  if (exato !== -1) return exato
  const valores: number[] = []
  for (const m of t.matchAll(/(\d+(?:[.,]\d+)?)\s*(k|mil)\b/gi)) valores.push(parseFloat(m[1].replace(',', '.')) * 1000)
  for (const m of t.matchAll(/\d[\d.\s]*/g)) {
    const n = Number(m[0].replace(/[.\s]/g, ''))
    if (n >= 100) valores.push(n)
  }
  if (!valores.length) return null
  const max = Math.max(...valores)
  return max <= 2000 ? 0 : max <= 2500 ? 1 : max <= 3000 ? 2 : 3
}

/* Fria: até 2.000 € ou sem data · Quente: 2.500 €+ com data · Morna: o resto (inclui orçamento por definir) */
export function qualificarLead(orcamento: string | null | undefined, dataCasamento: string | null | undefined): Qualificacao {
  const e = escalaoOrcamento(orcamento)
  if (!dataCasamento || e === 0) return 'FRIA'
  if (e !== null && e >= 2) return 'QUENTE'
  return 'MORNA'
}

export const QUALIFICACAO_UI: Record<Qualificacao, { icone: string; rotulo: string; classe: string }> = {
  QUENTE: { icone: '🔥', rotulo: 'Quente', classe: 'bg-red-500/15 text-red-300 border-red-500/35' },
  MORNA:  { icone: '🌤', rotulo: 'Morna',  classe: 'bg-amber-500/15 text-amber-200 border-amber-500/35' },
  FRIA:   { icone: '❄️', rotulo: 'Fria',   classe: 'bg-sky-500/15 text-sky-200 border-sky-500/35' },
}

/* Orçamento para mostrar: os escalões já trazem "€"; os valores soltos ganham-no */
export const fmtOrcamento = (v: string | null | undefined) => {
  const t = (v ?? '').trim()
  return !t ? '' : t.includes('€') ? t : `${t} €`
}

// Número para wa.me: só dígitos; números PT de 9 dígitos ganham o 351
export function whatsappLink(contato: string | null | undefined, texto?: string): string | null {
  let n = (contato ?? '').replace(/[^\d+]/g, '')
  if (!n) return null
  if (n.startsWith('+')) n = n.slice(1)
  else if (n.startsWith('00')) n = n.slice(2)
  else if (n.length === 9) n = '351' + n
  // Telemóvel do Reino Unido escrito à moda local (07xxxxxxxxx): 44 + sem o 0
  else if (n.length === 11 && n.startsWith('07')) n = '44' + n.slice(1)
  if (n.length < 9) return null
  return texto ? `https://wa.me/${n}?text=${encodeURIComponent(texto)}` : `https://wa.me/${n}`
}

export const ASSINATURA = ['Com os melhores cumprimentos,', 'RL PhotoVideo', '', 'Visite-nos: www.rlphotovideo.pt']
const ASSINATURA_ABRACO = ['Um abraço grande,', 'RL PhotoVideo', '', 'Visite-nos: www.rlphotovideo.pt']

function quandoReuniao(data?: string | null, hora?: string | null): string {
  const h = (hora ?? '').slice(0, 5)
  const m = (data ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  const d = m ? `${m[3]}/${m[2]}` : ''
  return [d && `dia ${d}`, h && `às ${h}`].filter(Boolean).join(' ')
}

/* Envio do portal da reunião (botão do CRM e da faixa dos 30 dias do /photo) */
export const EVENTO_PORTAL_REUNIAO = 'WhatsApp portal da reunião enviado'

/* Lembrete na véspera da reunião (calendário dos 30 dias e card) */
export const EVENTO_LEMBRETE_VESPERA = 'WhatsApp lembrete véspera enviado'
export function mensagemVesperaReuniao(nome: string | null | undefined, hora?: string | null): string {
  const quem = (nome ?? '').trim()
  const h = (hora ?? '').slice(0, 5)
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `Amanhã${h ? ` às ${h}` : ''} temos a nossa reunião e estamos muito contentes por vos conhecer.`,
    '',
    'No vosso portal da reunião têm tudo o que precisam: o link da videochamada ou a localização do estúdio.',
    '',
    'Se surgir algum imprevisto, digam-nos por aqui.',
    '',
    'Até amanhã!',
    '',
    ...ASSINATURA,
  ].join('\n')
}

/* Lembrete enviado 1 hora antes da reunião */
export function mensagemLembreteReuniao(nome: string | null | undefined, hora?: string | null): string {
  const quem = (nome ?? '').trim()
  const h = (hora ?? '').slice(0, 5)
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `Falta 1 hora para a nossa reunião${h ? ` (hoje às ${h})` : ''}.`,
    '',
    'Para entrarem, acedam ao link da reunião através do vosso portal.',
    '',
    'Recomendamos que assistam à reunião através de um computador, para uma melhor experiência.',
    '',
    'Até já!',
    '',
    ...ASSINATURA,
  ].join('\n')
}

/* Pedido de reunião aceite (calendário do /photo): data, formato e portal.
   Sem portalUrl os noivos já têm o link (foi por aí que marcaram): só se avisa que o portal abriu.
   O link só vai a quem marcou sem portal (/reuniao pública, rollup).
   A password das propostas é só para a RL: nunca vai na mensagem. */
export function mensagemReuniaoConfirmada(nome: string | null | undefined, quando: string, tipo: string, portalUrl: string | null): string {
  const quem = (nome ?? '').trim()
  const presencial = tipo === 'Presencial'
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `A vossa reunião está confirmada para ${quando}, ${presencial ? 'no nosso estúdio' : 'por videochamada'}.`,
    '',
    ...(portalUrl
      ? ['Tem tudo no vosso portal da reunião:', portalUrl]
      : ['O vosso portal da reunião já está todo disponível, no link que vos enviámos.']),
    '',
    presencial
      ? 'No portal encontram a localização do estúdio e, na altura certa, as nossas propostas.'
      : 'No portal encontram o link de acesso à reunião e, na altura certa, as nossas propostas.',
    ...(presencial ? [] : ['', 'Recomendamos que assistam através de um computador, para uma melhor experiência.']),
    '',
    'Até breve!',
    '',
    ...ASSINATURA,
  ].join('\n')
}

/* Envio do portal da reunião (o link da reunião está dentro do portal) */
export function mensagemPortalReuniao(nome: string | null | undefined, portalUrl: string, data?: string | null, hora?: string | null): string {
  const quem = (nome ?? '').trim()
  const quando = quandoReuniao(data, hora)
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `Aqui está o vosso portal da reunião${quando ? `, marcada para ${quando}` : ''}:`,
    portalUrl,
    '',
    'No portal encontram o link de acesso à reunião. Recomendamos que assistam através de um computador.',
    '',
    ...ASSINATURA,
  ].join('\n')
}

/* Follow up pelo WhatsApp: só fica disponível 3 dias depois da reunião */
export const FOLLOW_WA_DIAS = 3
/* 2.º follow up: 8 dias depois do 1.º, se não houver resposta */
export const FOLLOW2_WA_DIAS = 8

// Dias que faltam para passarem `dias` dias sobre `data` (0 = já pode enviar)
export function diasParaFollowUp(data: string | null | undefined, dias = FOLLOW_WA_DIAS): number {
  let ymd = data ?? ''
  if (ymd.length > 10) {
    // timestamp: usa o dia local
    const d = new Date(ymd)
    if (!isNaN(d.getTime())) ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return 0
  const [hy, hm, hd] = hojeISO().split('-').map(Number)
  const passados = Math.round((Date.UTC(hy, hm - 1, hd) - Date.UTC(+m[1], +m[2] - 1, +m[3])) / 86400000)
  return Math.max(0, dias - passados)
}

export function mensagemFollowUp2(nome: string | null | undefined, dataCasamento?: string | null): string {
  const quem = (nome ?? '').trim()
  const m = (dataCasamento ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  const dia = m ? ` (${m[3]}/${m[2]}/${m[1]})` : ''
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `Sabemos que preparar um casamento traz mil decisões ao mesmo tempo, e não queremos ser mais uma preocupação. Só não queríamos deixar de vos dizer, uma última vez, o quanto gostávamos de estar convosco no vosso dia${dia}.`,
    '',
    'Continuamos a pensar em vocês e na história que queremos contar: aquele primeiro olhar, o abraço apertado dos vossos pais, a pista cheia até ao fim da noite. São momentos que só acontecem uma vez e merecem ser guardados por quem sente verdadeiramente o vosso dia.',
    '',
    'A vossa data ainda está livre na nossa agenda, mas não a conseguimos segurar por muito mais tempo. Se o vosso coração também diz que sim, basta uma mensagem e fica reservada só para vocês.',
    '',
    'E se entretanto escolheram outro caminho, está tudo bem. Foi um prazer enorme conhecer-vos e desejamos-vos um dia inesquecível.',
    '',
    'Um abraço grande,',
    'RL PhotoVideo',
    '',
    'Visite-nos: www.rlphotovideo.pt',
  ].join('\n')
}

export function mensagemFollowUp(nome: string | null | undefined, dataCasamento?: string | null): string {
  const quem = (nome ?? '').trim()
  const m = (dataCasamento ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  const dia = m ? ` (${m[3]}/${m[2]}/${m[1]})` : ''
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Ainda estamos a sorrir com a nossa reunião. Há casais com quem sentimos logo que existe algo especial, e convosco foi exatamente assim. A vossa energia, a cumplicidade entre os dois, a forma como falaram do vosso dia... é isto que nos faz amar o que fazemos.',
    '',
    `Já nos imaginamos no vosso casamento${dia}: os nervos antes da cerimónia, os olhares trocados quando ninguém está a ver, as gargalhadas na festa, as lágrimas de quem mais gosta de vocês. Queremos muito ser nós a guardar tudo isso para sempre.`,
    '',
    'Por isso, gostávamos de bloquear já a vossa data na nossa agenda, antes que outro casal a reserve. Basta um "sim" da vossa parte e o dia fica guardado só para vocês.',
    '',
    'Se ainda tiverem alguma dúvida, estamos aqui para vos ajudar em tudo o que precisarem.',
    '',
    'Um abraço grande,',
    'RL PhotoVideo',
    '',
    'Visite-nos: www.rlphotovideo.pt',
  ].join('\n')
}

/* NPS (0 a 10): link público /nps só para quem fechou */
export const EVENTO_NPS = 'WhatsApp pedido de NPS enviado'
export const linkNps = (id: string, nome?: string | null) => {
  const q = new URLSearchParams()
  if ((nome ?? '').trim()) q.set('n', nome!.trim())
  q.set('id', id)
  return `/nps?${q.toString()}`
}
export function mensagemNps(nome: string | null | undefined, link: string): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Obrigado pela confiança. Estamos muito felizes por fazer parte do vosso casamento.',
    'Gostávamos muito de saber como foi a vossa experiência connosco, do primeiro contacto à proposta. Demora cerca de 1 minuto:',
    link,
    '',
    'Com carinho,',
    'RL Photo.Video',
  ].join('\n')
}

/* Pedido de opinião: link para o formulário público /opiniao (Follow Up e Não fechou) */
export const EVENTO_OPINIAO = 'WhatsApp pedido de opinião enviado'
export const linkOpiniao = (id: string, nome?: string | null) => {
  const q = new URLSearchParams()
  if ((nome ?? '').trim()) q.set('n', nome!.trim())
  q.set('id', id)
  return `/opiniao?${q.toString()}`
}
export function mensagemOpiniao(nome: string | null | undefined, link: string): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Obrigado pelo vosso tempo.',
    'Agradecemos muito o tempo que dedicaram a conhecer-nos. Ficamos genuinamente felizes por terem encontrado alguém que vos tocou e que vai contar a vossa história. Desejamos-vos um casamento cheio de momentos para guardar para sempre.',
    '',
    'Se puderem, gostávamos muito de saber a vossa opinião. Demora menos de 1 minuto:',
    link,
    '',
    'Com carinho,',
    'RL Photo.Video',
  ].join('\n')
}

/* Fecho: o casal aceitou a proposta (só na coluna Follow Up) */
export function mensagemFecho(nome: string | null | undefined, dataCasamento?: string | null, portalUrl?: string | null): string {
  const quem = (nome ?? '').trim()
  const m = (dataCasamento ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  const dia = m ? ` (${m[3]}/${m[2]}/${m[1]})` : ''
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `Que alegria enorme! Muito obrigado por nos escolherem para contar a vossa história. É uma honra fazer parte do vosso casamento${dia} e mal podemos esperar por esse dia.`,
    '',
    'Para avançarmos, só precisam de:',
    `1. Aceder ao vosso portal da reunião${portalUrl ? `: ${portalUrl}` : ''}`,
    '2. Confirmar a proposta',
    '3. Preencher o formulário com os vossos dados',
    '',
    'Assim que recebermos os vossos dados, vamos preparar o vosso portal dos noivos e o contrato.',
    '',
    'Importante: quando receberem o portal dos noivos, têm 48 horas para efetuar a reserva. Só assim o vosso dia fica efetivamente reservado na nossa agenda.',
    '',
    'Mais uma vez, obrigado pela vossa confiança. Vamos criar juntos memórias para a vida!',
    '',
    'Um abraço grande,',
    'RL PhotoVideo',
    '',
    'Visite-nos: www.rlphotovideo.pt',
  ].join('\n')
}

/* "Ana e Pedro" a partir dos primeiros nomes; senão o campo cliente arrumado */
export function nomeNoivos(cliente?: string | null, nomeNoiva?: string | null, nomeNoivo?: string | null): string {
  const primeiro = (n?: string | null) => (n ?? '').trim().split(/\s+/)[0] ?? ''
  const cap = (s: string) => s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/ E /g, ' e ')
  const a = primeiro(nomeNoiva), b = primeiro(nomeNoivo)
  if (a && b) return cap(`${a} e ${b}`)
  const c = (cliente ?? '').trim()
  return c ? cap(c) : a || b ? cap(a || b) : ''
}

/* Agradecimento depois de escolherem a proposta no portal ("A nossa escolha").
   Vai na tarefa do calendário que o admin envia por WhatsApp. Só agradece: o portal
   e a password já seguem sozinhos. No casamento leva o Guia de Orçamento (PDF em
   public/guias, aberto sem login) e, com o id da lead, o link do NPS (/nps). */
export const GUIA_ORCAMENTO_PATH = '/guias/guia-orcamento-casamento.pdf'
export function mensagemObrigadoEscolha(nome: string | null | undefined, batizado = false, leadId?: string | null): string {
  const quem = nomeNoivos(nome)
  return [
    `Olá ${quem || 'a ambos'}!`,
    '',
    `Muito, muito obrigado por nos escolherem para ${batizado ? 'o batizado' : 'o vosso casamento'}. Ficámos mesmo felizes com a vossa decisão e já estamos entusiasmados por fazer parte de um dia tão especial.`,
    ...(batizado ? [] : [
      '',
      'Para vos ajudar desde já, deixamos-vos o nosso Guia de Orçamento de Casamento. Tem tudo num só sítio: despesas por secção, lista de convidados, plano de mesas, guião do dia e calendário de pagamentos.',
      linkPublico(GUIA_ORCAMENTO_PATH),
    ]),
    ...(batizado || !leadId ? [] : [
      '',
      'Agora que a decisão está tomada, gostávamos muito de saber como foi para vós o caminho até aqui: o primeiro contacto, a reunião, o portal e a proposta. São 8 perguntas rápidas, cerca de 1 minuto, e ajudam-nos a fazer cada vez melhor.',
      'No fim, se conhecerem noivos que se vão casar, podem indicá-los. Se fecharem connosco, oferecemos-vos um serviço como agradecimento.',
      linkPublico(linkNps(leadId, nome)),
    ]),
    '',
    'Qualquer dúvida, estamos aqui para vós.',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Link do briefing + reunião de preparação: 30 dias antes do casamento (ficha do evento e calendário do /photo) */
export const PREPARACAO_DIAS = 30
/* Sala fixa de videochamada da RL (a mesma das reuniões do CRM) */
/* Nomes das 3 propostas (casamento e batizado), pela ordem do CRM */
export const NOMES_PROPOSTAS = ['BASIC', 'ESSENCIAL', 'SIGNATURE'] as const

/* 4.ª proposta opcional (propostas[3]): só aparece aos noivos quando é ativada no CRM
   (`ativa: true`). Qualquer proposta (as quatro) só aparece aos noivos (Proposta
   Criativa, portal e PDF) se tiver pelo menos um serviço em Fotografia ou Vídeo. */
export const PROPOSTA_OPCIONAL = 'DOCUMENTAL'
export const NOMES_PROPOSTAS_TODAS = [...NOMES_PROPOSTAS, PROPOSTA_OPCIONAL] as const
export const nomePropostaPadrao = (i: number): string => NOMES_PROPOSTAS_TODAS[i] ?? `PROPOSTA ${i + 1}`
export const propostaVisivel = (
  p: { ativa?: boolean; servicos_foto?: string[]; servicos_video?: string[] } | null | undefined, i: number,
) => ((p?.servicos_foto?.length ?? 0) + (p?.servicos_video?.length ?? 0)) > 0
  && (i < NOMES_PROPOSTAS.length || !!p?.ativa)

/* Prazo estimado de entrega do vídeo (dias úteis) por pacote; sem pacote ou nome antigo fica 180 */
export const PRAZO_VIDEO_DIAS: Record<string, number> = { BASIC: 180, ESSENCIAL: 120, SIGNATURE: 60 }
export const prazoVideoDias = (proposta?: string | null) => PRAZO_VIDEO_DIAS[(proposta ?? '').trim().toUpperCase()] ?? 180

/* O que se diz de cada proposta no portal (as notas da proposta no CRM, se houver,
   substituem a explicação; a oferta aparece sempre em destaque) */
export const DETALHES_PROPOSTAS: Record<string, { explicacao: string; oferta?: string }> = {
  BASIC: {
    explicacao: 'Um serviço completo, com fotografia e filme, que já inclui um álbum 25×25.',
    oferta: 'Se fecharem com a BASIC, oferecemos o serviço de drone, no valor de 300 €.',
  },
  ESSENCIAL: {
    explicacao: 'Uma cobertura mais completa do dia, com uma equipa de 4 pessoas (2 fotógrafos e 2 videógrafos) e a experiência de fazerem o pré-wedding.',
    oferta: 'Se fecharem com a ESSENCIAL, oferecemos o serviço de drone e o pré-wedding em vídeo.',
  },
  SIGNATURE: {
    explicacao: 'A experiência vivida no próprio dia: com o Same Day Edit, as emoções voltam a ser vividas ainda durante a festa, num dos momentos mais altos do casamento.',
    oferta: 'Se fecharem com a SIGNATURE, oferecemos o serviço de drone e o pré-wedding em vídeo, e entregamos o vídeo final em 60 dias.',
  },
  DOCUMENTAL: {
    explicacao: 'Uma forma de documentar o vosso dia de forma profissional, com um orçamento mais contido, sem abdicar de toda a qualidade do nosso trabalho em fotografia e filme.',
  },
}

/* Oferta de uma proposta: a que foi escrita no CRM para esta lead (`oferta`, mesmo vazia
   = sem oferta) ou, se nunca foi editada, a oferta estipulada em DETALHES_PROPOSTAS. */
export function ofertaDaProposta(p: { nome?: string; oferta?: string } | null | undefined, i: number): string {
  if (typeof p?.oferta === 'string') return p.oferta.trim()
  return DETALHES_PROPOSTAS[(p?.nome || nomePropostaPadrao(i)).trim().toUpperCase()]?.oferta ?? ''
}

/* A frase da oferta em serviços, para a ficha (secção Oferta) e o contrato.
   Se sobrar alguma coisa que não seja uma das ofertas habituais, fica a frase toda
   (sem o "Se fecharem com a …"), para nunca se perder nada do que foi prometido. */
const OFERTAS_CONHECIDAS: [RegExp, string][] = [
  [/(?:o )?(?:serviço de )?drone(?:,? no valor de \d+ ?€)?/i, 'Drone'],
  [/(?:o |a )?(?:serviço de |sessão )?pr[ée]-?wedding em v[ií]deo/i, 'Pré-Wedding em vídeo'],
  [/(?:o |a )?(?:serviço de |sessão )?pr[ée]-?wedding(?: em fotografia)?/i, 'Pré-Wedding em fotografia'],
  [/(?:o )?same day edit/i, 'Same Day Edit'],
  [/entrega(?:mos)? (?:o |do )?v[ií]deo final em 60 dias/i, 'Entrega do vídeo em 60 dias'],
]
export function itensDaOferta(texto: string | null | undefined): string[] {
  const frase = String(texto ?? '').trim()
    .replace(/^se (?:fecharem|reservarem)[^,]*,\s*/i, '').replace(/[.\s]+$/, '')
  if (!frase) return []
  const itens: string[] = []
  let resto = frase
  for (const [re, nome] of OFERTAS_CONHECIDAS) {
    if (re.test(resto)) { itens.push(nome); resto = resto.replace(re, ' ') }
  }
  // "na ESSENCIAL" e as palavras de ligação não contam como oferta por reconhecer
  resto = resto.replace(/\bna (?:BASIC|ESSENCIAL|SIGNATURE|DOCUMENTAL)\b/gi, ' ').replace(/oferecemos|\be\b|[,.;\s]/gi, '')
  if (itens.length && !resto) return itens
  return [frase.charAt(0).toUpperCase() + frase.slice(1)]
}

/* Ofertas que ainda não fazem parte dos serviços do pack (para não aparecerem duas vezes) */
export function ofertasPorIncluir(oferta: string | null | undefined, foto: string[], video: string[]): string[] {
  const tem = (l: string[], re: RegExp) => l.some(s => re.test(String(s)))
  return itensDaOferta(oferta).filter(o => !(
    (o === 'Drone' && tem([...foto, ...video], /drone/i)) ||
    (o === 'Pré-Wedding em vídeo' && tem(video, /pr[ée]-?wedding/i)) ||
    (o === 'Pré-Wedding em fotografia' && tem(foto, /pr[ée]-?wedding/i)) ||
    (o === 'Same Day Edit' && tem(video, /\bsde\b|same day/i))
  ))
}

export const MEET_LINK = 'https://meet.google.com/dih-etvh-xkh'

/* Batizado: tipo_evento vem como texto JSON (["BATIZADO"]) ou array */
export function ehBatizado(tipoEvento: unknown): boolean {
  return /batiz/i.test(typeof tipoEvento === 'string' ? tipoEvento : JSON.stringify(tipoEvento ?? ''))
}

/* "o batizado do Vicente" com o primeiro nome da criança; sem nome, "o batizado" */
export function oBatizado(crianca?: string | null): string {
  const n = (crianca ?? '').trim().split(/\s+/)[0]
  return n ? `o batizado de ${n}` : 'o batizado'
}

/* Resposta ao pedido de "outro horário" dos noivos (sino do admin) */
export function mensagemReuniaoAceite(nome: string | null | undefined, quando: string): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `Confirmamos a nossa reunião de preparação para ${quando}.`,
    '',
    'No dia e à hora marcados, é só entrarem na videochamada por este link:',
    MEET_LINK,
    '',
    'Até lá!',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Nós escolhemos o dia e a hora (ex.: os noivos só disseram "só de manhã") */
export function mensagemReuniaoProposta(nome: string | null | undefined, quando: string): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `Obrigado pela vossa mensagem. Não conseguimos no horário que pediram, por isso reservámos a nossa reunião de preparação para ${quando}.`,
    '',
    'Se não vos der jeito, respondam-nos por aqui e ajustamos.',
    '',
    'No dia e à hora marcados, é só entrarem na videochamada por este link:',
    MEET_LINK,
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* 3 respostas para "Indisponível" (o admin escolhe uma no sino) */
export const MODELOS_INDISPONIVEL = ['Escolher outro no link', 'Pedir outros dias', 'Combinar por chamada'] as const

export function mensagemReuniaoIndisponivel(nome: string | null | undefined, eventoId: string, quando: string, modelo = 0): string {
  const quem = (nome ?? '').trim()
  const corpo = modelo === 1
    ? [
        `Obrigado pelo vosso pedido. Para ${quando} a nossa agenda já está preenchida.`,
        '',
        'Podem dizer-nos, por aqui, outros dias e horas que vos deem jeito? Nós adaptamo-nos o mais possível.',
      ]
    : modelo === 2
      ? [
          `Obrigado pelo vosso pedido. Infelizmente não temos disponibilidade para ${quando}.`,
          '',
          'Para ser mais fácil, podemos ligar-vos para combinarmos juntos o melhor dia e hora? Digam-nos qual o melhor momento para falarmos.',
        ]
      : [
          `Obrigado pelo vosso pedido. Infelizmente não temos disponibilidade para ${quando}.`,
          '',
          'Podem escolher outro dia e hora neste link:',
          linkPublico(`/preparacao/${eventoId}`),
        ]
  // Sem o link da videochamada: ainda não há reunião marcada
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    ...corpo,
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

export function mensagemReuniaoPreparacao(nome: string | null | undefined, eventoId?: string | null, batizado?: { crianca?: string | null } | null, soReuniao = false): string {
  const quem = (nome ?? '').trim()
  // soReuniao: link sem briefing, os noivos marcam logo a reunião
  const link = eventoId ? linkPublico(`/preparacao/${eventoId}${soReuniao ? '?so=reuniao' : ''}`) : null
  const evento = batizado ? oBatizado(batizado.crianca) : 'o vosso casamento'
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `Está quase! Falta cerca de um mês para ${evento} e nós já estamos a contar os dias.`,
    '',
    `Gostávamos de marcar uma pequena reunião convosco para falarmos sobre ${batizado ? 'esse dia' : 'o vosso dia'}: os horários, algumas dicas e sugestões nossas, e ajustar os últimos detalhes para que tudo corra na perfeição e vocês só tenham de aproveitar.`,
    '',
    ...(link
      ? [soReuniao
          ? 'A reunião é por videochamada. Neste link escolham o dia e a hora que vos dá mais jeito:'
          : `A reunião é por videochamada. Neste link preencham primeiro o briefing ${batizado ? 'do batizado' : 'do vosso dia'} e, depois de o enviarem, escolham o dia e a hora que vos dá mais jeito:`, link]
      : ['A reunião é por videochamada. Que dia e hora vos dá mais jeito nos próximos dias?']),
    '',
    'No dia e à hora marcados, é só entrarem na videochamada por este link:',
    MEET_LINK,
    ...(link
      ? ['', 'Se precisarem de alterar a data, basta voltarem ao mesmo link e clicarem em "Alterar data da reunião". O calendário volta a aparecer com os horários disponíveis.']
      : []),
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Lembrete: o link foi enviado há 3 dias e o briefing continua por preencher */
export const LEMBRETE_BRIEFING_DIAS = 3

export function mensagemLembreteBriefing(nome: string | null | undefined, eventoId: string, batizado?: { crianca?: string | null } | null): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Esperamos que esteja tudo a correr bem com os preparativos.',
    '',
    `Passámos só para lembrar que ainda falta preencher o briefing ${batizado ? 'do batizado' : 'do vosso dia'}. Leva poucos minutos e ajuda-nos muito a preparar a nossa reunião e ${batizado ? 'esse dia' : 'o vosso dia'}. Depois de o enviarem, já podem escolher o dia e a hora da reunião:`,
    linkPublico(`/preparacao/${eventoId}`),
    '',
    'Qualquer dúvida, estamos aqui para vos ajudar.',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Lembrete 1 hora antes da reunião de preparação (videochamada) */
export function mensagemLembretePreparacao(nome: string | null | undefined, hora?: string | null): string {
  const quem = (nome ?? '').trim()
  const h = (hora ?? '').slice(0, 5)
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `Daqui a 1 hora${h ? ` (às ${h})` : ''} temos a nossa videochamada de preparação.`,
    '',
    'Para entrarem, basta clicarem neste link:',
    MEET_LINK,
    '',
    'Recomendamos que usem um computador, para uma melhor experiência.',
    '',
    'Até já!',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Sessão pré-wedding: alerta no /photo a 30 dias do casamento (se tiver o serviço) */
export const PREWEDDING_ALERTA_DIAS = 30

/* Pedir aos noivos o contrato assinado (portal com bloqueio até contrato + adjudicação).
   lembrete = segundo envio, 7 dias depois do primeiro, se o contrato ainda não chegou. */
export function mensagemPedirContrato(nome: string | null | undefined, lembrete = false): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    lembrete
      ? 'Ainda não recebemos o vosso contrato assinado. Está disponível no portal dos noivos, na página Contrato.'
      : 'O vosso contrato de prestação de serviços já está disponível no portal dos noivos, na página Contrato.',
    '',
    'Pedimos que o leiam com calma, o assinem e nos enviem pelo botão "Enviar contrato assinado" (em PDF ou numa fotografia). Com o contrato assinado e a adjudicação paga, as restantes páginas do portal ficam disponíveis.',
    '',
    linkPublico('/login-noivos'),
    '',
    'Qualquer dúvida, estamos por aqui.',
  ].join('\n')
}

export function mensagemPreWedding(nome: string | null | undefined, eventoId: string): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Chegou uma das partes que mais adoramos: a vossa sessão pré-wedding! É o momento perfeito para ficarem à vontade connosco e com a câmara, e para criarmos juntos imagens lindas antes do grande dia.',
    '',
    'Escolham aqui o dia, a hora e o local que mais gostarem, entre os que temos disponíveis:',
    linkPublico(`/prewedding/${eventoId}`),
    '',
    'Se precisarem de alterar a data, basta voltarem ao mesmo link e clicarem em "Alterar data da sessão".',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Lembrar a marcação do pré-wedding: link enviado há 5 dias e sessão por marcar */
export const LEMBRETE_PREWEDDING_DIAS = 5

export function mensagemLembreteMarcarPreWedding(nome: string | null | undefined, eventoId: string): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Esperamos que esteja tudo a correr bem com os preparativos.',
    '',
    'Passámos só para lembrar que ainda falta escolherem o dia da vossa sessão pré-wedding. Estamos mesmo com vontade de a fazer convosco! Os horários disponíveis estão aqui:',
    linkPublico(`/prewedding/${eventoId}`),
    '',
    'Se nenhum dia vos der jeito, digam-nos e combinamos juntos.',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Lembrete na véspera da sessão pré-wedding (hora, local e o Guia Pré-Wedding do portal) */
export function mensagemVesperaPreWedding(nome: string | null | undefined, hora?: string | null, local?: string | null, _referencia?: string | null): string {
  const quem = (nome ?? '').trim()
  const h = (hora ?? '').slice(0, 5)
  const l = (local ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    `Amanhã é o dia da vossa sessão pré-wedding${h ? `, às ${h}` : ''}! Estamos mesmo entusiasmados.`,
    ...(l ? ['', `Local: ${l}`, `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l)}`] : []),
    '',
    'Antes da sessão, espreitem o Guia Pré-Wedding que está dentro do vosso portal dos noivos. Lá encontram algumas dicas sobre a roupa, o que levar e como aproveitar ao máximo este momento.',
    '',
    'Venham descontraídos e a divertir-se. Nós tratamos do resto!',
    '',
    'Até amanhã!',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Link pessoal /reuniao/<id da lead>: abre o portal da reunião (criado no 1.º acesso), que só mostra
   o calendário até escolherem horário. A password das propostas nunca vai na mensagem. */
export function mensagemMarcarReuniao(nome: string | null | undefined, id: string): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Obrigado pelo vosso contacto. Gostávamos muito de conhecer a vossa história e conversar sobre o vosso dia.',
    '',
    'Preparámos o vosso portal da reunião. Comecem por escolher o dia e a hora que vos dão mais jeito (videochamada ou no estúdio) e, assim que estiver confirmada, o resto do portal fica disponível:',
    linkPublico(`/reuniao/${id}`),
    '',
    ...ASSINATURA,
  ].join('\n')
}

/* Mensagem de boas-vindas enviada às leads da coluna NOVA ENTRADA: leva o link pessoal
   (/reuniao/<id>?boasvindas=1), que abre o portal da reunião. Desde 2026-11-30 sem a marcação:
   com ?boasvindas o portal abre com ?semMarcar=1 e esconde o calendário (os follow-ups continuam a tê-lo). */
export const EVENTO_ABRIU_LINK = 'Abriu o link de marcação'
// Leads importadas do email do Casamentos.pt: não preencheram o nosso formulário
export const COMO_CHEGOU_MAIL = 'Casamentos.pt (email)'
export function mensagemBoasVindas(nome: string | null | undefined, id: string, comoChegou?: string | null): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Que bom receber o vosso contacto. Muito obrigado por pensarem em nós para fazer parte de um dia tão especial.',
    '',
    comoChegou === COMO_CHEGOU_MAIL
      ? 'Recebemos o vosso pedido através do Casamentos.pt e ficámos com vontade de conhecer melhor a vossa história.'
      : 'Já lemos com calma as respostas ao vosso formulário e ficámos com vontade de conhecer melhor a vossa história.',
    '',
    'Preparámos um portal só para vocês:',
    linkPublico(`/reuniao/${id}?boasvindas=1`),
    '',
    ...(comoChegou === COMO_CHEGOU_MAIL ? ['No portal têm também um pequeno formulário para nos contarem mais sobre o vosso dia.', ''] : []),
    'Sem pressas e sem compromisso. Estamos por aqui para o que precisarem.',
    '',
    ...ASSINATURA,
  ].join('\n')
}

/* Follow-up com a landing page de casamentos (/lp/casamentos): teaser, portfólio e formulário.
   Enviada a partir da janela do + no cartão da lead (/crm). */
export const EVENTO_LANDING = 'WhatsApp landing page enviado'
export const LINK_LANDING = linkPublico('/lp/casamentos')
export function mensagemLandingPage(nome: string | null | undefined): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Preparámos uma página para conhecerem melhor o nosso trabalho: o teaser de um casamento, o portfólio e tudo o que fazemos no vosso dia.',
    '',
    LINK_LANDING,
    '',
    'Vejam com calma. Se quiserem, no fim da página podem contar-nos mais sobre o vosso casamento.',
    '',
    ...ASSINATURA,
  ].join('\n')
}

export function telLink(contato: string | null | undefined): string | null {
  const n = (contato ?? '').replace(/[^\d+]/g, '')
  return n.length >= 9 ? `tel:${n}` : null
}

/* ── Mensagens novas da jornada do cliente (ainda sem botão no CRM) ── */

function diaCasamento(dataCasamento?: string | null): string {
  const m = (dataCasamento ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? ` (${m[3]}/${m[2]}/${m[1]})` : ''
}

/* 3.º follow up depois da reunião: última tentativa, 5 dias depois do 2.º */
export const FOLLOW3_WA_DIAS = FOLLOW_PARADO_DIAS
export const EVENTO_FOLLOW3 = 'WhatsApp 3.º follow-up enviado'

/* Follow-ups depois das Boas-vindas: enquanto a lead não marcar reunião, 3 dias depois do envio
   fica disponível o 1.º e 3 dias depois deste o 2.º. Mesma regra no card do CRM, no sino e no
   calendário dos 30 dias. n = 3: já foram os dois, a RL decide se passa a Sem resposta. */
export const FOLLOW_CONTACTO_DIAS = 3
export const EVENTO_FOLLOW_CONTACTO1 = 'WhatsApp 1.º follow-up de contacto enviado'
export const EVENTO_FOLLOW_CONTACTO2 = 'WhatsApp 2.º follow-up de contacto enviado'
const maisDiasContacto = (iso: string, dias = FOLLOW_CONTACTO_DIAS) => {
  const dia = new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' })
  const d = new Date(dia + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

/* Abriram o portal mas não marcaram: 1 dia depois de abrirem, tarefa de telefonar no calendário.
   Deixa de aparecer quando ligas, quando enviam o pedido ou quando já foi o 1.º follow-up. */
export const EVENTO_LIGAR_ABRIU = 'Telefonema depois de abrir o portal'
export function ligarDepoisDeAbrir(
  c: { status?: string | null; reuniao_data?: string | null; reuniao_pedido?: unknown },
  enviados: Record<string, string>,
): string | null {
  if (colunaDe(c.status) !== 'nova' || c.reuniao_data || c.reuniao_pedido) return null
  const abriu = enviados[EVENTO_ABRIU_LINK]
  if (!abriu || enviados[EVENTO_LIGAR_ABRIU] || enviados[EVENTO_FOLLOW_CONTACTO1]) return null
  return maisDiasContacto(abriu, 1)
}
export function followContactoPendente(
  c: { status?: string | null; reuniao_data?: string | null; reuniao_pedido?: unknown },
  enviados: Record<string, string>,
): { n: 1 | 2 | 3; devido: string } | null {
  if (colunaDe(c.status) !== 'nova' || c.reuniao_data || c.reuniao_pedido) return null
  const inicio = enviados['WhatsApp de boas-vindas enviado'] || enviados['WhatsApp marcar reunião enviado']
  if (!inicio) return null
  const f1 = enviados[EVENTO_FOLLOW_CONTACTO1], f2 = enviados[EVENTO_FOLLOW_CONTACTO2]
  if (f2) return { n: 3, devido: maisDiasContacto(f2) }
  if (f1) return { n: 2, devido: maisDiasContacto(f1) }
  return { n: 1, devido: maisDiasContacto(inicio) }
}

/* Lead sem resposta ao contacto para reunião: 1.º follow-up (+3 dias) */
export function mensagemFollowUpContacto1(nome: string | null | undefined, id: string): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Passámos só para saber se receberam a nossa mensagem. Sabemos que nesta fase chegam muitos contactos ao mesmo tempo.',
    '',
    'Continuamos com muita vontade de conhecer a vossa história. Podem escolher aqui o dia e a hora para a nossa reunião, por videochamada ou no estúdio:',
    linkPublico(`/reuniao/${id}`),
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Lead sem resposta ao contacto para reunião: 2.º follow-up, última mensagem (+6 dias) */
export function mensagemFollowUpContacto2(nome: string | null | undefined, id: string): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Não queremos ser insistentes, por isso esta é a nossa última mensagem.',
    '',
    'Se ainda estiverem à procura de quem vos acompanhe no casamento, a vossa data continua livre na nossa agenda e o link para marcarmos a reunião é este:',
    linkPublico(`/reuniao/${id}`),
    '',
    'Se entretanto já tiverem decidido, está tudo bem. Desejamos-vos um dia muito feliz.',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Follow Up 3: última tentativa depois da proposta */
export function mensagemFollowUp3(nome: string | null | undefined, dataCasamento?: string | null): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Esta é a nossa última mensagem sobre a proposta, prometemos!',
    '',
    'Para nos ajudar a melhorar, podiam dizer-nos o que pesou mais na vossa decisão? Preço, data, estilo ou outro fornecedor. Qualquer resposta nos ajuda muito.',
    '',
    `E se ainda estiverem a pensar em nós, basta responderem "sim" e reservamos já a vossa data${diaCasamento(dataCasamento)}.`,
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Não aceitou: agradecer e perguntar o motivo */
export function mensagemNaoAceitou(nome: string | null | undefined): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Obrigado por nos terem dado a conhecer a vossa história e pela vossa resposta. Ficámos com pena, mas respeitamos totalmente a vossa decisão.',
    '',
    'Se não se importarem, gostávamos de saber o que pesou mais na escolha. Ajuda-nos muito a melhorar.',
    '',
    'Desejamos-vos um casamento inesquecível!',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Lembrete da adjudicação, 24 h antes do fim do prazo */
export function mensagemLembreteAdjudicacao(nome: string | null | undefined, dataCasamento?: string | null): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Esperamos que estejam a gostar do vosso portal dos noivos!',
    '',
    `Só um lembrete: faltam 24 horas para terminar o prazo da adjudicação. É este pagamento que reserva efetivamente o vosso dia${diaCasamento(dataCasamento)} na nossa agenda. Em Pagamentos, no portal, está toda a informação sobre como fazer.`,
    '',
    'Se tiverem alguma dúvida, estamos aqui.',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Pós-venda: avaliação no Google e recomendações */
export function mensagemAvaliacaoGoogle(nome: string | null | undefined, linkAvaliacao = '[link da avaliação Google]'): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Foi uma honra contar a vossa história. Esperamos que estejam a reviver o vosso dia com as fotografias e o filme!',
    '',
    'Pedíamos-vos um pequeno favor: deixarem-nos uma avaliação no Google. Demora 1 minuto e ajuda muito outros casais a encontrarem-nos:',
    linkAvaliacao,
    '',
    'E se tiverem amigos a casar, vamos adorar conhecê-los. Por cada casal que nos recomendarem e que feche connosco, temos uma surpresa para vocês.',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}

/* Pós-venda: 1.º aniversário de casamento */
export function mensagemAniversario(nome: string | null | undefined): string {
  const quem = (nome ?? '').trim()
  return [
    `Olá${quem ? ' ' + quem : ''}!`,
    '',
    'Faz hoje um ano que casaram! Parece que foi ontem que estávamos convosco a guardar cada momento.',
    '',
    'Muitos parabéns aos dois. Desejamos-vos muitos anos de felicidade. E se um dia quiserem registar uma nova fase, seja uma sessão de família ou a chegada de um bebé, vamos adorar voltar a estar convosco.',
    '',
    ...ASSINATURA_ABRACO,
  ].join('\n')
}
