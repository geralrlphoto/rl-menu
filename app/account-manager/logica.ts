// Tipos, textos e regras do Account Manager (sem nada visual)

export type Nivel = 'alto' | 'medio' | 'baixo'
export type Prioridade = { titulo: string; detalhe?: string; link?: string; nivel?: Nivel }
export type Proj = { cliente: string; data: string; fase: string; dias: number | null; editores: string[]; link: string; alertaOff?: boolean }
export type Entregue = { cliente: string; em: string; link: string }
export type Lead = { id: string; nome: string; status: string; entrada: string | null; casamento: string | null; proxima: string | null; dias: number | null; valor: number | null; link: string }
export type Dados = {
  hoje: string; atualizado: string
  resumo: { alto: number; medio: number; fotosConvidados: number; fontesEmFalta?: string[] }
  nota: { id: string; created_at: string; resumo: string; prioridades: Prioridade[] } | null
  departamentos: { fotografia: { aFazer: Proj[]; entregues: Entregue[] }; video: { aFazer: Proj[]; entregues: Entregue[] } }
  leads: { novas: Lead[]; porContactar: Lead[]; followUp: Lead[]; fechadas: Lead[]; perdidas: Lead[] }
  fotosConvidados: {
    encomendas: { id: string; pedido: string | null; convidado: string | null; noivos: string | null; estado: string; dias: number; problema: string }[]
    pedidos: { id: string; convidado: string | null; noivos: string | null; status: string; dias: number }[]
  }
  urgentes: { area: string; titulo: string; detalhe: string; nivel: Nivel; link: string | null }[]
  equipas: { cliente: string; data: string; dias: number; local: string | null; tipo: string; fotografos: string[]; videografos: string[]; falta: string[]; link: string }[]
  comunicacao: { blog: { id: string; titulo: string; dia: string; dias: number }[]; alteracoes: { id: string; texto: string | null }[] }
  rotina: { titulo: string; inicio: string | null; fim: string | null }[]
  whatsapp: { cliente: string; dias: number; pronta?: boolean }[]
  tarefas: { titulo: string; dias: number }[]
  objetivos: { id: string; label: string; target: number; atual: number | null; dinheiro?: boolean; fonte?: string }[]
  editores: Editor[]
  graficos: { meses: { mes: string; entradas: number; fechadas: number }[]; dias14: { dia: string; n: number }[] }
}

export type Editor = { nome: string; telefone: string | null; trabalhos: { dept: string; cliente: string; data: string; fase: string; dias: number | null }[] }

export function mensagemEditor(e: Editor, hoje: string) {
  const primeiro = e.nome.trim().split(/\s+/)[0]
  const nomeP = primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase()
  const dia = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' })
  const prazoDe = (d: number | null) => {
    if (d === null) return ''
    const iso = new Date(new Date(hoje + 'T12:00:00Z').getTime() + d * 86400000).toISOString()
    return d < 0 ? `, o prazo era ${dia(iso)}` : `, prazo ${dia(iso)}`
  }
  const linhas = e.trabalhos.map((t, i) => `${i + 1}. ${t.cliente}${t.data ? ` (casamento a ${dia(t.data)})` : ''}: ${t.fase}${prazoDe(t.dias)}`)
  return `Olá ${nomeP}, tudo bem?\n\nPonto de situação das edições contigo:\n\n${linhas.join('\n')}\n\nConsegues dizer-me em que ponto está cada um e quando contas entregar?\n\nUm abraço grande,\nRL PhotoVideo\nVisite-nos: www.rlphotovideo.pt`
}
export const telWa = (t: string | null) => {
  const d = (t ?? '').replace(/\D/g, '')
  return !d ? null : d.length === 9 ? `351${d}` : d.startsWith('00') ? d.slice(2) : d
}


export type Decisao = 'tratado' | 'por_tratar' | 'faz_tu' | 'eu_faco'
export type Item = { chave: string; topico: string; titulo: string; detalhe: string; link?: string | null; urgente?: boolean }
export type Resposta = { decisao?: Decisao; nota?: string }

export const dataPT = (iso: string | null) => iso ? new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' }) : ''
export const dataLonga = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' })
export const horaPT = (iso: string) => new Date(iso).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
export const prazo = (d: number | null) => d === null ? 'sem prazo' : d < 0 ? `atrasado ${-d} d` : d === 0 ? 'prazo hoje' : `faltam ${d} d`

/* Sugestões de ação por tipo de card: cada uma vira uma ordem "Faz tu".
   Mensagens aos noivos/clientes ficam preparadas em whatsapp_sugestoes e só
   seguem depois do Rui aprovar o texto. */
export function sugestoes(item: Item): string[] {
  const nome = item.titulo.split(' · ')[0]
  const resto = item.titulo.split(' · ').slice(1).join(' · ')
  const editor = item.detalhe.split(' · ').find(x => /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ ]{4,}$|^[A-Z][a-zà-ú]+ [A-Z]/.test(x) && x !== 'sem editor')
  const t = item.topico
  if (t === 'Fotografia') {
    if (/Seleção dos noivos/i.test(resto)) return [
      `Preparar WhatsApp aos noivos ${nome} a lembrar a seleção das fotos`,
      `Enviar email aos noivos ${nome} com o link da galeria para seleção`,
      `Criar tarefa para eu ligar aos noivos ${nome}`,
    ]
    return [
      editor ? `Pedir ponto de situação ao ${editor} sobre ${nome}` : `Sugerir editor para ${nome}`,
      `Preparar WhatsApp aos noivos ${nome} com o ponto das fotos`,
      `Rever o prazo de ${nome} e dizer-me se está certo`,
    ]
  }
  if (t === 'Vídeo') {
    if (/Por atribuir/i.test(resto)) return [
      `Sugerir o editor mais livre para ${nome}`,
      `Preparar WhatsApp aos noivos ${nome} a dizer que o filme vai entrar em edição`,
    ]
    return [
      editor ? `Pedir ponto de situação ao ${editor} sobre ${nome}` : `Sugerir editor para ${nome}`,
      `Preparar WhatsApp aos noivos ${nome} com o ponto do filme`,
      `Enviar email aos noivos ${nome} com a previsão de entrega`,
    ]
  }
  if (t === 'Leads') {
    if (/follow-up/i.test(item.detalhe)) return [
      `Preparar WhatsApp de follow-up a ${nome}`,
      `Enviar email de follow-up a ${nome}`,
      `Marcar ${nome} como NÃO FECHOU`,
    ]
    return [
      `Preparar primeira mensagem de WhatsApp a ${nome}`,
      `Enviar email de apresentação com o portal a ${nome}`,
      `Marcar ${nome} como NÃO FECHOU`,
    ]
  }
  if (t === 'Fotos dos convidados') return [
    `Preparar WhatsApp ao convidado (${item.titulo}) com o estado da encomenda`,
    `Ver o que falta nesta encomenda e resolver`,
    `Marcar como entregue`,
  ]
  if (t === 'Equipas') return [
    `Sugerir freelancers livres para ${nome}`,
    `Preparar mensagem aos freelancers a pedir disponibilidade para ${nome}`,
  ]
  if (t === 'WhatsApp') return [`Sugerir resposta a ${nome.replace(/ à espera de resposta$/, '')}`, `Arquivar a conversa`]
  if (t === 'Tarefas') return [`Concluir a tarefa "${item.titulo}"`, `Adiar a tarefa "${item.titulo}" uma semana`, `Apagar a tarefa "${item.titulo}"`]
  return [`Preparar as mensagens necessárias para: ${item.titulo}`, `Criar tarefa para: ${item.titulo}`, `Explica-me melhor este ponto`]
}

export type Ordem = { id: string; em: string; lida: string | null; topico: string | null; titulo: string; decisao: Decisao | null; ordem: string; estado: 'feito' | 'espera_sim' | 'pendente' | null; resultado: string | null; link: string | null }
export const NOME_DECISAO: Record<Decisao, string> = { tratado: 'Tratado', faz_tu: 'Faz tu', eu_faco: 'Eu faço', por_tratar: 'Depois' }

export function topicosDe(d: Dados) {
  const proj = (dep: string, p: Proj): Item => ({
    chave: `${dep}:${p.cliente}:${p.fase}`, topico: dep, titulo: `${p.cliente} · ${p.fase}`,
    detalhe: [prazo(p.dias), p.editores.length ? p.editores.join(', ') : 'sem editor', p.alertaOff ? 'alerta desligado' : ''].filter(Boolean).join(' · '),
    link: p.link, urgente: p.dias !== null && p.dias <= 2,
  })
  const lead = (grupo: string, l: Lead): Item => ({
    chave: `Leads:${l.id}`, topico: 'Leads', titulo: `${l.nome} · ${l.status}`,
    detalhe: [grupo, l.dias !== null ? `entrou há ${l.dias} d` : '', l.casamento ? `casa a ${dataPT(l.casamento)}` : '', l.proxima ? `próxima ação ${dataPT(l.proxima)}` : ''].filter(Boolean).join(' · '),
    link: l.link, urgente: l.status === 'Por Contactar',
  })
  const vistas = new Set<string>()
  const leadsItens = [
    ...d.leads.porContactar.map(l => lead('por contactar', l)),
    ...d.leads.followUp.map(l => lead('follow-up', l)),
    ...d.leads.novas.map(l => lead('nova', l)),
  ].filter(i => !vistas.has(i.chave) && vistas.add(i.chave))
  return {
    prioridades: (d.nota?.prioridades ?? []).map((p, i) => ({ chave: `P:${i}:${p.titulo}`, topico: 'Prioridades', titulo: p.titulo, detalhe: p.detalhe ?? '', link: p.link, urgente: p.nivel === 'alto' })),
    fotografia: d.departamentos.fotografia.aFazer.map(p => proj('Fotografia', p)),
    video: d.departamentos.video.aFazer.map(p => proj('Vídeo', p)),
    leads: leadsItens,
    convidados: [
      ...d.fotosConvidados.encomendas.map(e => ({ chave: `FC:${e.id}`, topico: 'Fotos dos convidados', titulo: `${e.convidado ?? 'Convidado'} · ${e.noivos ?? ''}`, detalhe: `${e.problema || e.estado} · há ${e.dias} d${e.pedido ? ` · ${e.pedido}` : ''}`, link: '/fotos-convidados', urgente: e.dias > 21 })),
      ...d.fotosConvidados.pedidos.map(p => ({ chave: `FCP:${p.id}`, topico: 'Fotos dos convidados', titulo: `Pedido de ${p.convidado ?? 'convidado'} · ${p.noivos ?? ''}`, detalhe: `${p.status} há ${p.dias} d`, link: '/fotos-convidados', urgente: p.dias > 14 })),
    ],
    equipas: d.equipas.filter(e => e.falta.length).map(e => ({ chave: `EQ:${e.link}`, topico: 'Equipas', titulo: `${e.cliente} · falta ${e.falta.join(' e ')}`, detalhe: `${dataPT(e.data)} · daqui a ${e.dias} d`, link: e.link, urgente: e.dias <= 21 })),
    tarefas: [
      ...d.whatsapp.map(w => ({ chave: `WA:${w.cliente}`, topico: 'WhatsApp', titulo: `${w.cliente} à espera de resposta`, detalhe: `há ${w.dias} d${w.pronta ? ' · resposta pronta para aprovares' : ''}`, link: '/social-media/whatsapp', urgente: w.dias >= 3 })),
      ...d.tarefas.map(t => ({ chave: `T:${t.titulo}`, topico: 'Tarefas', titulo: t.titulo, detalhe: t.dias < 0 ? `atrasada ${-t.dias} d` : t.dias === 0 ? 'para hoje' : `daqui a ${t.dias} d`, link: '/tarefas', urgente: t.dias < 0 })),
    ],
    comunicacao: [
      ...d.comunicacao.alteracoes.map(a => ({ chave: `SO:${a.id}`, topico: 'Comunicação', titulo: 'Publicação com alterações por fazer', detalhe: a.texto ?? a.id, link: '/social-media', urgente: true })),
      ...d.comunicacao.blog.map(b => ({ chave: `BL:${b.id}`, topico: 'Comunicação', titulo: `Aprovar artigo: ${b.titulo}`, detalhe: b.dias < 0 ? `devia ter saído a ${dataPT(b.dia)}` : `sai a ${dataPT(b.dia)}`, link: '/social-media', urgente: b.dias <= 3 })),
    ],
  } satisfies Record<string, Item[]>
}
