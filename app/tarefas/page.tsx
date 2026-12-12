'use client'

import { useEffect, useRef, useState } from 'react'
import type { WaTarefa } from '@/app/components/WaTarefaChip'
import { ContratosPorAssinarLista } from '@/app/components/ContratosPorAssinarLista'
import { tarefaPorVoz } from '@/lib/tarefaPorVoz'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import GravarTarefa from './GravarTarefa'
import '../crm/crm-vidro.css'
import './tarefas.css'

const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/tarefas', 'Tarefas', 'M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2'],
  ['/calendario', 'Calendário', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
  ['/account-manager', 'Account Manager', 'M4 5h16v11H9l-5 4z'],
  ['/crm', 'CRM', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/edicao-fotografia', 'Departamento de Fotografia', 'M4 8h3l2-3h6l2 3h3v11H4zM12 16a3 3 0 100-6 3 3 0 000 6z'],
]

type Status = 'NOVA' | 'PENDENTE' | 'RESPONDIDA' | 'CONCLUIDA'

type EnvioRegisto = {
  freelancer_id: string
  nome: string
  email: string | null
  enviado_em: string
  /** Resposta do membro (preenchida via /api/tarefas/[id]/responder) */
  resposta?: string
  /** Quando o membro respondeu (ISO) */
  respondida_em?: string
}

type Tarefa = {
  id: string
  titulo: string
  descricao: string | null
  status: Status
  data_prazo: string | null
  created_at: string
  updated_at: string
  /** Registo de envios da tarefa por email (persiste em coluna JSONB) */
  assigned_to?: EnvioRegisto[] | null
}

type Freelancer = {
  id: string
  nome: string | null
  email: string | null
  status: string | null
}

const STATUS_CONFIG: Record<Status, { label: string; cor: string }> = {
  NOVA:       { label: 'Nova',              cor: '#8fb3d9' },
  PENDENTE:   { label: 'Pendente',          cor: '#e6a266' },
  RESPONDIDA: { label: 'Aguarda aprovação', cor: '#eccb84' },
  CONCLUIDA:  { label: 'Concluída',         cor: '#9ec496' },
}

const STATUS_ORDER: Status[] = ['NOVA', 'PENDENTE', 'RESPONDIDA', 'CONCLUIDA']

function fmtDate(d: string | null) {
  if (!d) return null
  const dt = new Date(d + 'T00:00:00')
  const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
  return `${String(dt.getDate()).padStart(2,'0')} ${meses[dt.getMonth()]} ${dt.getFullYear()}`
}

function isOverdue(data_prazo: string | null, status: Status) {
  if (!data_prazo || status === 'CONCLUIDA') return false
  return new Date(data_prazo + 'T00:00:00') < new Date(new Date().toDateString())
}

/** Dias úteis (skip Sat/Sun) entre hoje e data_prazo. Negativo se prazo passou. */
function workingDaysUntil(data_prazo: string | null): number | null {
  if (!data_prazo) return null
  const target = new Date(data_prazo + 'T00:00:00')
  const today  = new Date(new Date().toDateString())
  if (target.getTime() === today.getTime()) return 0
  const past = target < today
  let count = 0
  const cur = new Date(today)
  while ((past ? cur > target : cur < target)) {
    cur.setDate(cur.getDate() + (past ? -1 : 1))
    const wd = cur.getDay()
    if (wd !== 0 && wd !== 6) count++
  }
  return past ? -count : count
}

/** True se faltam <= 2 dias úteis (mas ainda dentro do prazo) — alerta amarelo. */
function isAtRisk(data_prazo: string | null, status: Status): boolean {
  if (!data_prazo || status === 'CONCLUIDA') return false
  const d = workingDaysUntil(data_prazo)
  return d !== null && d >= 0 && d <= 2
}

/** Status efectivo: se DB diz CONCLUIDA, é CONCLUIDA. Senão se algum
 *  membro já respondeu (resposta presente no array assigned_to), é
 *  RESPONDIDA. Senão segue o status guardado. */
function effectiveStatus(t: Tarefa): Status {
  if (t.status === 'CONCLUIDA') return 'CONCLUIDA'
  const respostas = Array.isArray(t.assigned_to)
    ? t.assigned_to.filter(e => e.resposta && e.resposta.trim().length > 0)
    : []
  if (respostas.length > 0) return 'RESPONDIDA'
  return t.status
}

const dias = (n: number) => `${n} ${n === 1 ? 'dia útil' : 'dias úteis'}`
const hojeISO = () => new Date().toLocaleDateString('sv-SE')

const ICONES = {
  editar: 'M11 4H4v16h16v-7M18.5 2.5a2.1 2.1 0 013 3L12 15l-4 1 1-4z',
  apagar: 'M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2',
}
const Icone = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
)

/* Escolha de membros (nova tarefa e enviar tarefa): quem não tem email não dá para escolher */
function Membros({ lista, escolhidos, onToggle }: { lista: Freelancer[]; escolhidos: Set<string>; onToggle: (id: string) => void }) {
  if (lista.length === 0) return <p className="tf-desc">A carregar membros…</p>
  return (
    <div className="tf-membros">
      {lista.map(f => (
        <button key={f.id} type="button" disabled={!f.email} onClick={() => onToggle(f.id)} aria-pressed={escolhidos.has(f.id)}
          className={`tf-membro${escolhidos.has(f.id) ? ' on' : ''}`}>
          <i aria-hidden>{escolhidos.has(f.id) ? '✓' : ''}</i>
          <span><b>{f.nome}</b><small>{f.email || 'sem email'}</small></span>
        </button>
      ))}
    </div>
  )
}

/* Descrição: as compridas mostram 5 linhas e abrem com um toque */
function Descricao({ texto }: { texto: string }) {
  const [tudo, setTudo] = useState(false)
  const comprida = texto.length > 360 || texto.split('\n').length > 6
  return (
    <>
      <p className={`tf-desc${comprida && !tudo ? ' curta' : ''}`}>{texto}</p>
      {comprida && <button type="button" className="tf-mais" onClick={() => setTudo(v => !v)}>{tudo ? 'Ver menos' : 'Ver tudo'}</button>}
    </>
  )
}

export default function TarefasPage() {
  const [tarefas, setTarefas]       = useState<Tarefa[]>([])
  const [loading, setLoading]       = useState(true)
  const [filtro, setFiltro]         = useState<Status | 'TODAS'>('TODAS')
  // Separador Contratos: contratos disponíveis no portal e ainda por assinar
  const [aba, setAba] = useState<'tarefas' | 'contratos'>('tarefas')
  const [contratos, setContratos] = useState<WaTarefa[] | null>(null)
  useEffect(() => {
    fetch('/api/contratos-por-assinar').then(r => r.json())
      .then(d => setContratos(Array.isArray(d?.contratos) ? d.contratos : []))
      .catch(() => setContratos([]))
  }, [])

  // Form nova tarefa
  const [showForm, setShowForm]     = useState(false)
  const [novoTitulo, setNovoTitulo] = useState('')
  const [novoDesc, setNovoDesc]     = useState('')
  const [novoPrazo, setNovoPrazo]   = useState('')
  const [novoStatus, setNovoStatus] = useState<Status>('NOVA')
  const [novoAssign, setNovoAssign] = useState<Set<string>>(new Set())
  const [saving, setSaving]         = useState(false)
  const [createDone, setCreateDone] = useState<{ titulo: string; nomes: string[] } | null>(null)

  const [erroCriar, setErroCriar]   = useState('')
  // Tarefa por voz: o que foi ouvido, para confirmar antes de criar
  const [dito, setDito]             = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  function receberVoz(texto: string) {
    const t = tarefaPorVoz(texto)
    setNovoTitulo(t.titulo); setNovoDesc(t.descricao); setNovoPrazo(t.prazo); setNovoStatus('NOVA')
    setErroCriar(''); setDito(texto); setShowForm(true)
  }
  useEffect(() => { if (dito) formRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }) }, [dito])
  function fecharForm() {
    setShowForm(false); setDito(''); setErroCriar('')
    setNovoTitulo(''); setNovoDesc(''); setNovoPrazo(''); setNovoStatus('NOVA'); setNovoAssign(new Set())
  }

  // Edição inline
  const [editId, setEditId]         = useState<string | null>(null)
  const [editTitulo, setEditTitulo] = useState('')
  const [editDesc, setEditDesc]     = useState('')
  const [editPrazo, setEditPrazo]   = useState('')
  const [editSaving, setEditSaving] = useState(false)

  // Resposta a mensagens dos noivos
  const [replyId, setReplyId]       = useState<string | null>(null)
  const [replyText, setReplyText]   = useState('')
  const [replySending, setReplySending] = useState(false)

  // Enviar tarefa a membros da equipa
  const [freelancers, setFreelancers]   = useState<Freelancer[]>([])
  const [assignId, setAssignId]         = useState<string | null>(null)
  const [assignSelection, setAssignSelection] = useState<Set<string>>(new Set())
  const [assignSending, setAssignSending]     = useState(false)
  const [assignDone, setAssignDone]           = useState<{ tarefaId: string; nomes: string[] } | null>(null)
  async function handleSendReply(tarefaId: string) {
    if (!replyText.trim()) return
    setReplySending(true)
    try {
      await fetch(`/api/tarefas/${encodeURIComponent(tarefaId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resposta: replyText.trim(), status: 'CONCLUIDA' }),
      })
      setReplyId(null); setReplyText('')
      load()
    } catch { /* ignore */ }
    setReplySending(false)
  }

  useEffect(() => { load() }, [])

  /* Carrega lista de membros para o popover de Enviar tarefa */
  useEffect(() => {
    fetch('/api/freelancers')
      .then(r => r.json())
      .then(d => {
        const list: Freelancer[] = Array.isArray(d?.freelancers) ? d.freelancers : []
        // ordenar por nome (já vem ordenado por order_index + nome no API)
        setFreelancers(list.filter(f => f?.nome))
      })
      .catch(() => setFreelancers([]))
  }, [])

  /* Abre o popover de envio para uma tarefa */
  function openAssign(t: Tarefa) {
    setAssignId(t.id)
    setAssignSelection(new Set())
  }

  /* Toggle membro na seleção */
  function toggleMember(id: string) {
    setAssignSelection(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  /* Envia o email a todos os selecionados (fan-out paralelo) e regista
     os envios na coluna assigned_to da tarefa. */
  async function handleSendToMembers(t: Tarefa) {
    if (assignSelection.size === 0) return
    setAssignSending(true)
    const ids = Array.from(assignSelection)
    const prazoLabel = t.data_prazo ? fmtDate(t.data_prazo) ?? '' : ''
    const results = await Promise.all(ids.map(fid =>
      fetch('/api/send-nova-tarefa-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          freelancer_id: fid,
          titulo: t.titulo,
          descricao: t.descricao ?? '',
          prazo: prazoLabel,
          prioridade: 'NORMAL',
        }),
      }).then(r => r.ok ? fid : null).catch(() => null)
    ))
    const okIds = results.filter(Boolean) as string[]
    const agora = new Date().toISOString()
    const novosEnvios: EnvioRegisto[] = okIds.map(id => {
      const f = freelancers.find(x => x.id === id)
      return {
        freelancer_id: id,
        nome: f?.nome ?? id,
        email: f?.email ?? null,
        enviado_em: agora,
      }
    })
    // Merge com envios anteriores (mesmo freelancer_id = actualiza data)
    const existentes = Array.isArray(t.assigned_to) ? t.assigned_to : []
    const map = new Map<string, EnvioRegisto>()
    existentes.forEach(e => map.set(e.freelancer_id, e))
    novosEnvios.forEach(e => map.set(e.freelancer_id, e))
    const merged = Array.from(map.values())

    // Persiste na DB + actualiza local
    if (!t.id.startsWith('noivos_msg::')) {
      try {
        await fetch(`/api/tarefas/${encodeURIComponent(t.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ assigned_to: merged }),
        })
      } catch { /* ignore */ }
    }
    setTarefas(prev => prev.map(x => x.id === t.id ? { ...x, assigned_to: merged } : x))

    const nomes = novosEnvios.map(e => e.nome)
    setAssignSending(false)
    setAssignId(null)
    setAssignSelection(new Set())
    setAssignDone({ tarefaId: t.id, nomes })
    setTimeout(() => setAssignDone(null), 3500)
  }

  function load() {
    setLoading(true)
    fetch('/api/tarefas')
      .then(r => r.json())
      .then(d => { setTarefas(d.tarefas ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }

  async function handleCreate() {
    if (!novoTitulo.trim() || saving) return
    setSaving(true); setErroCriar('')
    try {
    const res = await fetch('/api/tarefas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo: novoTitulo, descricao: novoDesc, status: novoStatus, data_prazo: novoPrazo || null }),
    })
    const d = await res.json()
    let enviadosNomes: string[] = []
    if (d.tarefa) {
      setTarefas(prev => [d.tarefa, ...prev])

      // Se foram seleccionados membros, dispara o email "Nova tarefa
      // atribuída" a cada um (mesmo endpoint usado em /freelancers/[id])
      // e regista os envios na nova tarefa.
      if (novoAssign.size > 0) {
        const prazoLabel = novoPrazo ? fmtDate(novoPrazo) ?? '' : ''
        const ids = Array.from(novoAssign)
        const results = await Promise.all(ids.map(fid =>
          fetch('/api/send-nova-tarefa-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              freelancer_id: fid,
              titulo: novoTitulo,
              descricao: novoDesc ?? '',
              prazo: prazoLabel,
              prioridade: 'NORMAL',
            }),
          }).then(r => r.ok ? fid : null).catch(() => null)
        ))
        const okIds = results.filter(Boolean) as string[]
        const agora = new Date().toISOString()
        const envios: EnvioRegisto[] = okIds.map(id => {
          const f = freelancers.find(x => x.id === id)
          return { freelancer_id: id, nome: f?.nome ?? id, email: f?.email ?? null, enviado_em: agora }
        })
        enviadosNomes = envios.map(e => e.nome)

        // Persiste registo na tarefa criada (DB) + actualiza local
        if (envios.length > 0 && d.tarefa.id) {
          try {
            await fetch(`/api/tarefas/${encodeURIComponent(d.tarefa.id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ assigned_to: envios }),
            })
          } catch { /* ignore */ }
          setTarefas(prev => prev.map(x => x.id === d.tarefa.id ? { ...x, assigned_to: envios } : x))
        }
      }

      const tituloEnviado = novoTitulo
      fecharForm()
      setCreateDone({ titulo: tituloEnviado, nomes: enviadosNomes })
      setTimeout(() => setCreateDone(null), 5000)
    } else setErroCriar('Não consegui criar a tarefa. Tenta outra vez.')
    } catch { setErroCriar('Não consegui criar a tarefa. Vê a ligação à internet e tenta outra vez.') }
    setSaving(false)
  }

  function toggleNovoMember(id: string) {
    setNovoAssign(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  async function handleStatusChange(tarefa: Tarefa, status: Status) {
    setTarefas(prev => prev.map(t => t.id === tarefa.id ? { ...t, status } : t))
    await fetch(`/api/tarefas/${tarefa.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
  }

  function openEdit(t: Tarefa) {
    setEditId(t.id)
    setEditTitulo(t.titulo)
    setEditDesc(t.descricao ?? '')
    setEditPrazo(t.data_prazo ?? '')
  }

  async function handleEditSave(t: Tarefa) {
    setEditSaving(true)
    setTarefas(prev => prev.map(x => x.id === t.id ? { ...x, titulo: editTitulo, descricao: editDesc || null, data_prazo: editPrazo || null } : x))
    await fetch(`/api/tarefas/${t.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo: editTitulo, descricao: editDesc || null, data_prazo: editPrazo || null }),
    })
    setEditId(null)
    setEditSaving(false)
  }

  async function handleDelete(id: string, titulo: string) {
    if (!confirm(`Apagar "${titulo}"?`)) return
    setTarefas(prev => prev.filter(t => t.id !== id))
    await fetch(`/api/tarefas/${id}`, { method: 'DELETE' })
  }

  const visíveis = filtro === 'TODAS' ? tarefas : tarefas.filter(t => effectiveStatus(t) === filtro)
  const counts: Record<string, number> = { TODAS: tarefas.length }
  STATUS_ORDER.forEach(s => { counts[s] = tarefas.filter(t => effectiveStatus(t) === s).length })

  return (
    <main className="crm-v ft tf">
      <div className="cv-fundo" aria-hidden />
      <RailCrm ativo="/tarefas" itens={RAIL} />

      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>Tarefas</h1>
              <p>Gestão · <b>Dia a dia</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <div className="cv-user"><span>RM</span><div><b>Rui M.</b><small>RL Photo.Video</small></div></div>
        </header>

        <section className="ft-hero">
          <h2>Diz o que tens para fazer</h2>
          <p>Grava em voz alta e a tarefa aparece escrita, com o prazo, pronta a confirmar.</p>
          <div className="tf-acoes">
            <GravarTarefa onTexto={receberVoz} onInicio={() => { setShowForm(false); setDito('') }} />
            <button type="button" className="cv-btn" onClick={() => showForm ? fecharForm() : setShowForm(true)}>{showForm ? 'Fechar' : '+ Nova tarefa'}</button>
          </div>
        </section>

        {/* ── Nova tarefa ── */}
        {showForm && (
          <form ref={formRef} className="cv-panel tf-form" onSubmit={e => { e.preventDefault(); handleCreate() }}>
            <div className="cv-ph">
              <h2>{dito ? 'Confirma a tarefa' : 'Nova tarefa'}</h2>
              <button type="button" className="cv-sq" onClick={fecharForm} aria-label="Fechar">✕</button>
            </div>
            {dito && <p className="tf-dito"><b>Ouvi:</b> {dito}</p>}
            <label><span className="tf-rot">Título</span>
              <input className="tf-campo" value={novoTitulo} onChange={e => setNovoTitulo(e.target.value)} placeholder="Ex.: Enviar as fotos à Ana" />
            </label>
            <label><span className="tf-rot">Descrição (opcional)</span>
              <textarea className="tf-campo" value={novoDesc} onChange={e => setNovoDesc(e.target.value)} rows={2} />
            </label>
            <div className="tf-dois">
              <label><span className="tf-rot">Prazo</span>
                <input type="date" className="tf-campo" value={novoPrazo} onChange={e => setNovoPrazo(e.target.value)} />
              </label>
              <label><span className="tf-rot">Estado</span>
                <select className="tf-campo" value={novoStatus} onChange={e => setNovoStatus(e.target.value as Status)}>
                  {STATUS_ORDER.map(s => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
                </select>
              </label>
            </div>
            <span className="tf-rot">Atribuir a membros (opcional)</span>
            <Membros lista={freelancers} escolhidos={novoAssign} onToggle={toggleNovoMember} />
            {erroCriar && <p className="ft-erro" role="alert" style={{ margin: '14px 0 0' }}>{erroCriar}</p>}
            <div className="tf-fim">
              {novoAssign.size > 0 && <small>{novoAssign.size === 1 ? 'Vai receber email 1 membro' : `Vão receber email ${novoAssign.size} membros`}</small>}
              <button type="button" className="cv-btn" onClick={fecharForm}>Cancelar</button>
              <button type="submit" className="cv-btn ouro" disabled={!novoTitulo.trim() || saving}>
                {saving ? 'A criar…' : novoAssign.size > 0 ? `Criar e enviar (${novoAssign.size})` : 'Criar tarefa'}
              </button>
            </div>
          </form>
        )}

        {createDone && (
          <p className="tf-ok" role="status">
            Tarefa <b>{createDone.titulo}</b> criada{createDone.nomes.length > 0 ? ` e enviada por email a ${createDone.nomes.join(', ')}` : ''}.
          </p>
        )}

        {/* ── Separadores ── */}
        <div className="tf-abas">
          <button type="button" className={aba === 'tarefas' ? 'on' : ''} onClick={() => setAba('tarefas')}>Tarefas<small>{loading && !tarefas.length ? '…' : tarefas.filter(x => x.status !== 'CONCLUIDA').length}</small></button>
          <button type="button" className={aba === 'contratos' ? 'on' : ''} onClick={() => setAba('contratos')}>Contratos por assinar<small>{contratos?.length ?? '…'}</small></button>
        </div>

        {aba === 'contratos' && (
          contratos === null
            ? <p className="cv-panel cv-vazio">A carregar…</p>
            : <div className="tf-contratos"><ContratosPorAssinarLista contratos={contratos} /></div>
        )}

        {aba === 'tarefas' && (
          <>
            <div className="cv-filtros">
              <div className="cv-chips">
                {(['TODAS', ...STATUS_ORDER] as (Status | 'TODAS')[]).map(f => (
                  <button key={f} type="button" onClick={() => setFiltro(f)} className={`cv-chip ft-chip${filtro === f ? ' on' : ''}`}>
                    {f !== 'TODAS' && <i style={{ background: STATUS_CONFIG[f].cor }} />}
                    {f === 'TODAS' ? 'Todas' : STATUS_CONFIG[f].label} <b>{counts[f] ?? 0}</b>
                  </button>
                ))}
              </div>
            </div>

            {loading && !tarefas.length ? <p className="cv-panel cv-vazio">A carregar…</p>
              : visíveis.length === 0 && <p className="cv-panel cv-vazio">Sem tarefas</p>}

            <div className="tf-lista">
              {visíveis.map(t => {
                const effStatus = effectiveStatus(t)
                const cfg = STATUS_CONFIG[effStatus]
                const overdue = isOverdue(t.data_prazo, effStatus)
                const atRisk = !overdue && isAtRisk(t.data_prazo, effStatus)
                const daysLeft = workingDaysUntil(t.data_prazo) ?? 0
                const deNoivos = t.id.startsWith('noivos_msg::')
                const envios = Array.isArray(t.assigned_to) ? t.assigned_to : []
                const respostas = envios.filter(e => e.resposta && e.resposta.trim().length > 0)

                if (editId === t.id) return (
                  <form key={t.id} className="cv-panel" onSubmit={e => { e.preventDefault(); handleEditSave(t) }}>
                    <label><span className="tf-rot" style={{ marginTop: 0 }}>Título</span><input className="tf-campo" value={editTitulo} onChange={e => setEditTitulo(e.target.value)} /></label>
                    <label><span className="tf-rot">Descrição (opcional)</span><textarea className="tf-campo" rows={3} value={editDesc} onChange={e => setEditDesc(e.target.value)} /></label>
                    <label><span className="tf-rot">Prazo</span><input type="date" className="tf-campo" value={editPrazo} onChange={e => setEditPrazo(e.target.value)} /></label>
                    <div className="tf-fim">
                      <button type="button" className="cv-btn" onClick={() => setEditId(null)}>Cancelar</button>
                      <button type="submit" className="cv-btn ouro" disabled={editSaving || !editTitulo.trim()}>{editSaving ? 'A guardar…' : 'Guardar'}</button>
                    </div>
                  </form>
                )

                return (
                  <article key={t.id} className={`cv-panel tf-cartao${effStatus === 'CONCLUIDA' ? ' feita' : ''}`}>
                    <div>
                      <h3>{t.titulo}</h3>
                      {t.descricao && <Descricao texto={t.descricao} />}

                      {/* Quem recebeu por email */}
                      {envios.length > 0 && (
                        <p className="tf-enviada">Enviada a
                          {envios.map(e => (
                            <span key={e.freelancer_id} title={`${e.email ?? ''} · ${fmtDate(e.enviado_em.split('T')[0]) ?? ''}`}>{e.nome}{e.resposta?.trim() ? ' · respondeu' : ''}</span>
                          ))}
                        </p>
                      )}

                      <div className="tf-meta">
                        {/* Roda entre estados; em Aguarda aprovação, um clique aprova e conclui */}
                        <button type="button" className="tf-estado"
                          title={effStatus === 'RESPONDIDA' ? 'Aprovar e concluir' : 'Mudar o estado'}
                          onClick={() => handleStatusChange(t, effStatus === 'RESPONDIDA' ? 'CONCLUIDA' : STATUS_ORDER[(STATUS_ORDER.indexOf(effStatus) + 1) % STATUS_ORDER.length])}>
                          <i style={{ background: cfg.cor }} />{cfg.label}
                        </button>
                        {t.data_prazo && <span>{fmtDate(t.data_prazo)}</span>}
                        {overdue && <span className="tf-atraso">{daysLeft ? `Atrasada ${dias(Math.abs(daysLeft))}` : 'Atrasada'}</span>}
                        {atRisk && <span className="tf-perto">{t.data_prazo === hojeISO() ? 'É hoje' : daysLeft === 0 ? 'Este fim de semana' : `${daysLeft === 1 ? 'Falta' : 'Faltam'} ${dias(daysLeft)}`}</span>}
                      </div>
                    </div>

                    <div className="tf-lado">
                      {deNoivos
                        ? t.status !== 'CONCLUIDA' && replyId !== t.id && <button type="button" className="cv-btn ouro" onClick={() => { setReplyId(t.id); setReplyText('') }}>Responder</button>
                        : assignId !== t.id && <button type="button" className="cv-btn" onClick={() => openAssign(t)}>Enviar</button>}
                      {!deNoivos && <button type="button" className="cv-sq" onClick={() => openEdit(t)} title="Editar" aria-label={`Editar ${t.titulo}`}><Icone d={ICONES.editar} /></button>}
                      <button type="button" className="cv-sq apagar" onClick={() => handleDelete(t.id, t.titulo)} title="Apagar" aria-label={`Apagar ${t.titulo}`}><Icone d={ICONES.apagar} /></button>
                    </div>

                    {/* Respostas dos membros */}
                    {respostas.length > 0 && effStatus !== 'CONCLUIDA' && (
                      <div className="tf-dentro">
                        <b>{respostas.length > 1 ? 'Respostas dos membros' : 'Resposta do membro'}</b>
                        {respostas.map(e => (
                          <p key={e.freelancer_id} className="tf-resposta"><small>{e.nome}{e.respondida_em ? ` · ${fmtDate(e.respondida_em.split('T')[0])}` : ''}</small>{e.resposta}</p>
                        ))}
                        <div className="tf-fim"><button type="button" className="cv-btn ouro" onClick={() => handleStatusChange(t, 'CONCLUIDA')}>Aprovar e concluir</button></div>
                      </div>
                    )}

                    {/* Enviar a membros da equipa */}
                    {assignId === t.id && (
                      <div className="tf-dentro">
                        <b>Enviar tarefa por email</b>
                        <Membros lista={freelancers} escolhidos={assignSelection} onToggle={toggleMember} />
                        <div className="tf-fim">
                          <button type="button" className="cv-btn" disabled={assignSending} onClick={() => { setAssignId(null); setAssignSelection(new Set()) }}>Cancelar</button>
                          <button type="button" className="cv-btn ouro" disabled={assignSending || assignSelection.size === 0} onClick={() => handleSendToMembers(t)}>
                            {assignSending ? 'A enviar…' : `Enviar${assignSelection.size > 0 ? ` (${assignSelection.size})` : ''}`}
                          </button>
                        </div>
                      </div>
                    )}

                    {assignDone?.tarefaId === t.id && (
                      <p className={assignDone.nomes.length > 0 ? 'tf-ok' : 'ft-erro'} role="status" style={{ gridColumn: '1/-1', margin: '8px 0 0' }}>
                        {assignDone.nomes.length > 0 ? `Tarefa enviada por email a ${assignDone.nomes.join(', ')}.` : 'O email não foi enviado. Tenta outra vez.'}
                      </p>
                    )}

                    {/* Responder aos noivos */}
                    {deNoivos && replyId === t.id && (
                      <div className="tf-dentro">
                        <b>Responder aos noivos por email</b>
                        <textarea className="tf-campo" value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Escreve a tua resposta…" rows={4} maxLength={3000} autoFocus />
                        <div className="tf-fim">
                          <button type="button" className="cv-btn" disabled={replySending} onClick={() => { setReplyId(null); setReplyText('') }}>Cancelar</button>
                          <button type="button" className="cv-btn ouro" disabled={replySending || !replyText.trim()} onClick={() => handleSendReply(t.id)}>{replySending ? 'A enviar…' : 'Enviar e concluir'}</button>
                        </div>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </>
        )}
      </div>
    </main>
  )
}
