'use client'

import { useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import WhatsAppPhone from '@/app/components/WhatsAppPhone'
import { whatsappLink, mensagemReuniaoAceite, mensagemReuniaoIndisponivel, mensagemReuniaoProposta, MODELOS_INDISPONIVEL, MEET_LINK } from '@/lib/crm'

type Notif = {
  id: string
  tipo: string
  tipo_label: string
  tipo_icon: string
  casamento_id: string
  freelancer_id: string
  freelancer_nome: string
  local: string
  data_casamento: string | null
  url: string
  sent_at: string
  referencia?: string | null
  comprovativo_url?: string | null
  urls?: {
    selecao?: string | null
    provas?: string | null
    editadas?: string | null
    album?: string | null
  }
  status?: {
    selecao?: string | null
    provas?: string | null
    editadas?: string | null
    album?: string | null
  }
  mensagem?: string | null
  // Pedido de "outro horário" da reunião de preparação
  pedido?: {
    eventoId: string
    nome: string
    data_evento: string | null
    batizado: boolean
    tel_noiva: string | null
    tel_noivo: string | null
    opcoes: { data: string; hora: string }[]
    mensagem: string | null
    reserva: { data: string; hora: string } | null
  }
}

type Opcao = { data: string; hora: string }
const diaHora = (o: Opcao) =>
  `${new Date(o.data + 'T12:00:00Z').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })} às ${o.hora}`

// O menu monta dois sinos e o foco dispara a cada troca de janela: todos partilham
// o mesmo pedido e o resultado serve durante 2 min.
const NOTIFS_TTL_MS = 2 * 60_000
let notifsCache: { at: number; lista: Notif[] } | null = null
let notifsEmCurso: Promise<Notif[] | null> | null = null

function carregarNotifs(fresh: boolean): Promise<Notif[] | null> {
  if (!fresh && notifsCache && Date.now() - notifsCache.at < NOTIFS_TTL_MS) return Promise.resolve(notifsCache.lista)
  if (!fresh && notifsEmCurso) return notifsEmCurso
  const pedido = fetch(`/api/admin-notifications${fresh ? '?fresh=1' : ''}`, { cache: 'no-store' })
    .then(async res => {
      if (!res.ok) return null
      const lista: Notif[] = (await res.json()).notifications ?? []
      notifsCache = { at: Date.now(), lista }
      return lista
    })
    .catch(() => null)
    .finally(() => { if (notifsEmCurso === pedido) notifsEmCurso = null })
  notifsEmCurso = pedido
  return pedido
}

const LS_KEY = 'admin_notif_last_seen'
const LS_DISMISSED = 'admin_notif_dismissed'

function loadDismissed(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = localStorage.getItem(LS_DISMISSED)
    if (!raw) return new Set()
    const arr = JSON.parse(raw)
    return new Set(Array.isArray(arr) ? arr : [])
  } catch { return new Set() }
}
function saveDismissed(s: Set<string>) {
  if (typeof window === 'undefined') return
  try { localStorage.setItem(LS_DISMISSED, JSON.stringify(Array.from(s))) } catch {}
}

function fmtRel(iso: string): string {
  try {
    const t = new Date(iso).getTime()
    const now = Date.now()
    const diff = Math.max(0, now - t) / 1000
    if (diff < 60) return 'agora'
    if (diff < 3600) return `há ${Math.round(diff/60)} min`
    if (diff < 86400) return `há ${Math.round(diff/3600)} h`
    const dias = Math.round(diff/86400)
    if (dias < 7) return `há ${dias} ${dias===1?'dia':'dias'}`
    return new Date(iso).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' })
  } catch { return '' }
}

/* Categorias do dropdown do painel: cada tipo de notificação cai numa */
type Categoria = 'todas' | 'pagamentos' | 'reunioes' | 'selecao' | 'relatorio' | 'outros'
const CATEGORIAS: { key: Categoria; label: string }[] = [
  { key: 'todas', label: 'Todas' },
  { key: 'pagamentos', label: 'Pagamentos' },
  { key: 'reunioes', label: 'Reuniões' },
  { key: 'selecao', label: 'Seleção de Fotos' },
  { key: 'relatorio', label: 'Relatório Diário' },
  { key: 'outros', label: 'Outros' },
]
function categoriaDe(tipo: string): Categoria {
  if (tipo === 'pagamento' || tipo === 'pagamento_registado') return 'pagamentos'
  if (tipo === 'reuniao_marcada' || tipo === 'pedido_reuniao' || tipo === 'booking_reservado' || tipo === 'reuniao_publica') return 'reunioes'
  if (tipo === 'nova_selecao') return 'selecao'
  if (tipo === 'relatorio_diario_enviado') return 'relatorio'
  return 'outros'
}

export function AdminNotificationsBell({ compact = false, topo = false }: { compact?: boolean; topo?: boolean } = {}) {
  const [notifs, setNotifs] = useState<Notif[]>([])
  const [lastSeen, setLastSeen] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [popPos, setPopPos] = useState<{ top: number; left: number } | null>(null)
  const [mounted, setMounted] = useState(false)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [showHistory, setShowHistory] = useState(false)
  const [previewNotif, setPreviewNotif] = useState<Notif | null>(null)
  // Pesquisa + filtro de referência (só usado em modo histórico)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterRef, setFilterRef] = useState<string>('')
  // Reencaminhar — apenas para notifs de álbum
  const [forwardingNotif, setForwardingNotif] = useState<Notif | null>(null)
  const [freelancers, setFreelancers] = useState<Array<{ id: string; nome: string; status?: string | null }>>([])
  const [forwardingTo, setForwardingTo] = useState<string>('')
  const [forwardState, setForwardState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle')
  // Pedidos de reunião: filtro do ícone de calendário + janela Aceitar/Indisponível
  const [soPedidos, setSoPedidos] = useState(false)
  const [categoria, setCategoria] = useState<Categoria>('todas')
  const [pedidoAberto, setPedidoAberto] = useState<Notif | null>(null)
  const [pedidoFase, setPedidoFase] = useState<{ tipo: 'aceite'; opcao: Opcao; proposta?: boolean } | { tipo: 'indisponivel'; modelo: number } | null>(null)
  const [aEscolherModelo, setAEscolherModelo] = useState(false)
  const [modelo, setModelo] = useState(0)
  const [propData, setPropData] = useState('')
  const [propHora, setPropHora] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [pedidoAGuardar, setPedidoAGuardar] = useState(false)
  const [pedidoErro, setPedidoErro] = useState('')
  const [respondidos, setRespondidos] = useState<Set<string>>(new Set())
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const popRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => { setMounted(true) }, [])

  // Load last seen + dismissed do localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return
    setLastSeen(localStorage.getItem(LS_KEY))
    setDismissed(loadDismissed())
  }, [])

  // Abre a ficha específica do evento (/eventos-2026/<id>) a partir da referência.
  async function abrirFicha(ref: string) {
    const win = window.open('', '_blank')
    try {
      const d = await fetch(`/api/evento-by-ref?ref=${encodeURIComponent(ref)}`).then(r => r.json())
      const id = d?.evento?.id
      const url = id ? `/eventos-2026/${id}` : `/eventos-2026?ref=${encodeURIComponent(ref)}`
      if (win) win.location.href = url
      else window.location.href = url
    } catch {
      const url = `/eventos-2026?ref=${encodeURIComponent(ref)}`
      if (win) win.location.href = url
      else window.location.href = url
    }
  }

  function dismissOne(id: string) {
    setDismissed(prev => {
      const next = new Set(prev); next.add(id); saveDismissed(next); return next
    })
  }
  function restoreOne(id: string) {
    setDismissed(prev => {
      const next = new Set(prev); next.delete(id); saveDismissed(next); return next
    })
  }
  function restoreAll() {
    setDismissed(prev => { const next = new Set<string>(); saveDismissed(next); return next })
  }

  // Fetch notifs ao montar + ao voltar à aba (sem interval)
  const cancelledRef = useRef(false)
  async function fetchNotifs(fresh = false) {
    // Não faz poll quando o separador está em segundo plano — poupa egress.
    if (typeof document !== 'undefined' && document.hidden) return
    const lista = await carregarNotifs(fresh)
    if (lista && !cancelledRef.current) setNotifs(lista)
  }

  async function responderPedido(n: Notif, acao: { confirmarPedido: number; opcao: Opcao } | { marcarOpcao: Opcao } | { descartarPedido: true; modelo: number }) {
    if (!n.pedido) return
    setPedidoAGuardar(true); setPedidoErro('')
    const body = 'opcao' in acao ? { confirmarPedido: acao.confirmarPedido } : 'marcarOpcao' in acao ? acao : { descartarPedido: true }
    const d = await fetch('/api/preparacao/evento', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventoId: n.pedido.eventoId, ...body }),
    }).then(r => r.json()).catch(() => ({ error: 'Sem ligação' }))
    setPedidoAGuardar(false)
    if (!d.ok) { setPedidoErro(d.error ?? 'Não foi possível guardar'); return }
    setRespondidos(prev => new Set(prev).add(n.id))
    setPedidoFase('opcao' in acao ? { tipo: 'aceite', opcao: acao.opcao }
      : 'marcarOpcao' in acao ? { tipo: 'aceite', opcao: acao.marcarOpcao, proposta: true }
      : { tipo: 'indisponivel', modelo: acao.modelo })
    fetchNotifs(true)
  }

  useEffect(() => {
    cancelledRef.current = false
    fetchNotifs()
    // Sem setInterval: atualiza ao montar e sempre que voltas à aba
    // (visibilidade/foco). Não faz pedidos enquanto não estás a olhar — poupa egress.
    const onVis = () => { if (!document.hidden) fetchNotifs() }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', onVis)
    return () => { cancelledRef.current = true; document.removeEventListener('visibilitychange', onVis); window.removeEventListener('focus', onVis) }
  }, [])

  // Lista de freelancers (para o seletor de reencaminhar) — só carrega quando o modal abre
  useEffect(() => {
    if (!forwardingNotif || freelancers.length > 0) return
    fetch('/api/freelancers').then(r => r.json()).then(d => {
      setFreelancers((d.freelancers ?? []).map((f: any) => ({ id: f.id, nome: f.nome, status: f.status })))
    }).catch(() => {})
  }, [forwardingNotif, freelancers.length])

  async function submitForward() {
    if (!forwardingNotif || !forwardingTo) return
    setForwardState('saving')
    try {
      const referencia = forwardingNotif.referencia ?? ''
      const titulo = `↗ Reencaminhado · ${forwardingNotif.tipo_label}`
      const meta = JSON.stringify({
        referencia,
        forwardedFrom: 'Admin',
        originalLabel: forwardingNotif.tipo_label,
      })
      const corpo = forwardingNotif.mensagem
        ? forwardingNotif.mensagem
        : `Reencaminhado pelo admin: ${forwardingNotif.tipo_label}${referencia ? ` (${referencia})` : ''}.`
      const mensagem = `__META__${meta}__/META__\n${corpo}`
      const res = await fetch('/api/freelancer-notificacoes', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          freelancer_id: forwardingTo,
          titulo,
          mensagem,
          tipo: 'album_aprovado_reencaminhado',
          lida: false,
        }),
      })
      if (!res.ok) throw new Error('failed')
      setForwardState('done')
      setTimeout(() => {
        setForwardingNotif(null); setForwardingTo(''); setForwardState('idle')
      }, 1400)
    } catch {
      setForwardState('error')
    }
  }

  // Calcula posição do popover relativa ao botão
  useEffect(() => {
    if (!open || !buttonRef.current) return
    const rect = buttonRef.current.getBoundingClientRect()
    // Posicionar à direita do sidebar, à mesma altura do botão
    // Na barra de topo abre por baixo, alinhado à direita do sino
    setPopPos(topo
      ? { top: rect.bottom + 12, left: Math.max(12, rect.right - 380) }
      : { top: rect.top, left: rect.right + 12 }) // 12px gap após o botão
  }, [open])

  // Click fora fecha popover
  useEffect(() => {
    if (!open) return
    function onClick(e: MouseEvent) {
      const target = e.target as Node
      if (buttonRef.current?.contains(target)) return
      if (popRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  // Esc fecha
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  // Lista visível na vista principal (exclui dispensadas)
  const visibleNotifs = notifs.filter(n => !dismissed.has(n.id) && !respondidos.has(n.id))
  const pedidos = notifs.filter(n => n.tipo === 'pedido_reuniao' && !respondidos.has(n.id))
  // Contador de não lidas usa só as visíveis para não 'piscar' por notifs antigas dispensadas
  const unreadCount = lastSeen
    ? visibleNotifs.filter(n => (n.sent_at || '') > lastSeen).length
    : visibleNotifs.length

  // Lista a renderizar conforme o modo
  // No histórico aplicamos pesquisa de texto + filtro de referência
  const listaModo = showHistory ? notifs : visibleNotifs
  const baseList = soPedidos ? pedidos : listaModo.filter(n => categoria === 'todas' || categoriaDe(n.tipo) === categoria)
  const q = searchQuery.trim().toLowerCase()
  const listToRender = baseList.filter(n => {
    if (filterRef && (n.referencia ?? '') !== filterRef) return false
    if (!q) return true
    const haystack = [
      n.tipo_label, n.tipo, n.freelancer_nome, n.local, n.referencia, n.mensagem,
    ].filter(Boolean).join(' ').toLowerCase()
    return haystack.includes(q)
  })
  // Lista única de referências disponíveis para o dropdown
  const refOptions = Array.from(new Set(baseList.map(n => n.referencia).filter(Boolean))) as string[]
  refOptions.sort()

  function markAllAsRead() {
    const now = new Date().toISOString()
    if (typeof window !== 'undefined') localStorage.setItem(LS_KEY, now)
    setLastSeen(now)
  }

  return (
    <>
      {/* Animação gold pulse */}
      <style jsx global>{`
        @keyframes adminBellPulse {
          0%, 100% { box-shadow: 0 0 0 rgba(201,164,92,0), 0 0 14px -2px rgba(201,164,92,0.4); }
          50%      { box-shadow: 0 0 0 rgba(201,164,92,0), 0 0 24px 0 rgba(201,164,92,0.75); }
        }
        .admin-bell-pulse { animation: adminBellPulse 2.2s ease-in-out infinite; }
      `}</style>

      <button
        ref={buttonRef}
        onClick={() => setOpen(o => !o)}
        title={compact ? 'Notificações' : undefined}
        className={`relative flex items-center ${topo ? 'w-10 h-10 justify-center rounded-full' : `w-full py-2.5 rounded-xl ${compact ? 'justify-center px-0' : 'gap-3 px-3'}`} transition-all duration-150 ${
          unreadCount > 0 ? 'admin-bell-pulse' : ''
        }`}
        style={{
          background: unreadCount > 0 ? 'rgba(201,164,92,0.10)' : 'rgba(255,255,255,0.025)',
          border: `1px solid ${unreadCount > 0 ? 'rgba(201,164,92,0.35)' : 'rgba(255,255,255,0.08)'}`,
        }}
      >
        <span className="shrink-0" style={{ color: unreadCount > 0 ? 'rgba(232,199,109,0.95)' : 'rgba(255,255,255,0.5)' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.73 21a2 2 0 01-3.46 0"/>
          </svg>
        </span>
        {!compact && (
          <span className="text-[12px] tracking-wide font-medium flex-1 text-left"
            style={{ color: unreadCount > 0 ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.75)' }}>
            Notificações
          </span>
        )}
        {unreadCount > 0 && (
          <span className={`min-w-[18px] h-[18px] px-1 rounded-full bg-gold text-black text-[10px] font-bold flex items-center justify-center ${compact ? 'absolute -top-1 -right-1' : ''}`}
            style={{ boxShadow: '0 0 8px rgba(201,164,92,0.7)' }}>
            {unreadCount}
          </span>
        )}
      </button>

      {/* Popover via Portal — fora do sidebar para não ser cortado */}
      {open && mounted && popPos && createPortal(
        <div
          ref={popRef}
          className="fixed z-[100] rounded-xl overflow-hidden"
          style={{
            top: popPos.top,
            left: popPos.left,
            width: '380px',
            maxHeight: 'calc(100vh - 40px)',
            background: 'linear-gradient(180deg, rgba(15,12,8,0.98), rgba(11,9,5,0.98))',
            border: '1px solid rgba(201,164,92,0.25)',
            boxShadow: '0 30px 70px -10px rgba(0,0,0,0.85), 0 0 24px -8px rgba(201,164,92,0.3)',
            backdropFilter: 'blur(12px)',
          }}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <p className="text-[11px] tracking-[0.35em] uppercase text-gold/85 font-semibold">
                {soPedidos ? 'Pedidos de reunião' : showHistory ? 'Histórico' : 'Notificações'}
              </p>
              {!showHistory && unreadCount > 0 && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-gold/20 text-gold border border-gold/30 tracking-wider uppercase font-bold">
                  {unreadCount} novas
                </span>
              )}
              {showHistory && dismissed.size > 0 && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/[0.06] text-white/55 border border-white/15 tracking-wider uppercase font-bold">
                  {dismissed.size} arquivada{dismissed.size === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { setSoPedidos(v => !v); setShowHistory(false); setSearchQuery(''); setFilterRef('') }}
                title="Pedidos de reunião dos noivos"
                className={`relative w-7 h-7 flex items-center justify-center rounded-lg border transition-colors ${
                  soPedidos ? 'bg-gold/20 border-gold/50 text-gold' : pedidos.length ? 'border-gold/35 text-gold/85 hover:bg-gold/10' : 'border-white/10 text-white/35 hover:text-gold hover:border-gold/30'
                }`}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="2" /><path strokeLinecap="round" d="M16 3v4M8 3v4M3 10h18" /></svg>
                {pedidos.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-0.5 rounded-full bg-gold text-black text-[9px] font-bold flex items-center justify-center">{pedidos.length}</span>
                )}
              </button>
              {!soPedidos && !showHistory && unreadCount > 0 && (
                <button onClick={markAllAsRead}
                  className="text-[9px] tracking-wider uppercase text-white/40 hover:text-gold transition-colors">
                  Marcar lidas
                </button>
              )}
              <button onClick={() => { if (soPedidos) setSoPedidos(false); else setShowHistory(s => !s); setSearchQuery(''); setFilterRef('') }}
                className="text-[9px] tracking-wider uppercase text-white/40 hover:text-gold transition-colors">
                {showHistory || soPedidos ? '← Voltar' : 'Ver todas'}
              </button>
              <button onClick={() => setOpen(false)}
                className="w-6 h-6 flex items-center justify-center rounded text-white/30 hover:text-white/70 hover:bg-white/[0.04] transition-colors"
                title="Fechar">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
          </div>

          {/* Categorias (dropdown) */}
          {!soPedidos && (
            <div className="px-4 py-2 border-b border-white/[0.05] flex items-center gap-2">
              <label className="text-[9px] tracking-[0.3em] uppercase text-gold/55 shrink-0">Categoria</label>
              <select value={categoria} onChange={e => setCategoria(e.target.value as Categoria)}
                className="flex-1 bg-white/[0.04] border border-white/10 rounded-lg px-2 py-1.5 text-[11px] text-white outline-none focus:border-gold/45 [color-scheme:dark] transition-colors">
                {CATEGORIAS.map(c => {
                  const n = c.key === 'todas' ? listaModo.length : listaModo.filter(x => categoriaDe(x.tipo) === c.key).length
                  return <option key={c.key} value={c.key} className="bg-neutral-900">{c.label} ({n})</option>
                })}
              </select>
            </div>
          )}

          {/* Sub-header em modo histórico */}
          {showHistory && dismissed.size > 0 && (
            <div className="px-4 py-2 border-b border-white/[0.04] flex items-center justify-between bg-white/[0.01]">
              <p className="text-[10px] text-white/35 italic">Notificações arquivadas aparecem aqui. Carrega em ↺ para restaurar.</p>
              <button onClick={restoreAll}
                className="text-[9px] tracking-wider uppercase text-white/45 hover:text-gold transition-colors">
                Restaurar todas
              </button>
            </div>
          )}

          {/* ── Pesquisa + Filtro por referência (só em modo histórico) ── */}
          {showHistory && (
            <div className="px-4 py-3 border-b border-white/[0.05] bg-black/30 space-y-2">
              {/* Caixa pesquisa */}
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30 text-[12px] pointer-events-none">🔍</span>
                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar notificações…"
                  className="w-full bg-white/[0.04] border border-white/10 rounded-lg pl-7 pr-7 py-1.5 text-[11px] text-white placeholder:text-white/30 outline-none focus:border-gold/45 transition-colors" />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 transition-colors text-[14px]"
                    title="Limpar pesquisa">×</button>
                )}
              </div>
              {/* Filtro referência */}
              <div className="flex items-center gap-2">
                <label className="text-[9px] tracking-[0.3em] uppercase text-gold/55 shrink-0">Referência</label>
                <select value={filterRef} onChange={e => setFilterRef(e.target.value)}
                  className="flex-1 bg-white/[0.04] border border-white/10 rounded-lg px-2 py-1.5 text-[11px] text-white outline-none focus:border-gold/45 [color-scheme:dark] transition-colors">
                  <option value="" className="bg-neutral-900">Todas ({refOptions.length})</option>
                  {refOptions.map(ref => (
                    <option key={ref} value={ref} className="bg-neutral-900">{ref}</option>
                  ))}
                </select>
                {(filterRef || searchQuery) && (
                  <button onClick={() => { setFilterRef(''); setSearchQuery('') }}
                    className="text-[9px] tracking-wider uppercase text-white/40 hover:text-gold transition-colors px-2 py-1 rounded border border-white/10 hover:border-gold/30 whitespace-nowrap">
                    Limpar
                  </button>
                )}
              </div>
              {/* Contagem dos resultados */}
              {(filterRef || searchQuery) && (
                <p className="text-[9px] text-white/40 italic">
                  {listToRender.length} resultado{listToRender.length === 1 ? '' : 's'}{filterRef ? ` para ${filterRef}` : ''}
                </p>
              )}
            </div>
          )}

          {/* List */}
          <div className="overflow-y-auto" style={{ maxHeight: 'calc(100vh - 100px)' }}>
            {listToRender.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-3xl opacity-20 mb-2">✉</p>
                <p className="text-[11px] text-white/35 italic">
                  {soPedidos ? 'Sem pedidos de reunião' : categoria !== 'todas' ? `Sem notificações em ${CATEGORIAS.find(c => c.key === categoria)?.label}` : showHistory ? 'Sem histórico' : 'Sem notificações'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.04]">
                {listToRender.map(n => {
                  const isUnread = !lastSeen || (n.sent_at || '') > lastSeen
                  const isDismissed = dismissed.has(n.id)
                  return (
                    <div key={n.id}
                      className={`relative group transition-colors ${isDismissed ? 'opacity-50' : 'hover:bg-white/[0.02]'}`}>
                      <div className="block px-4 py-3 pr-10">
                        <div className="flex items-start gap-3">
                          <span className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-[14px] mt-0.5 ${
                            isUnread && !isDismissed ? 'bg-gold/15 text-gold border border-gold/30' : 'bg-white/[0.04] text-white/40 border border-white/[0.06]'
                          }`}>
                            {n.tipo_icon}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-0.5">
                              <p className={`text-[12px] font-semibold truncate ${isUnread && !isDismissed ? 'text-white' : 'text-white/65'}`}>
                                {n.tipo_label}
                              </p>
                              {isUnread && !isDismissed && (
                                <span className="w-1.5 h-1.5 rounded-full bg-gold shrink-0 mt-1.5"
                                  style={{ boxShadow: '0 0 6px rgba(201,164,92,0.8)' }} />
                              )}
                            </div>
                            <p className="text-[11px] text-white/60 truncate">{n.freelancer_nome} · {n.local}</p>
                            {/* Chip referência + botão Ver Mais */}
                            <div className="flex items-center justify-between gap-2 mt-1.5">
                              {n.referencia ? (
                                <button
                                  onClick={(e) => { e.stopPropagation(); abrirFicha(n.referencia!) }}
                                  title="Abrir ficha do cliente"
                                  className="text-[9px] tracking-[0.15em] uppercase px-1.5 py-0.5 rounded font-bold bg-gold/10 text-gold/85 border border-gold/30 hover:bg-gold/25 hover:text-gold transition-all cursor-pointer">
                                  {n.referencia} ↗
                                </button>
                              ) : (
                                <span className="text-[10px] text-white/30">{fmtRel(n.sent_at)}</span>
                              )}
                              <button onClick={() => n.pedido ? (setPedidoAberto(n), setPedidoFase(null), setPedidoErro(''), setAEscolherModelo(false), setModelo(0), setPropData(''), setPropHora(''), setCopiado(false)) : setPreviewNotif(n)}
                                className="text-[9px] tracking-[0.18em] uppercase font-bold text-white/45 hover:text-gold border border-white/10 hover:border-gold/40 px-2 py-0.5 rounded transition-all">
                                {n.pedido ? 'Responder' : 'Ver Mais'}
                              </button>
                            </div>
                            {n.referencia && <p className="text-[9px] text-white/30 mt-1">{fmtRel(n.sent_at)}</p>}
                          </div>
                        </div>
                      </div>
                      {/* Botão arquivar/restaurar — separado para não navegar */}
                      {isDismissed ? (
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); restoreOne(n.id) }}
                          title="Restaurar"
                          className="absolute top-2.5 right-2.5 w-6 h-6 flex items-center justify-center rounded-md text-white/30 hover:text-emerald-300 hover:bg-emerald-500/10 transition-colors opacity-60 group-hover:opacity-100">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12a9 9 0 1015-6.7L21 8M21 3v5h-5"/></svg>
                        </button>
                      ) : (
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); dismissOne(n.id) }}
                          title="Arquivar (fica no histórico)"
                          className="absolute top-2.5 right-2.5 w-6 h-6 flex items-center justify-center rounded-md text-white/20 hover:text-red-300 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100">
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" d="M6 18L18 6M6 6l12 12"/></svg>
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* ── Modal Pedido de Reunião · Aceitar / Indisponível ───── */}
      {pedidoAberto?.pedido && mounted && createPortal((() => {
        const n = pedidoAberto
        const p = n.pedido!
        const tels = ([['Noiva', p.tel_noiva], ['Noivo', p.tel_noivo]] as const).filter(([, t]) => !!t)
        const pedidoQuando = p.opcoes.map(diaHora).join(' ou ')
        const msg = pedidoFase?.tipo === 'aceite'
          ? (pedidoFase.proposta ? mensagemReuniaoProposta(p.nome, diaHora(pedidoFase.opcao)) : mensagemReuniaoAceite(p.nome, diaHora(pedidoFase.opcao)))
          : pedidoFase?.tipo === 'indisponivel'
            ? mensagemReuniaoIndisponivel(p.nome, p.eventoId, pedidoQuando, pedidoFase.modelo)
            : ''
        const fechar = () => { if (!pedidoAGuardar) { setPedidoAberto(null); setPedidoFase(null); setPedidoErro('') } }
        return (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" onClick={fechar}>
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
            <div className="relative w-full max-w-md max-h-[94vh] overflow-y-auto rounded-2xl border border-gold/30 bg-[#0f0c08] shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="h-0.5 bg-gold/60" />
              <div className="px-6 pt-5 pb-4 border-b border-white/[0.06] flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] tracking-[0.35em] uppercase text-gold/80">Pedido de reunião</p>
                  <p className="text-xl text-white mt-1 truncate">{p.nome || n.freelancer_nome}</p>
                  <p className="text-[11px] text-white/40 mt-0.5">
                    {n.referencia ? `${n.referencia} · ` : ''}{p.batizado ? 'Batizado' : 'Casamento'}{p.data_evento ? ` a ${new Date(p.data_evento.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', timeZone: 'UTC' })}` : ''}
                  </p>
                </div>
                <button onClick={fechar} className="w-7 h-7 flex items-center justify-center rounded-full border border-white/10 text-white/40 hover:text-white">✕</button>
              </div>

              <div className="px-6 py-5 flex flex-col gap-3">
                {!pedidoFase ? (
                  <>
                    {p.reserva && <p className="text-[11px] text-white/40">Marcada atualmente: {diaHora(p.reserva)}</p>}
                    {p.opcoes.map((o, i) => (
                      <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-[9px] tracking-[0.3em] uppercase text-white/35">Opção {i + 1}</p>
                          <p className="text-sm text-white/90 first-letter:uppercase">{diaHora(o)}</p>
                        </div>
                        <button disabled={pedidoAGuardar} onClick={() => responderPedido(n, { confirmarPedido: i, opcao: o })}
                          className="shrink-0 text-[10px] font-bold tracking-[0.2em] uppercase px-3 py-2 rounded-lg bg-gold text-black hover:brightness-110 disabled:opacity-40">
                          Aceitar
                        </button>
                      </div>
                    ))}
                    {p.mensagem && (
                      <p className="rounded-xl border-l-2 border-gold/60 bg-white/[0.03] px-4 py-3 text-sm italic text-white/75 whitespace-pre-wrap">“{p.mensagem}”</p>
                    )}
                    {/* Nós escolhemos o dia e a hora (vai na mensagem) */}
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                      <p className="text-[9px] tracking-[0.3em] uppercase text-white/35 mb-2">Escolher nós o dia e a hora</p>
                      <div className="flex items-center gap-2">
                        <input type="date" value={propData} onChange={ev => setPropData(ev.target.value)}
                          className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-sm text-white [color-scheme:dark] focus:outline-none focus:border-gold/50" />
                        <input type="time" value={propHora} onChange={ev => setPropHora(ev.target.value)} step={900}
                          className="w-[92px] bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-sm text-white [color-scheme:dark] focus:outline-none focus:border-gold/50" />
                        <button disabled={pedidoAGuardar || !propData || !propHora}
                          onClick={() => responderPedido(n, { marcarOpcao: { data: propData, hora: propHora } })}
                          className="shrink-0 text-[10px] font-bold tracking-[0.2em] uppercase px-3 py-2 rounded-lg border border-gold/50 text-gold hover:bg-gold hover:text-black disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gold">
                          Marcar
                        </button>
                      </div>
                    </div>
                    {pedidoErro && <p className="text-[11px] text-red-300">{pedidoErro}</p>}
                    {!aEscolherModelo ? (
                      <button disabled={pedidoAGuardar} onClick={() => setAEscolherModelo(true)}
                        className="mt-1 w-full rounded-xl border border-red-400/30 text-red-300 hover:bg-red-500/10 py-2.5 text-[10px] font-bold tracking-[0.25em] uppercase disabled:opacity-40">
                        Indisponível
                      </button>
                    ) : (
                      <div className="mt-1 rounded-xl border border-red-400/25 bg-red-500/[0.04] p-3 flex flex-col gap-2">
                        <p className="text-[9px] tracking-[0.3em] uppercase text-red-300/80">Indisponível · escolhe a resposta</p>
                        {MODELOS_INDISPONIVEL.map((t, i) => (
                          <button key={t} onClick={() => setModelo(i)}
                            className={`text-left rounded-lg border px-3 py-2 transition-colors ${modelo === i ? 'border-gold/60 bg-gold/10' : 'border-white/10 hover:border-white/25'}`}>
                            <span className={`block text-[11px] font-semibold ${modelo === i ? 'text-gold' : 'text-white/75'}`}>{i + 1}. {t}</span>
                          </button>
                        ))}
                        {/* Pré-visualização da resposta escolhida, no telemóvel */}
                        <div className="mt-1">
                          <WhatsAppPhone texto={mensagemReuniaoIndisponivel(p.nome, p.eventoId, pedidoQuando, modelo)} nome={p.nome || n.freelancer_nome} altura={260} />
                        </div>
                        <div className="flex gap-2 mt-1">
                          <button onClick={() => setAEscolherModelo(false)} className="text-[10px] tracking-[0.2em] uppercase px-3 py-2 text-white/40 hover:text-white/70">Cancelar</button>
                          <button disabled={pedidoAGuardar} onClick={() => responderPedido(n, { descartarPedido: true, modelo })}
                            className="flex-1 rounded-lg bg-red-500/80 hover:bg-red-500 text-white py-2 text-[10px] font-bold tracking-[0.2em] uppercase disabled:opacity-40">
                            {pedidoAGuardar ? 'A guardar…' : 'Recusar e preparar mensagem'}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <p className={`text-sm ${pedidoFase.tipo === 'aceite' ? 'text-emerald-300' : 'text-amber-300'}`}>
                      {pedidoFase.tipo === 'aceite'
                        ? <>✓ Reunião marcada para {diaHora(pedidoFase.opcao)}{pedidoFase.proposta ? ' (escolhida por nós)' : ''}.</>
                        : `Pedido recusado (${MODELOS_INDISPONIVEL[pedidoFase.modelo]}). Os noivos podem voltar a escolher no link.`}
                    </p>
                    <WhatsAppPhone texto={msg} nome={p.nome || n.freelancer_nome} altura={300} />
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] text-white/40">{tels.length ? 'Envia pelo botão ou copia' : 'Copia e envia à mão'}</span>
                      <button onClick={async () => { try { await navigator.clipboard.writeText(msg); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { /* sem clipboard */ } }}
                        className={`shrink-0 rounded-lg border px-2.5 py-1 text-[10px] tracking-widest uppercase transition-all ${copiado ? 'border-green-500/40 text-green-400 bg-green-500/10' : 'border-white/10 text-white/45 hover:text-gold hover:border-gold/40'}`}>
                        {copiado ? '✓ Copiado' : 'Copiar'}
                      </button>
                    </div>
                    {tels.length ? (
                      <div className="flex gap-2">
                        {tels.map(([quem, tel]) => (
                          <a key={quem} href={whatsappLink(tel, msg) ?? '#'} target="_blank" rel="noopener noreferrer"
                            className="flex-1 text-center rounded-xl bg-[#25D366] text-black py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase hover:brightness-110">
                            WhatsApp {quem}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-amber-300/80">Sem telefone no contrato deste evento.</p>
                    )}
                    {pedidoFase.tipo === 'aceite' && <p className="text-[10px] text-white/30">Videochamada: {MEET_LINK.replace('https://', '')}</p>}
                  </>
                )}
              </div>
            </div>
          </div>
        )
      })(), document.body)}

      {/* ── Modal Preview · Ver Mais ──────────────────────────── */}
      {previewNotif && mounted && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          onClick={() => setPreviewNotif(null)}>
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md" />
          <div className="relative z-10 w-full max-w-lg rounded-3xl overflow-hidden border border-gold/30"
            style={{ background: 'linear-gradient(180deg, #100c08, #0b0905)', boxShadow: '0 30px 70px -10px rgba(0,0,0,0.85), 0 0 30px -8px rgba(201,164,92,0.35)' }}
            onClick={e => e.stopPropagation()}>
            {/* Linha gold topo */}
            <div className="h-0.5 w-full bg-gold/65" />

            {/* Header */}
            <div className="px-6 pt-5 pb-4 border-b border-white/[0.05] flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl border border-gold/35 bg-gold/[0.08] flex items-center justify-center text-gold text-base shrink-0"
                  style={{ boxShadow: '0 0 18px -6px rgba(201,164,92,0.5)' }}>
                  {previewNotif.tipo_icon}
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] tracking-[0.4em] text-gold/65 uppercase mb-1">{previewNotif.tipo_label}</p>
                  <h3 className="text-lg text-white font-light tracking-tight truncate" style={{ fontFamily: 'Georgia, serif' }}>
                    {previewNotif.local}
                  </h3>
                </div>
              </div>
              <button onClick={() => setPreviewNotif(null)}
                className="w-8 h-8 flex items-center justify-center rounded-full border border-white/10 text-white/35 hover:text-white hover:border-white/30 transition-all shrink-0"
                title="Fechar (Esc)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Meta info: referência · membro · data · sent */}
              <div className="grid grid-cols-2 gap-3">
                {previewNotif.referencia && (
                  <div className="p-3 rounded-xl border border-gold/25 bg-gold/[0.05]">
                    <p className="text-[9px] tracking-[0.35em] text-gold/65 uppercase mb-1">Referência</p>
                    <p className="text-[14px] text-gold font-bold tracking-wide font-mono">{previewNotif.referencia}</p>
                  </div>
                )}
                <div className="p-3 rounded-xl border border-white/[0.07] bg-white/[0.025]">
                  <p className="text-[9px] tracking-[0.35em] text-white/45 uppercase mb-1">Membro</p>
                  <p className="text-[13px] text-white/90 font-medium truncate">{previewNotif.freelancer_nome}</p>
                </div>
                {previewNotif.data_casamento && (
                  <div className={`p-3 rounded-xl border ${
                    previewNotif.tipo === 'album_aprovado'
                      ? 'border-emerald-500/30 bg-emerald-500/[0.05]'
                      : 'border-white/[0.07] bg-white/[0.025]'
                  }`}>
                    <p className={`text-[9px] tracking-[0.35em] uppercase mb-1 ${
                      previewNotif.tipo === 'album_aprovado' ? 'text-emerald-300/75' : 'text-white/45'
                    }`}>
                      {previewNotif.tipo === 'album_aprovado' ? 'Entrega Prevista' : 'Data do Evento'}
                    </p>
                    <p className={`text-[13px] font-medium tabular-nums ${
                      previewNotif.tipo === 'album_aprovado' ? 'text-emerald-200' : 'text-white/90'
                    }`}>
                      {new Date(previewNotif.data_casamento).toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </p>
                    {previewNotif.tipo === 'album_aprovado' && (
                      <p className="text-[10px] text-emerald-300/55 italic mt-1">30 dias após aprovação</p>
                    )}
                  </div>
                )}
                <div className="p-3 rounded-xl border border-white/[0.07] bg-white/[0.025]">
                  <p className="text-[9px] tracking-[0.35em] text-white/45 uppercase mb-1">Enviado</p>
                  <p className="text-[13px] text-white/90 font-medium">{fmtRel(previewNotif.sent_at)}</p>
                </div>
              </div>

              {/* Mensagem (se existir) */}
              {previewNotif.mensagem && (
                <div className="p-3.5 rounded-xl border border-white/[0.06] bg-white/[0.02]">
                  <p className="text-[9px] tracking-[0.35em] text-white/40 uppercase mb-1.5">Mensagem</p>
                  <p className="text-[12px] text-white/75 leading-relaxed whitespace-pre-wrap">{previewNotif.mensagem}</p>
                </div>
              )}

              {/* Entregas (URLs) */}
              {previewNotif.urls && Object.values(previewNotif.urls).some(u => !!u) && (
                <div>
                  <p className="text-[9px] tracking-[0.4em] text-gold/60 uppercase font-bold mb-2">Entregas do Evento</p>
                  <div className="space-y-1.5">
                    {([
                      { key: 'selecao',  label: 'Seleção de Fotos', icon: '◫', color: 'gold' },
                      { key: 'provas',   label: 'Fotos Prova',      icon: '◧', color: 'blue' },
                      { key: 'editadas', label: 'Fotos Editadas',   icon: '✓', color: 'emerald' },
                      { key: 'album',    label: 'Maquete Álbum',    icon: '◐', color: 'purple' },
                    ] as const).map(item => {
                      const url = previewNotif.urls?.[item.key]
                      const status = previewNotif.status?.[item.key]
                      const cls = {
                        gold:    'border-gold/30 bg-gold/[0.05] text-gold',
                        blue:    'border-blue-500/30 bg-blue-500/[0.05] text-blue-300',
                        emerald: 'border-emerald-500/30 bg-emerald-500/[0.05] text-emerald-300',
                        purple:  'border-purple-500/30 bg-purple-500/[0.05] text-purple-300',
                      }[item.color]
                      return (
                        <div key={item.key} className={`rounded-lg border ${url ? cls : 'border-white/[0.05] bg-white/[0.015]'}`}>
                          {/* Cabeçalho da entrega */}
                          <div className="flex items-center justify-between gap-3 px-3 py-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`text-[12px] ${url ? '' : 'text-white/25'}`}>{item.icon}</span>
                              <p className={`text-[11px] tracking-wider uppercase font-bold truncate ${url ? '' : 'text-white/30'}`}>{item.label}</p>
                              {status && (
                                <span className="text-[8px] tracking-wider uppercase font-bold px-1.5 py-0.5 rounded bg-white/[0.06] text-white/55 border border-white/10 shrink-0">
                                  {status}
                                </span>
                              )}
                            </div>
                            {url ? (
                              <a href={url} target="_blank" rel="noopener noreferrer"
                                className="text-[9px] tracking-[0.2em] uppercase font-bold px-2.5 py-1 rounded-md border border-current opacity-80 hover:opacity-100 transition-opacity whitespace-nowrap">
                                Abrir ↗
                              </a>
                            ) : (
                              <span className="text-[9px] text-white/25 italic">—</span>
                            )}
                          </div>
                          {/* URL copiável (só se houver) */}
                          {url && (
                            <div className="flex items-center gap-2 px-3 pb-2 pt-0">
                              <input type="text" readOnly value={url}
                                onClick={e => (e.target as HTMLInputElement).select()}
                                className="flex-1 bg-black/50 border border-white/10 rounded-md px-2 py-1.5 text-[10px] font-mono text-white/75 outline-none focus:border-white/25 truncate" />
                              <button
                                onClick={async (e) => {
                                  try {
                                    await navigator.clipboard.writeText(url)
                                    const btn = e.currentTarget
                                    const orig = btn.textContent
                                    btn.textContent = '✓'
                                    btn.classList.add('!text-emerald-300', '!border-emerald-500/40', '!bg-emerald-500/10')
                                    setTimeout(() => {
                                      btn.textContent = orig ?? '⎘'
                                      btn.classList.remove('!text-emerald-300', '!border-emerald-500/40', '!bg-emerald-500/10')
                                    }, 1500)
                                  } catch {}
                                }}
                                title="Copiar URL"
                                className="w-7 h-7 flex items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-white/55 hover:text-gold hover:border-gold/40 hover:bg-gold/[0.06] transition-all text-[12px] shrink-0">
                                ⎘
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-white/[0.05] bg-black/30 flex items-center justify-between gap-3 flex-wrap">
              {previewNotif.tipo === 'pagamento_registado' ? (
                <div className="flex items-center gap-2 flex-wrap">
                  {previewNotif.comprovativo_url && (
                    <a href={previewNotif.comprovativo_url} target="_blank" rel="noopener noreferrer"
                      className="px-4 py-1.5 rounded-lg text-[10px] tracking-[0.25em] uppercase font-bold border border-gold/50 bg-gold/10 text-gold hover:bg-gold/20 transition-colors">
                      📎 Ver comprovativo
                    </a>
                  )}
                  <a href={previewNotif.url}
                    className="text-[10px] tracking-[0.25em] uppercase font-bold text-gold/85 hover:text-gold transition-colors">
                    Ver em Finanças →
                  </a>
                </div>
              ) : previewNotif.tipo === 'pagamento' ? (
                <a href={previewNotif.url}
                  className="px-4 py-1.5 rounded-lg text-[10px] tracking-[0.25em] uppercase font-bold border border-gold/50 bg-gold/10 text-gold hover:bg-gold/20 transition-colors">
                  Comunicação Noivos →
                </a>
              ) : (
                <a href={`/freelancers/${previewNotif.freelancer_id}`}
                  className="text-[10px] tracking-[0.25em] uppercase font-bold text-gold/85 hover:text-gold transition-colors">
                  Ir à ficha do membro →
                </a>
              )}
              <div className="flex items-center gap-2">
                {/* Botão Reencaminhar — só para notifs de álbum */}
                {(previewNotif.tipo === 'album_aprovado' || previewNotif.tipo === 'album' || previewNotif.tipo === 'status_album') && (
                  <button onClick={() => { setForwardingNotif(previewNotif); setPreviewNotif(null) }}
                    className="px-4 py-1.5 rounded-lg text-[10px] tracking-widest uppercase font-bold border border-blue-500/40 bg-blue-500/10 text-blue-200 hover:bg-blue-500/20 hover:border-blue-400/60 transition-all flex items-center gap-1.5">
                    ↗ Reencaminhar
                  </button>
                )}
                <button onClick={() => setPreviewNotif(null)}
                  className="px-4 py-1.5 rounded-lg text-[10px] tracking-widest uppercase font-bold text-white/55 hover:text-white border border-white/15 hover:border-white/30 transition-all">
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Modal Reencaminhar Álbum ─────────────────────────── */}
      {forwardingNotif && mounted && createPortal(
        <div className="fixed inset-0 z-[210] flex items-center justify-center p-4"
          onClick={() => { if (forwardState !== 'saving') setForwardingNotif(null) }}>
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md" />
          <div className="relative z-10 w-full max-w-md rounded-3xl overflow-hidden border border-blue-500/35"
            style={{ background: 'linear-gradient(180deg, #0a0a14, #050510)', boxShadow: '0 30px 70px -10px rgba(0,0,0,0.85), 0 0 32px -8px rgba(59,130,246,0.4)' }}
            onClick={e => e.stopPropagation()}>
            <div className="h-0.5 w-full bg-blue-500/60" />
            <div className="px-6 pt-5 pb-4 border-b border-white/[0.05]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl border border-blue-500/40 bg-blue-500/15 flex items-center justify-center text-blue-300 text-base shrink-0"
                    style={{ boxShadow: '0 0 18px -6px rgba(59,130,246,0.55)' }}>↗</span>
                  <div className="min-w-0">
                    <p className="text-[10px] tracking-[0.4em] text-blue-300/75 uppercase mb-1">Reencaminhar Notificação</p>
                    <h3 className="text-lg text-white font-light tracking-tight truncate" style={{ fontFamily: 'Georgia, serif' }}>
                      {forwardingNotif.tipo_label}
                    </h3>
                    {forwardingNotif.referencia && (
                      <span className="inline-block mt-1.5 text-[9px] tracking-[0.2em] uppercase px-1.5 py-0.5 rounded font-bold bg-gold/10 text-gold/85 border border-gold/30 font-mono">
                        {forwardingNotif.referencia}
                      </span>
                    )}
                  </div>
                </div>
                <button onClick={() => { if (forwardState !== 'saving') setForwardingNotif(null) }}
                  className="w-8 h-8 flex items-center justify-center rounded-full border border-white/10 text-white/35 hover:text-white hover:border-white/30 transition-all shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>
            </div>

            <div className="px-6 py-5 space-y-3">
              {forwardState === 'done' ? (
                <div className="py-8 text-center">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/45 flex items-center justify-center text-emerald-300 text-2xl mx-auto mb-3"
                    style={{ boxShadow: '0 0 24px -4px rgba(52,211,153,0.5)' }}>✓</div>
                  <p className="text-[14px] text-white font-medium">Reencaminhado com sucesso</p>
                  <p className="text-[12px] text-white/55 mt-1">O membro foi notificado.</p>
                </div>
              ) : (
                <>
                  <label className="block text-[10px] tracking-[0.3em] uppercase text-white/45">Selecionar Membro</label>
                  <select value={forwardingTo} onChange={e => setForwardingTo(e.target.value)}
                    className="w-full bg-black/40 border border-white/12 rounded-lg px-3 py-2.5 text-[13px] text-white outline-none focus:border-blue-400/55 [color-scheme:dark] transition-colors">
                    <option value="" className="bg-neutral-900">— Escolhe um membro —</option>
                    {freelancers.map(f => (
                      <option key={f.id} value={f.id} className="bg-neutral-900">
                        {f.nome}{f.status ? ` · ${f.status}` : ''}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-blue-200/55 italic">
                    O membro selecionado vai receber a notificação na sua lista de Notificações com o aviso reencaminhado.
                  </p>
                  {forwardState === 'error' && (
                    <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-md px-3 py-2">⚠ Erro ao reencaminhar. Tenta novamente.</p>
                  )}
                </>
              )}
            </div>

            {forwardState !== 'done' && (
              <div className="px-6 py-3 border-t border-white/[0.05] bg-black/30 flex items-center justify-end gap-2">
                <button onClick={() => setForwardingNotif(null)} disabled={forwardState === 'saving'}
                  className="px-4 py-1.5 rounded-lg text-[10px] tracking-widest uppercase font-bold text-white/55 hover:text-white border border-white/15 hover:border-white/30 transition-all disabled:opacity-50">
                  Cancelar
                </button>
                <button onClick={submitForward} disabled={!forwardingTo || forwardState === 'saving'}
                  className={`px-5 py-1.5 rounded-lg text-[10px] tracking-widest uppercase font-bold transition-all ${
                    forwardingTo && forwardState !== 'saving'
                      ? 'bg-blue-500 text-white hover:bg-blue-400'
                      : 'bg-white/[0.04] text-white/30 cursor-not-allowed border border-white/10'
                  }`}
                  style={forwardingTo && forwardState !== 'saving' ? { boxShadow: '0 0 14px -4px rgba(59,130,246,0.6)' } : undefined}>
                  {forwardState === 'saving' ? 'A enviar…' : '↗ Reencaminhar'}
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
