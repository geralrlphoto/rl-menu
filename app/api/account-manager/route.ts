import { NextRequest, NextResponse } from 'next/server'
import { faltaEquipa } from '@/lib/equipaEvento'
import { createClient } from '@supabase/supabase-js'
import { contasDoAno } from '@/lib/objetivos'

/* ============================================================
   /api/account-manager
   Ponto de situação de todos os projetos RL Photo.Video, calculado
   na hora (só quando se carrega em Atualizar: sem polling).
   Junta o que os departamentos já calculam (fotografia e vídeo, pelas
   próprias rotas, para as regras de prazo serem as mesmas) com:
   fotos dos convidados, WhatsApp, tarefas, leads, equipas e objetivos.
   A análise escrita (prioridades) é do Claude Code, em account_manager_notas.
   Só admin (o middleware protege /api por defeito).
   ============================================================ */

export const dynamic = 'force-dynamic'

type Nivel = 'alto' | 'medio' | 'baixo'
type Alerta = { area: string; titulo: string; detalhe: string; dias: number | null; nivel: Nivel; link: string | null }

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

const hojeISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' })
const diasEntre = (de: string, ate: string) =>
  Math.round((new Date(ate.slice(0, 10) + 'T12:00:00Z').getTime() - new Date(de.slice(0, 10) + 'T12:00:00Z').getTime()) / 86400000)
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()) : [])
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : [])

const FASE_FOTO: Record<string, string> = {
  sneakpeek: 'Sneak peek', galerias: 'Galeria online (convidados)', selecao: 'Fotos para seleção',
  escolha: 'Seleção dos noivos', selecionadas: 'Fotos selecionadas, por nomear editor', edicao: 'Edição das fotos',
}

/** Chama uma rota da própria app com os cookies do pedido (mesmas regras de prazo que os departamentos). */
async function interna(req: NextRequest, caminho: string): Promise<any | null> {
  try {
    const r = await fetch(new URL(caminho, req.nextUrl.origin), {
      headers: { cookie: req.headers.get('cookie') ?? '' },
      cache: 'no-store',
    })
    return r.ok ? await r.json() : null
  } catch { return null }
}

export async function GET(req: NextRequest) {
  const sb = db()
  const hoje = hojeISO()
  const ano = Number(hoje.slice(0, 4))
  const daqui = (dias: number) => new Date(new Date(hoje + 'T12:00:00Z').getTime() + dias * 86400000).toISOString().slice(0, 10)

  const d30 = daqui(-30)
  const inicio6 = `${new Date(new Date(hoje + 'T12:00:00Z').setUTCMonth(new Date(hoje + 'T12:00:00Z').getUTCMonth() - 5)).toISOString().slice(0, 7)}-01`
  const [
    foto, video,
    { data: encomendas }, { data: pedidosConv },
    { data: wa }, { data: tarefas }, { data: leads },
    { data: eventos }, { data: objetivos }, { data: nota },
    { data: leads6 }, { data: leadsRecentes }, { data: extras },
    { data: blog }, { data: blocos }, { data: recusados },
  ] = await Promise.all([
    interna(req, '/api/edicao-fotografia'),
    interna(req, '/api/edicao-video'),
    sb.from('photo_orders').select('id, pedido, nome, telefone, noivos, data_casamento, formato, quantidade, total, estado, created_at, impressao_preparada_em, fotos_enviadas_em, envio_erro, metodo_pagamento, comprovativo_url, responsavel').neq('estado', 'Entregue').order('created_at'),
    sb.from('fotos_convidados').select('id, nome_convidado, nome_noivos, data_casamento, tipo_entrega, numero_fotografias, status, created_at').in('status', ['NOVO', 'EM ANALISE', 'EM ANÁLISE']).order('created_at'),
    sb.from('whatsapp_sugestoes').select('id, cliente, data_mensagem, created_at, sugestao').eq('estado', 'pendente'),
    sb.from('tarefas').select('id, titulo, data_prazo, status').neq('status', 'CONCLUIDA').not('data_prazo', 'is', null).lte('data_prazo', daqui(3)).order('data_prazo'),
    sb.from('crm_contacts').select('id, nome, status, data_entrada, data_casamento').in('status', ['Por Contactar', 'Contactado', 'Negociação', 'Reunião Agendada']).order('data_entrada'),
    sb.from('eventos_2026').select('id, notion_id, referencia, cliente, data_evento, local, tipo_evento, valor_foto, valor_video, valor_liquido, servico_foto, servico_video').gte('data_evento', `${ano}-01-01`).order('data_evento'),
    sb.from('objetivos').select('id, label, target, ano, metrica').eq('ano', ano).in('metrica', ['faturacao', 'casamentos']).order('created_at'),
    sb.from('account_manager_notas').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle(),
    sb.from('crm_contacts').select('data_entrada, status').gte('data_entrada', inicio6),
    sb.from('crm_contacts')
      .select('id, nome, status, data_entrada, data_casamento, proxima_acao_data, reuniao_data, status_updated_at, data_fecho, valor_proposto, valor_fechado')
      .or(`data_entrada.gte.${d30},status_updated_at.gte.${d30}T00:00:00,status.in.("Por Contactar","Contactado","Negociação","Reunião Agendada")`)
      .order('data_entrada', { ascending: false }),
    sb.from('account_manager_trabalhos_extra').select('editor, dept, cliente, fase').eq('ativo', true),
    sb.from('blog_articles').select('id, title, scheduled_for').is('approved_at', null).not('scheduled_for', 'is', null).lte('scheduled_for', daqui(30)).order('scheduled_for'),
    sb.from('time_blocks').select('titulo, hora_inicio, hora_fim, categoria').eq('data', hoje).order('hora_inicio'),
    sb.from('social_aprovacoes').select('item_id, alteracoes').eq('decisao', 'recusado').is('alteracoes_feitas_em', null),
  ])
  // Entradas e fechos de leads por mês (6 meses) e por dia (14 dias), para os gráficos do topo
  const meses: { mes: string; entradas: number; fechadas: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(hoje.slice(0, 7) + '-15T12:00:00Z'); dt.setUTCMonth(dt.getUTCMonth() - i)
    const m = dt.toISOString().slice(0, 7)
    const doMes = (leads6 ?? []).filter(l => String(l.data_entrada).startsWith(m))
    meses.push({ mes: m, entradas: doMes.length, fechadas: doMes.filter(l => l.status === 'Fechou').length })
  }
  const dias14 = Array.from({ length: 14 }, (_, i) => { const dia = daqui(i - 13); return { dia, n: (leads6 ?? []).filter(l => l.data_entrada === dia).length } })

  const urgentes: Alerta[] = []

  // ── Fotografia (mesmas fases e prazos do /edicao-fotografia) ─────────────
  const projFoto: any[] = foto?.projetos ?? []
  const galeriasConvidados: { cliente: string; data: string; dias: number; link: string }[] = []
  for (const p of projFoto) {
    if (p.fase === 'entregue' || p.alertaOff || p.diasPrazo === null || p.diasPrazo === undefined) continue
    const link = `/eventos-2026/${p.fichaId ?? p.id}`
    if (p.fase === 'galerias' && p.diasPrazo < 0) galeriasConvidados.push({ cliente: p.cliente, data: p.data, dias: -p.diasPrazo, link })
    if (p.diasPrazo > 2) continue
    urgentes.push({
      area: 'Fotografia',
      titulo: `${p.cliente}: ${FASE_FOTO[p.fase] ?? p.fase}`,
      detalhe: p.diasPrazo < 0 ? `Atrasado ${-p.diasPrazo} dias (prazo ${p.prazo})` : p.diasPrazo === 0 ? 'Prazo hoje' : `Prazo em ${p.diasPrazo} dias`,
      dias: p.diasPrazo, nivel: p.diasPrazo < 0 ? 'alto' : 'medio', link,
    })
  }

  // ── Vídeo (prazo de 180 dias úteis; alerta a 30 dias) ────────────────────
  const semEditor: string[] = []
  for (const p of (video?.projetos ?? []) as any[]) {
    if (['Entregue', 'Sem registo'].includes(p.fase) || typeof p.diasPrazo !== 'number') continue
    const link = `/eventos-2026/${p.fichaId ?? p.id}`
    if (p.diasPrazo <= 30) {
      urgentes.push({
        area: 'Vídeo', titulo: `${p.cliente}: vídeo ${p.fase === 'Por atribuir' ? 'sem editor' : p.fase.toLowerCase()}`,
        detalhe: p.diasPrazo < 0 ? `Atrasado ${-p.diasPrazo} dias` : `Prazo de entrega em ${p.diasPrazo} dias`,
        dias: p.diasPrazo, nivel: p.diasPrazo < 0 ? 'alto' : p.diasPrazo <= 10 ? 'medio' : 'baixo', link,
      })
    } else if (p.fase === 'Por atribuir' && p.diaTeaser >= 7) {
      semEditor.push(p.cliente)
    }
  }
  if (semEditor.length) {
    urgentes.push({ area: 'Vídeo', titulo: `${semEditor.length} vídeo${semEditor.length > 1 ? 's' : ''} sem editor atribuído`, detalhe: semEditor.slice(0, 4).join(', ') + (semEditor.length > 4 ? '…' : ''), dias: null, nivel: 'medio', link: '/edicao-video' })
  }

  // ── Fotos dos convidados (cuidado especial) ─────────────────────────────
  const fotosConvidados = {
    // Regra do Rui (2026-12-02): encomendas à espera do pagamento (Aguardar sem
    // comprovativo) ficam em Aguardar mas não aparecem aqui; só entram quando pagarem.
    encomendas: (encomendas ?? []).filter(o => !(o.estado === 'Aguardar' && !o.comprovativo_url)).map(o => {
      const desde = (o.estado === 'Impressão' && o.impressao_preparada_em) ? o.impressao_preparada_em : o.created_at
      const dias = diasEntre(desde, hoje)
      const digitalPorEnviar = o.formato === 'digital' && !o.fotos_enviadas_em
      let problema = ''
      if (o.envio_erro) problema = `Erro no envio: ${o.envio_erro}`
      else if (o.estado === 'Aguardar') problema = 'Pago, por tratar'
      else if (o.estado === 'Impressão') problema = 'Em impressão / por enviar ao convidado'
      else if (digitalPorEnviar) problema = 'Fotos digitais por enviar'
      return {
        id: o.id, pedido: o.pedido, convidado: o.nome, telefone: o.telefone, noivos: o.noivos, data_casamento: o.data_casamento,
        formato: o.formato, quantidade: o.quantidade, total: o.total, estado: o.estado, dias, problema, responsavel: o.responsavel,
        nivel: (o.envio_erro || dias > 21 ? 'alto' : dias > 7 ? 'medio' : 'baixo') as Nivel,
      }
    }),
    pedidos: (pedidosConv ?? []).map(p => ({
      id: p.id, convidado: p.nome_convidado, noivos: p.nome_noivos, data_casamento: p.data_casamento,
      entrega: p.tipo_entrega, fotos: p.numero_fotografias, status: p.status, dias: diasEntre(p.created_at, hoje),
    })),
    galeriasAtrasadas: galeriasConvidados.sort((a, b) => b.dias - a.dias),
  }
  for (const e of fotosConvidados.encomendas.filter(e => e.nivel !== 'baixo')) {
    urgentes.push({ area: 'Fotos dos convidados', titulo: `${e.convidado} (${e.noivos ?? 'sem noivos'}) · ${e.pedido ?? ''}`.trim(), detalhe: `${e.problema || e.estado}, há ${e.dias} dias`, dias: -e.dias, nivel: e.nivel, link: '/fotos-convidados' })
  }
  for (const p of fotosConvidados.pedidos.filter(p => p.dias > 3)) {
    urgentes.push({ area: 'Fotos dos convidados', titulo: `Pedido de ${p.convidado ?? 'convidado'} (${p.noivos ?? ''})`, detalhe: `${p.status} há ${p.dias} dias`, dias: -p.dias, nivel: p.dias > 14 ? 'alto' : 'medio', link: '/fotos-convidados' })
  }

  // ── WhatsApp por responder ───────────────────────────────────────────────
  for (const w of wa ?? []) {
    const dias = diasEntre(w.data_mensagem ?? w.created_at, hoje)
    if (dias < 1) continue
    urgentes.push({ area: 'WhatsApp', titulo: `${w.cliente} à espera de resposta`, detalhe: `Há ${dias} dias`, dias: -dias, nivel: dias >= 7 ? 'alto' : 'medio', link: '/social-media/whatsapp' })
  }

  // ── Tarefas vencidas ou a vencer (3 dias) ────────────────────────────────
  const esquecidas = (tarefas ?? []).filter(t => diasEntre(hoje, t.data_prazo) < -30)
  if (esquecidas.length) {
    urgentes.push({ area: 'Tarefas', titulo: `${esquecidas.length} tarefas atrasadas há mais de um mês`, detalhe: 'Rever: concluir ou apagar', dias: null, nivel: 'medio', link: '/tarefas' })
  }
  for (const t of tarefas ?? []) {
    const dias = diasEntre(hoje, t.data_prazo)
    if (dias < -30) continue
    urgentes.push({ area: 'Tarefas', titulo: t.titulo, detalhe: dias < 0 ? `Atrasada ${-dias} dias` : dias === 0 ? 'Para hoje' : `Para daqui a ${dias} dias`, dias, nivel: dias < 0 ? 'alto' : 'medio', link: '/tarefas' })
  }

  // ── Leads paradas ───────────────────────────────────────────────────────
  for (const l of leads ?? []) {
    if (!l.data_entrada) continue
    const dias = diasEntre(l.data_entrada, hoje)
    const limite = l.status === 'Por Contactar' ? 1 : 7
    if (dias <= limite) continue
    urgentes.push({ area: 'CRM', titulo: `${l.nome}: ${l.status}`, detalhe: `Entrou há ${dias} dias`, dias: -dias, nivel: l.status === 'Por Contactar' ? 'alto' : 'baixo', link: `/crm/${l.id}` })
  }

  const ordemNivel: Record<Nivel, number> = { alto: 0, medio: 1, baixo: 2 }
  urgentes.sort((a, b) => ordemNivel[a.nivel] - ordemNivel[b.nivel] || (a.dias ?? 0) - (b.dias ?? 0))

  // ── Equipas dos próximos eventos ────────────────────────────────────────
  const proximos = (eventos ?? []).filter(e => e.data_evento >= hoje && !/\bteste\b/i.test(e.cliente ?? '')).slice(0, 20)
  const refs = proximos.map(e => e.referencia).filter(Boolean) as string[]
  const [{ data: eqs }, { data: conf }, { data: valores }, { data: freelancers }] = await Promise.all([
    refs.length ? sb.from('evento_equipa').select('referencia, fotografo, videografo').in('referencia', refs) : Promise.resolve({ data: [] as any[] }),
    refs.length ? sb.from('freelancer_casamentos').select('referencia, freelancer_id, data_confirmada, indisponivel, data_confirmada_videografo, indisponivel_videografo').in('referencia', refs) : Promise.resolve({ data: [] as any[] }),
    sb.from('freelancer_valores').select('freelancer_id, servico, valor_servico, kms, valor_ao_km'),
    sb.from('freelancers').select('id, nome, status, contato'),
  ])
  const eqPorRef = new Map((eqs ?? []).map((q: any) => [q.referencia, q]))
  const flPorNome = new Map((freelancers ?? []).map((f: any) => [norm(f.nome), f]))
  const flPorId = new Map((freelancers ?? []).map((f: any) => [f.id, f]))
  const custoDe = (id: string | undefined): number | null => {
    if (!id) return null
    const v = (valores ?? []).filter((x: any) => x.freelancer_id === id)
    if (!v.length) return null
    const c = v.find((x: any) => /casamento|evento|dia/i.test(x.servico ?? '')) ?? v[0]
    return Number(c.valor_servico ?? 0) + Number(c.kms ?? 0) * Number(c.valor_ao_km ?? 0)
  }
  const equipas = proximos.map(e => {
    const eq = eqPorRef.get(e.referencia)
    const fotografos = arr(eq?.fotografo)
    const videografos = arr(eq?.videografo)
    const confs = (conf ?? []).filter((c: any) => c.referencia === e.referencia)
    const confirmados = confs.filter((c: any) => c.data_confirmada || c.data_confirmada_videografo).map((c: any) => flPorId.get(c.freelancer_id)?.nome).filter(Boolean)
    const indisponiveis = confs.filter((c: any) => c.indisponivel || c.indisponivel_videografo).map((c: any) => flPorId.get(c.freelancer_id)?.nome).filter(Boolean)
    const { precisaFoto, precisaVideo, falta } = faltaEquipa(e, fotografos.length, videografos.length)
    const receita = Number(e.valor_liquido ?? 0) || (Number(e.valor_foto ?? 0) + Number(e.valor_video ?? 0))
    const custos = [...fotografos, ...videografos].map(n => custoDe(flPorNome.get(norm(n))?.id))
    const custo = custos.length && custos.every(c => c !== null) ? custos.reduce((s, c) => s + (c ?? 0), 0) : null
    const dias = diasEntre(hoje, e.data_evento)
    if (falta.length && dias <= 60) {
      urgentes.push({ area: 'Equipas', titulo: `${e.cliente}: falta ${falta.join(' e ')}`, detalhe: `Evento em ${dias} dias (${e.data_evento})`, dias, nivel: dias <= 21 ? 'alto' : 'medio', link: `/eventos-2026/${e.notion_id ?? e.id}` })
    }
    return {
      referencia: e.referencia, cliente: e.cliente, data: e.data_evento, local: e.local, dias,
      tipo: lista(typeof e.tipo_evento === 'string' ? (() => { try { return JSON.parse(e.tipo_evento) } catch { return [e.tipo_evento] } })() : e.tipo_evento).join(', '),
      precisaFoto, precisaVideo, fotografos, videografos, confirmados, indisponiveis, falta,
      receita, custo, margem: custo !== null ? receita - custo : null,
      link: `/eventos-2026/${e.notion_id ?? e.id}`,
    }
  })
  urgentes.sort((a, b) => ordemNivel[a.nivel] - ordemNivel[b.nivel] || (a.dias ?? 0) - (b.dias ?? 0))

  // ── Objetivos do ano ────────────────────────────────────────────────────
  const doAno = (eventos ?? []).filter(e => e.data_evento <= `${ano}-12-31`)
  const casamentos = doAno.filter(e => /CASAMENTO/i.test(String(e.tipo_evento ?? ''))).length
  const faturado = await contasDoAno(sb, ano).then(c => c.faturacao.reduce((s, v) => s + v, 0), () => null)
  const objetivosOut = (objetivos ?? []).map(o => {
    const dinheiro = o.metrica === 'faturacao'
    return { id: o.id, label: o.label, target: Number(o.target), atual: dinheiro ? faturado : casamentos, dinheiro, fonte: dinheiro ? 'Receitas dos eventos do ano, iguais às das Finanças' : 'Eventos do ano marcados como casamento' }
  })

  // ── Departamentos e leads (para os tópicos da reunião) ───────────────────
  const fichaDe = (p: any) => `/eventos-2026/${p.fichaId ?? p.id}`
  const departamentos = {
    fotografia: {
      aFazer: projFoto.filter(p => p.fase !== 'entregue').map(p => ({
        cliente: p.cliente, data: p.data, fase: FASE_FOTO[p.fase] ?? p.fase, dias: p.diasPrazo ?? null,
        editores: p.editores ?? [], alertaOff: !!p.alertaOff, link: fichaDe(p),
      })).sort((a, b) => (a.dias ?? 999) - (b.dias ?? 999)),
      entregues: projFoto.filter(p => p.fase === 'entregue' && String(p.enviadas?.entregue ?? '').slice(0, 10) >= d30)
        .map(p => ({ cliente: p.cliente, em: String(p.enviadas.entregue).slice(0, 10), link: fichaDe(p) })),
    },
    video: {
      aFazer: ((video?.projetos ?? []) as any[]).filter(p => !['Entregue', 'Sem registo'].includes(p.fase)).map(p => ({
        cliente: p.cliente, data: p.data, fase: p.fase, dias: typeof p.diasPrazo === 'number' ? p.diasPrazo : null,
        editores: p.editores ?? [], link: fichaDe(p),
      })).sort((a, b) => (a.dias ?? 999) - (b.dias ?? 999)),
      entregues: ((video?.projetos ?? []) as any[]).filter(p => p.fase === 'Entregue' && (p.entregueEm ?? '') >= d30)
        .map(p => ({ cliente: p.cliente, em: p.entregueEm, link: fichaDe(p) })),
    },
  }
  // Trabalhos em aberto por editor (para o pedido de ponto de situação por WhatsApp)
  const porEditor = new Map<string, { nome: string; telefone: string | null; trabalhos: { dept: string; cliente: string; data: string; fase: string; dias: number | null }[] }>()
  const juntar = (dept: string, p: any, fase: string) => {
    for (const nomeEd of (p.editores ?? []) as string[]) {
      const fl: any = flPorNome.get(norm(nomeEd))
      const k = norm(nomeEd)
      if (!porEditor.has(k)) porEditor.set(k, { nome: fl?.nome ?? nomeEd, telefone: fl?.contato ?? null, trabalhos: [] })
      porEditor.get(k)!.trabalhos.push({ dept, cliente: p.cliente, data: p.data, fase, dias: typeof p.diasPrazo === 'number' ? p.diasPrazo : null })
    }
  }
  for (const p of projFoto) if (p.fase === 'edicao') juntar('Fotografia', p, 'edição das fotos')
  // "Em Revisão" fica de fora: o editor já entregou e está do lado da RL (regra do Rui, 2026-12-10)
  for (const p of (video?.projetos ?? []) as any[]) if (['Aguardar', 'Em Edição'].includes(p.fase)) juntar('Vídeo', p, p.fase === 'Aguardar' ? 'filme por começar' : 'filme em edição')
  // Trabalhos que não estão na app (casamentos antigos, etc.), em account_manager_trabalhos_extra
  for (const x of extras ?? []) juntar(x.dept, { editores: [x.editor], cliente: x.cliente, data: '', diasPrazo: null }, x.fase)
  const editores = [...porEditor.values()].map(e => ({ ...e, trabalhos: e.trabalhos.sort((a, b) => (a.dias ?? 999) - (b.dias ?? 999)) }))
    .sort((a, b) => b.trabalhos.length - a.trabalhos.length)

  const ATIVOS = ['Por Contactar', 'Contactado', 'Negociação', 'Reunião Agendada']
  const lr = (leadsRecentes ?? []).filter(l => !/teste/i.test(l.nome ?? ''))
  const lead = (l: any) => ({
    id: l.id, nome: l.nome, status: l.status, entrada: l.data_entrada, casamento: l.data_casamento,
    proxima: l.proxima_acao_data ?? l.reuniao_data ?? null, dias: l.data_entrada ? diasEntre(l.data_entrada, hoje) : null,
    valor: Number(l.valor_fechado ?? l.valor_proposto ?? 0) || null, link: `/crm/${l.id}`,
  })
  const leadsOut = {
    novas: lr.filter(l => l.data_entrada && l.data_entrada >= daqui(-7)).map(lead),
    porContactar: lr.filter(l => l.status === 'Por Contactar').map(lead),
    followUp: lr.filter(l => ATIVOS.includes(l.status) && l.status !== 'Por Contactar').map(lead),
    fechadas: lr.filter(l => l.status === 'Fechou' && String(l.status_updated_at ?? l.data_fecho ?? '').slice(0, 10) >= d30).map(lead),
    perdidas: lr.filter(l => ['NÃO FECHOU', 'Sem resposta', 'Encerrado'].includes(l.status) && String(l.status_updated_at ?? '').slice(0, 10) >= d30).map(lead),
  }

  return NextResponse.json({
    ok: true, hoje, atualizado: new Date().toISOString(), departamentos, leads: leadsOut, editores, graficos: { meses, dias14 },
    whatsapp: (wa ?? []).map(w => ({ cliente: w.cliente, pronta: !!w.sugestao, dias: diasEntre(w.data_mensagem ?? w.created_at, hoje) })),
    tarefas: (tarefas ?? []).map(t => ({ titulo: t.titulo, dias: diasEntre(hoje, t.data_prazo) })),
    comunicacao: {
      blog: (blog ?? []).map(b => ({ id: b.id, titulo: b.title, dia: b.scheduled_for, dias: diasEntre(hoje, b.scheduled_for) })),
      alteracoes: (recusados ?? []).map(x => ({ id: x.item_id, texto: x.alteracoes })),
    },
    rotina: (blocos ?? []).map(b => ({ titulo: b.titulo, inicio: b.hora_inicio?.slice(0, 5) ?? null, fim: b.hora_fim?.slice(0, 5) ?? null })),
    resumo: {
      alto: urgentes.filter(u => u.nivel === 'alto').length,
      medio: urgentes.filter(u => u.nivel === 'medio').length,
      fotosConvidados: fotosConvidados.encomendas.length + fotosConvidados.pedidos.length + fotosConvidados.galeriasAtrasadas.length,
      semValoresEquipa: (valores ?? []).length === 0,
      fontesEmFalta: [!foto && 'fotografia', !video && 'vídeo'].filter(Boolean),
    },
    urgentes, fotosConvidados, equipas, objetivos: objetivosOut, nota: nota ?? null,
  })
}
