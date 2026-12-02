'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseAdmin'
import { SITE_URL, linkPublico } from '@/lib/site-url'
import { MOTIVOS_NAO_FECHOU, colunaDe, whatsappLink, mensagemOpiniao, EVENTO_OPINIAO, linkOpiniao, EVENTO_NPS, linkNps, mensagemNps } from '@/lib/crm'
import { PERGUNTAS, respostaTexto, tituloSimples, type Respostas } from '@/lib/opiniao'
import { PERGUNTAS_NPS, respostaTextoNps, tituloSimplesNps, type RespostasNps } from '@/lib/nps'
import SeloQualificacao from '@/app/components/SeloQualificacao'
import { NOMES_PROPOSTAS, PROPOSTA_OPCIONAL, ofertaDaProposta } from '@/lib/crm'
import { gerarPropostasAuto } from '@/lib/propostasAuto'
import RelatorioReuniao, { ANALISE_COLS, type Analise } from '../analises/RelatorioReuniao'

const MEET_LINK = 'https://meet.google.com/dih-etvh-xkh'
const MAPS_LINK = 'https://www.google.com/maps/place/RL+Photo.Video+(Casamentos,Batizados,Eventos)/@38.634382,-8.9147077,212m/data=!3m2!1e3!4b1!4m6!3m5!1s0xd19414ebaa9e467:0x1d9b63c70ffe06a!8m2!3d38.634381!4d-8.914064!16s%2Fg%2F11w219lx62?authuser=0&entry=ttu&g_ep=EgoyMDI2MDQxMi4wIKXMDSoASAFQAw%3D%3D'

const statusColor: Record<string, string> = {
  'Fechou': 'bg-green-500/20 text-green-400 border-green-500/40',
  'Negociação': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40',
  'Follow Up 1': 'bg-amber-500/20 text-amber-400 border-amber-500/40',
  'Follow Up 2': 'bg-amber-600/20 text-amber-500 border-amber-600/40',
  'Follow Up 3': 'bg-orange-600/20 text-orange-500 border-orange-600/40',
  'Por Contactar': 'bg-red-500/20 text-red-400 border-red-500/40',
  'Contactado': 'bg-blue-500/20 text-blue-400 border-blue-500/40',
  'Reunião Agendada': 'bg-purple-500/20 text-purple-400 border-purple-500/40',
  'NÃO FECHOU': 'bg-gray-500/20 text-gray-400 border-gray-500/40',
  'Agendar Reunião': 'bg-orange-500/20 text-orange-400 border-orange-500/40',
  'Sem resposta': 'bg-gray-500/20 text-gray-300 border-gray-500/40',
  'Encerrado': 'bg-gray-700/20 text-gray-500 border-gray-700/40',
  'Cancelado': 'bg-red-900/20 text-red-600 border-red-900/40',
  'Iniciar': 'bg-white/10 text-white/50 border-white/20',
}

const leadColor: Record<string, string> = {
  'Alta': 'bg-red-500/20 text-red-400 border-red-500/40',
  'Médio': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40',
  'Baixa': 'bg-green-500/20 text-green-400 border-green-500/40',
}

const STATUSES = ['Por Contactar','Iniciar','Contactado','Agendar Reunião','Reunião Agendada','Negociação','Follow Up 1','Follow Up 2','Follow Up 3','Fechou','NÃO FECHOU','Sem resposta','Encerrado','Cancelado']
const PRIORIDADES = ['Alta','Médio','Baixa']
const COMO_CHEGOU_OPTIONS = ['','Instagram','Facebook','Instagram/Facebook','WebSite','Casamentos.pt','Indicação','Newsletter']

type Contact = Record<string, string>

function F({ label, name, value, onChange, type = 'text', placeholder = '' }: {
  label: string; name: string; value: string; onChange: (k: string, v: string) => void
  type?: string; placeholder?: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs tracking-widest text-white/30 uppercase">{label}</label>
      <input
        type={type}
        value={value ?? ''}
        onChange={e => onChange(name, e.target.value)}
        placeholder={placeholder}
        className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/50"
      />
    </div>
  )
}

function S({ label, name, value, onChange, options }: {
  label: string; name: string; value: string; onChange: (k: string, v: string) => void; options: string[]
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs tracking-widest text-white/30 uppercase">{label}</label>
      <select
        value={value ?? ''}
        onChange={e => onChange(name, e.target.value)}
        className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/50"
      >
        {options.map(o => <option key={o} value={o} className="bg-zinc-900">{o || '— Selecionar —'}</option>)}
      </select>
    </div>
  )
}


export default function ClientePage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [form, setForm] = useState<Contact>({})
  const [original, setOriginal] = useState<Contact>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [historico, setHistorico] = useState<{ id: string; status_de: string | null; status_para: string | null; evento: string | null; created_at: string }[]>([])

  const loadHistorico = () => {
    supabase.from('crm_status_history').select('id,status_de,status_para,evento,created_at')
      .eq('contact_id', id).order('created_at', { ascending: false }).limit(50)
      .then(({ data }) => setHistorico(data ?? []))
  }
  useEffect(() => { loadHistorico() }, [id])

  // Relatório(s) final(ais) da reunião, gerados a partir da gravação
  const [analises, setAnalises] = useState<Analise[]>([])
  useEffect(() => {
    supabase.from('crm_analises_reuniao').select(ANALISE_COLS)
      .eq('contact_id', id).order('data_reuniao', { ascending: false })
      .then(({ data }) => setAnalises((data ?? []) as Analise[]))
  }, [id])

  // Opiniões deixadas no formulário público /opiniao (noivos que não fecharam)
  const [opinioes, setOpinioes] = useState<{ id: string; texto: string | null; respostas: Respostas | null; created_at: string }[]>([])
  const [linkOpiniaoCopiado, setLinkOpiniaoCopiado] = useState(false)
  // NPS (0 a 10) deixado no /nps por quem fechou
  const [nps, setNps] = useState<{ id: string; nota: number; porque: string | null; respostas: RespostasNps | null; indicacao_nome: string | null; indicacao_contacto: string | null; created_at: string }[]>([])
  const [linkNpsCopiado, setLinkNpsCopiado] = useState(false)
  useEffect(() => {
    supabase.from('crm_nps').select('id,nota,porque,respostas,indicacao_nome,indicacao_contacto,created_at')
      .eq('contact_id', id).order('created_at', { ascending: false })
      .then(({ data }) => setNps(data ?? []))
  }, [id])
  useEffect(() => {
    supabase.from('crm_opinioes').select('id,texto,respostas,created_at')
      .eq('contact_id', id).order('created_at', { ascending: false })
      .then(({ data }) => setOpinioes(data ?? []))
  }, [id])

  useEffect(() => {
    supabase.from('crm_contacts').select('*').eq('id', id).single().then(({ data }) => {
      if (!data) { router.push('/crm'); return }
      setForm(data)
      setOriginal(data)
      // Inicializar pageTipo aqui (não no useEffect do page_content, para evitar resets)
      const pc = typeof data.page_content === 'string'
        ? JSON.parse(data.page_content || '{}')
        : (data.page_content || {})
      if (pc?.tipo === 'batizado' || pc?.tipo === 'casamento') setPageTipo(pc.tipo)
      setLoading(false)
    })
  }, [id])

  const set = (k: string, v: string) => {
    setSaved(false)
    setForm(f => ({ ...f, [k]: v }))
  }

  const handleSave = async () => {
    setSaving(true)
    // Buscar campos críticos do DB para não os sobrescrever se estiverem vazios no form
    const { data: current } = await supabase
      .from('crm_contacts')
      .select('reuniao_data,reuniao_hora,reuniao_tipo,reuniao_link,reuniao_enviada_at,page_token,page_publicada,page_views,page_confirmacao')
      .eq('id', id)
      .single()

    const pc = typeof form.page_content === 'string'
      ? JSON.parse(form.page_content || '{}')
      : (form.page_content || {})
    const formToSave: Record<string, any> = {
      ...form,
      // Preservar campos da reunião — só sobrescreve se o form tiver valor explícito
      reuniao_data:       form.reuniao_data       || current?.reuniao_data       || null,
      reuniao_hora:       form.reuniao_hora       || current?.reuniao_hora       || null,
      reuniao_tipo:       form.reuniao_tipo       || current?.reuniao_tipo       || null,
      reuniao_link:       form.reuniao_link       || current?.reuniao_link       || null,
      reuniao_enviada_at: form.reuniao_enviada_at || current?.reuniao_enviada_at || null,
      // Preservar token e estado da página (geridos por handleTogglePage)
      page_token:         form.page_token         || current?.page_token         || null,
      page_publicada:     (form.page_publicada !== '' && form.page_publicada != null) ? Boolean(form.page_publicada) : Boolean(current?.page_publicada ?? false),
      page_views:         current?.page_views      ?? form.page_views            ?? 0,
      page_confirmacao:   current?.page_confirmacao ?? form.page_confirmacao     ?? null,
      page_content: { ...pc, propostas, extras_proposta: extrasGlobais, tipo: pageTipo },
    }
    // Campo date não aceita string vazia
    formToSave.proxima_acao_data = form.proxima_acao_data || null
    formToSave.proxima_acao = form.proxima_acao || null
    formToSave.motivo_nao_fechou = form.motivo_nao_fechou || null
    // Lead encerrada deixa de ter próxima ação pendente
    if (colunaDe(form.status) === 'encerrada') { formToSave.proxima_acao = null; formToSave.proxima_acao_data = null }
    // Reunião com dia e hora numa lead ainda nova: passa a Reunião Agendada (sai o calendário/boas-vindas, entra o portal da reunião)
    if (colunaDe(form.status) === 'nova' && formToSave.reuniao_data && formToSave.reuniao_hora) {
      formToSave.status = 'Reunião Agendada'
      formToSave.reuniao_tipo = formToSave.reuniao_tipo || 'Presencial'
    }
    // Mudança de status pela ficha reinicia a contagem de dias na coluna do CRM
    const dentroDoFollowUp = colunaDe(form.status) === 'follow' && colunaDe(original.status) === 'follow'
    if (formToSave.status !== original.status && !dentroDoFollowUp) {
      formToSave.status_updated_at = new Date().toISOString()
    }
    // Regista data_fecho automaticamente quando status = Fechou e ainda não tem
    if (form.status === 'Fechou' && !form.data_fecho) {
      formToSave.data_fecho = new Date().toISOString()
    }
    const { error } = await supabase.from('crm_contacts').update(formToSave).eq('id', id)
    if (!error) {
      // A data da reunião mudou: o painel /photo tem de refletir isso já
      if (formToSave.reuniao_data !== original.reuniao_data || formToSave.reuniao_hora !== original.reuniao_hora || formToSave.status !== original.status) {
        fetch('/api/revalidate-photo', { method: 'POST' }).catch(() => {})
      }
      setForm(formToSave)
      setOriginal(formToSave)
      if (formToSave.status !== original.status) loadHistorico()
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } else {
      alert('Erro ao guardar: ' + error.message)
    }
    setSaving(false)
  }

  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [sendingReuniao, setSendingReuniao] = useState(false)
  const [reuniaoSent, setReuniaoSent] = useState(false)
  const [togglingPage, setTogglingPage] = useState(false)
  const [copied, setCopied] = useState(false)
  const [pageTipo, setPageTipo] = useState<'casamento' | 'batizado'>('casamento')

  // ── Propostas ────────────────────────────────────────────────────────────────
  type ExtraServico = { nome: string; valor: string }
  type Proposta = { nome: string; servicos_foto: string[]; servicos_video: string[]; valor: string; notas?: string; ativa?: boolean; oferta?: string }

  const SERVICOS_FOTO = [
    '1 Fotógrafo', '2 Fotógrafos', 'Rep. Todo Evento',
    '700 Fotografias Editadas', '850 Fotografias Editadas', '1000 Fotografias Editadas',
    'Sessão Pré-Wedding', 'Sessão TTD',
    'Álbum 25×25 — 40 Fotos', 'Álbum 30×30 — 60 Fotos',
    'Foto Lembrança', 'Galerias Open',
    'Entrega por Link', 'Entrega em Pen Box', 'Deslocação',
  ]
  const SERVICOS_VIDEO = [
    '1 Videógrafo', '2 Videógrafos', 'Rep. Todo Evento',
    'Vídeo até 20 min | Full HD', 'Deslocação',
    'Sessão Pré-Wedding', 'Sessão TTD',
    'Drone', 'Same Day Edit', 'Trailer', 'Teaser',
    'Relive Wedding', 'Entrega por Link', 'Entrega em Pen Box',
    'Qualidade Full HD', 'Qualidade 4K',
  ]
  const EXTRAS_OPTIONS = [
    '1 Fotógrafo', '2 Fotógrafos', 'Sessão Pré-Wedding', 'Sessão TTD',
    'Álbum 25×25 — 40 Fotos', 'Álbum 30×30 — 60 Fotos',
    'Foto Lembrança', 'Galerias Open', 'Entrega por Link', 'Entrega em Pen Box', 'Deslocação',
    '1 Videógrafo', '2 Videógrafos', 'Drone', 'Same Day Edit', 'Trailer', 'Teaser',
    'Relive Wedding', 'Vídeo até 20 min | Full HD', 'Vídeos Originais',
  ]

  const DEFAULT_PROPOSTAS: Proposta[] = [
    { nome: NOMES_PROPOSTAS[0], servicos_foto: [], servicos_video: [], valor: '' },
    { nome: NOMES_PROPOSTAS[1], servicos_foto: [], servicos_video: [], valor: '' },
    { nome: NOMES_PROPOSTAS[2], servicos_foto: [], servicos_video: [], valor: '' },
    // 4.ª proposta opcional: só aparece aos noivos quando "ativa"
    { nome: PROPOSTA_OPCIONAL, ativa: false, valor: '',
      servicos_foto: ['1 Fotógrafo', 'Rep. Todo Evento', '700 Fotografias Editadas', 'Entrega por Link'],
      servicos_video: ['1 Videógrafo', 'Rep. Todo Evento', 'Vídeo até 20 min | Full HD', 'Entrega por Link'] },
  ]
  // Leads antigas só têm 3 propostas: acrescenta a opcional (desligada)
  const completarPropostas = (ps?: Proposta[] | null): Proposta[] =>
    !ps ? DEFAULT_PROPOSTAS : ps.length >= DEFAULT_PROPOSTAS.length ? ps : [...ps, ...DEFAULT_PROPOSTAS.slice(ps.length)]
  const [propostas, setPropostas] = useState<Proposta[]>(DEFAULT_PROPOSTAS)
  const [extrasGlobais, setExtrasGlobais] = useState<ExtraServico[]>([])
  const [propostaOpen, setPropostaOpen] = useState<Record<number, boolean>>({ 0: true, 1: false, 2: false })
  const [savingPropostas, setSavingPropostas] = useState(false)
  const [savedPropostas, setSavedPropostas] = useState(false)
  const [propostaPassword, setPropostaPassword] = useState('')
  // Comentário das propostas automáticas ("Porque fiz assim"), gravado com as propostas
  type ComentarioAuto = { linhas: string[]; em: string; recomendada: number }
  const [comentarioAuto, setComentarioAuto] = useState<ComentarioAuto | null>(null)

  const gerarAuto = () => {
    const temServicos = propostas.slice(0, 3).some(p => p.servicos_foto.length + p.servicos_video.length > 0)
    if (temServicos && !confirm('Isto substitui a BASIC, a ESSENCIAL e a SIGNATURE atuais. Continuar? (Só fica gravado quando carregares em Guardar propostas.)')) return
    const r = gerarPropostasAuto(form, catalogo)
    // A DOCUMENTAL (4.ª) fica como está; as notas que já existiam mantêm-se
    setPropostas(prev => [...r.propostas.map((p, i) => ({ ...p, notas: prev[i]?.notas })), ...prev.slice(3)])
    setPropostaOpen({ 0: true, 1: true, 2: true })
    setComentarioAuto({ linhas: r.comentario, em: new Date().toISOString(), recomendada: r.recomendada })
  }

  // Disponibilidade: eventos já marcados no mesmo dia (eventos_2026, a mesma fonte do Novo Lead)
  const [noMesmoDia, setNoMesmoDia] = useState<{ cliente: string; local: string }[] | null>(null)
  useEffect(() => {
    const dia = (form.data_casamento || '').slice(0, 10)
    if (!dia) { setNoMesmoDia(null); return }
    // O casamento deste casal (quando já fechou) não conta: compara os nomes sem maiúsculas, acentos nem "&"
    const norm = (s: string) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' e ').replace(/\s+/g, ' ').trim()
    const proprio = norm(form.nome || '')
    supabase.from('eventos_2026').select('cliente, referencia, local').eq('data_evento', dia)
      .then(({ data }) => setNoMesmoDia((data || [])
        .filter(e => !proprio || norm(e.cliente || '') !== proprio)
        .map(e => ({ cliente: (e.cliente || e.referencia || 'Evento').trim(), local: (e.local || '').trim() }))))
  }, [form.data_casamento, form.nome])

  const originalPc = typeof original.page_content === 'string'
    ? JSON.parse(original.page_content || '{}')
    : (original.page_content || {})
  const propostasDirty = JSON.stringify(propostas) !== JSON.stringify(completarPropostas(originalPc.propostas))
  const extrasDirty    = JSON.stringify(extrasGlobais) !== JSON.stringify(originalPc.extras_proposta ?? [])
  const tipoDirty      = pageTipo !== ((originalPc.tipo as string) || 'casamento')
  const isDirty = JSON.stringify(form) !== JSON.stringify(original) || propostasDirty || extrasDirty || tipoDirty

  useEffect(() => {
    if (!form.page_content) return
    const pc = typeof form.page_content === 'string' ? JSON.parse(form.page_content) : form.page_content
    if (pc?.propostas) setPropostas(completarPropostas(pc.propostas))
    if (pc?.extras_proposta?.length > 0) {
      setExtrasGlobais(pc.extras_proposta)
    } else {
      // Migrar extras do formato antigo (por proposta) para secção partilhada
      const primeiraComExtras = (pc?.propostas || []).find((p: any) => p.extras?.length > 0)
      if (primeiraComExtras?.extras) setExtrasGlobais(primeiraComExtras.extras)
    }
    if (pc?.proposta?.password !== undefined) setPropostaPassword(pc.proposta.password)
    if (pc?.propostas_auto?.linhas) setComentarioAuto(pc.propostas_auto)
    // Nota: pageTipo NÃO é inicializado aqui para evitar reset ao chamar setForm
    // É inicializado no useEffect de carregamento e controlado por handleSetTipo
  }, [form.page_content])

  const handleSavePropostas = async (lista: Proposta[] = propostas) => {
    setSavingPropostas(true)
    const pc = typeof form.page_content === 'string'
      ? JSON.parse(form.page_content || '{}')
      : (form.page_content || {})
    const newPc = { ...pc, propostas: lista, extras_proposta: extrasGlobais, proposta: { ...(pc.proposta || {}), password: propostaPassword }, tipo: pageTipo }
    // Propostas automáticas: guarda o comentário e marca a recomendada (a que cabe no teto)
    if (comentarioAuto) {
      newPc.propostas_auto = comentarioAuto
      if (!pc.propostas_auto || pc.propostas_auto.em !== comentarioAuto.em) {
        newPc.propostaPage = { ...(pc.propostaPage || {}), propostaAtiva: comentarioAuto.recomendada }
      }
    }
    const { error } = await supabase.from('crm_contacts').update({ page_content: newPc }).eq('id', id)
    if (!error) {
      setForm((f: Contact) => ({ ...f, page_content: newPc }))
      setOriginal((f: Contact) => ({ ...f, page_content: newPc }))
      setSavedPropostas(true)
      setTimeout(() => setSavedPropostas(false), 2500)
    } else {
      alert('Erro ao guardar propostas: ' + error.message)
    }
    setSavingPropostas(false)
    return !error
  }

  // Gerar Proposta: guarda sempre as propostas (incluindo as notas) antes de abrir
  // o PDF, porque o PDF e renderizado no servidor a partir do que esta na BD.
  const [gerandoProposta, setGerandoProposta] = useState(false)
  const handleGerarProposta = async () => {
    setGerandoProposta(true)
    // Abre a janela ja aqui (sincrono) para nao ser bloqueada pelo browser
    const win = window.open('', '_blank')
    const ok = await handleSavePropostas()
    setGerandoProposta(false)
    if (!ok) { win?.close(); return }
    // portal=1: em vez do PDF, abre o portal do cliente com a proposta desdobrada
    const url = `/crm/${id}/proposta-pdf?portal=1`
    if (win) win.location.href = url
    else window.open(url, '_blank')
  }

  // Reverter Proposta: retira o botao do PDF do portal da reuniao (o link deixa de
  // ficar visivel para o cliente) para se poder gerar uma proposta nova.
  const [revertendoProposta, setRevertendoProposta] = useState(false)
  const [confirmReverter, setConfirmReverter] = useState(false)
  const handleReverterProposta = async () => {
    if (!confirmReverter) {
      setConfirmReverter(true)
      setTimeout(() => setConfirmReverter(false), 4000)
      return
    }
    setRevertendoProposta(true)
    const { error } = await supabase.from('crm_contacts').update({ proposta_pdf_url: null }).eq('id', id)
    if (error) {
      alert('Erro ao reverter proposta: ' + error.message)
    } else {
      setForm((f: Contact) => ({ ...f, proposta_pdf_url: '' }))
      setOriginal((f: Contact) => ({ ...f, proposta_pdf_url: '' }))
    }
    setConfirmReverter(false)
    setRevertendoProposta(false)
  }

  const setProposta = (pi: number, key: keyof Proposta, value: string | boolean) => {
    setPropostas(prev => prev.map((p, i) => i === pi ? { ...p, [key]: value } : p))
  }
  const toggleServico = (pi: number, campo: 'servicos_foto' | 'servicos_video', servico: string) => {
    setPropostas(prev => prev.map((p, i) => {
      if (i !== pi) return p
      const atual = p[campo] || []
      const has = atual.includes(servico)
      return { ...p, [campo]: has ? atual.filter(s => s !== servico) : [...atual, servico] }
    }))
  }
  // Lista de serviços partilhada por todas as leads (tabela crm_servicos_catalogo),
  // editável aqui com o botão "Editar" de cada coluna. As listas acima são o fallback.
  type Catalogo = { foto: string[]; video: string[] }
  const [catalogo, setCatalogo] = useState<Catalogo>({ foto: SERVICOS_FOTO, video: SERVICOS_VIDEO })
  useEffect(() => {
    fetch('/api/crm-servicos').then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.foto && d?.video) setCatalogo({ foto: d.foto, video: d.video }) })
      .catch(() => {})
  }, [])
  const guardarCatalogo = async (tipo: 'foto' | 'video', lista: string[], renomeado?: [string, string]) => {
    const anterior = catalogo
    const novo = { ...catalogo, [tipo]: lista }
    setCatalogo(novo)
    // Renomear também atualiza as propostas desta lead que já o tinham escolhido
    if (renomeado) {
      const campo = tipo === 'foto' ? 'servicos_foto' : 'servicos_video'
      setPropostas(prev => prev.map(p => ({ ...p, [campo]: (p[campo] || []).map(s => s === renomeado[0] ? renomeado[1] : s) })))
    }
    const res = await fetch('/api/crm-servicos', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(novo),
    }).catch(() => null)
    if (!res?.ok) { setCatalogo(anterior); alert('Não foi possível guardar a lista de serviços.') }
  }

  const toggleExtraGlobal = (nome: string) => {
    setExtrasGlobais(prev => {
      const has = prev.some(e => e.nome === nome)
      return has ? prev.filter(e => e.nome !== nome) : [...prev, { nome, valor: '' }]
    })
  }
  const setExtraValorGlobal = (nome: string, valor: string) => {
    setExtrasGlobais(prev => prev.map(e => e.nome === nome ? { ...e, valor } : e))
  }

  const handleEnviarReuniao = async () => {
    if (!form.reuniao_data || !form.reuniao_hora) {
      alert('Preenche a data e hora da reunião.')
      return
    }
    const tipo = form.reuniao_tipo || 'Presencial'
    const link = tipo === 'Videochamada' ? MEET_LINK : MAPS_LINK
    setSendingReuniao(true)
    const { error } = await supabase.from('crm_contacts').update({
      reuniao_data: form.reuniao_data,
      reuniao_hora: form.reuniao_hora,
      reuniao_tipo: tipo,
      reuniao_link: link,
      status: 'Reunião Agendada',
      status_updated_at: new Date().toISOString(),
      reuniao_enviada_at: new Date().toISOString(),
    }).eq('id', id)
    if (!error) {
      const enviadaAt = new Date().toISOString()
      // Faz o painel /photo mostrar já a reunião nos Próximos 30 dias
      fetch('/api/revalidate-photo', { method: 'POST' }).catch(() => {})
      setForm(f => ({ ...f, status: 'Reunião Agendada', reuniao_tipo: tipo, reuniao_link: link, reuniao_enviada_at: enviadaAt }))
      setOriginal(f => ({ ...f, status: 'Reunião Agendada', reuniao_data: form.reuniao_data, reuniao_hora: form.reuniao_hora, reuniao_tipo: tipo, reuniao_link: link, reuniao_enviada_at: enviadaAt }))
      // Enviar email ao cliente se tiver email
      if (form.email) {
        fetch('/api/send-reuniao-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email:        form.email,
            nome:         form.nome,
            reuniao_data: form.reuniao_data,
            reuniao_hora: form.reuniao_hora,
            reuniao_tipo: tipo,
            reuniao_link: link,
            page_token:   form.page_token || null,
            page_tipo:    pageTipo,
          }),
        }).catch(() => {})
      }
      setReuniaoSent(true)
      setTimeout(() => setReuniaoSent(false), 3000)
    } else {
      alert('Erro ao guardar reunião: ' + error.message)
    }
    setSendingReuniao(false)
  }

  const handleSetTipo = async (tipo: 'casamento' | 'batizado') => {
    setPageTipo(tipo)
    const pc = typeof form.page_content === 'string'
      ? JSON.parse(form.page_content || '{}')
      : (form.page_content || {})
    const newPc = { ...pc, tipo }
    await supabase.from('crm_contacts').update({ page_content: newPc }).eq('id', id)
    setForm((f: Contact) => ({ ...f, page_content: newPc }))
    setOriginal((f: Contact) => ({ ...f, page_content: newPc }))
  }

  // Autorização dos noivos para gravar a reunião (pedida pelo Rui no início da reunião).
  // Fica em page_content.gravacao_reuniao: { autorizada, em }. Tocar no botão ativo volta a "por perguntar".
  const pcAtual = typeof form.page_content === 'string' ? JSON.parse(form.page_content || '{}') : (form.page_content || {})
  const gravacaoReuniao: { autorizada: boolean; em: string } | null = pcAtual.gravacao_reuniao ?? null
  const handleGravacao = async (autorizada: boolean) => {
    const pc = typeof form.page_content === 'string' ? JSON.parse(form.page_content || '{}') : (form.page_content || {})
    const newPc = { ...pc }
    if (pc.gravacao_reuniao?.autorizada === autorizada) delete newPc.gravacao_reuniao
    else newPc.gravacao_reuniao = { autorizada, em: new Date().toISOString() }
    const { error } = await supabase.from('crm_contacts').update({ page_content: newPc }).eq('id', id)
    if (error) return alert('Não foi possível guardar a autorização de gravação.')
    setForm((f: Contact) => ({ ...f, page_content: newPc }))
    setOriginal((f: Contact) => ({ ...f, page_content: newPc }))
  }

  const handleTogglePage = async (publish: boolean) => {
    setTogglingPage(true)
    const res = await fetch('/api/lead-page/toggle-publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, publish }),
    })
    const data = await res.json()
    if (data.token) {
      setForm(f => ({ ...f, page_publicada: publish ? 'true' : '', page_token: data.token }))
      setOriginal(f => ({ ...f, page_publicada: publish ? 'true' : '', page_token: data.token }))
    }
    setTogglingPage(false)
  }

  const handleCopyLink = () => {
    const prefix = pageTipo === 'batizado' ? 'b' : 'r'
    const url = linkPublico(`/${prefix}/${form.page_token}`)
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDelete = async () => {
    if (!confirmDelete) { setConfirmDelete(true); return }
    setDeleting(true)
    // Arquivar no Notion primeiro (evita que o sync a recrie)
    if (form.notion_id) {
      fetch('/api/archive-notion-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notion_id: form.notion_id }),
      }).catch(() => {})
    }
    const { error } = await supabase.from('crm_contacts').delete().eq('id', id)
    if (!error) {
      router.push('/crm')
    } else {
      alert('Erro ao apagar: ' + error.message)
      setDeleting(false)
    }
  }

  if (loading) return (
    <main className="min-h-screen px-4 py-10 max-w-3xl mx-auto">
      <div className="text-center py-20 text-white/30 tracking-widest text-sm">A CARREGAR...</div>
    </main>
  )

  // Resumo do topo (cartão de vidro, como o do CRM)
  const dataCas = form.data_casamento ? new Date(`${form.data_casamento.slice(0, 10)}T12:00:00`) : null
  const resumo = [
    { l: 'Data', v: dataCas ? dataCas.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' }) : 'A definir' },
    { l: 'Local', v: (form.local_casamento || '').trim() || 'A definir' },
    { l: 'Convidados', v: String(form.num_convidados || '').trim() || '—' },
    { l: 'Orçamento', v: (form.orcamento || '').trim() || '—' },
  ]

  return (
    <main className="min-h-screen overflow-x-clip font-cond bg-[#070707]">

      {/* ── Topo, como o do CRM ─────────────────────────────────────────── */}
      <section className="relative min-h-[460px] lg:min-h-[58vh] flex flex-col">
        <div className="absolute inset-y-0 right-0 w-full lg:w-[62%] overflow-hidden">
          <img src={form.page_foto_url || '/crm-hero.webp'} alt="" className="absolute inset-0 w-full h-full object-cover object-[center_35%] grayscale opacity-40 lg:opacity-50" />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, #070707 0%, rgba(7,7,7,0.75) 30%, rgba(7,7,7,0.15) 70%, rgba(7,7,7,0.5) 100%)' }} />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(0deg, #070707 0%, transparent 35%, transparent 75%, rgba(7,7,7,0.6) 100%)' }} />
        </div>
        <div className="absolute top-0 bottom-0 left-6 sm:left-10 lg:left-14 w-px bg-[#C9A84C]/45" />

        <div className="relative flex-1 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-end pl-11 sm:pl-16 lg:pl-24 pr-5 sm:pr-16 pt-14 lg:pt-8 pb-10 lg:pb-14">
          <div className="min-w-0 flex flex-col h-full">
            <Link href="/crm" className="self-start text-[14px] text-white/45 hover:text-[#C9A84C] transition-colors">‹ Voltar ao CRM</Link>
            <div className="mt-auto pt-14">
              <p className="text-[13px] sm:text-[16px] font-bold tracking-[0.5em] uppercase text-[#C9A84C]">Ficha do cliente</p>
              <h1 className="font-bold uppercase text-white leading-[0.92] text-[42px] sm:text-[72px] lg:text-[88px] mt-2 break-words">{form.nome || 'Sem nome'}</h1>
              <div className="flex items-center gap-3 mt-5 flex-wrap">
                <span className="hidden sm:block w-12 h-px bg-[#C9A84C]" />
                {form.status && (
                  <span className={`text-[12px] px-3 py-1 rounded-full border ${statusColor[form.status] ?? 'bg-white/10 text-white/50 border-white/20'}`}>
                    {form.status}
                  </span>
                )}
                {form.lead_prioridade && (
                  <span className={`text-[12px] px-3 py-1 rounded-full border ${leadColor[form.lead_prioridade] ?? 'bg-white/10 text-white/50 border-white/20'}`}>
                    Lead {form.lead_prioridade}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-7">
                <button
                  onClick={handleSave}
                  disabled={saving || !isDirty}
                  className={`inline-flex items-center gap-2 px-7 py-3 text-[14px] font-semibold tracking-[0.16em] uppercase transition-all border ${
                    saved ? 'border-green-500/40 bg-green-500/15 text-green-300' :
                    isDirty ? 'border-[#C9A84C]/70 bg-[#C9A84C]/20 hover:bg-[#C9A84C]/35 text-white' :
                    'border-white/10 bg-black/30 text-white/30 cursor-not-allowed'
                  }`}
                >
                  {saving ? 'A guardar...' : saved ? '✓ Guardado' : 'Guardar'}
                </button>
                {isDirty && <span className="text-[12px] text-[#C9A84C]/80">Alterações por guardar</span>}
              </div>
            </div>
          </div>

          <aside className="rounded-[22px] border border-[#C9A84C]/30 bg-[#111111]/80 backdrop-blur-xl p-5 shadow-[0_0_48px_-22px_rgba(201,168,76,0.5)]">
            <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-white/85">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C9A84C] shadow-[0_0_8px_#C9A84C]" />
              O dia do casal
            </p>
            <div className="grid grid-cols-2 mt-3">
              {resumo.map((x, i) => (
                <div key={x.l} className={`py-3 min-w-0 ${i % 2 === 0 ? 'pr-4 border-r border-white/[0.07]' : 'pl-4'} ${i < 2 ? 'border-b border-white/[0.07]' : ''}`}>
                  <p className="text-[11px] text-white/50">{x.l}</p>
                  <p className="font-semibold text-white text-[16px] leading-tight mt-1 truncate" title={x.v}>{x.v}</p>
                </div>
              ))}
            </div>
            {/* Disponibilidade da data: há mais algum casamento marcado nesse dia? */}
            {dataCas && noMesmoDia && (
              <div className="mt-2 pt-3 border-t border-white/[0.07]">
                {noMesmoDia.length === 0 ? (
                  <p className="flex items-center gap-2 text-[13px] font-semibold text-green-300/90">
                    <span className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_8px_#4ade80]" />
                    Data livre: nenhum outro casamento neste dia
                  </p>
                ) : (
                  <>
                    <p className="flex items-center gap-2 text-[13px] font-semibold text-amber-300">
                      <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
                      Já tens {noMesmoDia.length} {noMesmoDia.length === 1 ? 'casamento' : 'casamentos'} neste dia
                    </p>
                    <ul className="mt-1.5 flex flex-col gap-0.5">
                      {noMesmoDia.map((e, i) => (
                        <li key={i} className="text-[12px] text-white/60 truncate" title={`${e.cliente}${e.local ? ` · ${e.local}` : ''}`}>
                          {e.cliente}{e.local ? <span className="text-white/35"> · {e.local}</span> : null}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </aside>
        </div>
      </section>

      <div className="crm-ficha max-w-4xl mx-auto px-4 sm:px-8 pt-4 pb-20">
      <div className="flex flex-col gap-6">

        {/* Dados Pessoais */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase mb-1">Dados Pessoais</h2>
          <F label="Nome" name="nome" value={form.nome} onChange={set} placeholder="Ex: Ana e João" />
          <div className="grid grid-cols-2 gap-4">
            <F label="Contacto" name="contato" value={form.contato} onChange={set} placeholder="+351 9xx xxx xxx" />
            <F label="Email" name="email" value={form.email} onChange={set} type="email" placeholder="email@exemplo.com" />
          </div>
          <S label="Como Chegou" name="como_chegou" value={form.como_chegou} onChange={set} options={COMO_CHEGOU_OPTIONS} />
        </div>

        {/* Estado da Lead */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase mb-1">Estado da Lead</h2>
          <div className="grid grid-cols-2 gap-4">
            <S label="Status" name="status" value={form.status} onChange={set} options={STATUSES} />
            <S label="Lead Prioridade" name="lead_prioridade" value={form.lead_prioridade} onChange={set} options={PRIORIDADES} />
          </div>
          <F label="Data de Entrada" name="data_entrada" value={form.data_entrada} onChange={set} type="date" />
          {form.status === 'NÃO FECHOU' && (
            <S label="Motivo de não ter fechado" name="motivo_nao_fechou" value={form.motivo_nao_fechou} onChange={set}
              options={['', ...MOTIVOS_NAO_FECHOU, ...(form.motivo_nao_fechou && !MOTIVOS_NAO_FECHOU.includes(form.motivo_nao_fechou) ? [form.motivo_nao_fechou] : [])]} />
          )}
          {colunaDe(form.status) !== 'encerrada' && (
            <div className="grid grid-cols-[1fr_auto] gap-4">
              <F label="Próxima ação" name="proxima_acao" value={form.proxima_acao} onChange={set} placeholder="Ex: Ligar para saber da proposta" />
              <F label="Data" name="proxima_acao_data" value={form.proxima_acao_data} onChange={set} type="date" />
            </div>
          )}
        </div>

        {/* NPS: só para quem fechou */}
        {form.status === 'Fechou' && (
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase mb-1">NPS</h2>
          <p className="text-xs text-white/40">8 perguntas, do primeiro contacto à proposta; a última é a recomendação de 0 a 10. Com nota 7 ou mais podem indicar outros noivos (oferecemos um serviço se esses noivos fecharem).</p>
          <div className="flex flex-wrap gap-2">
            <button type="button"
              onClick={() => { navigator.clipboard.writeText(linkPublico(linkNps(id, form.nome))); setLinkNpsCopiado(true); setTimeout(() => setLinkNpsCopiado(false), 2000) }}
              className="text-xs px-4 py-2 rounded-lg border border-white/20 text-white/80 hover:border-white/50">
              {linkNpsCopiado ? 'Link copiado' : 'Copiar link'}
            </button>
            {whatsappLink(form.contato) && (
              <a target="_blank" rel="noopener noreferrer"
                href={whatsappLink(form.contato, mensagemNps(form.nome, linkPublico(linkNps(id, form.nome)))) ?? undefined}
                onClick={() => { supabase.from('crm_status_history').insert({ contact_id: id, evento: EVENTO_NPS }).then(() => loadHistorico()) }}
                className="text-xs px-4 py-2 rounded-lg border border-green-500/40 text-green-400 hover:border-green-400">
                Enviar NPS por WhatsApp
              </a>
            )}
            <a href={linkNps(id, form.nome)} target="_blank" rel="noopener noreferrer"
              className="text-xs px-4 py-2 rounded-lg border border-white/10 text-white/50 hover:border-white/30">
              Ver formulário
            </a>
          </div>
          {nps.length === 0 ? (
            <p className="text-xs text-white/30">Ainda sem resposta.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {nps.map(n => (
                <li key={n.id} className="rounded-xl border border-white/10 bg-black/30 p-4 flex gap-4 items-start">
                  <span className={`text-2xl font-semibold tabular-nums ${n.nota >= 9 ? 'text-green-400' : n.nota >= 7 ? 'text-[#C9A84C]' : 'text-red-400'}`}>{n.nota}<span className="text-xs text-white/30">/10</span></span>
                  <div className="flex-1 flex flex-col gap-2">
                    {(n.indicacao_nome || n.indicacao_contacto) && (
                      <div className="rounded-lg border border-[#C9A84C]/50 bg-[#C9A84C]/10 px-3 py-2">
                        <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#C9A84C]">Noivos indicados · já estão no CRM como lead nova (oferecer serviço se fecharem)</p>
                        <p className="text-sm text-white/90 mt-1">{n.indicacao_nome || '-'} · {n.indicacao_contacto || '-'}</p>
                      </div>
                    )}
                    {n.respostas ? (
                      <dl className="flex flex-col gap-1.5">
                        {PERGUNTAS_NPS.filter(q => q.tipo !== 'nps' && n.respostas![q.id] !== undefined).map(q => (
                          <div key={q.id}>
                            <dt className="text-[11px] text-white/40">{tituloSimplesNps(q.titulo)}</dt>
                            <dd className="text-sm text-white/85 whitespace-pre-wrap">{respostaTextoNps(q, n.respostas![q.id])}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-sm text-white/85 whitespace-pre-wrap">{n.porque || 'Sem comentário.'}</p>
                    )}
                    <p className="text-[11px] text-white/30">{new Date(n.created_at).toLocaleDateString('pt-PT')}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        )}

        {/* Formulário de opinião (noivos que não fecharam) */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase mb-1">Formulário de Opinião</h2>
          <p className="text-xs text-white/40">Link público para os noivos que não fecharam deixarem a opinião deles (as respostas chegam também por email).</p>
          <div className="flex flex-wrap gap-2">
            <button type="button"
              onClick={() => { navigator.clipboard.writeText(linkPublico(linkOpiniao(id, form.nome))); setLinkOpiniaoCopiado(true); setTimeout(() => setLinkOpiniaoCopiado(false), 2000) }}
              className="text-xs px-4 py-2 rounded-lg border border-white/20 text-white/80 hover:border-white/50">
              {linkOpiniaoCopiado ? 'Link copiado' : 'Copiar link'}
            </button>
            {whatsappLink(form.contato) && (
              <a target="_blank" rel="noopener noreferrer"
                href={whatsappLink(form.contato, mensagemOpiniao(form.nome, linkPublico(linkOpiniao(id, form.nome)))) ?? undefined}
                onClick={() => { supabase.from('crm_status_history').insert({ contact_id: id, evento: EVENTO_OPINIAO }).then(() => loadHistorico()) }}
                className="text-xs px-4 py-2 rounded-lg border border-green-500/40 text-green-400 hover:border-green-400">
                Enviar por WhatsApp
              </a>
            )}
            <a href={linkOpiniao(id, form.nome)} target="_blank" rel="noopener noreferrer"
              className="text-xs px-4 py-2 rounded-lg border border-white/10 text-white/50 hover:border-white/30">
              Ver formulário
            </a>
          </div>
          {opinioes.length === 0 ? (
            <p className="text-xs text-white/30">Ainda sem respostas.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {opinioes.map(o => (
                <li key={o.id} className="rounded-xl border border-white/10 bg-black/30 p-4">
                  {o.respostas ? (
                    <dl className="flex flex-col gap-2">
                      {PERGUNTAS.filter(p => o.respostas![p.id] !== undefined).map(p => (
                        <div key={p.id}>
                          <dt className="text-[11px] text-white/40">{tituloSimples(p.titulo)}</dt>
                          <dd className="text-sm text-white/85 whitespace-pre-wrap">{respostaTexto(p, o.respostas![p.id])}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-sm text-white/80 whitespace-pre-wrap">{o.texto}</p>
                  )}
                  <p className="mt-2 text-[11px] text-white/30">
                    {new Date(o.created_at).toLocaleString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Histórico de status */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase mb-1">Histórico de Status</h2>
          {historico.length === 0 ? (
            <p className="text-xs text-white/30">Sem mudanças registadas. O histórico começou a ser guardado a 17 set 2026.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {historico.map(h => (
                <li key={h.id} className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-white/70">
                    {h.evento ? <span className="text-green-400">{h.evento}</span> : <>
                      {h.status_de ? <><span className="text-white/35">{h.status_de}</span> → </> : <span className="text-white/35">Entrou como </span>}
                      {h.status_para}
                    </>}
                  </span>
                  <span className="text-xs text-white/30 whitespace-nowrap">
                    {new Date(h.created_at).toLocaleString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Evento */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase mb-1">Evento</h2>
          <div className="grid grid-cols-2 gap-4">
            <F label="Tipo de Evento" name="tipo_evento" value={form.tipo_evento} onChange={set} placeholder="Ex: Casamento" />
            <F label="Tipo de Cerimónia" name="tipo_cerimonia" value={form.tipo_cerimonia} onChange={set} placeholder="Ex: Religiosa" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Data do Casamento" name="data_casamento" value={form.data_casamento} onChange={set} type="date" />
            <F label="Orçamento (€)" name="orcamento" value={form.orcamento} onChange={set} placeholder="Ex: 2500" />
          </div>
          {/* Qualificação automática: muda logo que se altera o orçamento ou a data */}
          <div className="flex items-center gap-2 -mt-1">
            <span className="text-[10px] tracking-[0.25em] uppercase text-white/35">Qualificação</span>
            <SeloQualificacao orcamento={form.orcamento} dataCasamento={form.data_casamento} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Local do Casamento" name="local_casamento" value={form.local_casamento} onChange={set} placeholder="Ex: Quinta das Rosas, Lisboa" />
            <F label="Nº de Convidados" name="num_convidados" value={form.num_convidados} onChange={set} placeholder="Ex: 120" />
          </div>
          <F label="Serviços" name="servicos" value={form.servicos} onChange={set} placeholder="Ex: Fotografia + Vídeo" />
        </div>

        {/* Preocupações */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase mb-1">Preocupações / Mensagem Inicial</h2>
          <textarea
            value={form.mensagem ?? ''}
            onChange={e => set('mensagem', e.target.value)}
            rows={4}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/50 resize-none"
            placeholder="Preocupações e mensagem enviada pelo cliente..."
          />
        </div>

        {/* Notas */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase mb-1">Notas Internas</h2>
          <textarea
            value={form.notas ?? ''}
            onChange={e => set('notas', e.target.value)}
            rows={3}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/50 resize-none"
            placeholder="Notas sobre esta lead..."
          />
        </div>

        {/* Gerar Proposta: mostra as propostas no portal do cliente */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase">Proposta no portal</h2>
              <p className="text-[11px] text-white/30 mt-1">Guarda as propostas e mostra-as no portal do cliente (com opção de PDF)</p>
            </div>
            <button
              onClick={handleGerarProposta}
              disabled={gerandoProposta || savingPropostas}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold tracking-wider transition-all bg-gold/90 hover:bg-gold text-black disabled:opacity-40"
            >
              <span>↗</span> {gerandoProposta ? 'A guardar...' : 'Gerar Proposta'}
            </button>
          </div>
          {form.proposta_pdf_url ? (
            <div className="flex items-center justify-between bg-gold/5 border border-gold/20 rounded-xl px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-gold text-sm">✓</span>
                <span className="text-[11px] text-gold/80">Proposta visível no portal do cliente</span>
              </div>
              <div className="flex items-center gap-3">
                <a href={form.proposta_pdf_url} target="_blank" rel="noopener noreferrer"
                  className="text-[11px] text-white/30 hover:text-white/60 underline transition-colors">
                  Ver →
                </a>
                <button
                  onClick={handleReverterProposta}
                  disabled={revertendoProposta}
                  className={`text-[11px] px-3 py-1.5 rounded-lg transition-all disabled:opacity-40 ${
                    confirmReverter
                      ? 'bg-red-500/15 text-red-300 border border-red-500/40'
                      : 'text-white/35 hover:text-red-300 border border-white/10 hover:border-red-500/30'
                  }`}
                >
                  {revertendoProposta ? 'A reverter...' : confirmReverter ? 'Confirmar?' : '↩ Reverter Proposta'}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-white/20 italic">Sem proposta no portal da reunião. Gera a proposta para o link ser criado automaticamente.</p>
          )}
        </div>

        {/* Propostas Fotografia / Vídeo */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase">Propostas Fotografia / Vídeo</h2>
            <button
              onClick={() => handleSavePropostas()}
              disabled={savingPropostas}
              className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wider transition-all ${
                savedPropostas ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                'bg-gold/90 hover:bg-gold text-black disabled:opacity-40'
              }`}
            >
              {savingPropostas ? 'A guardar...' : savedPropostas ? '✓ Guardado' : 'Guardar Propostas'}
            </button>
          </div>

          {/* Propostas automáticas: regras fixas (lib/propostasAuto.ts) + comentário com o porquê */}
          <div className="flex flex-col gap-3">
            <button type="button" onClick={gerarAuto}
              className="self-start inline-flex items-center gap-2.5 border border-[#C9A84C]/70 bg-[#C9A84C]/15 hover:bg-[#C9A84C]/30 px-5 py-2.5 text-[13px] font-semibold tracking-[0.14em] uppercase text-white transition-all">
              <span className="text-[#C9A84C]">✦</span> Gerar propostas automáticas
            </button>
            {comentarioAuto && (
              <div className="relative rounded-[18px] border border-[#C9A84C]/35 bg-[#C9A84C]/[0.06] p-5 shadow-[0_0_40px_-22px_rgba(201,168,76,0.6)]">
                <button type="button" onClick={() => setComentarioAuto(null)} aria-label="Fechar comentário"
                  className="absolute top-3 right-4 text-white/30 hover:text-white/70 text-sm">✕</button>
                <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase text-white/85">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C9A84C] shadow-[0_0_8px_#C9A84C]" />
                  Porque fiz assim
                  <span className="font-normal normal-case tracking-normal text-white/35">
                    · {new Date(comentarioAuto.em).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </p>
                <ul className="mt-3 flex flex-col gap-2">
                  {comentarioAuto.linhas.map((l, i) => (
                    <li key={i} className="relative pl-5 text-[14px] leading-relaxed text-white/75 before:content-[''] before:absolute before:left-0 before:top-[0.7em] before:w-2.5 before:h-px before:bg-[#C9A84C]">{l}</li>
                  ))}
                </ul>
                {propostasDirty && <p className="mt-3 text-[12px] text-[#C9A84C]/85">Ainda não está gravado: revê as propostas e carrega em Guardar Propostas.</p>}
              </div>
            )}
          </div>

          {/* Password da Proposta Criativa */}
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <span className="text-[10px] tracking-[0.35em] text-white/30 uppercase shrink-0">🔒 Password</span>
            <input
              type="text"
              value={propostaPassword}
              onChange={e => setPropostaPassword(e.target.value)}
              placeholder="Sem password (acesso livre)"
              className="flex-1 bg-transparent border-none outline-none text-sm text-white placeholder-white/20 font-mono"
            />
            {propostaPassword && (
              <button onClick={() => setPropostaPassword('')} className="text-white/20 hover:text-white/50 text-xs transition-colors">✕</button>
            )}
          </div>

          {propostas.map((proposta, pi) => (
            <div key={pi} className="flex flex-col rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.07)' }}>

              {/* Card header — clicável para abrir/fechar */}
              <button
                onClick={() => setPropostaOpen(prev => ({ ...prev, [pi]: !prev[pi] }))}
                className="flex items-center justify-between gap-3 px-4 py-3 w-full text-left transition-colors hover:bg-white/3"
                style={{ background: 'rgba(255,255,255,0.02)' }}>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] tracking-[0.4em] text-gold/60 uppercase shrink-0">Proposta {pi + 1}</span>
                  {proposta.nome && <span className="text-sm text-white/60">{proposta.nome}</span>}
                  {(proposta.servicos_foto.length + proposta.servicos_video.length) > 0 && (
                    <span className="text-[9px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(201,168,76,0.12)', color: '#C9A84C', border: '0.5px solid rgba(201,168,76,0.3)' }}>
                      {proposta.servicos_foto.length + proposta.servicos_video.length} serviços
                    </span>
                  )}
                </div>
                <span className="text-white/30 text-xs transition-transform" style={{ display: 'inline-block', transform: propostaOpen[pi] ? 'rotate(180deg)' : 'rotate(0deg)' }}>▼</span>
              </button>

              {/* Proposta opcional: botão para ativar/desativar (grava logo, sem precisar de Guardar) */}
              {pi >= NOMES_PROPOSTAS.length && (
                <div className="flex items-center justify-between gap-3 px-4 py-2.5"
                  style={{ background: proposta.ativa ? 'rgba(74,222,128,0.06)' : 'rgba(255,255,255,0.015)', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <span className="text-xs" style={{ color: proposta.ativa ? '#4ade80' : 'rgba(255,255,255,0.4)' }}>
                    {!proposta.ativa ? '○ Desativada: os noivos não a veem'
                      : (proposta.servicos_foto.length + proposta.servicos_video.length) > 0 ? '● Ativa: os noivos veem esta proposta'
                      : '● Ativa, mas sem serviços escolhidos: os noivos ainda não a veem'}
                  </span>
                  <button type="button" disabled={savingPropostas}
                    onClick={async () => {
                      const nova = propostas.map((p, i) => i === pi ? { ...p, ativa: !p.ativa } : p)
                      setPropostas(nova)
                      if (!(await handleSavePropostas(nova))) setPropostas(propostas)
                    }}
                    className="text-[10px] tracking-[0.2em] uppercase px-3 py-1.5 rounded-lg shrink-0 transition-all disabled:opacity-50"
                    style={proposta.ativa
                      ? { color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.15)' }
                      : { background: 'rgba(201,168,76,0.85)', color: '#0d0b07', border: '1px solid rgba(201,168,76,0.85)' }}>
                    {savingPropostas ? 'A gravar…' : proposta.ativa ? 'Desativar proposta' : 'Ativar proposta'}
                  </button>
                </div>
              )}

              {propostaOpen[pi] && (
                <div className="flex flex-col gap-4 p-4" style={{ background: 'rgba(255,255,255,0.01)' }}>

                  {/* Nome */}
                  <input
                    type="text"
                    value={proposta.nome}
                    onChange={e => setProposta(pi, 'nome', e.target.value)}
                    placeholder="Ex: Essencial, Premium, Luxe…"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/50"
                  />

                  {/* Serviços — duas colunas */}
                  <div className="grid grid-cols-2 gap-3">

                    <ColunaServicos titulo="📷 Fotografia" itens={catalogo.foto}
                      selecionados={proposta.servicos_foto || []}
                      onToggle={sv => toggleServico(pi, 'servicos_foto', sv)}
                      onGuardar={(lista, ren) => guardarCatalogo('foto', lista, ren)} />
                    <ColunaServicos titulo="🎥 Vídeo" itens={catalogo.video}
                      selecionados={proposta.servicos_video || []}
                      onToggle={sv => toggleServico(pi, 'servicos_video', sv)}
                      onGuardar={(lista, ren) => guardarCatalogo('video', lista, ren)} />
                  </div>

                  {/* Resumo selecionados */}
                  {((proposta.servicos_foto || []).length > 0 || (proposta.servicos_video || []).length > 0) && (
                    <div className="flex flex-col gap-1.5">
                      {(proposta.servicos_foto || []).length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          <span className="text-[9px] text-white/20 uppercase tracking-widest self-center mr-1">📷</span>
                          {(proposta.servicos_foto || []).map(s => (
                            <span key={s} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(201,168,76,0.12)', color: '#C9A84C', border: '0.5px solid rgba(201,168,76,0.3)' }}>{s}</span>
                          ))}
                        </div>
                      )}
                      {(proposta.servicos_video || []).length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          <span className="text-[9px] text-white/20 uppercase tracking-widest self-center mr-1">🎥</span>
                          {(proposta.servicos_video || []).map(s => (
                            <span key={s} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(100,160,255,0.1)', color: '#90b8ff', border: '0.5px solid rgba(100,160,255,0.25)' }}>{s}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Valor */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs tracking-widest text-white/30 uppercase">Valor Total</label>
                      <span className="text-[10px] text-white/20">Fotografia + Vídeo</span>
                    </div>
                    <input
                      type="text"
                      value={proposta.valor}
                      onChange={e => setProposta(pi, 'valor', e.target.value)}
                      placeholder="Ex: 3 500 €"
                      className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/50"
                    />
                  </div>

                  {/* Oferta: vem preenchida com a oferta estipulada e pode ser editada nesta lead.
                      Vazia = sem oferta. Aparece na Proposta Criativa e no portal ("✦ Oferta"). */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs tracking-widest text-white/30 uppercase">✦ Oferta</label>
                    <textarea
                      value={proposta.oferta ?? ofertaDaProposta(proposta, pi)}
                      onChange={e => setProposta(pi, 'oferta', e.target.value)}
                      placeholder="Sem oferta"
                      rows={2}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/50 resize-none"
                    />
                  </div>

                  {/* Notas */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs tracking-widest text-white/30 uppercase">Notas da Proposta</label>
                    <textarea
                      value={proposta.notas ?? ''}
                      onChange={e => setProposta(pi, 'notas', e.target.value)}
                      placeholder="Observações, condições especiais, detalhes adicionais…"
                      rows={3}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/50 resize-none"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* ── Serviços Extras — secção partilhada ──────────────────────────── */}
          <div className="flex flex-col gap-2 p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <p className="text-[9px] tracking-[0.4em] text-gold/60 uppercase mb-1">✦ Serviços Extras — comuns às 3 propostas</p>
            <div className="grid grid-cols-2 gap-1">
              {EXTRAS_OPTIONS.map(s => {
                const active = extrasGlobais.some(e => e.nome === s)
                return (
                  <button key={s} onClick={() => toggleExtraGlobal(s)}
                    className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-lg transition-all"
                    style={active
                      ? { background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.35)' }
                      : { background: 'transparent', border: '1px solid transparent' }}>
                    <span className="w-4 h-4 rounded flex items-center justify-center shrink-0 text-[10px]"
                      style={active
                        ? { background: 'rgba(201,168,76,0.8)', color: '#0d0b07' }
                        : { background: 'rgba(255,255,255,0.06)', color: 'transparent', border: '1px solid rgba(255,255,255,0.12)' }}>
                      {active ? '✓' : ''}
                    </span>
                    <span className="text-xs leading-snug" style={{ color: active ? '#C9A84C' : 'rgba(255,255,255,0.45)' }}>{s}</span>
                  </button>
                )
              })}
            </div>
            {extrasGlobais.length > 0 && (
              <div className="flex flex-col gap-2 mt-2 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <p className="text-[9px] tracking-[0.3em] text-white/20 uppercase">Valor por serviço extra</p>
                {extrasGlobais.map(e => (
                  <div key={e.nome} className="flex items-center gap-2">
                    <span className="text-[11px] text-white/40 flex-1 truncate">◆ {e.nome}</span>
                    <input
                      type="text"
                      value={e.valor}
                      onChange={ev => setExtraValorGlobal(e.nome, ev.target.value)}
                      placeholder="Ex: 250 €"
                      className="w-28 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white placeholder-white/20 focus:outline-none focus:border-gold/50 text-right"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Página do Cliente */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase">Página do Cliente</h2>
            <span className={`text-xs px-2.5 py-1 rounded-full border ${
              form.page_publicada
                ? 'bg-green-500/15 text-green-400 border-green-500/30'
                : 'bg-white/5 text-white/25 border-white/10'
            }`}>
              {form.page_publicada ? '● Publicada' : '○ Despublicada'}
            </span>
          </div>

          {/* Tipo de Maquete */}
          <div className="flex flex-col gap-2">
            <label className="text-xs tracking-widest text-white/30 uppercase">Tipo de Maquete</label>
            <div className="flex rounded-xl overflow-hidden border border-white/10 self-start">
              <button
                onClick={() => handleSetTipo('casamento')}
                className={`px-5 py-2 text-xs tracking-widest uppercase transition-all ${
                  pageTipo === 'casamento'
                    ? 'bg-gold/90 text-black font-semibold'
                    : 'bg-white/5 text-white/40 hover:text-white/60'
                }`}
              >
                Casamento
              </button>
              <button
                onClick={() => handleSetTipo('batizado')}
                className={`px-5 py-2 text-xs tracking-widest uppercase transition-all ${
                  pageTipo === 'batizado'
                    ? 'bg-gold/90 text-black font-semibold'
                    : 'bg-white/5 text-white/40 hover:text-white/60'
                }`}
              >
                Batizado
              </button>
            </div>
          </div>

          {/* Estatísticas */}
          {form.page_token && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/3 rounded-xl px-4 py-3 flex flex-col gap-1">
                <span className="text-xs text-white/25 tracking-widest uppercase">Visitas</span>
                <span className="text-2xl font-light text-white">{form.page_views || '0'}</span>
              </div>
              <div className="bg-white/3 rounded-xl px-4 py-3 flex flex-col gap-1">
                <span className="text-xs text-white/25 tracking-widest uppercase">Confirmação</span>
                <span className={`text-sm font-light ${
                  form.page_confirmacao === 'confirmada' ? 'text-green-400' :
                  form.page_confirmacao === 'alteracao_pedida' ? 'text-yellow-400' :
                  'text-white/30'
                }`}>
                  {form.page_confirmacao === 'confirmada' ? '✓ Confirmada' :
                   form.page_confirmacao === 'alteracao_pedida' ? '⚠ Alteração pedida' :
                   '— Pendente'}
                </span>
              </div>
            </div>
          )}

          {/* Foto footer */}
          <div className="flex flex-col gap-1">
            <label className="text-xs tracking-widest text-white/30 uppercase">Foto Footer (URL)</label>
            <input
              type="url"
              value={form.page_foto_url ?? ''}
              onChange={e => set('page_foto_url', e.target.value)}
              placeholder="https://... (foto que aparece no fundo da página)"
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/50"
            />
          </div>

          {/* Link copiável */}
          {form.page_token && (
            <button
              onClick={handleCopyLink}
              className={`w-full py-2.5 rounded-xl text-xs tracking-wider transition-all text-left px-4 flex items-center justify-between ${
                copied
                  ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                  : 'bg-white/5 text-white/40 border border-white/10 hover:border-white/20'
              }`}
            >
              <span className="truncate font-mono text-xs">
                {SITE_URL}/{pageTipo === 'batizado' ? 'b' : 'r'}/{form.page_token}
              </span>
              <span className="ml-3 shrink-0">{copied ? '✓ Copiado' : 'Copiar'}</span>
            </button>
          )}

          {/* Botões publicar / despublicar */}
          <div className="flex gap-3">
            {!form.page_publicada ? (
              <button
                onClick={() => handleTogglePage(true)}
                disabled={togglingPage}
                className="flex-1 py-3 rounded-xl text-sm font-semibold tracking-wider transition-all bg-gold/90 hover:bg-gold text-black disabled:opacity-40"
              >
                {togglingPage ? 'A publicar...' : 'Publicar Página'}
              </button>
            ) : (
              <button
                onClick={() => handleTogglePage(false)}
                disabled={togglingPage}
                className="flex-1 py-3 rounded-xl text-sm tracking-wider transition-all bg-white/5 hover:bg-white/10 text-white/50 border border-white/10 disabled:opacity-40"
              >
                {togglingPage ? 'A despublicar...' : 'Despublicar'}
              </button>
            )}
          </div>
        </div>

        {/* Relatório final da reunião (análise crítica da gravação) */}
        {analises.length > 0 && (
          <div className="bg-[#111111]/80 border border-[#C9A84C]/30 rounded-[22px] backdrop-blur-xl shadow-[0_0_48px_-22px_rgba(201,168,76,0.5)] p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase">Relatório da Reunião</h2>
                <p className="text-[11px] text-white/25 mt-1">Análise crítica da gravação{analises.length > 1 ? ` · ${analises.length} reuniões` : ''}</p>
              </div>
              <Link href={`/crm/analises?id=${analises[0].id}`}
                className="text-[10px] tracking-[0.2em] uppercase text-white/40 hover:text-gold transition-colors shrink-0">
                Todas as análises →
              </Link>
            </div>
            <RelatorioReuniao a={analises[0]} />
          </div>
        )}

        {/* Notas da Reunião */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase">Notas da Reunião</h2>
              <p className="text-[11px] text-white/25 mt-1">O que foi falado, decidido ou acordado</p>
            </div>
            <button
              onClick={() => {
                const now = new Date().toLocaleString('pt-PT', {
                  day: '2-digit', month: '2-digit', year: 'numeric',
                  hour: '2-digit', minute: '2-digit'
                })
                const prefix = `\n── ${now} ──\n`
                const current = form.reuniao_notas ?? ''
                set('reuniao_notas', prefix + current)
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] tracking-wider text-white/40 border border-white/10 hover:border-gold/40 hover:text-gold/80 transition-all"
            >
              <span>+</span> Nova entrada
            </button>
          </div>
          <textarea
            value={form.reuniao_notas ?? ''}
            onChange={e => set('reuniao_notas', e.target.value)}
            rows={8}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-gold/50 resize-y font-mono leading-relaxed"
            placeholder={`── 28/04/2026 14:30 ──\nCliente interessado em foto + vídeo.\nOrçamento até 3500€.\nDúvida sobre álbum — enviar exemplos.\n\n── 05/05/2026 10:00 ──\n...`}
          />
        </div>

        {/* Marcação de Reunião */}
        <div className="bg-[#111111]/80 border border-white/[0.08] rounded-[22px] backdrop-blur-xl p-6 flex flex-col gap-4">
          <h2 className="text-[12px] font-semibold tracking-[0.2em] text-[#C9A84C] uppercase">Marcação de Reunião</h2>

          {/* Resumo se já agendada */}
          {form.reuniao_data && form.reuniao_hora && (
            <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl px-4 py-3 flex flex-col gap-2">
              <div className="flex items-center gap-3 text-sm text-purple-300">
                <span>📅</span>
                <span>{form.reuniao_data} às {form.reuniao_hora}</span>
                <span className="text-purple-400/50">·</span>
                <span>{form.reuniao_tipo || 'Presencial'}</span>
              </div>
              {form.reuniao_link && (
                <a
                  href={form.reuniao_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center gap-2 text-xs hover:opacity-80 transition-opacity font-mono tracking-wide ${
                    form.reuniao_tipo === 'Videochamada' ? 'text-green-400' : 'text-blue-400'
                  }`}
                >
                  <span>{form.reuniao_tipo === 'Videochamada' ? '🎥' : '📍'}</span>
                  <span>{form.reuniao_tipo === 'Videochamada' ? form.reuniao_link : 'Ver localização no Google Maps'}</span>
                </a>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs tracking-widest text-white/30 uppercase">Data</label>
              <input
                type="date"
                value={form.reuniao_data ?? ''}
                onChange={e => set('reuniao_data', e.target.value)}
                className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/50"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs tracking-widest text-white/30 uppercase">Hora</label>
              <input
                type="time"
                value={form.reuniao_hora ?? ''}
                onChange={e => set('reuniao_hora', e.target.value)}
                className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/50"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs tracking-widest text-white/30 uppercase">Tipo</label>
            <select
              value={form.reuniao_tipo ?? 'Presencial'}
              onChange={e => set('reuniao_tipo', e.target.value)}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/50"
            >
              <option value="Presencial" className="bg-zinc-900">Presencial</option>
              <option value="Videochamada" className="bg-zinc-900">Videochamada</option>
            </select>
          </div>
          <button
            onClick={handleEnviarReuniao}
            disabled={sendingReuniao}
            className={`w-full py-3 rounded-xl text-sm font-semibold tracking-wider transition-all ${
              reuniaoSent
                ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                : 'bg-white/8 hover:bg-white/12 text-white border border-white/15 hover:border-white/30'
            } disabled:opacity-40`}
          >
            {sendingReuniao ? 'A enviar...' : reuniaoSent ? '✓ Reunião Agendada' : 'Enviar'}
          </button>
          {form.reuniao_enviada_at && (
            <p className="text-[11px] text-white/25 text-center tracking-wide">
              ✓ Enviado a {new Date(form.reuniao_enviada_at).toLocaleString('pt-PT', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
              })}
            </p>
          )}

          {/* Gravação da reunião: perguntar aos noivos no início, antes de gravar */}
          <div className="border-t border-white/[0.06] pt-4 flex flex-col gap-2">
            <label className="text-xs tracking-widest text-white/30 uppercase">Gravação da reunião</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleGravacao(true)}
                className={`py-2.5 rounded-xl text-sm border transition-all ${gravacaoReuniao?.autorizada === true
                  ? 'bg-green-500/20 text-green-400 border-green-500/40'
                  : 'bg-white/5 text-white/50 border-white/10 hover:border-white/25'}`}
              >Autorizada</button>
              <button
                onClick={() => handleGravacao(false)}
                className={`py-2.5 rounded-xl text-sm border transition-all ${gravacaoReuniao?.autorizada === false
                  ? 'bg-red-500/20 text-red-400 border-red-500/40'
                  : 'bg-white/5 text-white/50 border-white/10 hover:border-white/25'}`}
              >Não autorizada</button>
            </div>
            <p className={`text-[11px] tracking-wide ${gravacaoReuniao ? (gravacaoReuniao.autorizada ? 'text-green-400/70' : 'text-red-400/80') : 'text-white/30'}`}>
              {gravacaoReuniao
                ? `${gravacaoReuniao.autorizada ? 'Autorizada' : 'Não autorizada: não gravar'} · registado a ${new Date(gravacaoReuniao.em).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`
                : 'Por perguntar. Pergunta aos noivos no início da reunião, antes de gravar.'}
            </p>
          </div>
        </div>

      </div>

      {/* Botão guardar em baixo */}
      {isDirty && (
        <div className="mt-8 flex gap-3">
          <button
            onClick={() => { setForm(original); setSaved(false) }}
            className="flex-1 px-6 py-3 border border-white/10 rounded-xl text-sm text-white/40 hover:text-white hover:border-white/30 transition-all"
          >
            Cancelar alterações
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-6 py-3 bg-gold/90 hover:bg-gold rounded-xl text-sm font-semibold text-black tracking-wider transition-all disabled:opacity-50"
          >
            {saving ? 'A guardar...' : 'Guardar'}
          </button>
        </div>
      )}

      {/* Zona de Perigo — Apagar Lead */}
      <div className="mt-16 border border-red-900/30 rounded-[22px] p-6">
        <h2 className="text-xs tracking-[0.3em] text-red-500/70 uppercase mb-1">Apagar Lead</h2>
        <p className="text-white/30 text-sm mb-5">Esta ação é permanente e não pode ser revertida.</p>
        <button
          onClick={handleDelete}
          disabled={deleting}
          onMouseLeave={() => setConfirmDelete(false)}
          className={`px-6 py-2.5 rounded-xl text-sm font-semibold tracking-wider transition-all ${
            confirmDelete
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-red-900/20 hover:bg-red-900/40 text-red-400 border border-red-900/40'
          }`}
        >
          {deleting ? 'A apagar...' : confirmDelete ? '⚠ Confirmar — Apagar definitivamente' : 'Apagar Lead'}
        </button>
        {confirmDelete && (
          <p className="text-red-400/60 text-xs mt-3">Clica novamente para confirmar. Move o rato para fora para cancelar.</p>
        )}
      </div>

      </div>
    </main>
  )
}

// ── Coluna de serviços da proposta, com "Editar" (renomear / remover) e "+ Adicionar" ──
function ColunaServicos({ titulo, itens, selecionados, onToggle, onGuardar }: {
  titulo: string
  itens: string[]
  selecionados: string[]
  onToggle: (s: string) => void
  onGuardar: (lista: string[], renomeado?: [string, string]) => void
}) {
  const [editar, setEditar] = useState(false)
  const [novo, setNovo] = useState('')
  // Serviços escolhidos que já não estão na lista continuam visíveis para se poderem desmarcar
  const lista = [...itens, ...selecionados.filter(s => !itens.includes(s))]

  const adicionar = () => {
    const nome = novo.trim()
    if (!nome) return
    if (!itens.includes(nome)) onGuardar([...itens, nome])
    setNovo('')
  }
  const renomear = (antigo: string, valor: string) => {
    const nome = valor.trim()
    if (!nome || nome === antigo || itens.includes(nome)) return
    onGuardar(itens.map(s => s === antigo ? nome : s), [antigo, nome])
  }
  const remover = (nome: string) => {
    if (!confirm(`Remover "${nome}" da lista de serviços? (As propostas que já o têm não mudam.)`)) return
    onGuardar(itens.filter(s => s !== nome))
  }

  return (
    <div className="flex flex-col gap-1.5 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
      <div className="flex items-center justify-between mb-1">
        <p className="text-[9px] tracking-[0.4em] text-white/30 uppercase">{titulo}</p>
        <button type="button" onClick={() => setEditar(e => !e)}
          className="text-[9px] tracking-[0.2em] uppercase px-2 py-0.5 rounded-full transition-all"
          style={editar
            ? { background: 'rgba(201,168,76,0.8)', color: '#0d0b07' }
            : { color: '#C9A84C', border: '1px solid rgba(201,168,76,0.35)' }}>
          {editar ? 'Concluir' : 'Editar'}
        </button>
      </div>

      {lista.map(s => {
        const active = selecionados.includes(s)
        const naLista = itens.includes(s)
        if (editar && naLista) return (
          <div key={s} className="flex items-center gap-1.5">
            <input defaultValue={s}
              onBlur={e => renomear(s, e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
              className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-gold/50" />
            <button type="button" onClick={() => remover(s)} title="Remover"
              className="w-7 h-7 shrink-0 rounded-lg text-white/40 hover:text-red-400 hover:bg-white/5">×</button>
          </div>
        )
        return (
          <button key={s} type="button" onClick={() => onToggle(s)}
            className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-lg transition-all"
            style={active
              ? { background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.35)' }
              : { background: 'transparent', border: '1px solid transparent' }}>
            <span className="w-4 h-4 rounded flex items-center justify-center shrink-0 text-[10px]"
              style={active
                ? { background: 'rgba(201,168,76,0.8)', color: '#0d0b07' }
                : { background: 'rgba(255,255,255,0.06)', color: 'transparent', border: '1px solid rgba(255,255,255,0.12)' }}>
              {active ? '✓' : ''}
            </span>
            <span className="text-xs leading-snug" style={{ color: active ? '#C9A84C' : 'rgba(255,255,255,0.45)' }}>{s}</span>
          </button>
        )
      })}

      {/* Acrescentar um serviço novo à lista (fica disponível em todas as leads) */}
      <div className="flex items-center gap-1.5 mt-1">
        <input value={novo} onChange={e => setNovo(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); adicionar() } }}
          placeholder="Novo serviço"
          className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white placeholder-white/20 focus:outline-none focus:border-gold/50" />
        <button type="button" onClick={adicionar} disabled={!novo.trim()}
          className="text-[9px] tracking-[0.2em] uppercase px-2.5 py-1.5 rounded-lg disabled:opacity-30"
          style={{ color: '#C9A84C', border: '1px solid rgba(201,168,76,0.35)' }}>
          + Adicionar
        </button>
      </div>
    </div>
  )
}
