'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { TODAY as TODAY_PT, TASKS as MOCK_TASKS, PROJECTS as MOCK_PROJECTS, paymentPlanFor, type Project as DataProject } from './_data/projects'
import { NotificationBell } from './_components/NotificationBell'
import { MessagesBell } from './_components/MessagesBell'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import '../crm/crm-vidro.css'
import '../edicao-fotografia/aneis-entregas.css'
import './painel-vidro.css'
import { loadFreelancerProfile, rememberFotografoId, DEFAULT_FREELANCER_PROFILE } from './_data/freelancer-profile'

// Hoje (derivado da constante canónica)
const [_TD, _TM, _TY] = TODAY_PT.split('/').map(Number)
const TODAY_DAY_NUM = _TD
const TODAY_MONTH_IDX = _TM - 1
const TODAY_YEAR_NUM = _TY

type FreelancerData = {
  id: string
  nome: string
  email: string | null
  status: string | null
  foto_url: string | null
}

// ──────────────────────────────────────────────────────────────────────────
//  PAINEL EDITOR — Premium Internal Dashboard for RL PHOTO.VIDEO
//  Design em vidro igual ao do Departamento de Fotografia (/edicao-fotografia)
// ──────────────────────────────────────────────────────────────────────────

const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']
const MESES_SHORT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
const DIAS = ['D','S','T','Q','Q','S','S']

// Mock data — default novos projetos (usados se não houver dados no localStorage)
type NovoMini = { id: string; noivos: string; data: string; entrega: string; foto: string; status: string; createdAt?: string }
const MOCK_NOVOS: NovoMini[] = [
  { id: '1', noivos: 'Amanda & Lucas',     data: '2026-05-24', entrega: '2026-06-02', foto: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=400&h=300&fit=crop', status: 'Novo' },
  { id: '2', noivos: 'Beatriz & Gabriel',  data: '2026-05-31', entrega: '2026-06-09', foto: 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=400&h=300&fit=crop', status: 'Novo' },
  { id: '3', noivos: 'Juliana & Matheus',  data: '2026-06-07', entrega: '2026-06-16', foto: 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?w=400&h=300&fit=crop', status: 'Novo' },
  { id: '4', noivos: 'Carolina & Felipe',  data: '2026-06-14', entrega: '2026-06-23', foto: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=400&h=300&fit=crop', status: 'Novo' },
]

/** Converte 'DD/MM/YYYY' (formato dos novos projetos) para 'YYYY-MM-DD' (usado por fmtDate) */
function ptToISODate(pt: string): string {
  if (!pt) return ''
  const datePart = pt.split('—')[0].trim() // remove " — HH:MM" se existir
  const [d, m, y] = datePart.split('/')
  if (!d || !m || !y) return pt
  return `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`
}

const MOCK_FINALIZADOS = [
  { id: 'f1', noivos: 'Pedro & Mariana',   entrega: '2026-05-12', foto: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=400&h=300&fit=crop' },
  { id: 'f2', noivos: 'Isabela & Rafael',  entrega: '2026-05-08', foto: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=400&h=300&fit=crop' },
  { id: 'f3', noivos: 'Larissa & Thiago',  entrega: '2026-05-05', foto: 'https://images.unsplash.com/photo-1606800052052-a08af7148866?w=400&h=300&fit=crop' },
  { id: 'f4', noivos: 'Fernanda & Bruno',  entrega: '2026-04-30', foto: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&h=300&fit=crop' },
]

const MOCK_TAREFAS = [
  { id: 't1', label: 'Edição Amanda & Lucas',           pct: 60, done: true  },
  { id: 't2', label: 'Color Grading — Beatriz & Gabriel', pct: 35, done: true },
  { id: 't3', label: 'Montagem Trailer — Juliana & Matheus', pct: 80, done: false },
  { id: 't4', label: 'Revisão Final — Pedro & Mariana',  pct: 15, done: false },
]

const MOCK_COMPROMISSOS = [
  { hora: '10:00', titulo: 'Reunião com cliente', sub: 'Amanda & Lucas',     cor: 'gold'    },
  { hora: '14:00', titulo: 'Revisão de Corte',     sub: 'Beatriz & Gabriel',  cor: 'gold'    },
  { hora: '18:00', titulo: 'Entrega Final',        sub: 'Pedro & Mariana',    cor: 'gold'    },
]

// Pontos do gráfico (R$ por dia)
const MOCK_REVENUE = [3000, 4500, 6200, 5800, 8400, 12500, 14200, 12800, 16000, 18500, 19200, 21000, 22400, 21800, 23500, 24850]

// Stages atuais dos projetos mock em /novos-projetos (sincronizados manualmente)
// Quando o user altera o stage de um mock, o patch é guardado em localStorage e aplicado por cima
const MOCK_PROJECTS_STAGES: Record<string, string> = {
  p1: 'Em Edição',         // Amanda & Lucas
  p2: 'Para Revisão',      // Beatriz & Gabriel
  p3: 'Novo Projeto',      // Juliana & Matheus
  p4: 'Entregue',          // Carolina & Felipe
  p5: 'Finalizado',        // Sofia & Ricardo
}
const EDITING_STAGES = ['Em Edição','Color Grading','Trailer em Produção','Áudio / Sincronização','Para Revisão','Correções','Finalizado']

// Barra da esquerda do painel (mesmo componente do Departamento de Fotografia)
const RAIL_PAINEL: ItemRail[] = [
  ['/painel-fotografo', 'Início', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/painel-fotografo/novos-projetos', 'Os meus casamentos', 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  ['/painel-fotografo/pagamentos', 'Pagamentos', 'M18 6.5A7 7 0 1018 17.5M4 10.5h9M4 13.5h9'],
  ['/painel-fotografo/tarefas', 'Tarefas', 'M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8'],
  ['/painel-fotografo/calendario', 'Calendário', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
  ['/painel-fotografo/workflow', 'Workflow', 'M4 4h6v6H4zM14 14h6v6h-6zM10 7h7v7'],
  ['/painel-fotografo/edicao-fotos', 'Edição de fotos', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01'],
  ['/painel-fotografo/dados-pessoais', 'Dados pessoais', 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.5-7 8-7s8 3 8 7'],
  ['/painel-fotografo/guia', 'Guia do portal', 'M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14'],
]

const OURO = '#d8be93', VERDE = '#9db58b', ROSA = '#e3a090'
const MARCAS = { evento: '#a9b8c4', entrega: OURO, tarefa: '#c3afd0' }

function fmtDate(d: string) {
  const [y,m,dd] = d.split('-').map(Number)
  return `${String(dd).padStart(2,'0')}/${String(m).padStart(2,'0')}/${y}`
}

// Foto fallback para o caso de o freelancer não ter foto
const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=200&h=200&fit=crop&crop=face'

export default function PainelEditor() {
  const params = useSearchParams()
  const freelancerId = params?.get('freelancer') ?? null
  const [freelancer, setFreelancer] = useState<FreelancerData | null>(null)

  // Buscar freelancer da BD se o id estiver na URL
  useEffect(() => {
    if (!freelancerId) { setFreelancer(null); return }
    let cancelled = false
    fetch('/api/freelancers')
      .then(r => r.json())
      .then(d => {
        if (cancelled) return
        const f = (d.freelancers ?? []).find((x: any) => x.id === freelancerId)
        if (f) setFreelancer({ id: f.id, nome: f.nome, email: f.email, status: f.status, foto_url: f.foto_url })
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [freelancerId])

  // Memoriza o id para as sub-páginas o lerem (getFotografoId).
  useEffect(() => { rememberFotografoId(freelancerId) }, [freelancerId])

  // Foto guardada em Dados Pessoais (freelancers.perfil_editor.foto). Sem isto
  // o avatar caía no localStorage do browser, que é partilhado e mostrava a
  // foto de outra pessoa a quem abrisse o painel.
  const [perfilFoto, setPerfilFoto] = useState<string>('')
  useEffect(() => {
    if (!freelancerId) { setPerfilFoto(''); return }
    let cancelled = false
    fetch(`/api/painel-editor/perfil?freelancer=${freelancerId}&only=foto`)
      .then(r => r.json())
      .then(d => { if (!cancelled && d?.foto) setPerfilFoto(d.foto) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [freelancerId])

  // Lê perfil de localStorage (definido em /painel-fotografo/dados-pessoais)
  // — tem prioridade sobre nome/foto do API freelancer
  const [profileNome, setProfileNome] = useState<string>('')
  const [profileFoto, setProfileFoto] = useState<string>('')
  const [profileFuncao, setProfileFuncao] = useState<string>(DEFAULT_FREELANCER_PROFILE.funcao)
  useEffect(() => {
    function refresh() {
      try {
        const p = loadFreelancerProfile()
        setProfileNome(p.nome || '')
        setProfileFoto(p.foto || '')
        setProfileFuncao(p.funcao || DEFAULT_FREELANCER_PROFILE.funcao)
      } catch {}
    }
    refresh()
    const onFocus = () => refresh()
    window.addEventListener('focus', onFocus)
    window.addEventListener('storage', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('storage', onFocus)
    }
  }, [])

  // Hierarquia: com um fotógrafo real carregado (?freelancer=<id>) manda a BD;
  // o localStorage é do browser, não da pessoa, e mostrava dados errados.
  // Sem id (modo maquete) usa o profile de Dados Pessoais.
  const effectiveNome = (freelancer?.nome || profileNome.trim() || 'Editor Pro').trim()
  const displayName  = effectiveNome.split(' ')[0]
  const displayFull  = effectiveNome
  const displayEmail = freelancer?.email ?? 'editorpro@mail.com'
  // Cargo a partir do status REAL da BD (mapeado, como no painel do editor).
  const STATUS_FUNCAO: Record<string, string> = {
    FOTOGRAFO: 'Fotógrafo', VIDEOGRAFO: 'Videógrafo', EDITORES: 'Editor de Vídeo',
    EDITOR: 'Editor de Vídeo', ASSISTENTE: 'Assistente', OUTRO: 'Equipa',
  }
  const displayRole  = freelancer?.status
    ? (STATUS_FUNCAO[freelancer.status] ?? freelancer.status)
    : (profileFuncao || DEFAULT_FREELANCER_PROFILE.funcao)
  const displayPhoto = freelancerId
    ? (freelancer?.foto_url || perfilFoto.trim() || DEFAULT_AVATAR)
    : (profileFoto.trim() || DEFAULT_AVATAR)

  // ── Novos Eventos (lê localStorage + mock) — máximo 4 mais recentes ──
  const [novosProjetos, setNovosProjetos] = useState<NovoMini[]>(MOCK_NOVOS)
  const [finalizadosProjetos, setFinalizadosProjetos] = useState<typeof MOCK_FINALIZADOS>(MOCK_FINALIZADOS)
  const [unseenIds, setUnseenIds] = useState<Set<string>>(new Set())
  const [storageTick, setStorageTick] = useState(0)  // refresh signal para useMemos que leem localStorage
  // Inicializa com contagens calculadas dos defaults do mock
  const initialKpis = (() => {
    const stages = Object.values(MOCK_PROJECTS_STAGES)
    return {
      novos:       stages.filter(s => s === 'Novo Projeto').length,
      andamento:   stages.filter(s => EDITING_STAGES.includes(s)).length,
      finalizados: stages.filter(s => s === 'Entregue').length,
    }
  })()
  const [kpiCounts, setKpiCounts] = useState(initialKpis)

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem('painel-fotografo-user-projects')
      const userProjects: any[] = raw ? JSON.parse(raw) : []

      // ── NOVOS (top 4 mais recentes — só os que estão em 'Novo Projeto') ──
      const novosUser = userProjects.filter(p => p.stage === 'Novo Projeto')
      const mapped: NovoMini[] = novosUser.map(p => ({
        id:        p.id,
        noivos:    p.noivos,
        data:      ptToISODate(p.dataCasamento || ''),
        entrega:   ptToISODate(p.entregaPrevista || ''),
        foto:      p.foto || 'https://images.unsplash.com/photo-1519741497674-611481863552?w=400&h=300&fit=crop',
        status:    'Novo',
        createdAt: ptToISODate(p.recebido || ''),
      }))
      const merged = [...mapped, ...MOCK_NOVOS].slice(0, 4)
      setNovosProjetos(merged)

      // ── FINALIZADOS (user-projects com stage='Entregue' + mocks, top 4) ──
      const userFinalizados = userProjects
        .filter(p => p.stage === 'Entregue')
        .map(p => ({
          id:      p.id,
          noivos:  p.noivos,
          entrega: ptToISODate(p.entregaPrevista || ''),
          foto:    p.foto || 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=400&h=300&fit=crop',
        }))
      const mergedFinalizados = [...userFinalizados, ...MOCK_FINALIZADOS]
        .sort((a, b) => (b.entrega || '').localeCompare(a.entrega || ''))
        .slice(0, 4)
      setFinalizadosProjetos(mergedFinalizados)

      // ── KPI counts (mocks + patches + user-projects) ─────────────────
      // 1) Estado atual dos mocks (aplica patches por cima) — exclui eliminados
      let patches: Record<string, any> = {}
      try {
        const patchesJson = localStorage.getItem('painel-fotografo-project-patches')
        patches = patchesJson ? JSON.parse(patchesJson) : {}
      } catch {}

      const mockStages: string[] = Object.keys(MOCK_PROJECTS_STAGES)
        .filter(id => !(patches[id]?.archived || patches[id]?.cancelled))
        .map(id => patches[id]?.stage ?? MOCK_PROJECTS_STAGES[id])
      const userStages: string[] = userProjects.map(p => p.stage)
      const allStages: string[] = [...mockStages, ...userStages]

      setKpiCounts({
        novos:       allStages.filter(s => s === 'Novo Projeto').length,
        andamento:   allStages.filter(s => EDITING_STAGES.includes(s)).length,
        finalizados: allStages.filter(s => s === 'Entregue').length,
      })

      // Ler unseen ids
      const unseenJson = localStorage.getItem('painel-fotografo-unseen-projects')
      const unseen: string[] = unseenJson ? JSON.parse(unseenJson) : []
      setUnseenIds(new Set(unseen))
    } catch {}
  }

  useEffect(() => {
    loadFromStorage()
    setStorageTick(t => t + 1)
    // Refresh quando voltas à tab (cobre mudanças em /novos-projetos noutra aba)
    const onFocus = () => { loadFromStorage(); setStorageTick(t => t + 1) }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  // Calendário — hoje derivado de TODAY canónico
  const today = new Date(TODAY_YEAR_NUM, TODAY_MONTH_IDX, TODAY_DAY_NUM)
  const [view, setView] = useState({ y: 2026, m: 4 })

  // ── Marcas no calendário: criações + entregas + tarefas ───────────────
  // Mapa: 'YYYY-MM-DD' → { creations: string[], deliveries: string[], tasks: string[] }
  const calendarMarks = useMemo(() => {
    const marks: Record<string, { creations: string[]; deliveries: string[]; tasks: string[] }> = {}
    const ensure = (k: string) => { if (!marks[k]) marks[k] = { creations: [], deliveries: [], tasks: [] }; return marks[k] }

    // 1) Projetos criados pelo utilizador (localStorage) — têm recebido + entregaPrevista
    try {
      const raw = storageTick > 0 ? localStorage.getItem('painel-fotografo-user-projects') : null
      const userProjects: any[] = raw ? JSON.parse(raw) : []
      userProjects.forEach(p => {
        const recIso = ptToISODate(p.recebido || '')
        if (recIso) ensure(recIso).creations.push(p.noivos)
        const entIso = ptToISODate(p.entregaPrevista || '')
        if (entIso) ensure(entIso).deliveries.push(p.noivos)
      })
    } catch {}

    // 2) Mocks (MOCK_NOVOS) — usa 'data' como criação aproximada + 'entrega' como entrega
    MOCK_NOVOS.forEach(m => {
      if (m.data)    ensure(m.data).creations.push(m.noivos)
      if (m.entrega) ensure(m.entrega).deliveries.push(m.noivos)
    })

    // 3) TODAS as tarefas: user-criadas + auto-geradas para user-projects + mocks TASKS
    //    (filtra eliminadas + projetos eliminados)
    try {
      const w = storageTick > 0 ? window : null
      const userTasksRaw = w ? localStorage.getItem('painel-fotografo-user-tasks') : null
      const userTasks: any[] = userTasksRaw ? JSON.parse(userTasksRaw) : []
      const delRaw = w ? localStorage.getItem('painel-fotografo-deleted-tasks') : null
      const deleted = new Set<string>(delRaw ? JSON.parse(delRaw) : [])
      const userProjRaw = w ? localStorage.getItem('painel-fotografo-user-projects') : null
      const userProj: any[] = userProjRaw ? JSON.parse(userProjRaw) : []
      const patchesRaw = w ? localStorage.getItem('painel-fotografo-project-patches') : null
      const patches: Record<string, any> = patchesRaw ? JSON.parse(patchesRaw) : {}
      const deletedProjIds = new Set<string>()
      Object.entries(patches).forEach(([id, patch]) => {
        if (patch?.archived || patch?.cancelled) deletedProjIds.add(id)
      })

      // Auto-tarefas: 5 por user-project com offsets 0/1/3/7/14 a partir do recebido
      const autoUserTasks: { id: string; title: string; deadline: string; projectId: string }[] = []
      userProj.forEach(p => {
        const recebido = (p.recebido || '').split('—')[0].trim()
        const [d, m, y] = (recebido || '').split('/').map(Number)
        if (!d || !m || !y) return
        const offsets = [
          { title: 'Importar material',     days: 0 },
          { title: 'Organizar ficheiros',   days: 1 },
          { title: 'Iniciar edição',        days: 3 },
          { title: 'Color grading',         days: 7 },
          { title: 'Enviar primeira versão', days: 14 },
        ]
        offsets.forEach((o, i) => {
          const dt = new Date(y, m-1, d); dt.setDate(dt.getDate() + o.days)
          const deadline = `${String(dt.getDate()).padStart(2,'0')}/${String(dt.getMonth()+1).padStart(2,'0')}/${dt.getFullYear()}`
          autoUserTasks.push({ id: `${p.id}-task-${i}`, title: o.title, deadline, projectId: p.id })
        })
      })

      // Mocks TASKS + user-criadas + auto-geradas
      const all: { id: string; title: string; deadline: string; projectId?: string }[] = [
        ...userTasks.map(t => ({ id: t.id, title: t.title, deadline: t.deadline, projectId: t.projectId })),
        ...autoUserTasks,
        ...MOCK_TASKS.map(t => ({ id: t.id, title: t.title, deadline: t.deadline, projectId: t.projectId })),
      ]
      const seen = new Set<string>()
      all
        .filter(t => t && !deleted.has(t.id) && (!t.projectId || !deletedProjIds.has(t.projectId)))
        .filter(t => t.deadline && t.title)
        .forEach(t => {
          if (seen.has(t.id)) return
          seen.add(t.id)
          const iso = ptToISODate(t.deadline)
          if (iso) ensure(iso).tasks.push(t.title)
        })
    } catch {}

    return marks
  }, [novosProjetos, storageTick])

  const firstDay = new Date(view.y, view.m, 1).getDay()
  const lastDate = new Date(view.y, view.m + 1, 0).getDate()
  const prevLastDate = new Date(view.y, view.m, 0).getDate()
  type Cell = { day: number; current: boolean; isToday: boolean; iso?: string; hasCreation?: boolean; hasDelivery?: boolean; hasTask?: boolean; creationNames?: string[]; deliveryNames?: string[]; taskNames?: string[] }
  const cells: Cell[] = []
  for (let i = firstDay - 1; i >= 0; i--) cells.push({ day: prevLastDate - i, current: false, isToday: false })
  for (let d = 1; d <= lastDate; d++) {
    const iso = `${view.y}-${String(view.m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
    const mark = calendarMarks[iso]
    const isToday = view.y === today.getFullYear() && view.m === today.getMonth() && d === today.getDate()
    cells.push({
      day: d, current: true, isToday, iso,
      hasCreation: (mark?.creations.length ?? 0) > 0,
      hasDelivery: (mark?.deliveries.length ?? 0) > 0,
      hasTask:     (mark?.tasks.length ?? 0) > 0,
      creationNames: mark?.creations,
      deliveryNames: mark?.deliveries,
      taskNames:     mark?.tasks,
    })
  }
  while (cells.length % 7 !== 0) cells.push({ day: cells.length - lastDate - firstDay + 1, current: false, isToday: false })

  // Gráfico (SVG path)
  const chartPath = useMemo(() => {
    const w = 320, h = 90, pad = 6
    const max = Math.max(...MOCK_REVENUE)
    const step = (w - pad*2) / (MOCK_REVENUE.length - 1)
    const pts = MOCK_REVENUE.map((v, i) => {
      const x = pad + i * step
      const y = h - pad - (v / max) * (h - pad*2)
      return { x, y }
    })
    // smooth curve
    let d = `M ${pts[0].x} ${pts[0].y}`
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i-1], p1 = pts[i]
      const cx = (p0.x + p1.x) / 2
      d += ` Q ${cx} ${p0.y}, ${cx} ${(p0.y + p1.y) / 2}`
      d += ` T ${p1.x} ${p1.y}`
    }
    const last = pts[pts.length - 1]
    return { path: d, last, points: pts, w, h }
  }, [])

  // ── Stats de Performance: total + on-time + late + média de dias ─────
  const performanceStats = useMemo(() => {
    if (storageTick === 0) return { total: 0, onTime: 0, late: 0, emCurso: 0, mediaDias: 0 }
    try {
      const userRaw = localStorage.getItem('painel-fotografo-user-projects')
      const userProjects: any[] = userRaw ? JSON.parse(userRaw) : []
      const patchesRaw = localStorage.getItem('painel-fotografo-project-patches')
      const patches: Record<string, any> = patchesRaw ? JSON.parse(patchesRaw) : {}

      const mockData = MOCK_PROJECTS
        .map(p => patches[p.id] ? { ...p, ...patches[p.id] } : p)
        .filter(p => !(p as any).archived && !(p as any).cancelled)

      const all: any[] = [
        ...userProjects.filter(p => !p.archived && !p.cancelled),
        ...mockData,
      ]
      // Deduplica por id
      const seen = new Set<string>()
      const projects = all.filter(p => { if (!p?.id || seen.has(p.id)) return false; seen.add(p.id); return true })

      const parse = (s: string): Date | null => {
        if (!s) return null
        const cleaned = s.split('—')[0].trim()
        const [d, m, y] = cleaned.split('/').map(Number)
        if (!d || !m || !y) return null
        return new Date(y, m-1, d)
      }

      let onTime = 0
      let late = 0
      let emCurso = 0
      let somaDias = 0
      let countEntregues = 0

      projects.forEach(p => {
        const isDelivered = p.stage === 'Entregue'
        if (!isDelivered) {
          emCurso += 1
          return
        }
        const recebido = parse(p.recebido)
        const prazo = parse(p.entregaPrevista)
        const entregueEm = parse(p.entregueEm) || prazo  // mocks sem entregueEm: usa o prazo
        if (!recebido || !entregueEm) return

        const dias = Math.max(0, Math.floor((entregueEm.getTime() - recebido.getTime()) / 86400000))
        somaDias += dias
        countEntregues += 1

        if (!prazo) {
          onTime += 1
          return
        }
        if (entregueEm.getTime() <= prazo.getTime()) onTime += 1
        else late += 1
      })

      const mediaDias = countEntregues > 0 ? Math.round(somaDias / countEntregues) : 0
      return { total: projects.length, onTime, late, emCurso, mediaDias }
    } catch { return { total: 0, onTime: 0, late: 0, emCurso: 0, mediaDias: 0 } }
  }, [storageTick])

  // ── Alertas críticos: projetos com prazo de entrega ultrapassado ──────
  // Aparece a brilhar vermelho até o admin marcar o projeto como Entregue.
  const projetosAtrasados = useMemo(() => {
    if (storageTick === 0) return [] as { id: string; noivos: string; entregaPrevista: string; diasAtraso: number; foto?: string }[]
    try {
      const userRaw = localStorage.getItem('painel-fotografo-user-projects')
      const userProjects: any[] = userRaw ? JSON.parse(userRaw) : []
      const patchesRaw = localStorage.getItem('painel-fotografo-project-patches')
      const patches: Record<string, any> = patchesRaw ? JSON.parse(patchesRaw) : {}

      const todayMs = new Date(TODAY_YEAR_NUM, TODAY_MONTH_IDX, TODAY_DAY_NUM).getTime()
      const parsePt = (s: string): number => {
        const cleaned = (s || '').split('—')[0].trim()
        const [d, m, y] = cleaned.split('/').map(Number)
        if (!d || !m || !y) return 0
        return new Date(y, m-1, d).getTime()
      }

      // Mocks (com patches aplicados) + user-projects
      const mockData = MOCK_PROJECTS
        .map(p => patches[p.id] ? { ...p, ...patches[p.id] } : p)
        .filter(p => !(p as any).archived && !(p as any).cancelled)

      const all: any[] = [
        ...userProjects.filter(p => !p.archived && !p.cancelled),
        ...mockData,
      ]

      const result: { id: string; noivos: string; entregaPrevista: string; diasAtraso: number; foto?: string }[] = []
      const seen = new Set<string>()
      all.forEach(p => {
        if (!p?.id || seen.has(p.id)) return
        seen.add(p.id)
        if (p.stage === 'Entregue') return
        const epMs = parsePt(p.entregaPrevista || '')
        if (!epMs || epMs >= todayMs) return
        const diasAtraso = Math.floor((todayMs - epMs) / 86400000)
        result.push({
          id: p.id,
          noivos: p.noivos || 'Projeto',
          entregaPrevista: p.entregaPrevista,
          diasAtraso,
          foto: p.foto,
        })
      })
      // Mais atrasado primeiro
      return result.sort((a, b) => b.diasAtraso - a.diasAtraso)
    } catch { return [] as any[] }
  }, [storageTick])

  // ── Auto-notificação: envia email ao freelancer quando há projetos
  //    atrasados ainda não notificados. Evita duplicados via localStorage.
  useEffect(() => {
    if (projetosAtrasados.length === 0) return
    if (typeof window === 'undefined') return

    let cancelled = false
    ;(async () => {
      try {
        const profile = loadFreelancerProfile()
        if (!profile.email || !profile.email.includes('@')) return

        // IDs já notificados (não voltar a enviar)
        const raw = localStorage.getItem('painel-fotografo-notified-overdue')
        const notified = new Set<string>(raw ? JSON.parse(raw) : [])

        // Filtra os que faltam notificar
        const pending = projetosAtrasados.filter(p => !notified.has(p.id))
        if (pending.length === 0) return

        // Dispara em série (sem bloquear) para não saturar API
        for (const proj of pending) {
          if (cancelled) break
          try {
            const res = await fetch('/api/painel-editor/notify-projeto-atrasado', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to: profile.email,
                freelancerNome: profile.nome,
                noivos: proj.noivos,
                entregaPrevista: proj.entregaPrevista,
                diasAtraso: proj.diasAtraso,
                foto: proj.foto,
              }),
            })
            const data = await res.json().catch(() => ({}))
            if (res.ok && data?.ok) {
              notified.add(proj.id)
              localStorage.setItem('painel-fotografo-notified-overdue', JSON.stringify([...notified]))
            }
          } catch {}
        }
      } catch {}
    })()

    return () => { cancelled = true }
  }, [projetosAtrasados])

  // ── Próximos compromissos: TODAS as tarefas (user + auto + mocks) ──────
  // Filtra: não concluídas, ordena por data+hora ASC, limita a 5
  const compromissos = useMemo(() => {
    if (storageTick === 0) return [] as { hora: string; titulo: string; sub: string; overdue: boolean; dateMs: number }[]
    try {
      const raw = localStorage.getItem('painel-fotografo-user-tasks')
      const userTasks: any[] = raw ? JSON.parse(raw) : []
      const delRaw = localStorage.getItem('painel-fotografo-deleted-tasks')
      const deleted = new Set<string>(delRaw ? JSON.parse(delRaw) : [])
      const userProjRaw = localStorage.getItem('painel-fotografo-user-projects')
      const userProj: any[] = userProjRaw ? JSON.parse(userProjRaw) : []
      const patchesRaw = localStorage.getItem('painel-fotografo-project-patches')
      const patches: Record<string, any> = patchesRaw ? JSON.parse(patchesRaw) : {}
      const deletedProjIds = new Set<string>()
      Object.entries(patches).forEach(([id, p]) => { if (p?.archived || p?.cancelled) deletedProjIds.add(id) })

      const todayMs = new Date(TODAY_YEAR_NUM, TODAY_MONTH_IDX, TODAY_DAY_NUM).getTime()
      const parseMs = (d: string, h?: string): number => {
        const [dd, mm, yyyy] = (d || '').split('/').map(Number)
        if (!dd || !mm || !yyyy) return 0
        const [hh, mi] = (h || '').split(':').map(Number)
        return new Date(yyyy, mm - 1, dd, hh || 0, mi || 0).getTime()
      }

      // Auto-tasks dos user-projects
      const autoUserTasks: any[] = []
      userProj.forEach(p => {
        const recebido = (p.recebido || '').split('—')[0].trim()
        const [d, m, y] = (recebido || '').split('/').map(Number)
        if (!d || !m || !y) return
        const offsets = [
          { title: 'Importar material',     days: 0 },
          { title: 'Organizar ficheiros',   days: 1 },
          { title: 'Iniciar edição',        days: 3 },
          { title: 'Color grading',         days: 7 },
          { title: 'Enviar primeira versão', days: 14 },
        ]
        offsets.forEach((o, i) => {
          const dt = new Date(y, m-1, d); dt.setDate(dt.getDate() + o.days)
          const deadline = `${String(dt.getDate()).padStart(2,'0')}/${String(dt.getMonth()+1).padStart(2,'0')}/${dt.getFullYear()}`
          autoUserTasks.push({ id: `${p.id}-task-${i}`, title: o.title, deadline, projectId: p.id, status: 'Pendente' })
        })
      })

      // Lookup nome de projeto (user + mocks via PROJECTS importado em outras páginas)
      // No dashboard só temos userProj — para mocks usamos um lookup adicional via MOCK_TASKS.projectId+title
      const projectNameLookup = new Map<string, string>()
      userProj.forEach(p => projectNameLookup.set(p.id, p.noivos || ''))
      // Mocks: usamos os projectIds p1..p5 mapeados aos nomes em MOCK_TASKS (sem PROJECTS importado, usamos t.projectId)
      const allRaw = [...userTasks, ...autoUserTasks, ...MOCK_TASKS]

      const seen = new Set<string>()
      return allRaw
        .filter(t => !deleted.has(t.id))
        .filter(t => t.status !== 'Concluída' && t.status !== 'Cancelada')
        .filter(t => !t.projectId || !deletedProjIds.has(t.projectId))
        .filter(t => { if (seen.has(t.id)) return false; seen.add(t.id); return true })
        .map(t => {
          const projeto = t.projectId ? projectNameLookup.get(t.projectId) || '' : ''
          const dateMs = parseMs(t.deadline, t.hora)
          return {
            hora: t.hora || '—',
            titulo: t.title,
            sub: projeto || (t.projectId ? '' : 'Sem projeto associado'),
            overdue: dateMs > 0 && dateMs < todayMs,
            dateMs,
          }
        })
        .sort((a, b) => a.dateMs - b.dateMs)
        .slice(0, 5)
    } catch { return [] as any[] }
  }, [storageTick])

  // ── Widget Tarefas (lateral): 2 últimas concluídas + 3 mais recentes ─────
  const tarefasWidget = useMemo(() => {
    if (storageTick === 0) return [] as { id: string; label: string; pct: number; done: boolean; ts: number }[]
    try {
      const raw = localStorage.getItem('painel-fotografo-user-tasks')
      const userTasks: any[] = raw ? JSON.parse(raw) : []
      const delRaw = localStorage.getItem('painel-fotografo-deleted-tasks')
      const deleted = new Set<string>(delRaw ? JSON.parse(delRaw) : [])
      const userProjRaw = localStorage.getItem('painel-fotografo-user-projects')
      const userProj: any[] = userProjRaw ? JSON.parse(userProjRaw) : []

      const alive = userTasks.filter(t => !deleted.has(t.id))

      const labelOf = (t: any) => {
        const proj = t.projectId ? userProj.find((p: any) => p.id === t.projectId)?.noivos : null
        return proj ? `${t.title} — ${proj}` : t.title
      }

      // Timestamp do id `user-task-${Date.now()}`
      const tsOf = (id: string) => {
        const n = Number((id || '').split('-').pop())
        return Number.isFinite(n) ? n : 0
      }

      const concluidas = alive
        .filter((t: any) => t.status === 'Concluída')
        .sort((a: any, b: any) => tsOf(b.id) - tsOf(a.id))
        .slice(0, 2)
        .map((t: any) => ({ id: t.id, label: labelOf(t), pct: 100, done: true, ts: tsOf(t.id) }))

      const recentes = alive
        .filter((t: any) => t.status !== 'Concluída' && t.status !== 'Cancelada')
        .sort((a: any, b: any) => tsOf(b.id) - tsOf(a.id))
        .slice(0, 3)
        .map((t: any) => {
          const pct = t.progress ?? (t.status === 'Em andamento' ? 30 : t.status === 'Em revisão' ? 70 : 0)
          return { id: t.id, label: labelOf(t), pct, done: false, ts: tsOf(t.id) }
        })

      // 3 mais recentes primeiro (incluindo "Novo" badge), depois as últimas concluídas
      return [...recentes, ...concluidas]
    } catch { return [] as any[] }
  }, [storageTick])

  // ── Recebimentos Total Anual (mesmo cálculo do /painel-fotografo/pagamentos) ──
  // Soma das parcelas com status 'Recebido' no ano corrente, aplicando overrides
  const totalAnualEuros = useMemo(() => {
    if (storageTick === 0) return 0
    try {
      // 1) user-projects do localStorage
      const userRaw = localStorage.getItem('painel-fotografo-user-projects')
      const userProjects: any[] = userRaw ? JSON.parse(userRaw) : []
      // 2) Patches sobre mocks (preço/stage etc.)
      const patchesRaw = localStorage.getItem('painel-fotografo-project-patches')
      const patches: Record<string, Partial<DataProject>> = patchesRaw ? JSON.parse(patchesRaw) : {}
      // 3) Payment overrides (Aguarda/Pago manual via dropdown)
      const ovRaw = localStorage.getItem('painel-fotografo-payment-overrides')
      const overrides: Record<string, { status: 'A receber'|'Recebido'; paidDate?: string; metodo?: string }> = ovRaw ? JSON.parse(ovRaw) : {}

      // user-mapped (formato Project) — mantém preço definido pelo user
      const userMapped: DataProject[] = userProjects.map(p => ({
        id: p.id, noivos: p.noivos ?? '—', foto: p.foto || '',
        email: p.email || '', telefone: p.telefone || '',
        recebido: (p.recebido || '').split('—')[0].trim(),
        dataCasamento: p.dataCasamento || '',
        entregaPrevista: p.entregaPrevista || '',
        pacote: p.pacote ?? 'Pacote Premium 👑',
        preco: typeof p.preco === 'number' && p.preco > 0 ? p.preco : (p.pacote === 'Pacote Essencial' ? 1800 : 3500),
        duracao: p.duracao || '',
        stage: p.stage ?? 'Novo Projeto',
        approval: p.approval ?? 'Aguardando Revisão',
        progress: 0, editor: p.editor || 'Editor Pro',
        finalEntregue: p.stage === 'Entregue',
        finalLink: p.finalLink || '',
        archived: p.archived, cancelled: p.cancelled,
      })) as any

      // Merge: user + mocks com patches (filtra eliminados)
      const merged: DataProject[] = [
        ...userMapped,
        ...MOCK_PROJECTS
          .map(p => patches[p.id] ? { ...p, ...patches[p.id] } : p)
          .filter(p => !(p as any).archived && !(p as any).cancelled),
      ]

      // Soma das parcelas Recebido no ano corrente
      const year = String(TODAY_YEAR_NUM)
      let total = 0
      merged.forEach(p => {
        const plan = paymentPlanFor(p)
        plan.forEach(inst => {
          const ov = overrides[p.id]
          const status = ov ? ov.status : inst.status
          const paidDate = ov ? ov.paidDate ?? null : inst.paidDate
          if (status === 'Recebido' && (paidDate ?? '').split('/')[2] === year) {
            total += inst.value
          }
        })
      })
      return total
    } catch { return 0 }
  }, [storageTick])

  const totalAnualLabel = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(totalAnualEuros) + ' €'

  // ── Unseen tasks (glow gold até clicar) ──────────────────────────────
  const [unseenTaskIds, setUnseenTaskIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    try {
      const raw = localStorage.getItem('painel-fotografo-unseen-tasks')
      const arr: string[] = raw ? JSON.parse(raw) : []
      setUnseenTaskIds(new Set(arr))
    } catch {}
    // Re-load também quando storageTick muda (criação de nova tarefa noutra tab/page)
  }, [storageTick])

  function markTaskSeen(id: string) {
    setUnseenTaskIds(prev => {
      if (!prev.has(id)) return prev
      const next = new Set(prev); next.delete(id)
      try { localStorage.setItem('painel-fotografo-unseen-tasks', JSON.stringify([...next])) } catch {}
      return next
    })
  }

  function markProjectSeen(id: string) {
    setUnseenIds(prev => {
      if (!prev.has(id)) return prev
      const next = new Set(prev); next.delete(id)
      try { localStorage.setItem('painel-fotografo-unseen-projects', JSON.stringify([...next])) } catch {}
      return next
    })
  }

  // Notificações: ver componente partilhado NotificationBell (sino + popover)

  // Links do painel levam o id do fotógrafo quando o admin abre o painel de alguém
  const com = (href: string) => freelancerId ? `${href}${href.includes('?') ? '&' : '?'}freelancer=${freelancerId}` : href
  const rail = RAIL_PAINEL.map(([href, nome, icone]): ItemRail => [com(href), nome, icone])
  const novosPorVer = novosProjetos.filter(p => unseenIds.has(p.id)).length

  // Anéis da abertura: em curso, no prazo e fora do prazo
  const { total, onTime, late, emCurso, mediaDias } = performanceStats
  const pct = (n: number) => total ? Math.round((n / total) * 100) : 0
  const aneis = [
    { nome: 'Entregue no prazo', n: onTime, cor: VERDE, raio: 54 },
    { nome: 'Em curso', n: emCurso, cor: OURO, raio: 42 },
    { nome: 'Entregue fora do prazo', n: late, cor: ROSA, raio: 30 },
  ]

  const kpis = [
    { label: 'Novos casamentos', valor: String(kpiCounts.novos), sub: 'À espera de início', cor: OURO, href: '/painel-fotografo/novos-projetos' },
    { label: 'Em andamento', valor: String(kpiCounts.andamento), sub: 'Em edição', cor: '#c3afd0', href: '/painel-fotografo/novos-projetos' },
    { label: 'Finalizados', valor: String(kpiCounts.finalizados), sub: 'Já entregues', cor: VERDE, href: '/painel-fotografo/novos-projetos' },
    { label: 'Recebimentos', valor: totalAnualLabel, sub: `Total de ${TODAY_YEAR_NUM}`, cor: '#e6c98f', href: '/painel-fotografo/pagamentos' },
  ]

  return (
    <main className="crm-v ft pf">
      <div className="ft-fundo" aria-hidden />
      <RailCrm ativo={com('/painel-fotografo')} itens={rail} />

      <div className="cv-wrap">
        {/* ── TOPO ── */}
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>O meu painel</h1>
              <p>Equipa · <b>{displayRole}</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <div className="pf-sinos">
            <NotificationBell />
            <MessagesBell />
          </div>
          <Link href={com('/painel-fotografo/dados-pessoais')} className="cv-user">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={displayPhoto} alt="" />
            <div><b>{displayName}</b><small>{displayRole}</small></div>
          </Link>
        </header>

        {/* ── Abertura: a câmara fica à vista à direita ── */}
        <div className="an-abre">
          <section className="ft-hero">
            <div className="pf-ola">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={displayPhoto} alt={displayFull} />
              <h2>Olá, {displayName}</h2>
            </div>
            <p>Os teus casamentos, os prazos de entrega e as tarefas, tudo num só sítio.</p>
            <div className="pf-acoes">
              <Link href={com('/painel-fotografo/novos-projetos')} className="cv-btn ouro">Os meus casamentos</Link>
              <Link href={com('/painel-fotografo/calendario')} className="cv-btn">Calendário</Link>
            </div>
          </section>

          <section className="cv-panel an" aria-label="As minhas entregas">
            <h3>As minhas entregas</h3>
            <p>Todos os casamentos atribuídos</p>
            <div className="an-corpo">
              <div className="an-graf">
                <svg viewBox="0 0 124 124" aria-hidden>
                  <g transform="matrix(0 -1 -1 0 124 124)" fill="none" strokeWidth="8">
                    {aneis.map(a => (
                      <g key={a.nome}>
                        <circle cx="62" cy="62" r={a.raio} stroke="rgba(243,237,226,.09)" />
                        {a.n > 0 && <circle cx="62" cy="62" r={a.raio} pathLength={100} stroke={a.cor}
                          strokeLinecap={pct(a.n) < 100 ? 'round' : 'butt'} strokeDasharray={`${pct(a.n)} 100`} className="an-arco" />}
                      </g>
                    ))}
                  </g>
                </svg>
                <div><b>{total}</b></div>
              </div>
              <ul>
                {aneis.map(a => (
                  <li key={a.nome}>
                    <span><i style={{ background: a.cor }} />{a.nome}</span>
                    <b>{pct(a.n)}%<small>{a.n}</small></b>
                  </li>
                ))}
              </ul>
            </div>
            <p className="an-pe">
              {onTime + late > 0
                ? `Em média ${mediaDias} ${mediaDias === 1 ? 'dia' : 'dias'} entre receber e entregar`
                : 'Ainda sem casamentos entregues'}
            </p>
          </section>
        </div>

        {/* ── Entregas com o prazo ultrapassado ── */}
        {projetosAtrasados.length > 0 && (
          <section className="cv-panel pf-atrasos">
            <div className="cv-ph">
              <h2>{projetosAtrasados.length === 1 ? '1 entrega atrasada' : `${projetosAtrasados.length} entregas atrasadas`}</h2>
              <Link href={com('/painel-fotografo/novos-projetos')}>{projetosAtrasados.length > 5 ? `Ver mais ${projetosAtrasados.length - 5}` : 'Resolver'}</Link>
            </div>
            <div className="pf-lista">
              {projetosAtrasados.slice(0, 5).map(p => (
                <Link key={p.id} href={com(`/painel-fotografo/novos-projetos?open=${p.id}`)} className="pf-linha">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.foto && <img src={p.foto} alt="" />}
                  <span className="pf-nome"><b>{p.noivos}</b><small>Prazo: {p.entregaPrevista}</small></span>
                  <span className="pf-dir"><b>{p.diasAtraso} d</b><small>de atraso</small></span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ── Ponto de situação ── */}
        <div className="ft-kpis">
          {kpis.map(k => (
            <Link key={k.label} href={com(k.href)} className="cv-panel ft-kpi">
              <span className="cv-ponto"><i style={{ background: k.cor }} />{k.label}</span>
              <div><b style={{ color: k.cor }}>{k.valor}</b><small>{k.sub}</small></div>
            </Link>
          ))}
        </div>

        <div className="pf-tres">
          <div className="pf-col">
            <section className="cv-panel">
              <div className="cv-ph">
                <h2>Novos eventos</h2>
                {novosPorVer > 0 && <span className="pf-novo">{novosPorVer} por ver</span>}
                <Link href={com('/painel-fotografo/novos-projetos')}>Ver todos</Link>
              </div>
              <div className="pf-lista">
                {novosProjetos.map(p => (
                  <Link key={p.id} href={com(`/painel-fotografo/novos-projetos?open=${p.id}`)} className={`pf-linha${unseenIds.has(p.id) ? ' nova' : ''}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.foto} alt="" />
                    <span className="pf-nome"><b>{p.noivos}</b><small>{fmtDate(p.data)}</small></span>
                    <span className="pf-dir"><small>Entrega</small><b>{fmtDate(p.entrega)}</b></span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="cv-panel">
              <div className="cv-ph"><h2>Tarefas</h2><Link href={com('/painel-fotografo/tarefas')}>Ver todas</Link></div>
              {tarefasWidget.length === 0 ? (
                <p className="pf-vazio">Ainda não tens tarefas. <Link href={com('/painel-fotografo/tarefas')}>Criar tarefa</Link></p>
              ) : (
                <div className="pf-lista">
                  {tarefasWidget.map(t => (
                    <Link key={t.id} href={com('/painel-fotografo/tarefas')} onClick={() => markTaskSeen(t.id)} className={`pf-tarefa${t.done ? ' feita' : ''}`}>
                      <span>
                        <b>{t.label}</b>
                        {unseenTaskIds.has(t.id) && !t.done && <i className="pf-novo" style={{ fontStyle: 'normal' }}>Nova</i>}
                        <em>{t.pct}%</em>
                      </span>
                      <div className="cv-bar"><i style={{ width: `${t.pct}%` }} /></div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="pf-col">
            <section className="cv-panel">
              <div className="cv-ph">
                <h2>Calendário</h2>
                <div className="pf-mes">
                  <span>{MESES[view.m]} {view.y}</span>
                  {([['‹', -1, 'Mês anterior'], ['›', 1, 'Mês seguinte']] as const).map(([s, n, nome]) => (
                    <button key={s} type="button" className="cv-sq" aria-label={nome}
                      onClick={() => { const d = new Date(view.y, view.m + n, 1); setView({ y: d.getFullYear(), m: d.getMonth() }) }}>{s}</button>
                  ))}
                </div>
              </div>
              <div className="pf-dias">
                {DIAS.map((d, i) => <small key={i}>{d}</small>)}
                {cells.map((c, i) => {
                  const marcas = [
                    c.hasCreation && MARCAS.evento,
                    c.hasDelivery && MARCAS.entrega,
                    c.hasTask && MARCAS.tarefa,
                  ].filter(Boolean) as string[]
                  const detalhe = [
                    ...(c.creationNames ?? []).map(n => `Evento: ${n}`),
                    ...(c.deliveryNames ?? []).map(n => `Entrega: ${n}`),
                    ...(c.taskNames ?? []).map(n => `Tarefa: ${n}`),
                  ].join('\n')
                  return (
                    <div key={i} title={detalhe || undefined}
                      className={`pf-dia${c.current ? '' : ' fora'}${c.isToday ? ' hoje' : ''}${marcas.length ? ' com' : ''}`}>
                      {c.day}
                      {marcas.length > 0 && <span>{marcas.map(m => <i key={m} style={{ background: m }} />)}</span>}
                    </div>
                  )
                })}
              </div>
              <div className="pf-leg">
                <span><i style={{ background: MARCAS.evento }} />Evento</span>
                <span><i style={{ background: MARCAS.entrega }} />Entrega</span>
                <span><i style={{ background: MARCAS.tarefa }} />Tarefa</span>
              </div>
            </section>

            <section className="cv-panel">
              <div className="cv-ph"><h2>Próximos compromissos</h2><Link href={com('/painel-fotografo/tarefas')}>Ver todos</Link></div>
              {compromissos.length === 0 ? (
                <p className="pf-vazio">Sem compromissos marcados. <Link href={com('/painel-fotografo/tarefas')}>Criar tarefa</Link></p>
              ) : compromissos.map((c, i) => (
                <div key={i} className="pf-comp">
                  <em>{c.hora !== '—' || !c.dateMs ? c.hora : new Date(c.dateMs).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' })}</em>
                  <span className="ft-membro-n pf-nome"><b>{c.titulo}</b>{c.sub && <small>{c.sub}</small>}</span>
                  {c.overdue && <small>Atrasada</small>}
                </div>
              ))}
            </section>
          </div>

          <div className="pf-col">
            <section className="cv-panel">
              <div className="cv-ph"><h2>Finalizados</h2><Link href={com('/painel-fotografo/novos-projetos')}>Ver todos</Link></div>
              <div className="pf-fins">
                {finalizadosProjetos.map(p => (
                  <Link key={p.id} href={com(`/painel-fotografo/novos-projetos?open=${p.id}`)} className="pf-fim">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.foto} alt="" />
                    <span className="pf-nome"><b>{p.noivos}</b><small>Entregue a {fmtDate(p.entrega)}</small></span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="cv-panel">
              <div className="cv-ph"><h2>Recebimentos</h2><Link href={com('/painel-fotografo/pagamentos')}>Pagamentos</Link></div>
              <p className="pf-total">{totalAnualLabel}</p>
              <svg viewBox={`0 0 ${chartPath.w} ${chartPath.h}`} className="pf-graf" aria-hidden>
                <defs>
                  <linearGradient id="pfArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={OURO} stopOpacity=".35" />
                    <stop offset="100%" stopColor={OURO} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={`${chartPath.path} L ${chartPath.last.x} ${chartPath.h} L 6 ${chartPath.h} Z`} fill="url(#pfArea)" />
                <path d={chartPath.path} fill="none" stroke={OURO} strokeWidth="2" strokeLinecap="round" />
                <circle cx={chartPath.last.x} cy={chartPath.last.y} r="4" fill={OURO} />
              </svg>
              <div className="pf-eixo">{[1, 5, 10, 15, 20, 25, 31].map(d => <span key={d}>{d}</span>)}</div>
            </section>
          </div>
        </div>

        <footer className="pf-pe">
          <span>RL Photo.Video</span>
          <Link href="/photo">Voltar ao menu principal</Link>
        </footer>
      </div>
    </main>
  )
}
