'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseAdmin'
import './crm-tiles.css'
import './crm-vidro.css'
import PropostaPicker from './PropostaPicker'
import {
  DROP_STATUS, colunaDe, daysSince, estadoAcao, parseOrcamento, fmtOrcamento, EVENTO_ABRIU_LINK, type ColunaKey,
} from '@/lib/crm'
import { EncerrarModal, KanbanCard, LeadDrawer, StatusSelect, type Contact } from './CrmBoard'

// Colunas que a LISTA do CRM usa — exclui de propósito o `page_content`
// (propostas, ~3 KB/linha) e as notas, que só são precisas na ficha/painel.
const LIST_COLUMNS =
  'id,notion_id,nome,contato,email,status,lead_prioridade,tipo_evento,data_casamento,data_entrada,local_casamento,orcamento,como_chegou,servicos,status_updated_at,data_fecho,proxima_acao,proxima_acao_data,motivo_nao_fechou,reuniao_data,reuniao_hora,page_token,page_views,page_last_viewed,reuniao_pedido,valor_proposto,valor_fechado,consentimento_marketing,page_tipo:page_content->>tipo'

const COLUNAS: { key: ColunaKey; label: string; accent: string }[] = [
  { key: 'nova', label: 'Nova Entrada', accent: 'bg-red-400' },
  { key: 'reuniao', label: 'Reunião Agendada', accent: 'bg-purple-400' },
  { key: 'proposta', label: 'Proposta Enviada', accent: 'bg-gold' },
  { key: 'follow', label: 'Follow Up', accent: 'bg-yellow-400' },
  { key: 'encerrada', label: 'Encerrada', accent: 'bg-green-400' },
]
const ENCERRADA_PAGE = 20
// Ano (data do casamento) usado na taxa de fecho anual do topo
const ANO_TAXA_FECHO = '2027'

// Valor de uma lead: o valor proposto quando já existe; senão, a faixa de orçamento que indicaram
function valorLead(c: Contact): number {
  return Number(c.valor_proposto) > 0 ? Number(c.valor_proposto) : parseOrcamento(c.orcamento)
}
function sumOrcamento(contacts: Contact[]): number {
  return contacts.reduce((sum, c) => sum + valorLead(c), 0)
}
// Proposta enviada e follow up contam juntos para os dias e para os lembretes
const emFollowUp = (status?: string | null) => ['follow', 'proposta'].includes(colunaDe(status))

/* ── MINI TABLE (Requer Atenção) ── */
function MiniTable({ contacts, onStatusChange, onOpen, borderColor, rowHover }: {
  contacts: Contact[]
  onStatusChange: (id: string, status: string) => void
  onOpen: (id: string) => void
  borderColor: string
  headerColor: string
  rowHover: string
}) {
  const total = sumOrcamento(contacts)

  return (
    <div className={`rounded-[16px] border ${borderColor} overflow-hidden cv-mini`}>
      {contacts.map((c, i) => (
        <div key={c.id} className={`flex flex-col gap-1.5 px-4 py-3 ${i > 0 ? `border-t ${borderColor}/30` : ''} ${rowHover} transition-colors`}>
          <button onClick={() => onOpen(c.id)} className="text-left text-white text-sm font-medium hover:text-[#d8be93] transition-colors truncate">
            {c.nome || '—'}
          </button>
          <div className="flex items-center justify-between gap-2">
            <StatusSelect value={c.status} onChange={s => onStatusChange(c.id, s)} className="flex-shrink-0" />
            <span className="text-white/70 text-xs font-medium whitespace-nowrap">
              {c.orcamento ? fmtOrcamento(c.orcamento) : '—'}
            </span>
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between px-4 py-3 bg-[#d8be93]/10 border-t border-[#d8be93]/25">
        <span className="text-xs tracking-widest uppercase text-[#d8be93]/75 font-semibold">Total</span>
        <span className="text-[#d8be93] font-bold text-sm">{total > 0 ? `${total.toLocaleString('pt-PT')} €` : '—'}</span>
      </div>
    </div>
  )
}

/* ── BOTÃO QUADRADO DA BARRA DE AÇÕES ── */
const ICONS: Record<string, string> = {
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  sync: 'M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0011.9 2.5L20 14M18.5 9A7 7 0 006.6 6.5L4 10',
  aneis: 'M9 21a6 6 0 100-12 6 6 0 000 12zM15 15a6 6 0 100-12 6 6 0 000 12z',
  estrela: 'M12 3l1.9 5.6H20l-4.9 3.6 1.9 5.8L12 14.4 7 18l1.9-5.8L4 8.6h6.1L12 3z',
  grafico: 'M4 20h16M7 16V10M12 16V5M17 16v-4',
  portais: 'M4 5a1 1 0 011-1h5v7H4V5zM14 4h5a1 1 0 011 1v4h-6V4zM14 13h6v6a1 1 0 01-1 1h-5v-7zM4 15h6v5H5a1 1 0 01-1-1v-4z',
  relogio: 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  formulario: 'M9 4h6a1 1 0 011 1v1H8V5a1 1 0 011-1zM8 6H6a1 1 0 00-1 1v13a1 1 0 001 1h12a1 1 0 001-1V7a1 1 0 00-1-1h-2M9 12h6M9 16h4',
  mais: 'M12 5v14M5 12h14',
  conversa: 'M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12zM8.5 12h.01M12 12h.01M15.5 12h.01',
  analise: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6',
  nps: 'M12 17.3l-5.5 3.2 1.5-6.2L3 10.1l6.4-.5L12 3.7l2.6 5.9 6.4.5-5 4.2 1.5 6.2z',
}

/* ── MAIN PAGE ── */
export default function CRMPage() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('Todos')
  const [loading, setLoading] = useState(true)
  const [encerradaLimit, setEncerradaLimit] = useState(ENCERRADA_PAGE)
  const [openAlerts, setOpenAlerts] = useState<Record<string, boolean>>({ quente: true, morno: true, frio: true })
  const [yearFilter, setYearFilter] = useState('Todos')
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')
  const [soAtrasadas, setSoAtrasadas] = useState(false)
  const [atencaoAberta, setAtencaoAberta] = useState(false)
  const [drawerId, setDrawerId] = useState<string | null>(null)
  const [encerrar, setEncerrar] = useState<{ id: string; inicial: 'escolher' | 'nao' } | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropCol, setDropCol] = useState<ColunaKey | null>(null)
  // Última mudança de status (vinda do histórico) das leads em Follow Up
  const [ultimaMudanca, setUltimaMudanca] = useState<Record<string, string>>({})
  const [waEnviados, setWaEnviados] = useState<Record<string, Record<string, string>>>({})
  // Quantos eventos já há em cada data (para dizer logo se a data da lead está livre)
  const [ocupacaoPorData, setOcupacaoPorData] = useState<Record<string, number>>({})
  useEffect(() => {
    const hoje = new Date().toISOString().slice(0, 10)
    supabase.from('eventos_2026').select('data_evento').gte('data_evento', hoje).limit(1000)
      .then(({ data }) => {
        const m: Record<string, number> = {}
        for (const e of (data ?? []) as Array<{ data_evento: string | null }>) {
          const d = String(e.data_evento ?? '').slice(0, 10)
          if (d) m[d] = (m[d] ?? 0) + 1
        }
        setOcupacaoPorData(m)
      })
  }, [])

  useEffect(() => {
    try { setAtencaoAberta(localStorage.getItem('crm_atencao_aberta') === '1') } catch {}
  }, [])
  const toggleAtencao = () => setAtencaoAberta(v => {
    try { localStorage.setItem('crm_atencao_aberta', v ? '0' : '1') } catch {}
    return !v
  })

  // Leads Mail: vai buscar ao Gmail os pedidos do Casamentos.pt; depois recarrega o quadro
  const [aBuscarMail, setABuscarMail] = useState(false)
  const recarregarLeads = async () => {
    const { data } = await supabase.from('crm_contacts').select(LIST_COLUMNS).order('data_entrada', { ascending: false })
    if (data) setContacts(dedupeContacts(data))
  }
  const handleLeadsMail = async () => {
    setABuscarMail(true)
    setSyncMsg('')
    const d = await fetch('/api/crm/leads-mail', { method: 'POST' }).then(r => r.json()).catch(() => ({ error: 'Erro de ligação' }))
    if (d.error) setSyncMsg(`Erro: ${d.error}`)
    else {
      await recarregarLeads()
      const n = d.novas.length
      setSyncMsg((n ? `✓ ${n === 1 ? '1 lead nova' : `${n} leads novas`}: ${d.novas.join(', ')}` : '✓ Sem leads novas no email')
        + (d.ilegiveis ? ` · ${d.ilegiveis} por ler, ver no Gmail` : ''))
    }
    setABuscarMail(false)
    setTimeout(() => setSyncMsg(''), 8000)
  }

  const handleSync = async () => {
    setSyncing(true)
    setSyncMsg('')
    try {
      const res = await fetch('/api/sync-notion', { method: 'POST' })
      const data = await res.json()
      if (!data.error) await recarregarLeads()
      setSyncMsg(data.error ? `Erro: ${data.error}` : `✓ ${data.message}`)
    } catch {
      setSyncMsg('Erro de ligação')
    }
    setSyncing(false)
    setTimeout(() => setSyncMsg(''), 4000)
  }

  const toggleAlert = (k: string) => setOpenAlerts(p => ({ ...p, [k]: !p[k] }))

  const applyStatus = async (id: string, newStatus: string, motivo?: string | null) => {
    const now = new Date().toISOString()
    const existing = contacts.find(c => c.id === id)
    if (!existing || existing.status === newStatus) return
    const updatePayload: Partial<Contact> = { status: newStatus }
    // Dentro da coluna Follow Up (Negociação → Follow Up 1/2/3) os dias continuam a contar
    if (!(emFollowUp(existing.status) && emFollowUp(newStatus))) {
      updatePayload.status_updated_at = now
    }
    // Regista data_fecho apenas quando muda para Fechou e ainda não tem
    if (newStatus === 'Fechou' && !existing.data_fecho) updatePayload.data_fecho = now
    if (newStatus === 'NÃO FECHOU') updatePayload.motivo_nao_fechou = motivo ?? null
    // Lead encerrada deixa de ter próxima ação pendente
    if (colunaDe(newStatus) === 'encerrada') { updatePayload.proxima_acao = null; updatePayload.proxima_acao_data = null }
    if (emFollowUp(newStatus)) setUltimaMudanca(m => ({ ...m, [id]: now }))
    setContacts(prev => prev.map(c => c.id === id ? { ...c, ...updatePayload } : c))
    await supabase.from('crm_contacts').update(updatePayload).eq('id', id)
  }

  // Mudança pedida no menu: Não fechou pede sempre o motivo
  const handleStatusChange = (id: string, newStatus: string) => {
    if (newStatus === 'NÃO FECHOU') setEncerrar({ id, inicial: 'nao' })
    else applyStatus(id, newStatus)
  }

  const handleDrop = (col: ColunaKey, id: string) => {
    const c = contacts.find(x => x.id === id)
    if (!c || colunaDe(c.status) === col) return
    if (col === 'encerrada') setEncerrar({ id, inicial: 'escolher' })
    else applyStatus(id, DROP_STATUS[col])
  }

  const patchContact = useCallback(async (id: string, patch: Partial<Contact>) => {
    setContacts(prev => prev.map(c => c.id === id ? { ...c, ...patch } : c))
    await supabase.from('crm_contacts').update(patch).eq('id', id)
  }, [])

  const closeDrawer = useCallback(() => setDrawerId(null), [])
  const cancelEncerrar = useCallback(() => setEncerrar(null), [])

  // Deduplica por notion_id E por nome+data_casamento para eliminar duplicados mesmo sem notion_id
  function dedupeContacts(data: Contact[]): Contact[] {
    const seenNotionId = new Set<string>()
    const seenName = new Set<string>()
    return data.filter(c => {
      if (c.notion_id) {
        if (seenNotionId.has(c.notion_id)) return false
        seenNotionId.add(c.notion_id)
      }
      const nameKey = `${(c.nome ?? '').toLowerCase().trim()}|${c.data_casamento ?? ''}`
      if (nameKey !== '|' && seenName.has(nameKey)) return false
      seenName.add(nameKey)
      return true
    })
  }

  // Só as leads em Follow Up precisam do histórico (para o aviso "parado")
  const followIdsKey = contacts.filter(c => emFollowUp(c.status)).map(c => c.id).sort().join(',')
  useEffect(() => {
    if (!followIdsKey) return
    supabase.from('crm_status_history').select('contact_id,created_at')
      .in('contact_id', followIdsKey.split(',')).is('evento', null).order('created_at', { ascending: false })
      .then(({ data }) => {
        const m: Record<string, string> = {}
        for (const h of data ?? []) if (!m[h.contact_id]) m[h.contact_id] = h.created_at
        setUltimaMudanca(prev => ({ ...prev, ...m }))
      })
  }, [followIdsKey])

  // Mensagens de WhatsApp já enviadas (para bloquear os botões): Nova Entrada, Reunião e Follow Up
  const waIdsKey = contacts.filter(c => ['nova', 'reuniao', 'proposta', 'follow'].includes(colunaDe(c.status))).map(c => c.id).sort().join(',')
  useEffect(() => {
    if (!waIdsKey) return
    supabase.from('crm_status_history').select('contact_id,evento,created_at')
      .in('contact_id', waIdsKey.split(',')).or(`evento.like.WhatsApp%,evento.eq."${EVENTO_ABRIU_LINK}"`)
      .then(({ data }) => {
        const m: Record<string, Record<string, string>> = {}
        for (const h of data ?? []) (m[h.contact_id] ||= {})[h.evento] = h.created_at
        setWaEnviados(prev => ({ ...prev, ...m }))
      })
  }, [waIdsKey])


  useEffect(() => {
    // Carregamento inicial dos contactos (do Supabase).
    supabase.from('crm_contacts').select(LIST_COLUMNS).order('data_entrada', { ascending: false })
      .then(({ data }) => { setContacts(dedupeContacts(data ?? [])); setLoading(false) })

    // Sync automático com o Notion DESLIGADO — os leads entram agora pelo
    // formulário /nova-lead, Tally e criação manual (escrevem direto no
    // Supabase). O botão "Sincronizar" continua disponível como fallback manual.

    // Atualiza quando se volta a este separador. O realtime do Supabase saiu a
    // 2026-12-02: crm_contacts ficou trancada para a chave pública (os dados
    // passam por /api/sb), e o realtime só funciona com a chave pública.
    let refetchTimer: ReturnType<typeof setTimeout> | null = null
    const scheduleRefetch = () => {
      if (document.hidden) return
      if (refetchTimer) clearTimeout(refetchTimer)
      refetchTimer = setTimeout(() => {
        supabase.from('crm_contacts').select(LIST_COLUMNS).order('data_entrada', { ascending: false })
          .then(({ data }) => { if (data) setContacts(dedupeContacts(data)) })
      }, 1500)
    }
    window.addEventListener('focus', scheduleRefetch)
    document.addEventListener('visibilitychange', scheduleRefetch)

    return () => {
      if (refetchTimer) clearTimeout(refetchTimer)
      window.removeEventListener('focus', scheduleRefetch)
      document.removeEventListener('visibilitychange', scheduleRefetch)
    }
  }, [])


  // Leads activas no pipeline (excluir fechadas/encerradas)
  const activeLeads = contacts.filter(c => colunaDe(c.status) !== 'encerrada')

  // Temperatura baseada em data_entrada
  const leadsQuente = activeLeads.filter(c => daysSince(c.data_entrada) <= 3)
  const leadsMorno  = activeLeads.filter(c => { const d = daysSince(c.data_entrada); return d >= 4 && d <= 10 })
  const leadsFrio   = activeLeads.filter(c => daysSince(c.data_entrada) > 10)

  // ── Números do topo ──
  const mesAtual = new Date().toISOString().slice(0, 7)
  const encerradasMes = contacts.filter(c =>
    (c.status === 'Fechou' || c.status === 'NÃO FECHOU') &&
    (c.data_fecho || c.status_updated_at || '').slice(0, 7) === mesAtual
  )
  const fecharamMes = encerradasMes.filter(c => c.status === 'Fechou').length
  const taxaMes = encerradasMes.length > 0 ? Math.round((fecharamMes / encerradasMes.length) * 100) : null
  // Taxa anual pela data do casamento (época), não pela data de fecho
  const encerradasAno = contacts.filter(c =>
    (c.status === 'Fechou' || c.status === 'NÃO FECHOU') &&
    (c.data_casamento || '').startsWith(ANO_TAXA_FECHO)
  )
  const fecharamAno = encerradasAno.filter(c => c.status === 'Fechou').length
  const taxaAno = encerradasAno.length > 0 ? Math.round((fecharamAno / encerradasAno.length) * 100) : null
  const valorFollow = sumOrcamento(contacts.filter(c => emFollowUp(c.status)))
  const temposFecho = contacts
    .filter(c => c.status === 'Fechou' && c.data_fecho && c.data_entrada)
    .map(c => Math.round((new Date(c.data_fecho).getTime() - new Date(c.data_entrada).getTime()) / 86400000))
    .filter(d => d >= 0)
  const mediaDiasFecho = temposFecho.length > 0 ? Math.round(temposFecho.reduce((a, b) => a + b, 0) / temposFecho.length) : null
  const contagemReuniao = contacts.filter(c => colunaDe(c.status) === 'reuniao').length
  const contagemFollow = contacts.filter(c => emFollowUp(c.status)).length
  const acoesAtrasadas =activeLeads.filter(c => estadoAcao(c.proxima_acao_data) === 'atrasada').length

  const filtered = (() => {
    let r = contacts
    if (search) r = r.filter(c =>
      c.nome?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()) ||
      c.contato?.toLowerCase().includes(search.toLowerCase())
    )
    if (statusFilter !== 'Todos') r = r.filter(c => c.status === statusFilter)
    if (yearFilter !== 'Todos') r = r.filter(c => c.data_casamento?.startsWith(yearFilter))
    if (soAtrasadas) r = r.filter(c => colunaDe(c.status) !== 'encerrada' && estadoAcao(c.proxima_acao_data) === 'atrasada')
    return r
  })()

  const statuses = ['Todos', ...Array.from(new Set(contacts.map(c => c.status).filter(Boolean)))]
  // Anos baseados na data de casamento, mais anos fixos futuros
  const yearsFromData = Array.from(new Set(contacts.map(c => c.data_casamento?.slice(0,4)).filter(Boolean)))
  const fixedYears = ['2025','2026','2027','2028','2029']
  const years = ['Todos', ...Array.from(new Set([...yearsFromData, ...fixedYears])).sort((a,b) => Number(a)-Number(b))]
  const isFiltering = search !== '' || statusFilter !== 'Todos' || yearFilter !== 'Todos' || soAtrasadas
  const hasAlerts = leadsQuente.length > 0 || leadsMorno.length > 0 || leadsFrio.length > 0
  const drawerContact = drawerId ? contacts.find(c => c.id === drawerId) ?? null : null
  const encerrarContact = encerrar ? contacts.find(c => c.id === encerrar.id) ?? null : null

  // Temperaturas das leads em tons de dourado (mais forte = mais recente)
  const TEMPERATURAS = [
    { k: 'quente', nome: 'Quente', dias: '0–3 dias', leads: leadsQuente, a: 0.95 },
    { k: 'morno', nome: 'Morno', dias: '4–10 dias', leads: leadsMorno, a: 0.65 },
    { k: 'frio', nome: 'Frio', dias: '+10 dias', leads: leadsFrio, a: 0.4 },
  ]
  // Atalhos da barra da esquerda (os 13 de sempre + voltar ao menu)
  const ATALHOS: { label: string; icon: keyof typeof ICONS; href?: string; onClick?: () => void; external?: boolean; primary?: boolean; busy?: boolean }[] = [
    { label: 'Nova Lead', icon: 'mais', href: '/crm/nova', primary: true },
    { label: 'Follow Up', icon: 'relogio', href: '/crm/follow-up' },
    { label: 'Estatísticas', icon: 'grafico', href: '/crm/stats' },
    { label: 'Portais', icon: 'portais', href: '/crm/portais' },
    { label: 'Maquete Casamento', icon: 'aneis', href: '/r/85343645-b0d3-4412-ae78-795fd7f8ddf1' },
    { label: 'Maquete Batizado', icon: 'estrela', href: '/b/batizado-maquete' },
    { label: 'Form. Noivos', icon: 'formulario', href: '/nova-lead', external: true },
    { label: 'Form. Batizado', icon: 'formulario', href: '/batizado', external: true },
    { label: syncing ? 'A sincronizar…' : 'Sync Notion', icon: 'sync', onClick: handleSync, busy: syncing },
    { label: 'Análise Reuniões', icon: 'analise', href: '/crm/analises' },
    { label: aBuscarMail ? 'A procurar no email…' : 'Leads Mail', icon: 'mail', onClick: handleLeadsMail, busy: aBuscarMail },
    { label: 'WhatsApp', icon: 'conversa', href: '/social-media/whatsapp' },
    { label: 'NPS', icon: 'nps', href: '/crm/nps' },
  ]
  const Icone = ({ d, s = 18 }: { d: string; s?: number }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
  )
  const fmtEur = (n: number) => n > 0 ? `${n.toLocaleString('pt-PT')} €` : '—'
  // Meio anel da taxa de fecho do mês
  const Gauge = ({ pct }: { pct: number | null }) => {
    const p = Math.max(0, Math.min(100, pct ?? 0)) / 100
    const arco = (a0: number, a1: number) => {
      const r = 34, cx = 44, cy = 42
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1)
      return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`
    }
    return (
      <svg viewBox="0 0 88 48" className="cv-gauge" aria-hidden>
        <path d={arco(Math.PI, 2 * Math.PI - 0.001)} stroke="rgba(255,255,255,.08)" strokeWidth="7" fill="none" strokeLinecap="round" />
        {p > 0 && <path d={arco(Math.PI, Math.PI + Math.PI * p - 0.001)} stroke="url(#cvOuro)" strokeWidth="7" fill="none" strokeLinecap="round" />}
        <defs><linearGradient id="cvOuro" x1="0" x2="1"><stop offset="0" stopColor="#9c7c47" /><stop offset="1" stopColor="#efe2c8" /></linearGradient></defs>
      </svg>
    )
  }
  const contagemCol = (k: ColunaKey) => filtered.filter(c => colunaDe(c.status) === k).length

  return (
    <main className="crm-v">
      {/* fundo: a sala de reuniões em tons quentes (o mesmo das Análises) */}
      <div className="cv-fundo" aria-hidden />

      {/* ── BARRA DA ESQUERDA: menu + 13 atalhos ── */}
      <nav className="cv-rail" aria-label="Atalhos do CRM">
        <Link href="/photo" data-tip="Menu principal"><Icone d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" /></Link>
        <span className="cv-rail-sep" />
        {ATALHOS.map(a => {
          const cls = `${a.primary ? 'nova' : ''} ${a.busy ? 'busy' : ''}`
          const ico = <Icone d={ICONS[a.icon]} />
          if (a.href) return a.external
            ? <a key={a.label} href={a.href} target="_blank" rel="noopener noreferrer" data-tip={`${a.label} ↗`} className={cls}>{ico}</a>
            : <Link key={a.label} href={a.href} data-tip={a.label} className={cls}>{ico}</Link>
          return <button key={a.label} type="button" onClick={a.onClick} disabled={a.busy} data-tip={a.label} className={cls}>{ico}</button>
        })}
      </nav>

      <div className="cv-wrap">
        {/* ── TOPO ── */}
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>CRM</h1>
              <p>Nova entrada · Reunião · <b>Follow up</b></p>
            </div>
          </div>
          <div className="cv-search">
            <Icone d="M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-4.3-4.3" s={16} />
            <input type="text" placeholder="Procurar lead, email ou contacto…" value={search} onChange={e => setSearch(e.target.value)} />
            {search && <button onClick={() => setSearch('')} aria-label="Limpar pesquisa">×</button>}
          </div>
          <div className="cv-sp" />
          {!loading && <PropostaPicker />}
          <Link href="/crm/follow-up" className="cv-btn">Follow up</Link>
          <Link href="/crm/nova" className="cv-btn ouro">Nova lead <Icone d="M12 5v14M5 12h14" s={15} /></Link>
          <div className="cv-user"><span>RM</span><div><b>Rui M.</b><small>RL Photo.Video</small></div></div>
        </header>
        {syncMsg && <p className="cv-toast">{syncMsg}</p>}

        {/* ── VISÃO GERAL ── */}
        <div className="cv-grid">
          <section className="cv-panel cv-pipeline">
            <div className="cv-ph">
              <h2>Pipeline</h2>
              <span className="cv-sub">{loading ? 'A carregar leads…' : `${contacts.length} leads · ${contagemReuniao} com reunião agendada · ${contagemFollow} em follow up`}</span>
              <Link href="/crm/stats" className="cv-sq" title="Estatísticas"><Icone d="M7 17 17 7M8 7h9v9" s={15} /></Link>
            </div>
            <div className="cv-tiles">
              <div className="cv-tile">
                <p className="cv-tl">Taxa de fecho · mês</p>
                <div className="cv-gwrap"><Gauge pct={taxaMes} /><b>{taxaMes !== null ? `${taxaMes}%` : '—'}</b></div>
                <p className="cv-ts">{encerradasMes.length > 0 ? `${fecharamMes} de ${encerradasMes.length} encerradas` : 'Nenhuma este mês'}</p>
              </div>
              <div className="cv-tile">
                <p className="cv-tl">Taxa · casamentos {ANO_TAXA_FECHO}</p>
                <p className="cv-tv">{taxaAno !== null ? `${taxaAno}%` : '—'}</p>
                <div className="cv-bar"><i style={{ width: `${taxaAno ?? 0}%` }} /></div>
                <p className="cv-ts">{encerradasAno.length > 0 ? `${fecharamAno} de ${encerradasAno.length}` : 'Sem encerradas'}</p>
              </div>
              <div className="cv-tile">
                <p className="cv-tl">Valor em follow up</p>
                <p className="cv-tv ouro">{fmtEur(valorFollow)}</p>
                <p className="cv-ts">{contagemFollow} leads</p>
              </div>
              <div className="cv-tile">
                <p className="cv-tl">Média até fechar</p>
                <p className="cv-tv">{mediaDiasFecho !== null ? <>{mediaDiasFecho}<small> dias</small></> : '—'}</p>
                <p className="cv-ts">da entrada ao fecho</p>
              </div>
            </div>
            {/* Ações atrasadas: clica para filtrar o quadro */}
            <button onClick={acoesAtrasadas > 0 || soAtrasadas ? () => setSoAtrasadas(v => !v) : undefined}
              className={`cv-atraso ${soAtrasadas ? 'on' : ''}`}>
              <span>
                <b>Ações atrasadas</b>
                <small>{soAtrasadas ? 'A mostrar só estas · clica para ver todas' : acoesAtrasadas > 0 ? 'Clica para ver só estas' : 'Tudo em dia'}</small>
              </span>
              <em className={acoesAtrasadas > 0 ? 'ha' : ''}>{acoesAtrasadas}</em>
            </button>
          </section>

          {/* ── REQUER ATENÇÃO ── */}
          <section className="cv-panel cv-atencao">
            <button onClick={toggleAtencao} className="cv-ph cv-ph-btn">
              <h2>Requer atenção</h2>
              <span className="cv-pill">{leadsQuente.length} quentes · {leadsMorno.length} mornas · {leadsFrio.length} frias</span>
              <span className="cv-sq" title={atencaoAberta ? 'Esconder leads' : 'Ver leads'}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14" style={{ transform: atencaoAberta ? 'rotate(180deg)' : 'none', transition: 'transform .3s' }}><path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" /></svg>
              </span>
            </button>
            {!loading && !hasAlerts && <p className="cv-vazio">Sem leads ativas a pedir atenção.</p>}
            {!loading && hasAlerts && (
              <div className="cv-temps">
                {TEMPERATURAS.map(t => (
                  <div key={t.k} className="cv-temp-col">
                    <button onClick={() => { if (!atencaoAberta) toggleAtencao(); else toggleAlert(t.k) }} className="cv-temp" style={{ ['--a' as string]: t.a }}>
                      <span className="cv-temp-h">
                        <i />
                        <b>{t.nome}</b>
                        <small>{t.dias}</small>
                        <em>{t.leads.length} leads</em>
                      </span>
                      <span className="cv-temp-v">{fmtEur(sumOrcamento(t.leads))}</span>
                      <span className="cv-temp-s">Em pipeline</span>
                    </button>
                    {atencaoAberta && openAlerts[t.k] && (
                      t.leads.length > 0
                        ? <MiniTable contacts={t.leads} onStatusChange={handleStatusChange} onOpen={setDrawerId} borderColor="border-[#d8be93]/20" headerColor="text-[#d8be93]/60" rowHover="hover:bg-[#d8be93]/[0.05]" />
                        : <div className="cv-vazio">Sem leads</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ── FILTROS ── */}
        <div className="cv-filtros">
          <div className="cv-chips">
            <span className="cv-chip-l">Estado</span>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="cv-sel">
              {statuses.map(s => <option key={s} value={s}>{s === 'Todos' ? 'Todos os estados' : s}</option>)}
            </select>
            <span className="cv-chip-l">Ano</span>
            <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="cv-sel">
              {years.map(y => <option key={y} value={y}>{y === 'Todos' ? 'Todos os anos' : y}</option>)}
            </select>
            {soAtrasadas && <button onClick={() => setSoAtrasadas(false)} className="cv-chip on">Só ações atrasadas ×</button>}
            {isFiltering && (
              <button onClick={() => { setSearch(''); setStatusFilter('Todos'); setYearFilter('Todos'); setSoAtrasadas(false) }} className="cv-chip">Limpar</button>
            )}
          </div>
          <div className="cv-fluxo">
            {COLUNAS.map((col, i) => (
              <span key={col.key}>{i > 0 && <i>›</i>}{col.label} <b>{loading ? '·' : contagemCol(col.key)}</b></span>
            ))}
          </div>
        </div>
        <p className="cv-dica">Arrasta os cartões entre colunas. Clica num cartão para abrir a ficha rápida.</p>

        {/* ── QUADRO (5 colunas) ── */}
        {loading ? (
          <div className="cv-loading">A carregar…</div>
        ) : (
          <div className="cv-quadro-scroll crm-ouro">
            <div className="cv-quadro">
              {COLUNAS.map(col => {
                let items = filtered.filter(c => colunaDe(c.status) === col.key)
                if (col.key === 'follow') {
                  // Há mais tempo em follow up primeiro
                  items = [...items].sort((a, b) => daysSince(b.status_updated_at || b.data_entrada) - daysSince(a.status_updated_at || a.data_entrada))
                } else if (col.key !== 'nova') {
                  items = [...items].sort((a, b) => (b.status_updated_at || b.data_entrada || '').localeCompare(a.status_updated_at || a.data_entrada || ''))
                }
                const total = items.length
                const visiveis = col.key === 'encerrada' ? items.slice(0, encerradaLimit) : items
                const fecharam = col.key === 'encerrada' ? items.filter(c => c.status === 'Fechou').length : 0
                const draggedCol = draggingId ? colunaDe(contacts.find(c => c.id === draggingId)?.status) : null
                const isTarget = !!draggingId && dropCol === col.key && draggedCol !== col.key
                const intensidade = { nova: 0.95, reuniao: 0.8, proposta: 0.65, follow: 0.5, encerrada: 0.32 }[col.key]
                return (
                  <section
                    key={col.key}
                    onDragOver={e => { if (!draggingId) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (dropCol !== col.key) setDropCol(col.key) }}
                    onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropCol(d => d === col.key ? null : d) }}
                    onDrop={e => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); setDropCol(null); setDraggingId(null); if (id) handleDrop(col.key, id) }}
                    className={`cv-col ${isTarget ? 'alvo' : ''}`}
                    style={{ ['--a' as string]: intensidade }}
                  >
                    <div className="cv-col-h">
                      <i />
                      <h2>{col.label}</h2>
                      <span>{total}</span>
                    </div>
                    <div className="cv-col-s">
                      <span>{sumOrcamento(items) > 0 ? fmtEur(sumOrcamento(items)) : ''}</span>
                      {col.key === 'encerrada' && total > 0 && <span>{fecharam} fecharam · {total - fecharam} não</span>}
                    </div>
                    {isTarget && (
                      <div className="cv-drop">{col.key === 'encerrada' ? 'Largar para encerrar' : `Mover para ${col.label}`}</div>
                    )}
                    {visiveis.length === 0 && !isTarget ? (
                      <div className="cv-vazio">Sem leads</div>
                    ) : (
                      visiveis.map(c => (
                        <KanbanCard
                          key={c.id}
                          c={c}
                          coluna={col.key}
                          diasNoPasso={daysSince(ultimaMudanca[c.id] || c.status_updated_at || c.data_entrada)}
                          ocupacao={c.data_casamento ? (ocupacaoPorData[c.data_casamento] ?? 0) : null}
                          enviados={waEnviados[c.id] ?? {}}
                          onEnviado={ev => setWaEnviados(prev => ({ ...prev, [c.id]: { ...(prev[c.id] ?? {}), [ev]: new Date().toISOString() } }))}
                          onPortal={token => setContacts(prev => prev.map(x => x.id === c.id ? { ...x, page_token: token } : x))}
                          onOpen={() => setDrawerId(c.id)}
                          onStatusChange={handleStatusChange}
                          dragging={draggingId === c.id}
                          onDragStart={() => setDraggingId(c.id)}
                          onDragEnd={() => { setDraggingId(null); setDropCol(null) }}
                        />
                      ))
                    )}
                    {col.key === 'encerrada' && total > encerradaLimit && (
                      <button onClick={() => setEncerradaLimit(l => l + ENCERRADA_PAGE)} className="cv-mais">
                        Ver mais ({total - encerradaLimit})
                      </button>
                    )}
                  </section>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {drawerContact && (
        <LeadDrawer c={drawerContact} onClose={closeDrawer} onStatusChange={handleStatusChange} onPatch={patchContact} />
      )}

      {encerrar && encerrarContact && (
        <EncerrarModal
          nome={encerrarContact.nome}
          inicial={encerrar.inicial}
          onCancel={cancelEncerrar}
          onConfirm={(status, motivo) => { applyStatus(encerrar.id, status, motivo); setEncerrar(null) }}
        />
      )}
    </main>
  )
}
