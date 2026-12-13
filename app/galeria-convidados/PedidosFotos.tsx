'use client'

import { useEffect, useMemo, useState } from 'react'
import { PRECO_FOTO, calcularPortes } from '@/lib/precos-fotos'
import { whatsappLink } from '@/lib/crm'
import Whats from '../crm/Whats'

type Pedido = {
  id: string; pedido: string; nome: string; email: string; telefone: string
  noivos: string | null; data_casamento: string | null; morada: string | null
  formato: string; quantidade: number; subtotal: number; portes: number; total: number
  mensagem: string | null; fotografias: string | null; comprovativo_url: string | null
  referencia: string | null; estado: string | null; created_at: string
  origem: string | null; responsavel: string | null; metodo_pagamento: string | null; mbway_conta: string | null
  enviado_para_id: string | null; enviado_para_ids?: string[] | null; enviado_para_nome: string | null; enviado_em: string | null
  fotos_enviadas_em?: string | null; impressao_preparada_em?: string | null
  confirmacao_pedida_em?: string | null
  envio_erro?: string | null; envio_auto?: boolean
}
// Números que o robô não encontrou na pasta. O motivo vem de
// auto_enviar_fotos.py em envio_erro: "Fotos em falta na pasta: 1992, 4218-2".
function fotosEmFalta(p: Pedido): string[] {
  const m = (p.envio_erro ?? '').match(/em falta na pasta:\s*(.+)$/i)
  if (!m) return []
  return m[1].split(',').map(x => x.trim()).filter(Boolean)
}

// Mensagem pré-feita para o WhatsApp: numeração do pedido não bate com as fotos.
// Quando o robô já disse quais os números em falta, a mensagem nomeia-os, para o
// cliente saber exatamente o que tem de corrigir.
function msgNumeracao(p: Pedido, fotos: string[]): string {
  const primeiro = (p.nome || '').trim().split(/\s+/)[0] || ''
  const falta = fotosEmFalta(p)
  const uma = falta.length === 1
  const corpo = falta.length
    ? [
        `No entanto, não conseguimos localizar ${uma ? 'a fotografia' : 'as fotografias'} com ${uma ? 'o número' : 'os números'} ${falta.join(', ')}.`,
        `Pedimos que confirme ${uma ? 'esse número' : 'esses números'} no seu pedido, para podermos enviar ${uma ? 'a fotografia' : 'as fotografias'}.`,
      ]
    : ['No entanto, detetámos que a numeração indicada não corresponde às fotografias existentes. Solicitamos que verifique novamente o seu pedido de fotografias, para as podermos enviar.']
  return [
    `Olá${primeiro ? ' ' + primeiro : ''}, muito obrigado pela aquisição das fotografias${p.noivos ? ' do casamento ' + p.noivos.trim() : ''}.`,
    '',
    ...corpo,
    '',
    `Pedido: ${p.pedido}`,
    `Nº de fotografias adquiridas: ${p.quantidade}`,
    ...(fotos.length ? [`Números indicados: ${fotos.join(', ')}`] : []),
    ...(falta.length ? [`${uma ? 'Número' : 'Números'} em falta: ${falta.join(', ')}`] : []),
    '',
    'Obrigado,',
    'RL Photo Video',
  ].join('\n')
}

// Mensagem pré-feita para o WhatsApp: pede ao cliente que confirme se recebeu
// (ou não) as fotografias adquiridas no casamento, com a morada de envio.
function msgConfirmacao(p: Pedido, fotos: string[]): string {
  const primeiro = (p.nome || '').trim().split(/\s+/)[0] || ''
  const uma = fotos.length === 1
  const morada = (p.morada || '').trim()
  return [
    `Olá${primeiro ? ' ' + primeiro : ''}, muito obrigado pela aquisição das fotografias${p.noivos ? ' do casamento ' + p.noivos.trim() : ''}.`,
    '',
    `Pedimos que nos confirme se já recebeu ${uma ? 'a fotografia' : 'as fotografias'} e se está tudo em ordem:`,
    '',
    `Pedido: ${p.pedido}`,
    `Nº de fotografias adquiridas: ${p.quantidade}`,
    ...(fotos.length ? [`${uma ? 'Número' : 'Números'}: ${fotos.join(', ')}`] : []),
    ...(morada ? [`Morada de envio: ${morada}`] : []),
    '',
    `Responda por favor com RECEBI se estiver tudo certo. Caso ainda não ${uma ? 'a' : 'as'} tenha recebido, ou a morada não esteja correta, diga-nos para resolvermos.`,
    '',
    'Obrigado,',
    'RL Photo Video',
  ].join('\n')
}

// Mensagem pré-feita para o WhatsApp: a encomenda em papel ficou por levantar
// nos CTT. Pede o levantamento com urgência; se voltar, novo envio custa 5 €
// de portes ou o cliente levanta no estúdio.
function msgLevantamentoCtt(p: Pedido, registo: string): string {
  const primeiro = (p.nome || '').trim().split(/\s+/)[0] || ''
  return [
    `Olá${primeiro ? ' ' + primeiro : ''}, tudo bem?`,
    '',
    `Informamos que as fotografias${p.noivos ? ' do casamento ' + p.noivos.trim() : ''} se encontram para levantamento na estação dos CTT da sua área de residência.`,
    '',
    `Pedido: ${p.pedido}`,
    ...(registo.trim() ? [`Nº de registo CTT: ${registo.trim()}`] : []),
    '',
    'Solicitamos, com urgência, o levantamento das mesmas.',
    '',
    'Caso não sejam levantadas e voltem para nós, para um novo envio será necessário um novo pagamento de 5 € de portes. Em alternativa, poderá levantá-las no nosso estúdio.',
    '',
    'Obrigado,',
    'RL Photo Video',
  ].join('\n')
}

// Mensagem pré-feita para o WhatsApp: a encomenda em papel voltou por morada
// incompleta. Levanta no estúdio ou paga 5 € de portes para novo envio.
function msgDevolvidaMorada(p: Pedido, registo: string): string {
  const primeiro = (p.nome || '').trim().split(/\s+/)[0] || ''
  return [
    `Olá${primeiro ? ' ' + primeiro : ''}, tudo bem?`,
    '',
    `Informamos que as fotografias${p.noivos ? ' do casamento ' + p.noivos.trim() : ''} foram devolvidas pelos CTT por morada incompleta.`,
    '',
    `Pedido: ${p.pedido}`,
    ...(registo.trim() ? [`Nº de registo CTT: ${registo.trim()}`] : []),
    '',
    'Poderá efetuar o levantamento das mesmas no nosso estúdio, em horário a combinar, ou poderemos enviá-las novamente após a liquidação dos portes de envio no valor de 5 €.',
    '',
    'Ficamos a aguardar.',
    '',
    'Obrigado,',
    'RL Photo Video',
  ].join('\n')
}

type Evento = { referencia: string; cliente: string; data_evento: string }
type Fotografo = { id: string; nome: string }
type Grupo = { key: string; noivos: string; data: string | null; ts: number; origem: 'ticket' | 'adquirir'; itens: Pedido[] }

const PER_PAGE = 12
const eur = (n: any) => `${Number(n || 0).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`

function maxCreated(g: Grupo): number {
  return g.itens.reduce((m, p) => Math.max(m, new Date(p.created_at).getTime() || 0), 0)
}
// Capitaliza o nome dos noivos para apresentação (mantém "e"/"&" de ligação
// em minúscula): "rui e maria" → "Rui e Maria".
function capNoivos(s: string): string {
  return s.replace(/\S+/g, w => (w === 'e' || w === '&' || w === 'E') ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1))
}
// Normaliza o nome dos noivos para agrupar tolerante a variações de escrita:
// minúsculas, sem pontuação, sem o "e"/"&" de ligação e por ordem alfabética.
// "Ana e Rui", "Ana Rui", "Ana.Rui", "Rui e Ana" → "ana rui".
function normNoivos(s: string): string {
  return s.toLowerCase().replace(/[.&/_,\-]+/g, ' ').replace(/\s+/g, ' ').trim()
    .split(' ').filter(w => w && w !== 'e').sort().join(' ')
}
// Escolhe a melhor variante escrita do nome (prefere as que têm ligação "e"/"&",
// depois a mais comprida) para mostrar no cabeçalho do casamento.
function bestNoivos(itens: Pedido[]): string {
  const names = itens.map(p => (p.noivos || '').trim()).filter(Boolean)
  if (!names.length) return ''
  const comLigacao = names.filter(n => /(^|\s)(e|&)(\s|$)/i.test(n) || n.includes('&'))
  const pool = comLigacao.length ? comLigacao : names
  return pool.sort((a, b) => b.length - a.length)[0]
}
// Normaliza a data do casamento para "AAAAMMDD", tolerante ao formato escrito:
// "27/06/2026", "27 / 06 / 2026", "27-06-2026", "270626", "27062026",
// "2026-06-27" → "20260627". Formato desconhecido → devolve o original.
function canon(d: string, mo: string, y: string): string {
  const yy = y.length === 2 ? '20' + y : y.padStart(4, '0')
  return yy + mo.padStart(2, '0') + d.padStart(2, '0')
}
function normDate(s: string): string {
  const raw = (s || '').replace(/\s/g, '')
  let m = raw.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})$/)
  if (m) return canon(m[1], m[2], m[3])
  m = raw.match(/^(\d{4})[/.\-](\d{1,2})[/.\-](\d{1,2})$/)
  if (m) return canon(m[3], m[2], m[1])
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 6) return canon(digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 6))
  if (digits.length === 8) return canon(digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8))
  return raw.toLowerCase()
}
function tsFromNorm(c: string): number {
  if (!/^\d{8}$/.test(c)) return Number.MAX_SAFE_INTEGER
  return new Date(+c.slice(0, 4), +c.slice(4, 6) - 1, +c.slice(6, 8)).getTime()
}
// Apresentação: "270626" → "27/06/2026"; formato desconhecido fica como está.
function fmtDataCasamento(s: string | null): string {
  if (!s) return ''
  const c = normDate(s)
  return /^\d{8}$/.test(c) ? `${c.slice(6, 8)}/${c.slice(4, 6)}/${c.slice(0, 4)}` : s
}

export default function PedidosFotos() {
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [eventos, setEventos] = useState<Evento[]>([])
  const [loading, setLoading] = useState(true)
  const [refs, setRefs] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('casamento')
  const [formato, setFormato] = useState<'todas' | 'digital' | 'papel'>('todas')
  // Separa aquisições (link /adquirir-fotografias) dos tickets (origem='ticket').
  const [origemFiltro, setOrigemFiltro] = useState<'todas' | 'adquirir' | 'ticket'>('todas')
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoFiltro>('todas')
  const [page, setPage] = useState(1)
  const [aberto, setAberto] = useState<string | null>(null)
  const [gruposAbertos, setGruposAbertos] = useState<Set<string>>(new Set())
  const [fotografos, setFotografos] = useState<Fotografo[]>([])
  const [enviarSel, setEnviarSel] = useState<Record<string, string[]>>({})
  const [enviarFmt, setEnviarFmt] = useState<Record<string, 'todas' | 'digital' | 'papel'>>({})
  const [enviarOpen, setEnviarOpen] = useState<string | null>(null)
  // Encomendas excluídas do envio (por defeito envia-se tudo; o utilizador
  // desmarca as que NÃO quer enviar). Guarda os ids a excluir.
  const [naoEnviar, setNaoEnviar] = useState<Set<string>>(new Set())
  const toggleNaoEnviar = (id: string) => setNaoEnviar(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [enviandoTicket, setEnviandoTicket] = useState<string | null>(null)
  const [ticketMsg, setTicketMsg] = useState<{ id: string; ok: boolean; txt: string } | null>(null)
  async function enviarTicket(p: Pedido) {
    if (!p.email) { setTicketMsg({ id: p.id, ok: false, txt: 'Sem email do cliente.' }); return }
    if (!confirm(`Enviar o ticket de ${p.pedido} para ${p.email}?`)) return
    setEnviandoTicket(p.id); setTicketMsg(null)
    try {
      const d = await fetch('/api/pedidos-fotos/enviar-ticket', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.id }),
      }).then(r => r.json())
      setTicketMsg({ id: p.id, ok: !!d.ok, txt: d.ok ? `Ticket enviado para ${d.email}` : (d.error || 'Falha no envio') })
    } catch (e: any) {
      setTicketMsg({ id: p.id, ok: false, txt: e.message || 'Erro de rede' })
    }
    setEnviandoTicket(null)
    setTimeout(() => setTicketMsg(null), 8000)
  }
  // Clique em "Confirmar fotos": o WhatsApp abre noutro separador e aqui fica
  // registada a data do pedido de confirmação.
  function marcarConfirmacao(p: Pedido) {
    const agora = new Date().toISOString()
    setPedidos(prev => prev.map(x => x.id === p.id ? { ...x, confirmacao_pedida_em: agora } : x))
    fetch('/api/pedidos-fotos', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.id, confirmacao_pedida: true }) }).catch(() => {})
  }
  // Nº de registo CTT por pedido, só para a mensagem de levantamento (não é guardado)
  const [registoCtt, setRegistoCtt] = useState<Record<string, string>>({})
  const [fazendoPastaId, setFazendoPastaId] = useState<string | null>(null)
  // "Fazer Pasta" (papel): repõe impressao_preparada_em a null para o robô local
  // recriar a subpasta Impressão desta encomenda na próxima passagem. Serve para
  // re-pedir uma encomenda específica depois de corrigir uma foto em falta.
  async function fazerPasta(p: Pedido) {
    const jaPreparada = !!p.impressao_preparada_em
    if (!confirm(jaPreparada
      ? `Refazer a pasta de impressão de ${p.pedido}? O robô volta a copiar as fotos para a subpasta Impressão na próxima passagem.`
      : `Preparar a pasta de impressão de ${p.pedido}? O robô cria a subpasta Impressão na próxima passagem (se as fotos existirem).`)) return
    setFazendoPastaId(p.id); setTicketMsg(null)
    try {
      const d = await fetch('/api/pedidos-fotos/fazer-pasta', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.id }),
      }).then(r => r.json())
      if (d.ok) {
        setPedidos(prev => prev.map(x => x.id === p.id ? { ...x, impressao_preparada_em: null } : x))
        setTicketMsg({ id: p.id, ok: true, txt: 'Pedido feito. O robô prepara a pasta em breve.' })
      } else {
        setTicketMsg({ id: p.id, ok: false, txt: d.error || 'Falha ao pedir a pasta' })
      }
    } catch (e: any) {
      setTicketMsg({ id: p.id, ok: false, txt: e.message || 'Erro de rede' })
    }
    setFazendoPastaId(null)
    setTimeout(() => setTicketMsg(null), 8000)
  }
  const [reenviandoId, setReenviandoId] = useState<string | null>(null)
  async function reenviarFotos(p: Pedido) {
    const jaEnviado = !!p.fotos_enviadas_em
    if (!confirm(jaEnviado
      ? `Reenviar as fotos de ${p.pedido} a ${p.email}? O robô volta a enviá-las na próxima passagem.`
      : `Marcar ${p.pedido} para envio das fotos a ${p.email}? O robô envia na próxima passagem (se as fotos/pasta existirem).`)) return
    setReenviandoId(p.id); setTicketMsg(null)
    try {
      const d = await fetch('/api/pedidos-fotos/reenviar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.id }),
      }).then(r => r.json())
      if (d.ok) {
        setPedidos(prev => prev.map(x => x.id === p.id ? { ...x, estado: 'Aguardar', fotos_enviadas_em: null, envio_erro: null, envio_auto: true } : x))
        setTicketMsg({ id: p.id, ok: true, txt: 'Marcado para envio. O robô envia em breve.' })
      } else {
        setTicketMsg({ id: p.id, ok: false, txt: d.error || 'Falha ao marcar para envio' })
      }
    } catch (e: any) {
      setTicketMsg({ id: p.id, ok: false, txt: e.message || 'Erro de rede' })
    }
    setReenviandoId(null)
    setTimeout(() => setTicketMsg(null), 8000)
  }
  const [editForm, setEditForm] = useState<Record<string, any>>({})
  const [editSaving, setEditSaving] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const d = await fetch('/api/pedidos-fotos').then(r => r.json())
      const list: Pedido[] = Array.isArray(d?.pedidos) ? d.pedidos : []
      setPedidos(list)
      const r: Record<string, string> = {}
      list.forEach(p => { r[p.id] = p.referencia ?? '' })
      setRefs(r)
    } catch {}
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  // Interruptor global do envio automático (ligado/desligado).
  const [autoAtivo, setAutoAtivo] = useState<boolean | null>(null)
  const [autoSaving, setAutoSaving] = useState(false)
  useEffect(() => {
    fetch('/api/envio-auto-config').then(r => r.json()).then(d => setAutoAtivo(!!d.ativo)).catch(() => {})
  }, [])
  async function toggleAuto() {
    if (autoAtivo === null) return
    setAutoSaving(true)
    const novo = !autoAtivo
    try {
      const d = await fetch('/api/envio-auto-config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ativo: novo }) }).then(r => r.json())
      if (d.ok) setAutoAtivo(!!d.ativo)
    } catch {}
    setAutoSaving(false)
  }

  useEffect(() => {
    Promise.all([2025, 2026, 2027].map(a => fetch(`/api/eventos-supabase?ano=${a}`).then(r => r.json()).catch(() => ({}))))
      .then(results => {
        const byRef = new Map<string, Evento>()
        results.forEach(res => (res?.events ?? []).forEach((e: any) => {
          if (e.referencia && !byRef.has(e.referencia)) byRef.set(e.referencia, { referencia: e.referencia, cliente: e.cliente ?? '', data_evento: e.data_evento ?? '' })
        }))
        setEventos(Array.from(byRef.values()).sort((a, b) => (a.data_evento || '').localeCompare(b.data_evento || '')))
      }).catch(() => {})
  }, [])

  useEffect(() => {
    fetch('/api/freelancers').then(r => r.json()).then(d => {
      const fts = (d?.freelancers ?? []).filter((f: any) => String(f.status || '').toUpperCase() === 'FOTOGRAFO')
      setFotografos(fts.map((f: any) => ({ id: f.id, nome: f.nome })))
    }).catch(() => {})
  }, [])

  async function guardarRef(id: string, val: string) {
    const ref = (val ?? '').trim()
    setRefs(r => ({ ...r, [id]: ref }))
    setSaving(id)
    try {
      await fetch('/api/pedidos-fotos', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, referencia: ref }) })
      setPedidos(prev => prev.map(p => p.id === id ? { ...p, referencia: ref || null } : p))
    } catch {}
    setSaving(null)
  }

  async function guardarEstado(id: string, estado: string) {
    setPedidos(prev => prev.map(p => p.id === id ? { ...p, estado } : p))
    setSaving(id)
    try {
      await fetch('/api/pedidos-fotos', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, estado }) })
    } catch {}
    setSaving(null)
  }

  async function apagarPedido(id: string, pedido: string) {
    if (!confirm(`Apagar a encomenda ${pedido}? Esta ação é irreversível.`)) return
    setSaving(id)
    try {
      await fetch('/api/pedidos-fotos', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
      setPedidos(prev => prev.filter(p => p.id !== id))
    } catch {}
    setSaving(null)
  }

  async function apagarGrupo(g: Grupo) {
    const ids = g.itens.map(p => p.id)
    const nome = g.noivos ? capNoivos(g.noivos) : 'sem casamento'
    if (!confirm(`Apagar TODAS as ${ids.length} encomenda(s) do casamento ${nome}${g.data ? ' · ' + g.data : ''}?\n\nEsta ação é irreversível.`)) return
    setSaving('grp:' + g.key)
    try {
      await fetch('/api/pedidos-fotos', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) })
      const idset = new Set(ids)
      setPedidos(prev => prev.filter(p => !idset.has(p.id)))
    } catch {}
    setSaving(null)
  }

  function iniciarEdicao(p: Pedido) {
    setEditandoId(p.id)
    setEditForm({
      nome: p.nome ?? '', email: p.email ?? '', telefone: p.telefone ?? '',
      noivos: p.noivos ?? '', data_casamento: p.data_casamento ?? '',
      formato: (p.formato || 'digital').toLowerCase(), quantidade: p.quantidade ?? 0,
      metodo_pagamento: p.metodo_pagamento ?? '', responsavel: p.responsavel ?? '',
      morada: p.morada ?? '', fotografias: p.fotografias ?? '', mensagem: p.mensagem ?? '',
    })
  }
  async function guardarEdicao(p: Pedido) {
    setEditSaving(true)
    const q = Math.max(0, parseInt(String(editForm.quantidade), 10) || 0)
    const fmt = String(editForm.formato).toLowerCase() === 'papel' ? 'papel' : 'digital'
    const subtotal = q * PRECO_FOTO, portes = calcularPortes(fmt, q), total = subtotal + portes
    try {
      await fetch('/api/pedidos-fotos', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.id, fields: editForm }) })
      setPedidos(prev => prev.map(x => x.id === p.id ? { ...x, ...editForm, formato: fmt, quantidade: q, subtotal, portes, total } : x))
      setEditandoId(null)
    } catch {}
    setEditSaving(false)
  }

  async function enviarGrupo(g: Grupo) {
    const fids = enviarSel[g.key] ?? []
    if (fids.length === 0) { alert('Escolhe pelo menos um fotógrafo.'); return }
    const fmt = enviarFmt[g.key] ?? 'todas'
    const itens = g.itens.filter(p => (fmt === 'todas' ? true : (p.formato || '').toLowerCase() === fmt) && !naoEnviar.has(p.id))
    if (itens.length === 0) { alert('Não há encomendas selecionadas nesse formato para enviar.'); return }
    const nomes = fids.map(id => fotografos.find(x => x.id === id)?.nome).filter(Boolean) as string[]
    const nomeJoin = nomes.join(', ')
    const ids = itens.map(p => p.id)
    setSaving('env:' + g.key)
    try {
      await fetch('/api/pedidos-fotos', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids, enviado_para_ids: fids, enviado_para_nome: nomeJoin }) })
      const idset = new Set(ids)
      setPedidos(prev => prev.map(p => idset.has(p.id) ? { ...p, enviado_para_id: fids[0], enviado_para_ids: fids, enviado_para_nome: nomeJoin, enviado_em: new Date().toISOString() } : p))
      setEnviarOpen(null)
    } catch {}
    setSaving(null)
  }

  // Filtro vindo da ficha do evento ("Ver encomendas"): ?pedidos=RL-2026-0155,RL-…&casamento=Nome
  const [filtroEvento, setFiltroEvento] = useState<{ pedidos: Set<string>; casamento: string } | null>(null)
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const lista = (sp.get('pedidos') ?? '').split(',').map(s => s.trim()).filter(Boolean)
    if (lista.length) {
      setFiltroEvento({ pedidos: new Set(lista), casamento: sp.get('casamento') ?? '' })
      setOrigemFiltro('todas'); setFormato('todas')
    }
  }, [])
  const limparFiltroEvento = () => {
    setFiltroEvento(null)
    window.history.replaceState(null, '', window.location.pathname)
  }

  // Pesquisa
  const pesquisados = useMemo(() => {
    const base = filtroEvento ? pedidos.filter(p => filtroEvento.pedidos.has(p.pedido)) : pedidos
    const q = search.trim().toLowerCase()
    if (!q) return base
    return base.filter(p => [p.pedido, p.nome, p.noivos, p.email, p.telefone, p.referencia, p.data_casamento, p.fotografias]
      .filter(Boolean).some(v => String(v).toLowerCase().includes(q)))
  }, [pedidos, search, filtroEvento])

  // Contagens para os filtros de formato
  const fmtCounts = useMemo(() => ({
    todas: pesquisados.length,
    digital: pesquisados.filter(p => (p.formato || '').toLowerCase() === 'digital').length,
    papel: pesquisados.filter(p => (p.formato || '').toLowerCase() === 'papel').length,
  }), [pesquisados])

  // Contagens por origem (aquisição via link vs ticket)
  const origemCounts = useMemo(() => ({
    todas: pesquisados.length,
    ticket: pesquisados.filter(p => (p.origem || '') === 'ticket').length,
    adquirir: pesquisados.filter(p => (p.origem || '') !== 'ticket').length,
  }), [pesquisados])

  // Filtro por formato + por origem
  const filtrados = useMemo(() => {
    return pesquisados.filter(p => {
      const okFmt = formato === 'todas' || (p.formato || '').toLowerCase() === formato
      const isTicket = (p.origem || '') === 'ticket'
      const okOrigem = origemFiltro === 'todas' || (origemFiltro === 'ticket' ? isTicket : !isTicket)
      return okFmt && okOrigem
    })
  }, [pesquisados, formato, origemFiltro])

  // Agrupa por casamento (nome dos noivos + data) E por origem: as aquisições
  // por link nunca se misturam com os tickets, mesmo sendo do mesmo casamento.
  const gruposTodos = useMemo(() => {
    const map = new Map<string, Grupo>()
    for (const p of filtrados) {
      const noivosRaw = (p.noivos || '').trim()
      const dataRaw = (p.data_casamento || '').trim()
      const noivosKey = normNoivos(noivosRaw)
      const dataKey = normDate(dataRaw)
      const origemCls: 'ticket' | 'adquirir' = (p.origem || '') === 'ticket' ? 'ticket' : 'adquirir'
      const baseKey = (noivosKey || dataKey) ? `${noivosKey}__${dataKey}` : '__sem__'
      const key = `${baseKey}__${origemCls}`
      if (!map.has(key)) map.set(key, { key, noivos: noivosRaw, data: dataRaw || null, ts: tsFromNorm(dataKey), origem: origemCls, itens: [] })
      map.get(key)!.itens.push(p)
    }
    const arr = Array.from(map.values())
    arr.forEach(g => {
      g.itens.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
      g.noivos = bestNoivos(g.itens) // melhor variante escrita para o título
    })
    if (sort === 'casamento') arr.sort((a, b) => a.ts - b.ts)
    else if (sort === 'casamento_desc') arr.sort((a, b) => b.ts - a.ts)
    else if (sort === 'nome') arr.sort((a, b) => a.noivos.localeCompare(b.noivos))
    else arr.sort((a, b) => maxCreated(b) - maxCreated(a)) // recente
    return arr
  }, [filtrados, sort])

  // Filtro por estado: escolhe casamentos inteiros, para "Enviar a…" e "Apagar todas"
  // continuarem a valer para todas as encomendas que o casamento mostra.
  const estadoCounts = useMemo(() => ({
    todas: gruposTodos.length,
    novas: gruposTodos.filter(g => noEstado(g, 'novas')).length,
    aguardar: gruposTodos.filter(g => noEstado(g, 'aguardar')).length,
    entregue: gruposTodos.filter(g => noEstado(g, 'entregue')).length,
  }), [gruposTodos])
  const grupos = useMemo(() => gruposTodos.filter(g => noEstado(g, estadoFiltro)), [gruposTodos, estadoFiltro])

  useEffect(() => { setPage(1) }, [search, sort, formato, origemFiltro, estadoFiltro])
  const totalPages = Math.max(1, Math.ceil(grupos.length / PER_PAGE))
  const pageGrupos = grupos.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  function toggleGrupo(key: string) {
    setGruposAbertos(prev => { const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n })
  }

  const fmtDate = (iso: string) => { try { return new Date(iso).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' }) } catch { return iso } }
  const optLabel = (e: Evento) => `${e.referencia}${e.cliente ? ` · ${e.cliente}` : ''}`

  const editField = (label: string, key: string) => (
    <label>
      <span>{label}</span>
      <input value={editForm[key] ?? ''} onChange={e => setEditForm(s => ({ ...s, [key]: e.target.value }))} className="pv-campo" />
    </label>
  )

  // Linha de uma encomenda (dentro de um grupo de casamento)
  const PedidoRow = (p: Pedido) => {
    const fotos = (p.fotografias ?? '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    const cur = refs[p.id] ?? ''
    const refInList = !cur || eventos.some(e => e.referencia === cur)
    const open = aberto === p.id
    const estado = p.estado === 'Entregue' || p.estado === 'Impressão' ? p.estado : 'Aguardar'
    const naFila = p.origem === 'adquirir' || p.envio_auto === true
    const qEdit = Math.max(0, parseInt(String(editForm.quantidade), 10) || 0)
    const wa = whatsappLink(p.telefone)
    const waCom = (texto: string) => `${wa}?text=${encodeURIComponent(texto)}`
    return (
      <div key={p.id} className="gc-pedido">
        <div className="gc-linha">
          <input type="checkbox" checked={!naoEnviar.has(p.id)} onChange={() => toggleNaoEnviar(p.id)} aria-label={`Incluir ${p.pedido} no envio aos fotógrafos`}
            title={naoEnviar.has(p.id) ? 'Excluída do envio: não vai para ninguém' : 'Será enviada'} />
          <button type="button" onClick={() => setAberto(open ? null : p.id)} aria-expanded={open} className="gc-abrir">
            <i />
            <span>
              <b><em>{p.pedido}</em> · {p.nome}</b>
              <small>{p.quantidade} {p.quantidade === 1 ? 'foto' : 'fotos'} · {eur(p.total)} · {p.formato}
                {temErro(p) && <span className="mau"> · Fotos por enviar, abrir para ver o motivo</span>}</small>
            </span>
          </button>
          <select value={estado} onChange={e => guardarEstado(p.id, e.target.value)} title="Estado do pedido" aria-label="Estado do pedido" className={`pv-campo e-${estado}`}>
            <option value="Aguardar">Aguardar</option>
            <option value="Impressão">Impressão</option>
            <option value="Entregue">Entregue</option>
          </select>
          <select value={cur} onChange={e => guardarRef(p.id, e.target.value)} title="Referência do casamento" aria-label="Referência do casamento" className="pv-campo ref">
            <option value="">Atribuir referência</option>
            {!refInList && cur && <option value={cur}>{cur} (atual)</option>}
            {eventos.map(e => <option key={e.referencia} value={e.referencia}>{optLabel(e)}</option>)}
          </select>
          <button type="button" onClick={() => apagarPedido(p.id, p.pedido)} disabled={saving === p.id} title="Apagar esta encomenda" aria-label={`Apagar ${p.pedido}`} className="pv-bt so mal"><Lixo /></button>
        </div>

        {open && (editandoId === p.id ? (
          <div className="gc-detalhe">
            <div className="pv-campos">
              {editField('Cliente', 'nome')}
              {editField('Email', 'email')}
              {editField('Telefone', 'telefone')}
              {editField('Nome dos noivos', 'noivos')}
              {editField('Data do casamento', 'data_casamento')}
              <label>
                <span>Formato</span>
                <select value={editForm.formato} onChange={e => setEditForm(s => ({ ...s, formato: e.target.value }))} className="pv-campo">
                  <option value="digital">Digital</option>
                  <option value="papel">Papel</option>
                </select>
              </label>
              <label>
                <span>Quantidade de fotos</span>
                <input type="number" min={0} value={editForm.quantidade} onChange={e => setEditForm(s => ({ ...s, quantidade: e.target.value }))} className="pv-campo" />
              </label>
              <label>
                <span>Pagamento</span>
                <select value={editForm.metodo_pagamento} onChange={e => setEditForm(s => ({ ...s, metodo_pagamento: e.target.value }))} className="pv-campo">
                  <option value="">Por definir</option>
                  <option value="Numerário">Numerário</option>
                  <option value="MBWay">MBWay</option>
                  <option value="Multibanco">Multibanco</option>
                </select>
              </label>
              {editField('Responsável', 'responsavel')}
              <div className="toda">{editField('Morada', 'morada')}</div>
              <label className="toda">
                <span>Números das fotografias, um por linha</span>
                <textarea value={editForm.fotografias ?? ''} rows={6} onChange={e => setEditForm(s => ({ ...s, fotografias: e.target.value }))} className="pv-campo" />
              </label>
              <label className="toda">
                <span>Mensagem</span>
                <textarea value={editForm.mensagem} rows={3} onChange={e => setEditForm(s => ({ ...s, mensagem: e.target.value }))} className="pv-campo" />
              </label>
            </div>
            <p className="pv-nota">Total recalculado ao guardar: <b>{eur(qEdit * PRECO_FOTO + calcularPortes(String(editForm.formato), qEdit))}</b></p>
            <div className="pv-bts">
              <button type="button" onClick={() => guardarEdicao(p)} disabled={editSaving} className="pv-bt ouro">{editSaving ? 'A guardar…' : 'Guardar'}</button>
              <button type="button" onClick={() => setEditandoId(null)} className="pv-bt">Cancelar</button>
            </div>
          </div>
        ) : (
          <div className="gc-detalhe">
            <dl className="gc-info">
              <Info k="Email" v={p.email} />
              <Info k="Telefone" v={p.telefone} />
              <Info k="Noivos" v={p.noivos} />
              <Info k="Data do casamento" v={p.data_casamento} />
              <Info k="Subtotal e portes" v={`${eur(p.subtotal)} + ${p.portes > 0 ? eur(p.portes) : 'portes grátis'}`} />
              <Info k="Recebido em" v={fmtDate(p.created_at)} />
              <Info k="Responsável" v={p.responsavel} />
              <Info k="Pagamento" v={p.metodo_pagamento && p.metodo_pagamento + (p.metodo_pagamento === 'MBWay' && p.mbway_conta ? ` · ${p.mbway_conta}` : '')} />
              <Info k="Morada" v={p.morada} larga />
              <Info k="Números das fotografias" v={fotos.join(', ')} larga />
              <Info k="Mensagem" v={p.mensagem} larga />
            </dl>

            {/* Envio das fotos (digital) ou preparação da impressão (papel) */}
            <div className="pv-bts">
              {p.formato === 'digital'
                ? p.fotos_enviadas_em ? <span className="pv-tag bom">Fotos enviadas a {fmtDate(p.fotos_enviadas_em)}</span>
                  : p.envio_erro ? <span className="pv-tag mau">Não enviado: {p.envio_erro}</span>
                    : naFila ? <span className="pv-tag ouro">Envio em espera</span> : null
                : p.impressao_preparada_em ? <span className="pv-tag bom">Pasta criada a {fmtDate(p.impressao_preparada_em)}</span>
                  : <span className="pv-tag ouro">Impressão por preparar</span>}
              {p.confirmacao_pedida_em && <span className="pv-tag bom">Confirmação pedida a {fmtDate(p.confirmacao_pedida_em)}</span>}
            </div>

            <div className="pv-bts">
              <button type="button" onClick={() => iniciarEdicao(p)} className="pv-bt">Editar</button>
              {p.comprovativo_url && <a href={p.comprovativo_url} target="_blank" rel="noopener noreferrer" className="pv-bt">Ver comprovativo</a>}
              <button type="button" onClick={() => enviarTicket(p)} disabled={enviandoTicket === p.id} title="Reenviar o ticket por email ao cliente" className="pv-bt">
                {enviandoTicket === p.id ? 'A enviar…' : 'Enviar ticket ao cliente'}
              </button>
              {p.formato === 'digital' && (
                <button type="button" onClick={() => reenviarFotos(p)} disabled={reenviandoId === p.id} title="O robô envia as fotos ao cliente na próxima passagem" className="pv-bt">
                  {reenviandoId === p.id ? 'A marcar…' : p.fotos_enviadas_em ? 'Enviar fotos de novo' : 'Enviar fotos'}
                </button>
              )}
              {p.formato === 'papel' && (
                <button type="button" onClick={() => fazerPasta(p)} disabled={fazendoPastaId === p.id} title="O robô cria a subpasta Impressão na próxima passagem (usar depois de corrigir fotos em falta)" className="pv-bt">
                  {fazendoPastaId === p.id ? 'A pedir…' : p.impressao_preparada_em ? 'Refazer pasta' : 'Fazer pasta'}
                </button>
              )}
              {wa && <a href={waCom(msgNumeracao(p, fotos))} target="_blank" rel="noopener noreferrer" title={`Avisar ${p.telefone} de que os números das fotos não batem certo`} className="pv-bt wa"><Whats />Corrigir números</a>}
              {wa && <a href={waCom(msgConfirmacao(p, fotos))} target="_blank" rel="noopener noreferrer" onClick={() => marcarConfirmacao(p)} title="Pedir ao cliente que confirme se recebeu as fotografias e a morada" className="pv-bt wa"><Whats />Confirmar fotos</a>}
            </div>

            {p.formato === 'papel' && wa && (
              <div className="pv-bts gc-ctt">
                <input value={registoCtt[p.id] ?? ''} onChange={e => setRegistoCtt(s => ({ ...s, [p.id]: e.target.value }))} placeholder="N.º de registo CTT" aria-label="Número de registo CTT" className="pv-campo" />
                <a href={waCom(msgLevantamentoCtt(p, registoCtt[p.id] ?? ''))} target="_blank" rel="noopener noreferrer" title="Avisar o cliente que as fotos estão para levantar nos CTT" className="pv-bt wa"><Whats />Levantar nos CTT</a>
                <a href={waCom(msgDevolvidaMorada(p, registoCtt[p.id] ?? ''))} target="_blank" rel="noopener noreferrer" title="Avisar o cliente que as fotos foram devolvidas por morada incompleta" className="pv-bt wa"><Whats />Devolvida, morada incompleta</a>
              </div>
            )}
            {ticketMsg?.id === p.id && <p className={`pv-nota ${ticketMsg.ok ? 'bom' : 'mau'}`} role="status">{ticketMsg.txt}</p>}
          </div>
        ))}
      </div>
    )
  }

  const comErro = pedidos.filter(temErro).length

  return (
    <>
      <div className="cv-tiles">
        {([
          ['Encomendas', pedidos.length],
          ['Por entregar', pedidos.filter(p => !entregue(p)).length],
          ['Envios com erro', comErro],
          ['Valor das encomendas', eur(pedidos.reduce((s, p) => s + Number(p.total || 0), 0))],
        ] as [string, string | number][]).map(([l, v], i) => (
          <div key={l} className="cv-panel cv-tile">
            <p className="cv-tl">{l}</p>
            <p className={`pv-v${i === 2 && comErro ? ' mau' : ''}`}>{loading ? '…' : v}</p>
          </div>
        ))}
      </div>

      <div className="cv-panel gc-barra">
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Procurar noivos, cliente, email, pedido ou n.º da foto" aria-label="Procurar" className="pv-campo" />
        <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Ordenar" className="pv-campo">
          <option value="casamento">Casamento, próximos primeiro</option>
          <option value="casamento_desc">Casamento, mais recentes primeiro</option>
          <option value="nome">Noivos, de A a Z</option>
          <option value="recente">Pedido mais recente</option>
        </select>
        <button type="button" onClick={load} className="cv-btn">Atualizar</button>
        <div className="gc-chips">
          <div>
            <span>Estado</span>
            {([['todas', 'Todas', 'Todos os casamentos'], ['novas', 'Novas', 'Com encomendas recebidas nos últimos 7 dias'], ['aguardar', 'Aguardar', 'Com encomendas por entregar'], ['entregue', 'Tudo entregue', 'Com todas as encomendas entregues']] as const).map(([id, l, dica]) => (
              <button key={id} type="button" title={dica} onClick={() => setEstadoFiltro(id)} aria-pressed={estadoFiltro === id} className={`cv-chip${estadoFiltro === id ? ' on' : ''}`}>{l}<b>{estadoCounts[id]}</b></button>
            ))}
          </div>
          <div>
            <span>Origem</span>
            {([['todas', 'Todas'], ['adquirir', 'Aquisições por link'], ['ticket', 'Tickets']] as const).map(([id, l]) => (
              <button key={id} type="button" onClick={() => setOrigemFiltro(id)} aria-pressed={origemFiltro === id} className={`cv-chip${origemFiltro === id ? ' on' : ''}`}>{l}<b>{origemCounts[id]}</b></button>
            ))}
          </div>
          <div>
            <span>Formato</span>
            {([['todas', 'Todos'], ['digital', 'Digital'], ['papel', 'Papel']] as const).map(([id, l]) => (
              <button key={id} type="button" onClick={() => setFormato(id)} aria-pressed={formato === id} className={`cv-chip${formato === id ? ' on' : ''}`}>{l}<b>{fmtCounts[id]}</b></button>
            ))}
          </div>
        </div>
      </div>

      {filtroEvento && (
        <div className="cv-panel gc-filtro">
          <span>{filtroEvento.pedidos.size === 1 ? 'A mostrar só 1 encomenda' : `A mostrar só ${filtroEvento.pedidos.size} encomendas`} de <b>{filtroEvento.casamento || 'este casamento'}</b></span>
          <button type="button" onClick={limparFiltroEvento} className="pv-bt">Ver todas</button>
        </div>
      )}

      <div className="gc-tit">
        <h2 className="cv-h2">Casamentos{!loading && <small>{grupos.length}</small>}</h2>
        {autoAtivo !== null && (
          <button type="button" role="switch" aria-checked={autoAtivo} onClick={toggleAuto} disabled={autoSaving} title="Liga ou desliga o envio automático das fotografias digitais" className="gc-auto">
            Envio automático {autoAtivo ? 'ligado' : 'desligado'}<i />
          </button>
        )}
      </div>

      {loading ? (
        <p className="cv-panel cv-vazio">A carregar…</p>
      ) : pageGrupos.length === 0 ? (
        <p className="cv-panel cv-vazio">{pedidos.length === 0 ? 'Ainda não há pedidos de fotografias.' : 'Sem casamentos nesta vista.'}</p>
      ) : (
        <div className="gc-lista">
          {pageGrupos.map(g => {
            // Vindo da ficha ("Ver encomendas"), os grupos aparecem já abertos
            const gOpen = gruposAbertos.has(g.key) !== !!filtroEvento
            const totalGrupo = g.itens.reduce((s, p) => s + Number(p.total || 0), 0)
            const nDigital = g.itens.filter(p => (p.formato || '').toLowerCase() === 'digital').length
            const nPapel = g.itens.filter(p => (p.formato || '').toLowerCase() === 'papel').length
            // Nome do fotógrafo a quem o grupo foi enviado (só se todas as encomendas
            // estiverem enviadas para o mesmo).
            const enviadoNomes = new Set(g.itens.map(p => p.enviado_para_nome || ''))
            const enviadoNome = (enviadoNomes.size === 1 && !enviadoNomes.has('')) ? g.itens[0].enviado_para_nome : null
            const tudoEnviado = g.itens.length > 0 && g.itens.every(entregue)
            const nNovas = g.itens.filter(nova).length
            const fmt = enviarFmt[g.key] ?? 'todas', sel = enviarSel[g.key] ?? []
            const nEnviar = g.itens.filter(p => (fmt === 'todas' || (p.formato || '').toLowerCase() === fmt) && !naoEnviar.has(p.id)).length
            return (
              <section key={g.key} className={`cv-panel gc-grupo${tudoEnviado ? ' feito' : ''}`}>
                <div className="gc-cab">
                  <button type="button" onClick={() => toggleGrupo(g.key)} aria-expanded={gOpen} className="gc-abrir">
                    <i />
                    <span>
                      <b>{g.noivos ? capNoivos(g.noivos) : 'Sem casamento definido'}</b>
                      <span className={`pv-tag${g.origem === 'ticket' ? '' : ' ouro'}`}>{g.origem === 'ticket' ? 'Tickets' : 'Aquisições'}</span>
                      <small>
                        {g.data && `${fmtDataCasamento(g.data)} · `}{g.itens.length} {g.itens.length === 1 ? 'encomenda' : 'encomendas'} · {eur(totalGrupo)}{nDigital ? ` · ${nDigital} digital` : ''}{nPapel ? ` · ${nPapel} papel` : ''}
                        {enviadoNome && ` · Enviado a ${enviadoNome}`}
                        {nNovas > 0 && <span className="gc-nova"> · {nNovas} {nNovas === 1 ? 'nova' : 'novas'}</span>}
                        {tudoEnviado && <span className="bom"> · Tudo entregue</span>}
                      </small>
                    </span>
                  </button>
                  {/* Enviar a um ou vários fotógrafos (com escolha do formato) */}
                  <div className="gc-enviar">
                    <button type="button" aria-expanded={enviarOpen === g.key} title="Enviar estas encomendas a um ou vários fotógrafos" className="pv-bt"
                      onClick={() => {
                        if (enviarOpen === g.key) { setEnviarOpen(null); return }
                        setEnviarSel(s => s[g.key] ? s : ({ ...s, [g.key]: (g.itens[0]?.enviado_para_ids ?? (g.itens[0]?.enviado_para_id ? [g.itens[0].enviado_para_id] : [])) }))
                        setEnviarOpen(g.key)
                      }}>
                      {sel.length > 0 ? `Enviar a ${sel.length}` : 'Enviar a…'}
                    </button>
                    {enviarOpen === g.key && (
                      <div>
                        <div className="pv-bts">
                          {(['todas', 'digital', 'papel'] as const).map(fm => (
                            <button key={fm} type="button" onClick={() => setEnviarFmt(s => ({ ...s, [g.key]: fm }))} aria-pressed={fmt === fm} className={`cv-chip${fmt === fm ? ' on' : ''}`}>
                              {fm === 'todas' ? 'Todas' : fm === 'digital' ? 'Digital' : 'Papel'}
                            </button>
                          ))}
                        </div>
                        <p>Fotógrafos que veem as encomendas</p>
                        <div className="gc-fots">
                          {fotografos.length === 0 && <p>Sem fotógrafos.</p>}
                          {fotografos.map(f => (
                            <label key={f.id}>
                              <input type="checkbox" checked={sel.includes(f.id)}
                                onChange={() => setEnviarSel(s => { const c = s[g.key] ?? []; return { ...s, [g.key]: c.includes(f.id) ? c.filter(x => x !== f.id) : [...c, f.id] } })} />
                              {f.nome}
                            </label>
                          ))}
                        </div>
                        <p>{nEnviar === 1 ? 'Vai 1 encomenda' : `Vão ${nEnviar} encomendas`}{naoEnviar.size > 0 ? ', com algumas excluídas' : ''}.</p>
                        <button type="button" onClick={() => enviarGrupo(g)} disabled={saving === 'env:' + g.key || sel.length === 0} className="pv-bt ouro">
                          {saving === 'env:' + g.key ? 'A enviar…' : 'Confirmar envio'}
                        </button>
                      </div>
                    )}
                  </div>
                  <button type="button" onClick={() => apagarGrupo(g)} disabled={saving === 'grp:' + g.key} title="Apagar todas as encomendas deste casamento" className="pv-bt mal">
                    <Lixo />{saving === 'grp:' + g.key ? 'A apagar…' : 'Apagar todas'}
                  </button>
                </div>
                {gOpen && <div className="gc-pedidos">{g.itens.map(p => PedidoRow(p))}</div>}
              </section>
            )
          })}
        </div>
      )}

      {!loading && grupos.length > 0 && (
        <div className="gc-pag">
          <span>{(page - 1) * PER_PAGE + 1} a {Math.min(page * PER_PAGE, grupos.length)} de {grupos.length} {grupos.length === 1 ? 'casamento' : 'casamentos'}</span>
          {totalPages > 1 && (
            <div className="pv-bts">
              <button type="button" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} aria-label="Página anterior" className="cv-chip">‹</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                <button key={n} type="button" onClick={() => setPage(n)} aria-current={n === page ? 'page' : undefined} className={`cv-chip${n === page ? ' on' : ''}`}>{n}</button>
              ))}
              <button type="button" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} aria-label="Página seguinte" className="cv-chip">›</button>
            </div>
          )}
        </div>
      )}
    </>
  )
}

// Entregue: digitais com as fotos enviadas ao cliente, ou estado "Entregue"
const entregue = (p: Pedido) => !!p.fotos_enviadas_em || p.estado === 'Entregue'
// Nova: recebida nos últimos 7 dias
const nova = (p: Pedido) => Date.now() - new Date(p.created_at).getTime() < 7 * 86_400_000
type EstadoFiltro = 'todas' | 'novas' | 'aguardar' | 'entregue'
const noEstado = (g: Grupo, f: EstadoFiltro) =>
  f === 'todas' || (f === 'novas' ? g.itens.some(nova) : f === 'entregue' ? g.itens.every(entregue) : !g.itens.every(entregue))
const temErro = (p: Pedido) => !!p.envio_erro && p.formato === 'digital' && !entregue(p)

function Lixo() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 6h16M9 6V4h6v2M18 6l-1 14H7L6 6" /></svg>
}

function Info({ k, v, larga }: { k: string; v?: string | null; larga?: boolean }) {
  if (!v) return null
  return <div className={larga ? 'larga' : ''}><dt>{k}</dt><dd>{v}</dd></div>
}
