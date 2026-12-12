'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { TODAY as TODAY_PT, TASKS as MOCK_TASKS, PROJECTS as MOCK_PROJECTS, paymentPlanFor, type Project as DataProject } from './_data/projects'
import { NotificationBell } from './_components/NotificationBell'
import { MessagesBell } from './_components/MessagesBell'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import '../crm/crm-vidro.css'
import { loadFreelancerProfile, rememberEditorId, rememberAdminMode, getEditorId } from './_data/freelancer-profile'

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
//  Dark · Cinematic · Gold accents · Glassmorphism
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

function fmtDate(d: string) {
  const [y, m, dd] = (d || '').slice(0, 10).split('-')
  return y && m && dd ? `${dd}/${m}/${y}` : ''
}

// Trabalho real do editor, já com as edições da RL aplicadas por cima do envio
type Trabalho = {
  id: string; noivos: string; local: string; data: string; prazo: string; recebido: string
  entregueEm: string; foto: string; stage: string; lida: boolean
}
const FEITO = ['Finalizado', 'Entregue']
const COR_STAGE: Record<string, string> = {
  'Novo': '#e3a090', 'Em Edição': '#dba27c', 'Para Revisão': '#a9b8c4', 'Finalizado': '#c3afd0', 'Entregue': '#9db58b',
}
const diasEntre = (a: string, b: string) =>
  Math.round((Date.parse(b.slice(0, 10) + 'T12:00:00Z') - Date.parse(a.slice(0, 10) + 'T12:00:00Z')) / 86400000)
const hojeIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

// Barra da esquerda do painel
const RAIL: ItemRail[] = [
  ['/painel-editor', 'Dashboard', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/painel-editor/novos-projetos', 'Projetos', 'M3 7h12v10H3zM15 11l6-3.5v9L15 13'],
  ['/painel-editor/pagamentos', 'Pagamentos', 'M17 6.5A6.5 6.5 0 1017 17.5M4 10.5h9M4 13.5h9'],
  ['/painel-editor/tarefas', 'Tarefas', 'M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M11 6.5h9M11 13.5h9M11 19h6'],
  ['/painel-editor/calendario', 'Calendário', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
  ['/painel-editor/workflow', 'Workflow', 'M4 4h6v5H4zM14 15h6v5h-6zM7 9v4a2 2 0 002 2h5'],
  ['/painel-editor/musicas', 'Biblioteca', 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z'],
  ['/painel-editor/dados-pessoais', 'Dados Pessoais', 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5'],
  ['/painel-editor/guia', 'Guia do Portal', 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 113.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17h.01'],
]

/** Miniatura do projeto; sem fotografia fica o símbolo do filme. */
function Foto({ src, nome }: { src?: string; nome: string }) {
  return (
    <span className="ed-foto">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt={nome} /> : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3 7h12v10H3zM15 11l6-3.5v9L15 13" /></svg>}
    </span>
  )
}

// Foto fallback para o caso de o freelancer não ter foto
const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=200&h=200&fit=crop&crop=face'

// ── Trabalhos reais enviados pela RL a este editor ──────────────────
function TrabalhosRLSection({ jobs, hoje }: { jobs: Trabalho[]; hoje: string }) {
  if (jobs.length === 0) return null
  const ordem = [...jobs].sort((a, b) =>
    Number(FEITO.includes(a.stage)) - Number(FEITO.includes(b.stage)) || (a.prazo || '9').localeCompare(b.prazo || '9'))
  return (
    <section className="cv-panel ed-bloco">
      <div className="cv-ph"><h2>Trabalhos da RL para editar</h2><span className="ed-n">{jobs.length}</span></div>
      <div className="ed-trabalhos">
        {ordem.map(j => {
          const d = j.prazo ? diasEntre(hoje, j.prazo) : null
          return (
            // O download só abre na página do trabalho, depois de o vídeo estar Em Edição
            <Link key={j.id} href={`/painel-editor/novos-projetos?open=${encodeURIComponent(j.id)}`}
              className="cv-tile ed-trab" style={{ borderLeftColor: COR_STAGE[j.stage] ?? '#d8be93' }}>
              <p className="t"><b>{j.noivos}</b>{!j.lida && <em className="novo">Novo</em>}</p>
              <small>{[j.local, fmtDate(j.data)].filter(Boolean).join(' · ')}</small>
              <p className="f">
                <span className="cv-ponto"><i style={{ background: COR_STAGE[j.stage] ?? '#d8be93' }} />{j.stage}</span>
                {!FEITO.includes(j.stage) && d !== null && (
                  <span className={d < 0 ? 'mau' : d < 30 ? 'perto' : ''}>{d < 0 ? `Atrasado ${-d} dias` : `Prazo em ${d} dias`}</span>
                )}
              </p>
              <span className="abrir">Abrir trabalho →</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default function PainelEditor() {
  const params = useSearchParams()
  // Mantém o editor mesmo quando a navegação volta a /painel-editor sem o
  // ?freelancer na URL (lê do localStorage, tal como as sub-páginas via
  // getEditorId). Sem isto, voltar ao Dashboard caía no modo demo.
  const freelancerId = (params?.get('freelancer') ?? null) || getEditorId()
  const [freelancer, setFreelancer] = useState<FreelancerData | null>(null)

  // Memoriza o id do editor para as sub-páginas o lerem (getEditorId).
  useEffect(() => { rememberEditorId(freelancerId) }, [freelancerId])

  // Modo admin (maquete): se entrou com ?admin=1, memoriza para a sessão toda
  // (as sub-páginas lêem via isAdminMode e mantêm a edição ativa).
  useEffect(() => { rememberAdminMode(params?.get('admin') === '1') }, [params])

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

  // Foto do perfil guardada em Dados Pessoais (freelancers.perfil_editor.foto).
  // Sem isto o avatar caía no localStorage do browser, que é partilhado e
  // mostrava a foto de outra pessoa a quem abrisse o painel.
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

  // Lê perfil de localStorage (definido em /painel-editor/dados-pessoais)
  // — tem prioridade sobre nome/foto do API freelancer
  const [profileNome, setProfileNome] = useState<string>('')
  const [profileFoto, setProfileFoto] = useState<string>('')
  const [profileFuncao, setProfileFuncao] = useState<string>('Editor de Vídeo')
  useEffect(() => {
    function refresh() {
      try {
        const p = loadFreelancerProfile()
        setProfileNome(p.nome || '')
        setProfileFoto(p.foto || '')
        setProfileFuncao(p.funcao || 'Editor de Vídeo')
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

  // Hierarquia: 1) Freelancer real da BD (por ?freelancer=<id>) — fonte de verdade
  //   2) Profile do localStorage (só como fallback; é partilhado no browser, por
  //      isso NÃO pode sobrepor-se ao membro carregado) 3) fallback genérico.
  const effectiveNome = (freelancer?.nome || profileNome.trim() || 'Editor Pro').trim()
  // Nomes guardados em maiúsculas aparecem só com a inicial grande
  const primeiro = effectiveNome.split(' ')[0]
  const displayName  = primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase()
  const displayFull  = effectiveNome
  const displayEmail = freelancer?.email ?? 'editorpro@mail.com'
  // Cargo a partir do status REAL da BD (mapeado); só usa o profileFuncao do
  // localStorage como fallback quando não há freelancer carregado.
  const STATUS_FUNCAO: Record<string, string> = {
    FOTOGRAFO: 'Fotógrafo', VIDEOGRAFO: 'Videógrafo', EDITORES: 'Editor de Vídeo',
    EDITOR: 'Editor de Vídeo', ASSISTENTE: 'Assistente', OUTRO: 'Equipa',
  }
  const displayFuncao = freelancer?.status
    ? (STATUS_FUNCAO[freelancer.status] ?? freelancer.status)
    : (profileFuncao || 'Editor de Vídeo')
  const displayRole  = displayFuncao
  // Com um editor real carregado (?freelancer=<id>) a foto vem só da BD: o
  // localStorage é do browser, não da pessoa, e mostrava a foto errada.
  const displayPhoto = freelancerId
    ? (freelancer?.foto_url || perfilFoto.trim() || DEFAULT_AVATAR)
    : (profileFoto.trim() || DEFAULT_AVATAR)

  // ── Novos Projetos — mock só quando NÃO há editor real (?freelancer=) ──
  const hasEditor = !!freelancerId
  const [novosProjetos, setNovosProjetos] = useState<NovoMini[]>(hasEditor ? [] : MOCK_NOVOS)
  const [finalizadosProjetos, setFinalizadosProjetos] = useState<typeof MOCK_FINALIZADOS>(hasEditor ? [] : MOCK_FINALIZADOS)
  const [unseenIds, setUnseenIds] = useState<Set<string>>(new Set())
  const [storageTick, setStorageTick] = useState(0)  // refresh signal para useMemos que leem localStorage
  // Inicializa com contagens calculadas dos defaults do mock (0 quando há editor real)
  const initialKpis = hasEditor ? { novos: 0, andamento: 0, finalizados: 0 } : (() => {
    const stages = Object.values(MOCK_PROJECTS_STAGES)
    return {
      novos:       stages.filter(s => s === 'Novo Projeto').length,
      andamento:   stages.filter(s => EDITING_STAGES.includes(s)).length,
      finalizados: stages.filter(s => s === 'Entregue').length,
    }
  })()
  const [kpiCounts, setKpiCounts] = useState(initialKpis)

  // ── DADOS REAIS do editor (substituem o mock quando há ?freelancer=<id>) ──
  const [trabalhos, setTrabalhos] = useState<Trabalho[]>([])
  const hoje = hojeIso()
  const [realPagamentos, setRealPagamentos] = useState<any[]>([])
  const FINALIZADO_STAGES = ['Finalizado', 'Entregue']
  useEffect(() => {
    if (!freelancerId) return
    let cancelled = false
    Promise.all([
      fetch(`/api/painel-editor/projetos?freelancer=${freelancerId}`).then(r => r.json()).catch(() => ({})),
      fetch(`/api/painel-editor/workflow?freelancer=${freelancerId}`).then(r => r.json()).catch(() => ({})),
      fetch(`/api/freelancer-pagamentos?freelancer_id=${freelancerId}`).then(r => r.json()).catch(() => ({})),
    ]).then(([p, w, pg]) => {
      if (cancelled) return
      const jobs: any[] = Array.isArray(p?.jobs) ? p.jobs : []
      const wf: Record<string, string> = (w?.workflow && typeof w.workflow === 'object') ? w.workflow : {}
      const pagamentos: any[] = Array.isArray(pg?.pagamentos) ? pg.pagamentos : []
      setRealPagamentos(pagamentos)
      const stageOf = (j: any) => wf[j.referencia || j.notifId] || 'Novo'
      setTrabalhos(jobs.map((j, i) => {
        const o = j.overrides ?? {}
        return {
          id: j.referencia || j.notifId || String(i),
          noivos: o.noivos || j.noivos || j.local || 'Evento',
          local: o.local || j.local || '',
          data: ptToISODate(o.dataCasamento || '') || String(j.data_casamento ?? ''),
          prazo: ptToISODate(o.entregaPrevista || '') || String(j.prazoVideo ?? ''),
          recebido: ptToISODate(o.recebido || '') || String(j.sentAt ?? ''),
          entregueEm: String(j.revisao?.entregaEm ?? ''),
          foto: o.foto || '', stage: stageOf(j), lida: !!j.lida,
        }
      }))
      const novos = jobs.filter(j => stageOf(j) === 'Novo')
      const andamento = jobs.filter(j => { const s = stageOf(j); return s !== 'Novo' && !FINALIZADO_STAGES.includes(s) })
      const finalizados = jobs.filter(j => FINALIZADO_STAGES.includes(stageOf(j)))
      setNovosProjetos(novos.map(j => ({
        id: j.referencia || j.notifId, noivos: j.overrides?.noivos || j.noivos || j.local || 'Evento',
        data: j.data_casamento ?? '', entrega: ptToISODate(j.overrides?.entregaPrevista || '') || j.prazoVideo || '', foto: j.overrides?.foto || '', status: 'Novo', createdAt: j.sentAt ?? '',
      })) as NovoMini[])
      setFinalizadosProjetos(finalizados.map(j => ({
        id: j.referencia || j.notifId, noivos: j.overrides?.noivos || j.noivos || j.local || 'Evento', entrega: j.revisao?.entregaEm || '', foto: j.overrides?.foto || '',
      })) as any)
      setKpiCounts({ novos: novos.length, andamento: andamento.length, finalizados: finalizados.length })
    })
    return () => { cancelled = true }
  }, [freelancerId])

  // Recebimentos reais deste ano (pagamentos pagos) — usado no KPI e financeiro.
  const realRecebido = useMemo(
    () => realPagamentos.filter(p => String(p.status ?? '').toUpperCase() === 'PAGO' && String(p.data_pago ?? '').startsWith(String(new Date().getFullYear()))).reduce((s, p) => s + (Number(p.valor) || 0), 0),
    [realPagamentos],
  )

  function loadFromStorage() {
    if (freelancerId) {
      // Editor real: os dados vêm da BD (efeito acima). Não usar mock/localStorage.
      return
    }
    try {
      const raw = localStorage.getItem('painel-editor-user-projects')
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
        const patchesJson = localStorage.getItem('painel-editor-project-patches')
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
      const unseenJson = localStorage.getItem('painel-editor-unseen-projects')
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
  const today = hasEditor ? new Date() : new Date(TODAY_YEAR_NUM, TODAY_MONTH_IDX, TODAY_DAY_NUM)
  const anoAtual = today.getFullYear()
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() })

  // ── Marcas no calendário: criações + entregas + tarefas ───────────────
  // Mapa: 'YYYY-MM-DD' → { creations: string[], deliveries: string[], tasks: string[] }
  const calendarMarks = useMemo(() => {
    const marks: Record<string, { creations: string[]; deliveries: string[]; tasks: string[] }> = {}
    const ensure = (k: string) => { if (!marks[k]) marks[k] = { creations: [], deliveries: [], tasks: [] }; return marks[k] }
    if (hasEditor) {
      // Editor real: dia em que recebeu o trabalho e prazo dos que faltam entregar
      for (const t of trabalhos) {
        if (t.recebido) ensure(t.recebido.slice(0, 10)).creations.push(t.noivos)
        if (t.prazo && !FEITO.includes(t.stage)) ensure(t.prazo.slice(0, 10)).deliveries.push(t.noivos)
      }
      return marks
    }

    // 1) Projetos criados pelo utilizador (localStorage) — têm recebido + entregaPrevista
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem('painel-editor-user-projects') : null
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
      const w = typeof window !== 'undefined' ? window : null
      const userTasksRaw = w ? localStorage.getItem('painel-editor-user-tasks') : null
      const userTasks: any[] = userTasksRaw ? JSON.parse(userTasksRaw) : []
      const delRaw = w ? localStorage.getItem('painel-editor-deleted-tasks') : null
      const deleted = new Set<string>(delRaw ? JSON.parse(delRaw) : [])
      const userProjRaw = w ? localStorage.getItem('painel-editor-user-projects') : null
      const userProj: any[] = userProjRaw ? JSON.parse(userProjRaw) : []
      const patchesRaw = w ? localStorage.getItem('painel-editor-project-patches') : null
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
  }, [novosProjetos, storageTick, hasEditor, trabalhos])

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

  // Gráfico: recebido em cada mês do ano (editor real: pagamentos pagos)
  const porMes = useMemo(() => {
    const m = new Array(12).fill(0) as number[]
    if (!hasEditor) return m.map((_, i) => MOCK_REVENUE[i + 4] ?? 0)
    for (const p of realPagamentos) {
      const d = String(p.data_pago ?? '')
      if (String(p.status ?? '').toUpperCase() === 'PAGO' && d.startsWith(String(anoAtual))) m[Number(d.slice(5, 7)) - 1] += Number(p.valor) || 0
    }
    return m
  }, [hasEditor, realPagamentos, anoAtual])
  const maxMes = Math.max(1, ...porMes)
  const porReceber = hasEditor
    ? realPagamentos.filter(p => !['PAGO', 'CANCELADO'].includes(String(p.status ?? '').toUpperCase())).reduce((t, p) => t + (Number(p.valor) || 0), 0)
    : 0

  // ── Stats de Performance: total + on-time + late + média de dias ─────
  const performanceStats = useMemo(() => {
    if (typeof window === 'undefined' || hasEditor) return { total: 0, onTime: 0, late: 0, emCurso: 0, mediaDias: 0 }
    try {
      const userRaw = localStorage.getItem('painel-editor-user-projects')
      const userProjects: any[] = userRaw ? JSON.parse(userRaw) : []
      const patchesRaw = localStorage.getItem('painel-editor-project-patches')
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
  }, [storageTick, hasEditor])

  // ── Alertas críticos: projetos com prazo de entrega ultrapassado ──────
  // Aparece a brilhar vermelho até o admin marcar o projeto como Entregue.
  const projetosAtrasados = useMemo(() => {
    if (typeof window === 'undefined' || hasEditor) return [] as { id: string; noivos: string; entregaPrevista: string; diasAtraso: number; foto?: string }[]
    try {
      const userRaw = localStorage.getItem('painel-editor-user-projects')
      const userProjects: any[] = userRaw ? JSON.parse(userRaw) : []
      const patchesRaw = localStorage.getItem('painel-editor-project-patches')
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
        const raw = localStorage.getItem('painel-editor-notified-overdue')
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
              localStorage.setItem('painel-editor-notified-overdue', JSON.stringify([...notified]))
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
    if (typeof window === 'undefined' || hasEditor) return [] as { hora: string; titulo: string; sub: string; overdue: boolean; dateMs: number }[]
    try {
      const raw = localStorage.getItem('painel-editor-user-tasks')
      const userTasks: any[] = raw ? JSON.parse(raw) : []
      const delRaw = localStorage.getItem('painel-editor-deleted-tasks')
      const deleted = new Set<string>(delRaw ? JSON.parse(delRaw) : [])
      const userProjRaw = localStorage.getItem('painel-editor-user-projects')
      const userProj: any[] = userProjRaw ? JSON.parse(userProjRaw) : []
      const patchesRaw = localStorage.getItem('painel-editor-project-patches')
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
    if (typeof window === 'undefined' || hasEditor) return [] as { id: string; label: string; pct: number; done: boolean; ts: number }[]
    try {
      const raw = localStorage.getItem('painel-editor-user-tasks')
      const userTasks: any[] = raw ? JSON.parse(raw) : []
      const delRaw = localStorage.getItem('painel-editor-deleted-tasks')
      const deleted = new Set<string>(delRaw ? JSON.parse(delRaw) : [])
      const userProjRaw = localStorage.getItem('painel-editor-user-projects')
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

  // ── Recebimentos Total Anual (mesmo cálculo do /painel-editor/pagamentos) ──
  // Soma das parcelas com status 'Recebido' no ano corrente, aplicando overrides
  const totalAnualEuros = useMemo(() => {
    if (typeof window === 'undefined') return 0
    if (hasEditor) return realRecebido  // editor real: soma dos pagamentos reais
    try {
      // 1) user-projects do localStorage
      const userRaw = localStorage.getItem('painel-editor-user-projects')
      const userProjects: any[] = userRaw ? JSON.parse(userRaw) : []
      // 2) Patches sobre mocks (preço/stage etc.)
      const patchesRaw = localStorage.getItem('painel-editor-project-patches')
      const patches: Record<string, Partial<DataProject>> = patchesRaw ? JSON.parse(patchesRaw) : {}
      // 3) Payment overrides (Aguarda/Pago manual via dropdown)
      const ovRaw = localStorage.getItem('painel-editor-payment-overrides')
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
  }, [storageTick, hasEditor, realRecebido])

  const totalAnualLabel = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(totalAnualEuros) + ' €'

  // ── Unseen tasks (glow gold até clicar) ──────────────────────────────
  const [unseenTaskIds, setUnseenTaskIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    try {
      const raw = localStorage.getItem('painel-editor-unseen-tasks')
      const arr: string[] = raw ? JSON.parse(raw) : []
      setUnseenTaskIds(new Set(arr))
    } catch {}
    // Re-load também quando storageTick muda (criação de nova tarefa noutra tab/page)
  }, [storageTick])

  function markTaskSeen(id: string) {
    setUnseenTaskIds(prev => {
      if (!prev.has(id)) return prev
      const next = new Set(prev); next.delete(id)
      try { localStorage.setItem('painel-editor-unseen-tasks', JSON.stringify([...next])) } catch {}
      return next
    })
  }

  function markProjectSeen(id: string) {
    setUnseenIds(prev => {
      if (!prev.has(id)) return prev
      const next = new Set(prev); next.delete(id)
      try { localStorage.setItem('painel-editor-unseen-projects', JSON.stringify([...next])) } catch {}
      return next
    })
  }

  // ── Editor real: performance, atrasos e próximos prazos a partir dos trabalhos ──
  const perf = useMemo(() => {
    if (!hasEditor) return performanceStats
    const feitos = trabalhos.filter(t => FEITO.includes(t.stage))
    const comData = feitos.filter(t => t.entregueEm)
    const dias = comData.filter(t => t.recebido).map(t => Math.max(0, diasEntre(t.recebido, t.entregueEm)))
    const late = comData.filter(t => t.prazo && t.entregueEm.slice(0, 10) > t.prazo.slice(0, 10)).length
    return {
      total: trabalhos.length, onTime: feitos.length - late, late, emCurso: trabalhos.length - feitos.length,
      mediaDias: dias.length ? Math.round(dias.reduce((a, b) => a + b, 0) / dias.length) : 0,
    }
  }, [hasEditor, trabalhos, performanceStats])
  const atrasados = hasEditor
    ? trabalhos.filter(t => !FEITO.includes(t.stage) && t.prazo && diasEntre(t.prazo, hoje) > 0)
        .map(t => ({ id: t.id, noivos: t.noivos, entregaPrevista: fmtDate(t.prazo), diasAtraso: diasEntre(t.prazo, hoje), foto: t.foto }))
        .sort((a, b) => b.diasAtraso - a.diasAtraso)
    : projetosAtrasados
  const proximos: { hora: string; titulo: string; sub: string; overdue: boolean }[] = hasEditor
    ? trabalhos.filter(t => !FEITO.includes(t.stage) && t.prazo)
        .sort((a, b) => a.prazo.localeCompare(b.prazo)).slice(0, 5)
        .map(t => ({ hora: fmtDate(t.prazo).slice(0, 5), titulo: `Entregar filme · ${t.noivos}`, sub: `${t.stage} · prazo ${fmtDate(t.prazo)}`, overdue: t.prazo < hoje }))
    : compromissos

  const sufixo = freelancerId ? `?freelancer=${freelancerId}` : ''
  const rail = RAIL.map(([href, nome, d]): ItemRail => [href + sufixo, nome, d])
  const porVer = novosProjetos.filter(p => unseenIds.has(p.id)).length
  const entregues = perf.onTime + perf.late
  const segs = [
    { v: perf.onTime, cor: '#9db58b', l: 'No prazo' },
    { v: perf.late, cor: '#e3a090', l: 'Fora do prazo' },
    { v: perf.emCurso, cor: '#d8be93', l: 'Em curso' },
  ]

  return (
    <main className="crm-v ft ed">
      <div className="ft-fundo" aria-hidden />
      <RailCrm ativo={'/painel-editor' + sufixo} itens={rail} />

      <div className="cv-wrap">
        {/* ── TOPO ── */}
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>Painel do Editor</h1>
              <p>RL Photo.Video · <b>{displayFuncao}</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <div className="ed-sinos">
            <NotificationBell />
            <MessagesBell />
          </div>
          <div className="cv-user">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span><img src={displayPhoto} alt="" /></span>
            <div><b>{displayName}</b><small>{displayRole}</small></div>
          </div>
        </header>

        {/* ── CAPA ── */}
        <section className="ft-hero">
          <span className="ed-avatar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={displayPhoto} alt={displayFull} />
          </span>
          <h2>Olá, {displayName}</h2>
          <p>Cada corte conta uma história. Cada história merece emoção.</p>
          <div className="ed-acoes">
            <Link href={`/painel-editor/novos-projetos${sufixo}`} className="cv-btn ouro">Os meus projetos →</Link>
            <Link href={`/painel-editor/calendario${sufixo}`} className="cv-btn">Calendário</Link>
          </div>
        </section>

        {/* ── NÚMEROS ── */}
        <div className="ft-kpis">
          {[
            { l: 'Novos projetos', v: String(kpiCounts.novos), sub: 'Aguardam início', cor: '#e3a090', href: '/painel-editor/novos-projetos' },
            { l: 'Em andamento', v: String(kpiCounts.andamento), sub: 'Em edição ativa', cor: '#dba27c', href: '/painel-editor/novos-projetos' },
            { l: 'Finalizados', v: String(kpiCounts.finalizados), sub: 'No total', cor: '#9db58b', href: '/painel-editor/novos-projetos' },
            { l: 'Recebimentos', v: totalAnualLabel, sub: `Total ${anoAtual}`, cor: '#d8be93', href: '/painel-editor/pagamentos' },
          ].map(k => (
            <Link key={k.l} href={k.href + sufixo} className="cv-panel ft-kpi">
              <span className="cv-ponto"><i style={{ background: k.cor }} />{k.l}</span>
              <div><b style={{ color: k.v === '0' ? undefined : k.cor }}>{k.v}</b><small>{k.sub}</small></div>
            </Link>
          ))}
        </div>

        {/* ── ALERTAS: prazo de entrega ultrapassado ── */}
        {atrasados.length > 0 && (
          <section className="cv-panel ed-bloco ed-alerta">
            <div className="cv-ph">
              <h2>{atrasados.length} projeto{atrasados.length === 1 ? '' : 's'} com entrega atrasada</h2>
              <Link href={`/painel-editor/novos-projetos${sufixo}`} className="ed-ver">Resolver →</Link>
            </div>
            <div className="ed-lista">
              {atrasados.slice(0, 5).map(p => (
                <Link key={p.id} href={`/painel-editor/novos-projetos?open=${encodeURIComponent(p.id)}`} className="ed-linha">
                  <Foto src={p.foto} nome={p.noivos} />
                  <span className="n"><b>{p.noivos}</b><small>Entrega prevista: {p.entregaPrevista}</small></span>
                  <span className="v"><b>{p.diasAtraso}</b><small>dias de atraso</small></span>
                </Link>
              ))}
            </div>
            {atrasados.length > 5 && <p className="cv-nota">+{atrasados.length - 5} outros projetos atrasados</p>}
          </section>
        )}

        {/* ── Trabalhos reais enviados pela RL ── */}
        <TrabalhosRLSection jobs={trabalhos} hoje={hoje} />

        <div className="ed-tres">
          {/* ── PROJETOS ── */}
          <div className="ed-col">
            <section className="cv-panel">
              <div className="cv-ph">
                <h2>Novos projetos</h2>
                {porVer > 0 && <span className="ed-n">{porVer} por ver</span>}
                <Link href={`/painel-editor/novos-projetos${sufixo}`} className="ed-ver">Ver todos →</Link>
              </div>
              {!novosProjetos.length && <p className="cv-vazio">Sem projetos por começar.</p>}
              <div className="ed-lista">
                {novosProjetos.map(p => (
                  <Link key={p.id} href={`/painel-editor/novos-projetos?open=${encodeURIComponent(p.id)}`}
                    className={`ed-linha${unseenIds.has(p.id) ? ' por-ver' : ''}`}>
                    <Foto src={p.foto} nome={p.noivos} />
                    <span className="n"><b>{p.noivos}</b><small>Casamento · {fmtDate(p.data)}</small></span>
                    <span className="v"><small>Entrega prevista</small><em>{fmtDate(p.entrega) || 'A definir'}</em></span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="cv-panel">
              <div className="cv-ph">
                <h2>Projetos finalizados</h2>
                <Link href={`/painel-editor/novos-projetos${sufixo}`} className="ed-ver">Ver todos →</Link>
              </div>
              {!finalizadosProjetos.length && <p className="cv-vazio">Ainda não há projetos finalizados.</p>}
              <div className="ed-lista">
                {finalizadosProjetos.map(p => (
                  <Link key={p.id} href={`/painel-editor/novos-projetos?open=${encodeURIComponent(p.id)}`} className="ed-linha">
                    <Foto src={p.foto} nome={p.noivos} />
                    <span className="n"><b>{p.noivos}</b>{p.entrega && <small>Entrega: {fmtDate(p.entrega)}</small>}</span>
                    <span className="ok" aria-label="Finalizado">✓</span>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* ── CALENDÁRIO E COMPROMISSOS ── */}
          <div className="ed-col">
            <section className="cv-panel">
              <div className="cv-ph">
                <h2>{MESES[view.m]} {view.y}</h2>
                <div className="ed-setas">
                  <button type="button" className="cv-sq" aria-label="Mês anterior" onClick={() => { const d = new Date(view.y, view.m - 1, 1); setView({ y: d.getFullYear(), m: d.getMonth() }) }}>‹</button>
                  <button type="button" className="cv-sq" aria-label="Mês seguinte" onClick={() => { const d = new Date(view.y, view.m + 1, 1); setView({ y: d.getFullYear(), m: d.getMonth() }) }}>›</button>
                </div>
              </div>
              <div className="ed-cal">
                {DIAS.map((d, i) => <small key={'d' + i}>{d}</small>)}
                {cells.map((c, i) => (
                  <span key={i} className={`${c.current ? '' : 'fora'}${c.isToday ? ' hoje' : ''}`}
                    title={[
                      ...(c.creationNames ?? []).map(n => `Recebido: ${n}`),
                      ...(c.deliveryNames ?? []).map(n => `Entrega: ${n}`),
                      ...(c.taskNames ?? []).map(n => `Tarefa: ${n}`),
                    ].join('\n') || undefined}>
                    {c.day}
                    <i>
                      {c.hasCreation && <u style={{ background: '#a9b8c4' }} />}
                      {c.hasDelivery && <u style={{ background: '#e3a090' }} />}
                      {c.hasTask && <u style={{ background: '#d8be93' }} />}
                    </i>
                  </span>
                ))}
              </div>
              <p className="ed-legenda">
                <span className="cv-ponto"><i style={{ background: '#a9b8c4' }} />Recebido</span>
                <span className="cv-ponto"><i style={{ background: '#e3a090' }} />Entrega</span>
                <span className="cv-ponto"><i style={{ background: '#d8be93' }} />Tarefa</span>
              </p>
            </section>

            <section className="cv-panel">
              <div className="cv-ph">
                <h2>Próximos compromissos</h2>
                <Link href={`/painel-editor/tarefas${sufixo}`} className="ed-ver">Ver todas →</Link>
              </div>
              {!proximos.length && <p className="cv-vazio">Sem compromissos próximos. <Link href={`/painel-editor/tarefas${sufixo}`}>Criar tarefa →</Link></p>}
              <div>
                {proximos.map((c, i) => (
                  <div key={i} className="ed-comp">
                    <b>{c.hora}</b>
                    <span><strong>{c.titulo}</strong><small>{c.sub}</small></span>
                    <i style={{ background: c.overdue ? '#e3a090' : '#d8be93' }} />
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* ── TAREFAS, FINANCEIRO E PERFORMANCE ── */}
          <div className="ed-col">
            <section className="cv-panel">
              <div className="cv-ph">
                <h2>Tarefas</h2>
                <Link href={`/painel-editor/tarefas${sufixo}`} className="ed-ver">Ver todas →</Link>
              </div>
              {!tarefasWidget.length && <p className="cv-vazio">Sem tarefas. <Link href={`/painel-editor/tarefas${sufixo}`}>Criar tarefa →</Link></p>}
              <div className="ed-lista">
                {tarefasWidget.map(t => (
                  <Link key={t.id} href={`/painel-editor/tarefas${sufixo}`} onClick={() => markTaskSeen(t.id)}
                    className={`ed-tarefa${t.done ? ' feita' : ''}${unseenTaskIds.has(t.id) && !t.done ? ' por-ver' : ''}`}>
                    <p><span>{t.done ? '✓ ' : ''}{t.label}</span><b>{t.pct}%</b></p>
                    <div className="cv-bar"><i style={{ width: `${t.pct}%` }} /></div>
                  </Link>
                ))}
              </div>
            </section>

            <section className="cv-panel">
              <div className="cv-ph">
                <h2>Resumo financeiro</h2>
                <Link href={`/painel-editor/pagamentos${sufixo}`} className="ed-ver">Ver →</Link>
              </div>
              <p className="ed-total"><b>{totalAnualLabel}</b><small>Total {anoAtual}</small></p>
              <ul className="ed-meses">
                {porMes.map((v, i) => (
                  <li key={i} title={`${MESES[i]}: ${v.toLocaleString('pt-PT')} €`}>
                    <i className={v ? '' : 'zero'} style={{ height: v ? `${Math.max(6, (v / maxMes) * 100)}%` : undefined }} />
                    <small>{MESES_SHORT[i]}</small>
                  </li>
                ))}
              </ul>
              {porReceber > 0 && <p className="ed-receber">Por receber <b>{porReceber.toLocaleString('pt-PT', { minimumFractionDigits: 2 })} €</b></p>}
            </section>

            <section className="cv-panel">
              <div className="cv-ph">
                <h2>Performance</h2>
                <Link href={`/painel-editor/novos-projetos${sufixo}`} className="ed-ver">Ver →</Link>
              </div>
              <div className="ed-perf">
                <div className="ed-anel" style={{ background: perf.total
                  ? `conic-gradient(#9db58b 0 ${perf.onTime / perf.total * 360}deg,#e3a090 0 ${entregues / perf.total * 360}deg,#d8be93 0)`
                  : 'rgba(255,255,255,.07)' }}><span><b>{perf.total}</b><small>projetos</small></span></div>
                <div>
                  <small>Tempo médio</small>
                  <p>{perf.mediaDias ? <><b>{perf.mediaDias}</b> {perf.mediaDias === 1 ? 'dia' : 'dias'}</> : '–'}</p>
                  <small>Do material recebido à entrega final</small>
                </div>
              </div>
              {segs.map(x => (
                <div key={x.l} className="ed-seg">
                  <p><span className="cv-ponto"><i style={{ background: x.cor }} />{x.l}</span><b>{x.v}<small>{perf.total ? Math.round(x.v / perf.total * 100) : 0}%</small></b></p>
                  <div className="cv-bar"><i style={{ width: `${perf.total ? x.v / perf.total * 100 : 0}%`, background: x.cor }} /></div>
                </div>
              ))}
              <p className="cv-nota">{entregues ? `${Math.round(perf.onTime / entregues * 100)}% dos entregues no prazo.` : 'Sem projetos entregues ainda.'}</p>
            </section>
          </div>
        </div>

        <footer className="ed-rodape">
          <span>RL Photo.Video · Painel do Editor</span>
          <Link href="/photo">← Voltar ao Menu Principal</Link>
        </footer>
      </div>
    </main>
  )
}
