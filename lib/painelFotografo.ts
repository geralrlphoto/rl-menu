// Dados reais do Painel do Fotógrafo (/painel-fotografo), lidos num só pedido
// (/api/painel-fotografo/dados) e partilhados por todas as páginas do painel.
//
// Os casamentos são os da equipa do evento (evento_equipa: fotógrafo, editor de fotos,
// editor de álbum). A fase é a do Departamento de Fotografia (lib/fotografiaFluxo.ts);
// o que o membro tem de fazer, com o prazo, vem de lib/etapasFotografo.ts, a mesma
// fonte do portal do membro. Só se leem as colunas necessárias (egress).

import type { SupabaseClient } from '@supabase/supabase-js'
import { faseFoto, ETAPAS_FOTO } from '@/lib/fotografiaFluxo'
import { ROTULO_ALBUM, type EstadoAlbum } from '@/lib/albumEstado'
import { etapaFotografo, entregasFotografo, nomeado, PRAZO_ALBUM_EDITOR_DIAS, AVISO_DIAS, type CasamentoEtapa } from '@/lib/etapasFotografo'

export type Acao = { tipo: string; texto: string; prazo: string | null; dias: number | null; tom: 'atraso' | 'aviso' | 'normal' }
export type CasamentoPainel = {
  referencia: string; noivos: string | null; data: string; local: string | null; hora: string | null
  funcoes: string[]; fase: string; faseTitulo: string; prazo: string | null; album: string | null
  passo: number                 // 1 a 6, 7 = nada mais a fazer
  acoes: Acao[]                 // o que falta a este membro fazer agora
  entregas: { tipo: 'provas' | 'selecao' | 'edicao'; prazo: string; feita: boolean; enviadoEm: string | null }[]
}
export type PagamentoPainel = { id: string; descricao: string | null; valor: number; prevista: string | null; pago: string | null; recebido: boolean; notas: string | null; casamento: string | null; local: string | null }
export type TarefaPainel = { id: string; titulo: string; descricao: string; prioridade: string; prazo: string | null; estado: 'Pendente' | 'Aguarda aprovação' | 'Concluída'; criada: string | null }
export type EdicaoPainel = { id: string; tipo: 'Fotos' | 'Álbum'; nome: string | null; referencia: string | null; data: string | null; estado: 'noivos' | 'comecar' | 'edicao' | 'revisao' | 'feito'; rotulo: string; prazo: string | null; dias: number | null }
export type AvisoPainel = { id: string; titulo: string; texto: string; criado: string }

export type DadosPainel = {
  membro: { id: string; nome: string; foto: string | null; funcao: string }
  casamentos: CasamentoPainel[]
  pagamentos: PagamentoPainel[]
  tarefas: TarefaPainel[]
  edicoes: EdicaoPainel[]
  avisos: { porLer: number; ultimos: AvisoPainel[] }
}

const arr = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.filter(Boolean).map(String)
  if (typeof v === 'string' && v.trim()) return v.split(',').map(x => x.trim()).filter(Boolean)
  return []
}
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const hojeISO = () => new Date().toISOString().slice(0, 10)
const maisDias = (iso: string, n: number) => new Date(new Date(iso.slice(0, 10) + 'T12:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10)
const diasAte = (iso: string) => Math.round((new Date(iso.slice(0, 10) + 'T12:00:00Z').getTime() - new Date(hojeISO() + 'T12:00:00Z').getTime()) / 86400000)

export async function casamentosDoMembro(sb: SupabaseClient, id: string, nome: string): Promise<{ casamentos: CasamentoPainel[]; registos: any[]; edicoes: any[]; maquetas: any[] }> {
  const eu = norm(nome)
  const [{ data: eqs }, { data: regs }, { data: eds }, { data: albsEditor }] = await Promise.all([
    sb.from('evento_equipa').select('referencia, fotografo, editor_fotos, editor_album'),
    sb.from('freelancer_casamentos').select('id, referencia, local, data_casamento, created_at, data_confirmada, indisponivel, url_provas_enviado_em, url_selecao_enviado_em, url_editadas_enviado_em, status_provas, status_selecao, status_editadas').eq('freelancer_id', id),
    sb.from('freelancer_edicao').select('id, nome, status, referencia, data_casamento').eq('freelancer_id', id),
    sb.from('freelancer_album').select('id, nome, status, data_casamento, referencia_album').eq('freelancer_id', id),
  ])
  const registos = regs ?? [], edicoes = eds ?? [], maquetas = albsEditor ?? []
  const equipa = new Map<string, { funcoes: string[]; editor_fotos: string[]; editor_album: string[] }>()
  for (const q of eqs ?? []) {
    if (!q.referencia) continue
    const funcoes: string[] = []
    if (arr(q.fotografo).some(n => norm(n) === eu)) funcoes.push('Fotografia')
    if (arr(q.editor_fotos).some(n => norm(n) === eu)) funcoes.push('Edição de fotos')
    if (arr(q.editor_album).some(n => norm(n) === eu)) funcoes.push('Álbum')
    if (funcoes.length) equipa.set(q.referencia, { funcoes, editor_fotos: arr(q.editor_fotos), editor_album: arr(q.editor_album) })
  }
  const refs = [...equipa.keys()]
  if (!refs.length) return { casamentos: [], registos, edicoes, maquetas }

  const campos = 'referencia, cliente, data_evento, local, hora_inicio, sel_fotos_estado'
  const [e26, e27, { data: ports }, { data: sels }, { data: albs }] = await Promise.all([
    sb.from('eventos_2026').select(campos).in('referencia', refs),
    sb.from('eventos_2027').select(campos).in('referencia', refs),
    sb.from('portais').select('referencia, sneakpeek_enviada:settings->>sneakpeek_enviada, sneakpeek_dispensado:settings->sneakpeek_dispensado, galerias_enviada:settings->>galerias_enviada, selecao_enviada:settings->>selecao_enviada, selecao_recebida:settings->>selecao_recebida, fotos_finais_enviada:settings->>fotos_finais_enviada, alertas_fotografia_ativos:settings->alertas_fotografia_ativos, maquete_editor_url:settings->>maquete_editor_url').in('referencia', refs),
    sb.from('fotos_selecao').select('referencia, data_entrada').in('referencia', refs),
    sb.from('albuns_casamento').select('ref_evento, status').in('ref_evento', refs),
  ])
  const portal = new Map<string, any>((ports ?? []).map((p: any) => [p.referencia, p]))
  const chegou = new Map((sels ?? []).filter(s => s.data_entrada).map(s => [s.referencia, String(s.data_entrada).slice(0, 10)]))
  const album = new Map((albs ?? []).map(a => [a.ref_evento, a.status as EstadoAlbum]))
  const edicaoFeita = new Set(edicoes.filter(e => /CONCLU/i.test(e.status ?? '')).map(e => e.referencia))
  const hoje = hojeISO()

  const casamentos = [...(e26.data ?? []), ...(e27.data ?? [])].filter(e => e.data_evento).flatMap((e): CasamentoPainel[] => {
    const q = equipa.get(e.referencia)!
    const s = portal.get(e.referencia) ?? {}
    const recebidaEm = chegou.get(e.referencia) ?? null
    // Registo do membro neste casamento: pela referência ou, nos antigos, pela data
    const r = registos.find(x => x.referencia === e.referencia) ?? registos.find(x => !x.referencia && x.data_casamento === e.data_evento)
    if (r?.indisponivel) return []
    const fotografo = q.funcoes.includes('Fotografia')

    const f = e.data_evento <= hoje ? faseFoto(e.data_evento, s, recebidaEm, e.sel_fotos_estado) : null
    const c: CasamentoEtapa = {
      data_casamento: e.data_evento,
      // Sem registo no portal do membro não há nada para confirmar
      data_confirmada: r && fotografo ? r.data_confirmada : true,
      indisponivel: false,
      created_at: r?.created_at ?? null,
      alertas_fotografia_ativos: s.alertas_fotografia_ativos === false ? false : true,
      url_provas_enviado_em: r?.url_provas_enviado_em, url_selecao_enviado_em: r?.url_selecao_enviado_em, url_editadas_enviado_em: r?.url_editadas_enviado_em,
      status_provas: r?.status_provas, status_selecao: r?.status_selecao,
      status_editadas: edicaoFeita.has(e.referencia) ? 'ENTREGUE' : r?.status_editadas,
      editor_fotos: q.editor_fotos, referencia: e.referencia,
      rl_galerias_enviada: s.galerias_enviada ?? null, rl_selecao_enviada: s.selecao_enviada ?? null,
      rl_selecao_recebida: s.selecao_recebida ?? null, rl_fotos_finais_enviada: s.fotos_finais_enviada ?? null,
      rl_sel_fotos_estado: e.sel_fotos_estado ?? null,
    }
    const opc = { nomeMembro: nome, selecaoRecebida: recebidaEm }
    // Quem só edita não envia provas nem seleção: para ele essas etapas estão feitas
    const meu: CasamentoEtapa = fotografo ? c : { ...c, status_provas: 'ENTREGUE', status_selecao: 'ENTREGUE' }
    const et = etapaFotografo(meu, { ...opc, fotografo: true })!
    const acoes: Acao[] = []
    if (et.acao && (fotografo || et.etapa === 'edicao')) acoes.push({ tipo: et.etapa, texto: et.acao, prazo: et.prazo, dias: et.dias, tom: et.tom })
    const recebida = recebidaEm ?? (s.selecao_recebida ? String(s.selecao_recebida).slice(0, 10) : null)
    const estadoAlbum = album.get(e.referencia)
    const albumFechado = !!estadoAlbum && ['REVISÃO RL', 'PARA APROVAÇÃO', 'APROVADO', 'ENTREGUE'].includes(estadoAlbum)
    if (nomeado(q.editor_album, nome) && recebida && !s.maquete_editor_url && !albumFechado) {
      const prazo = maisDias(recebida, PRAZO_ALBUM_EDITOR_DIAS), dias = diasAte(prazo)
      acoes.push({ tipo: 'album', texto: 'Entregar a maqueta do álbum', prazo, dias, tom: dias < 0 ? 'atraso' : dias <= AVISO_DIAS ? 'aviso' : 'normal' })
    }
    const entregas = e.data_evento > hoje ? [] : entregasFotografo(c, opc).filter(x => fotografo || x.tipo === 'edicao')

    return [{
      referencia: e.referencia, noivos: e.cliente, data: e.data_evento, local: e.local, hora: e.hora_inicio ?? null,
      funcoes: q.funcoes,
      fase: f?.fase ?? 'agendado',
      faseTitulo: (f && ETAPAS_FOTO.find(x => x.k === f.fase)?.titulo) ?? 'Por realizar',
      prazo: f?.prazo ?? null,
      album: estadoAlbum ? ROTULO_ALBUM[estadoAlbum] ?? estadoAlbum : null,
      passo: et.passo, acoes, entregas,
    }]
  }).sort((a, b) => a.data.localeCompare(b.data))
  return { casamentos, registos, edicoes, maquetas }
}

// ── Tarefas enviadas pela RL na ficha do membro (freelancer_notificacoes) ──
export function separaMeta(mensagem: string): { meta: any; resto: string } {
  const m = (mensagem ?? '').match(/^__META__([\s\S]*?)__\/META__/)
  if (!m) return { meta: {}, resto: mensagem ?? '' }
  let meta: any = {}
  try { meta = JSON.parse(m[1]) ?? {} } catch { /* meta partida: fica só o texto */ }
  return { meta, resto: mensagem.slice(m[0].length).trim() }
}
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
function dataDoTexto(txt: string): string | null {
  const barra = txt.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (barra) return `${barra[3]}-${barra[2].padStart(2, '0')}-${barra[1].padStart(2, '0')}`
  const m = txt.toLowerCase().match(/(\d{1,2})\s+de\s+([a-zç.]+)\s+de\s+(\d{4})/)
  const i = m ? MESES.findIndex(x => m[2].startsWith(x)) : -1
  return m && i >= 0 ? `${m[3]}-${String(i + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}` : null
}
function tarefaDoAviso(n: any): TarefaPainel | null {
  const { meta, resto } = separaMeta(n.mensagem)
  const ov = meta.overrides ?? {}
  if (ov.eliminada) return null
  const linhas = resto.split('\n').map(l => l.trim()).filter(Boolean)
  const de = (p: string) => linhas.find(l => l.startsWith(p))?.slice(p.length).trim() ?? ''
  return {
    id: `aviso:${n.id}`,
    titulo: String(n.titulo ?? '').replace(/^[^\p{L}\d]*Nova tarefa d[eo] .*?[—:]\s*/u, '').trim() || 'Tarefa',
    descricao: linhas.filter(l => !/^(Prioridade|Prazo|Enviada por|Atribuída por):/.test(l) && !l.startsWith('Esta tarefa precisa da tua resposta')).join('\n'),
    prioridade: de('Prioridade:') || 'Média',
    prazo: ov.deadline ? dataDoTexto(ov.deadline) : dataDoTexto(de('Prazo:')),
    estado: ov.status === 'Concluída' ? 'Concluída' : 'Pendente',
    criada: n.created_at ?? null,
  }
}

const FUNCAO: Record<string, string> = { FOTOGRAFO: 'Fotógrafo', VIDEOGRAFO: 'Videógrafo', EDITORES: 'Editor de Vídeo', ASSISTENTE: 'Assistente' }

export async function dadosDoPainel(sb: SupabaseClient, id: string): Promise<DadosPainel | null> {
  const { data: fl } = await sb.from('freelancers').select('id, nome, foto_url, status, foto:perfil_editor->>foto').eq('id', id).maybeSingle()
  if (!fl?.nome) return null
  const nome = String(fl.nome).trim()

  const [{ casamentos, registos, edicoes, maquetas }, { data: pags }, { data: tars }, { data: avs }, { data: ults, count }] = await Promise.all([
    casamentosDoMembro(sb, id, nome),
    sb.from('freelancer_pagamentos').select('id, descricao, valor, data_prevista, data_pago, status, notas, casamento_id').eq('freelancer_id', id),
    sb.from('tarefas').select('id, titulo, descricao, status, data_prazo, created_at, assigned_to').not('assigned_to', 'is', null),
    sb.from('freelancer_notificacoes').select('id, titulo, mensagem, created_at').eq('freelancer_id', id).eq('tipo', 'nova_tarefa_atribuida'),
    sb.from('freelancer_notificacoes').select('id, titulo, mensagem, created_at', { count: 'exact' }).eq('freelancer_id', id).eq('lida', false).order('created_at', { ascending: false }).limit(12),
  ])
  const porRef = new Map(casamentos.map(c => [c.referencia, c]))

  const pagamentos = (pags ?? []).map((p): PagamentoPainel => {
    const r = registos.find(x => x.id === p.casamento_id)
    return {
      id: p.id, descricao: p.descricao, valor: Number(p.valor) || 0, prevista: p.data_prevista, pago: p.data_pago,
      recebido: p.status === 'PAGO', notas: p.notas,
      casamento: (r?.referencia && porRef.get(r.referencia)?.noivos) || null, local: r?.local ?? null,
    }
  })

  const daRL = (tars ?? []).flatMap((t): TarefaPainel[] => {
    const envio = Array.isArray(t.assigned_to) ? t.assigned_to.find((e: any) => e?.freelancer_id === id) : null
    if (!envio) return []
    return [{
      id: `tarefa:${t.id}`, titulo: t.titulo ?? 'Tarefa', descricao: t.descricao ?? '', prioridade: 'Média', prazo: t.data_prazo ?? null,
      estado: t.status === 'CONCLUIDA' ? 'Concluída' : String(envio.resposta ?? '').trim() ? 'Aguarda aprovação' : 'Pendente',
      criada: envio.enviado_em ?? t.created_at,
    }]
  })
  const tarefas = [...daRL, ...(avs ?? []).map(tarefaDoAviso).filter((t): t is TarefaPainel => !!t)]

  // Edição: um trabalho por casamento em que é editor, mais os registos antigos sem referência
  const lista: EdicaoPainel[] = []
  const acaoDe = (ref: string | null, tipo: string) => (ref ? porRef.get(ref)?.acoes.find(a => a.tipo === tipo) : undefined)
  for (const c of casamentos.filter(x => x.funcoes.includes('Edição de fotos'))) {
    const reg = edicoes.find(e => e.referencia === c.referencia)
    const acao = acaoDe(c.referencia, 'edicao')
    const feito = c.entregas.some(x => x.tipo === 'edicao' && x.feita) || /CONCLU/i.test(reg?.status ?? '') || c.fase === 'entregue'
    const estado = feito ? 'feito' : /EM EDI/i.test(reg?.status ?? '') ? 'edicao' : acao || reg ? 'comecar' : 'noivos'
    lista.push({ id: `f-${c.referencia}`, tipo: 'Fotos', nome: c.noivos, referencia: c.referencia, data: c.data, estado, prazo: acao?.prazo ?? null, dias: acao?.dias ?? null,
      rotulo: { feito: 'Entregue', edicao: 'Em edição', comecar: 'Por começar', noivos: c.fase === 'agendado' ? 'Casamento por realizar' : 'À espera dos noivos', revisao: '' }[estado] })
  }
  for (const e of edicoes.filter(x => !x.referencia)) {
    const estado = /CONCLU/i.test(e.status ?? '') ? 'feito' : /EM EDI/i.test(e.status ?? '') ? 'edicao' : 'comecar'
    lista.push({ id: e.id, tipo: 'Fotos', nome: e.nome, referencia: null, data: e.data_casamento, estado, prazo: null, dias: null, rotulo: estado === 'feito' ? 'Entregue' : estado === 'edicao' ? 'Em edição' : 'Por começar' })
  }
  for (const a of maquetas) {
    const st = String(a.status ?? '').toUpperCase()
    const acao = acaoDe(a.referencia_album, 'album')
    const estado = /ENTREGUE|^APROVADO/.test(st) ? 'feito' : /APROVA/.test(st) ? 'revisao' : /EDI/.test(st) ? 'edicao' : 'comecar'
    lista.push({ id: a.id, tipo: 'Álbum', nome: a.nome, referencia: a.referencia_album, data: a.data_casamento, estado, prazo: estado === 'feito' || estado === 'revisao' ? null : acao?.prazo ?? null, dias: estado === 'feito' || estado === 'revisao' ? null : acao?.dias ?? null,
      rotulo: { feito: 'Entregue', revisao: 'Em aprovação', edicao: 'Em edição', comecar: 'Por começar', noivos: '' }[estado] })
  }

  return {
    membro: { id, nome, foto: fl.foto_url || (fl as any).foto || null, funcao: FUNCAO[String(fl.status ?? '').toUpperCase()] ?? 'Fotógrafo' },
    casamentos, pagamentos, tarefas, edicoes: lista,
    avisos: {
      porLer: count ?? 0,
      ultimos: (ults ?? []).map(n => ({ id: n.id, titulo: String(n.titulo ?? '').replace(/^[^\p{L}\d]+/u, '') || 'Aviso', texto: separaMeta(n.mensagem ?? '').resto, criado: n.created_at })),
    },
  }
}
