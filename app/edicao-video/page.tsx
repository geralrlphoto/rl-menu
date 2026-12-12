'use client'

// Produção → Departamento de Edição de Vídeo.
// Equipa de editores (freelancers EDITORES), quadro dos casamentos por fase
// (video_estado + editor atribuído + entregas no portal) e o esquema de trabalho.
// Dados: /api/edicao-video. Atribuir editor: PATCH /api/evento-equipa (avisa o editor).

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import '../crm/crm-vidro.css'
import type { TemposEdicao } from '@/lib/temposEdicao'

// Barra da esquerda desta página (Produção)
const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/edicao-video', 'Edição de Vídeo', 'M3 7h12v10H3zM15 11l6-3.5v9L15 13'],
  ['/edicao-video/fluxo', 'Fluxo de trabalho', 'M4 4h6v5H4zM14 15h6v5h-6zM7 9v4a2 2 0 002 2h5'],
  ['/edicao-fotografia', 'Dep. de Fotografia', 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  ['/casamentos', 'Casamentos', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
  ['/portais-clientes', 'Portais', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/freelancers', 'Equipa', 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 010 6M18 14.5c2 .8 3 2.8 3 5.5'],
  ['/crm', 'CRM', 'M4 20h16M7 16V10M12 16V5M17 16v-4'],
]

// Estados do vídeo e quem os muda (ver lib/videoEstado.ts)
const ESTADOS_INFO = [
  { estado: 'Aguardar',   quem: 'Automático', cor: '#b5ada0', quando: 'Ao nomear o editor.', onde: 'Quadro, coluna Por atribuir.', noivos: 'veem Aguardar; o download do editor fica bloqueado.' },
  { estado: 'Em Edição',  quem: 'Editor',     cor: '#dba27c', quando: 'O editor começa (ou a RL pede alterações).', onde: 'Painel do Editor.', noivos: 'veem que o filme já está a ser editado.' },
  { estado: 'Em Revisão', quem: 'Editor',     cor: '#a9b8c4', quando: 'O editor envia o link de revisão.', onde: 'Painel do Editor › Para Revisão.', noivos: 'veem Em Revisão (a RL está a ver).' },
  { estado: 'Finalizado', quem: 'RL',         cor: '#c3afd0', quando: 'A RL aprova o filme.', onde: 'Este departamento, cartão Aprovar.', noivos: 'veem Finalizado; o editor recebe o Ticket de Aprovação.' },
  { estado: 'Entregue',   quem: 'RL',         cor: '#9db58b', quando: 'A RL envia o filme aos noivos (já ou com estreia marcada).', onde: 'Este departamento, cartão Entregar (link e estreia).', noivos: 'recebem o email; com estreia, o ticket com a data e uma contagem decrescente no portal.' },
]

const OURO = '#d8be93'
const FASES = ['Por atribuir', 'Aguardar', 'Em Edição', 'Em Revisão', 'Finalizado', 'Entregue'] as const
type Fase = typeof FASES[number]
type Filtro = Fase | 'todos' | 'curso' | 'perto' | 'atrasados'
const ATIVAS: Fase[] = ['Aguardar', 'Em Edição', 'Em Revisão', 'Finalizado']
const COR_FASE: Record<Fase, string> = {
  'Por atribuir': '#e3a090', 'Aguardar': '#b5ada0', 'Em Edição': '#dba27c',
  'Em Revisão': '#a9b8c4', 'Finalizado': '#c3afd0', 'Entregue': '#9db58b',
}

type Editor = { id: string; nome: string; foto_url: string | null }
type Projeto = {
  id: number; fichaId: string; referencia: string | null; cliente: string | null; data: string; local: string | null
  fase: Fase | 'Sem registo'; editores: string[]; editorIds: (string | null)[]
  prazo: string; diasPrazo: number; portalId: string | null; entregueEm: string | null
  diaTeaser: number; teaserDias: number
  avaliacao: { ritmo: number | null; cor: number | null; audio: number | null; historia: number | null; nota_noivos: number | null } | null
  entregas: { teaser: boolean; sde: boolean; filme: boolean; prewedding: boolean }
  filmeUrl: string | null
  revisao: { link: string | null; status: string | null; feedback: string | null } | null
  material: { notifId: string; freelancerId: string; link: string } | null
  pagamentos: { id: string; freelancerId: string; valor: number; pago: boolean; dataPago: string | null }[]
  historico: { estado: string; origem: string | null; em: string }[]
  partilhas: string[]
}
type Membro = { id: string; nome: string; status: string | null }

type Rank = { id: string; nome: string; foto_url: string | null; filmes: number; rl: number | null; noivos: number | null; nNoivos: number; ritmo: number | null; cor: number | null; audio: number | null; historia: number | null }
const CRITERIOS = [['ritmo', 'Ritmo'], ['cor', 'Cor'], ['audio', 'Áudio'], ['historia', 'História']] as const
type Notas = Partial<Record<typeof CRITERIOS[number][0], number>>
const mediaRL = (a: Projeto['avaliacao']) => a?.ritmo ? Math.round(((a.ritmo ?? 0) + (a.cor ?? 0) + (a.audio ?? 0) + (a.historia ?? 0)) / 4 * 10) / 10 : null

const eur = (v: number) => v.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const diasEntre = (a: string, b: string) => Math.round((new Date(b.slice(0, 10) + 'T12:00:00Z').getTime() - new Date(a.slice(0, 10) + 'T12:00:00Z').getTime()) / 86400000)

/** Linha do tempo do projeto: casamento, mudanças de estado registadas e pagamento ao editor. */
function linhaDoTempo(p: Projeto) {
  const ev: { em: string; titulo: string; quem?: string | null }[] = [{ em: p.data, titulo: 'Casamento' }]
  for (const h of p.historico) ev.push({ em: h.em, titulo: h.estado, quem: h.origem })
  if (p.entregueEm && !p.historico.some(h => h.estado === 'Entregue')) ev.push({ em: p.entregueEm, titulo: 'Entregue', quem: 'RL' })
  for (const pg of p.pagamentos) if (pg.pago && pg.dataPago) ev.push({ em: pg.dataPago, titulo: `Pago ao editor (${eur(pg.valor)})`, quem: 'RL' })
  return ev.sort((a, b) => a.em.localeCompare(b.em))
}

const fmt = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
const primeiro = (n: string) => n.trim().split(/\s+/)[0]

// Média de entrega (dias desde o casamento) até à qual consideramos o tempo bom
const BOM_DIAS = 152

/** Arcos concêntricos (270°): cada fase em percentagem do total. */
function Arcos({ partes, total }: { partes: { l: string; v: number; cor: string }[]; total: number }) {
  return (
    <svg viewBox="0 0 200 200" className="vd-arcos" role="img" aria-label={partes.map(p => `${p.l}: ${p.v}`).join(', ')}>
      {partes.map((p, i) => {
        const r = 90 - i * 15
        const volta = 2 * Math.PI * r
        const cheio = total ? (p.v / total) * volta * 0.75 : 0
        return (
          <g key={p.l} fill="none" strokeWidth="10" strokeLinecap="round" transform="rotate(135 100 100)">
            <circle cx="100" cy="100" r={r} stroke="rgba(255,255,255,.07)" strokeDasharray={`${volta * 0.75} ${volta}`} />
            {p.v > 0 && <circle cx="100" cy="100" r={r} stroke={p.cor} strokeDasharray={`${cheio} ${volta}`} style={{ filter: `drop-shadow(0 0 5px ${p.cor}66)` }} />}
          </g>
        )
      })}
      <text x="100" y="104" textAnchor="middle" className="n">{total}</text>
      <text x="100" y="118" textAnchor="middle" className="l">FILMES</text>
    </svg>
  )
}

export default function EdicaoVideoPage() {
  const [dados, setDados] = useState<{ editores: Editor[]; equipa: Membro[]; projetos: Projeto[]; entreguesTotal: number; tempos: TemposEdicao | null; porPagar: Record<string, number>; ranking: Rank[] } | null>(null)
  const [erro, setErro] = useState(false)
  const [aGravar, setAGravar] = useState<number | null>(null)

  const carregar = () => {
    fetch('/api/edicao-video').then(r => r.json())
      .then(d => { if (d.ok) setDados({ editores: d.editores, equipa: d.equipa ?? [], projetos: d.projetos, entreguesTotal: d.entreguesTotal ?? 0, tempos: d.tempos ?? null, porPagar: d.porPagar ?? {}, ranking: d.ranking ?? [] }); else setErro(true) })
      .catch(() => setErro(true))
  }
  useEffect(carregar, [])

  // Material só conta se for do editor atual (depois de trocar, o do antigo fica para trás)
  const materialAtual = (p: Projeto) => p.material && p.editorIds.includes(p.material.freelancerId) ? p.material : null
  const enviarMaterial = (p: Projeto, freelancer: string, link: string) => fetch('/api/painel-editor/projetos', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ freelancer, projeto: {
      referencia: p.referencia, eventoId: p.fichaId, noivos: p.cliente, local: p.local,
      dataCasamento: p.data.slice(0, 10).split('-').reverse().join('/'), clientLink: link,
    } }),
  }).catch(() => null)

  // Atribuir ou trocar o editor. Ao trocar, o link do material segue para o novo editor.
  const [trocar, setTrocar] = useState<number | null>(null)
  const atribuir = async (p: Projeto, nome: string) => {
    if (!nome) return
    if (p.editores.length && !window.confirm(`Trocar o editor de ${p.cliente || p.referencia} para ${nome}? O novo editor recebe a notificação e o email.`)) { setTrocar(null); return }
    setAGravar(p.id)
    await fetch('/api/evento-equipa', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referencia: p.referencia, data_casamento: p.data, local: p.local, editor_video: [nome] }),
    }).catch(() => {})
    const novo = dados?.editores.find(e => e.nome === nome)
    if (novo && p.material?.link && p.material.freelancerId !== novo.id) await enviarMaterial(p, novo.id, p.material.link)
    setAGravar(null)
    setTrocar(null)
    carregar()
  }

  // Link do material para o editor: o mesmo campo do Painel do Editor (clientLink).
  // Se o projeto ainda não existe no painel dele, cria-o já com o link.
  const [materiais, setMateriais] = useState<Record<number, string>>({})
  const guardarMaterial = async (p: Projeto) => {
    const link = (materiais[p.id] ?? '').trim()
    if (!/^https?:\/\//i.test(link)) { alert('Cola o link de download (WeTransfer, Drive, Dropbox…).'); return }
    const mat = materialAtual(p)
    const freelancer = mat?.freelancerId ?? p.editorIds.find(Boolean)
    if (!freelancer) { alert('Não encontrei o editor na lista de editores.'); return }
    setAGravar(p.id)
    const r = mat
      ? await fetch('/api/painel-editor/projetos', {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ freelancer, notifId: mat.notifId, patch: { clientLink: link } }),
        }).catch(() => null)
      : await enviarMaterial(p, freelancer, link)
    setAGravar(null)
    if (!r?.ok) { alert('Não foi possível guardar o link.'); return }
    setMateriais(m => { const { [p.id]: _, ...resto } = m; return resto })
    carregar()
  }

  // Estado da edição mudado pela RL, com as mesmas regras do editor (Aguardar, Em Edição, Em Revisão):
  // serve para os vídeos que a RL edita e que não estão no Painel do Editor
  const FASE_EDITOR: Record<string, string> = { 'Aguardar': 'Novo', 'Em Edição': 'Em Edição', 'Em Revisão': 'Para Revisão' }
  const mudarEstado = async (p: Projeto, estado: 'Aguardar' | 'Em Edição' | 'Em Revisão') => {
    if (!window.confirm(`Pôr o vídeo de ${p.cliente || p.referencia} em ${estado}? Funciona como se fosse o editor: o portal dos noivos fica igual e, da primeira vez neste passo, os noivos recebem o Ticket do Filme.`)) return
    setAGravar(p.id)
    const r = await fetch('/api/painel-editor/sync-video-estado', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ freelancer: p.editorIds.find(Boolean) ?? null, referencia: p.referencia, evento_id: p.fichaId, stage: FASE_EDITOR[estado], data_casamento: p.data, local: p.local, origem: 'RL' }),
    }).catch(() => null)
    setAGravar(null)
    if (!r?.ok) alert('Não foi possível mudar o estado. Tenta outra vez.')
    carregar()
  }

  // Revisão: aprovar (→ Finalizado, Ticket de Aprovação) ou pedir alterações (→ Em Edição)
  const decidir = async (p: Projeto, status: 'Aprovado' | 'Requer Alterações') => {
    let feedback: string | null = null
    if (status === 'Requer Alterações') {
      feedback = window.prompt('O que é preciso alterar? (vai para o editor)')?.trim() || null
      if (!feedback) return
    } else {
      if (!window.confirm(`Aprovar o filme de ${p.cliente || p.referencia}? O editor recebe o Ticket de Aprovação.`)) return
      feedback = window.prompt('Notas para o editor (opcional)')?.trim() || null
    }
    setAGravar(p.id)
    const r = await fetch('/api/painel-editor/video-revisao', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referencia: p.referencia, status, feedback }),
    }).catch(() => null)
    setAGravar(null)
    if (!r?.ok) alert('Não foi possível guardar. Tenta outra vez.')
    carregar()
  }

  // Avaliação de qualidade (1 a 5) obrigatória antes de aprovar: fica no ranking dos editores
  const [avaliar, setAvaliar] = useState<{ id: number; semLink: boolean; notas: Notas; texto: string } | null>(null)
  const confirmarAprovacao = async (p: Projeto) => {
    if (!avaliar) return
    if (CRITERIOS.some(([k]) => !avaliar.notas[k])) { alert('Dá uma nota de 1 a 5 a ritmo, cor, áudio e história.'); return }
    setAGravar(p.id)
    const r = await fetch('/api/edicao-video/avaliar', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referencia: p.referencia, freelancerId: p.editorIds.find(Boolean) ?? null, ...avaliar.notas, notas: avaliar.texto }),
    }).catch(() => null)
    if (!r?.ok) { setAGravar(null); alert('Não foi possível guardar a avaliação.'); return }
    const fim = avaliar.semLink
      ? await fetch('/api/painel-editor/sync-video-estado', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ referencia: p.referencia, stage: 'Finalizado', data_casamento: p.data, local: p.local }),
        }).catch(() => null)
      : await fetch('/api/painel-editor/video-revisao', {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ referencia: p.referencia, status: 'Aprovado', feedback: avaliar.texto.trim() || null }),
        }).catch(() => null)
    setAGravar(null)
    if (!fim?.ok) alert('A avaliação ficou guardada, mas não foi possível aprovar. Tenta outra vez.')
    setAvaliar(null)
    carregar()
  }

  // Entrega: envia o Wedding Film aos noivos (email + portal) e põe Entregue
  const [links, setLinks] = useState<Record<number, string>>({})
  const [estreias, setEstreias] = useState<Record<number, string>>({})
  const entregar = async (p: Projeto) => {
    const url = (links[p.id] ?? p.filmeUrl ?? '').trim()
    if (!/^https?:\/\//i.test(url)) { alert('Cola o link do filme (Vimeo ou YouTube).'); return }
    const local = estreias[p.id]
    const estreia = local ? new Date(local).toISOString() : null
    if (estreia && Date.parse(estreia) <= Date.now()) { alert('A estreia tem de ser numa data e hora futuras.'); return }
    const quando = estreia ? new Date(estreia).toLocaleString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : ''
    if (!window.confirm(!p.portalId
      ? `Este casamento não tem portal. ${estreia ? 'Marcar a estreia' : 'Entregar o filme'} de ${p.cliente || p.referencia} na mesma? O vídeo fica Entregue e a equipa com quem foi partilhado recebe-o na pasta Vídeos.`
      : estreia
      ? `Marcar a estreia do filme de ${p.cliente || p.referencia} para ${quando}? Os noivos recebem o ticket com a data e o filme abre no portal a essa hora.`
      : `Enviar o filme a ${p.cliente || p.referencia}? Os noivos recebem o email e o vídeo fica Entregue.`)) return
    const enviar = async (semEmail: boolean) => {
      setAGravar(p.id)
      const r = await fetch('/api/edicao-video/entregar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referencia: p.referencia, url, estreia, semEmail }),
      }).catch(() => null)
      const d = r ? await r.json().catch(() => ({})) : {}
      setAGravar(null)
      return { ok: !!r?.ok, d: d as any }
    }
    let res = await enviar(false)
    // o email falhou: avisa e deixa a RL dar a ordem de passar a Entregue na mesma
    if (!res.ok && res.d.podeForcar) {
      if (!window.confirm(`${res.d.error}\n\nPassar para Entregue na mesma, sem email aos noivos?`)) return
      res = await enviar(true)
    }
    if (!res.ok) { alert(res.d.error || 'Não foi possível enviar.'); return }
    if (res.d.semPortal) setSemPortal({ nome: p.cliente || p.referencia || 'Este casamento', estreia: !!estreia })
    carregar()
  }
  // Janela central: o filme foi entregue, mas o casamento não tem portal
  const [semPortal, setSemPortal] = useState<{ nome: string; estreia: boolean } | null>(null)

  // Trocar o link do filme já entregue (só o portal; os noivos não recebem novo email)
  const [novoLink, setNovoLink] = useState<Record<number, string>>({})
  const trocarLink = async (p: Projeto) => {
    const url = (novoLink[p.id] ?? '').trim()
    if (!/^https?:\/\//i.test(url)) { alert('Cola o novo link do filme (Vimeo ou YouTube).'); return }
    setAGravar(p.id)
    const r = await fetch('/api/edicao-video/entregar', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referencia: p.referencia, url }),
    }).catch(() => null)
    setAGravar(null)
    if (!r?.ok) { alert('Não foi possível trocar o link. Tenta outra vez.'); return }
    setNovoLink(({ [p.id]: _, ...resto }) => resto)
    carregar()
  }

  // Partilhar o filme com membros da equipa: aparece na pasta Vídeos do portal deles
  // quando o filme estiver Entregue (já entregue: aparece logo ao guardar).
  const [partilhar, setPartilhar] = useState<{ id: number; ids: string[] } | null>(null)
  const guardarPartilha = async (p: Projeto) => {
    if (!partilhar) return
    setAGravar(p.id)
    const r = await fetch('/api/freelancer-videos', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referencia: p.referencia, cliente: p.cliente, data: p.data, local: p.local, filmeUrl: p.filmeUrl, entregue: p.fase === 'Entregue', freelancerIds: partilhar.ids }),
    }).catch(() => null)
    setAGravar(null)
    if (!r?.ok) { alert('Não foi possível guardar a partilha. Tenta outra vez.'); return }
    setPartilhar(null)
    carregar()
  }

  // Pagamento ao editor: a mesma tabela do Painel do Editor (freelancer_pagamentos),
  // por isso o que se marca aqui aparece lá e vice-versa.
  const [valores, setValores] = useState<Record<number, string>>({})
  const marcarPago = async (p: Projeto, pg: Projeto['pagamentos'][number], pago: boolean) => {
    setAGravar(p.id)
    const r = await fetch('/api/freelancer-pagamentos', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: pg.id, status: pago ? 'PAGO' : 'PENDENTE', data_pago: pago ? new Date().toISOString().slice(0, 10) : null }),
    }).catch(() => null)
    setAGravar(null)
    if (!r?.ok) alert('Não foi possível guardar. Tenta outra vez.')
    carregar()
  }
  const registarPagamento = async (p: Projeto) => {
    const valor = Number((valores[p.id] ?? '').replace(',', '.'))
    const fid = p.editorIds.find(Boolean)
    if (!fid) { alert('O editor deste projeto não está na equipa de editores.'); return }
    if (!(valor > 0)) { alert('Indica o valor a pagar ao editor.'); return }
    setAGravar(p.id)
    const r = await fetch('/api/freelancer-pagamentos', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ freelancer_id: fid, descricao: [p.referencia, p.cliente || p.local].filter(Boolean).join(' — '), valor, data_prevista: p.prazo, status: 'PENDENTE' }),
    }).catch(() => null)
    setAGravar(null)
    if (!r?.ok) alert('Não foi possível guardar. Tenta outra vez.')
    carregar()
  }

  // Filtro do quadro pelo nome dos noivos (ou referência), sem acentos nem maiúsculas
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const semAcentos = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const termo = semAcentos(busca.trim())
  const passa = (p: Projeto) => !termo || semAcentos(`${p.cliente ?? ''} ${p.referencia ?? ''}`).includes(termo)

  const projetos = dados?.projetos ?? []
  const porFase = useMemo(() => {
    const m = new Map<Fase, Projeto[]>(FASES.map(f => [f, []]))
    for (const p of projetos) if (p.fase !== 'Sem registo') m.get(p.fase)?.push(p)
    for (const [f, l] of m) l.sort((a, b) => f === 'Entregue' ? (b.entregueEm ?? b.data).localeCompare(a.entregueEm ?? a.data) : a.diasPrazo - b.diasPrazo)
    return m
  }, [projetos])

  const abertos = projetos.filter(p => p.fase !== 'Entregue' && p.fase !== 'Sem registo')
  const semRegisto = projetos.filter(p => p.fase === 'Sem registo').sort((a, b) => b.data.localeCompare(a.data))
  const kpis = [
    { k: 'Por atribuir' as Filtro, label: 'Por atribuir', valor: porFase.get('Por atribuir')!.length, cor: COR_FASE['Por atribuir'] },
    { k: 'curso' as Filtro, label: 'Em edição', valor: porFase.get('Em Edição')!.length + porFase.get('Aguardar')!.length, cor: COR_FASE['Em Edição'] },
    { k: 'Em Revisão' as Filtro, label: 'Em revisão', valor: porFase.get('Em Revisão')!.length, cor: COR_FASE['Em Revisão'] },
    { k: 'perto' as Filtro, label: 'Prazo < 30 dias', valor: abertos.filter(p => p.diasPrazo >= 0 && p.diasPrazo < 30).length, cor: '#e6c98f' },
    { k: 'atrasados' as Filtro, label: 'Atrasados', valor: abertos.filter(p => p.diasPrazo < 0).length, cor: '#e3a090' },
  ]

  // Filtro do quadro: uma fase, em curso (Aguardar + Em Edição), prazo perto ou atrasados
  const noFiltro = (p: Projeto, k: Filtro) =>
    k === 'todos' ? true
    : k === 'curso' ? p.fase === 'Aguardar' || p.fase === 'Em Edição'
    : k === 'perto' ? p.fase !== 'Entregue' && p.diasPrazo >= 0 && p.diasPrazo < 30
    : k === 'atrasados' ? p.fase !== 'Entregue' && p.diasPrazo < 0
    : p.fase === k
  const noQuadro = projetos.filter(p => p.fase !== 'Sem registo')
  const listaDe = (f: Fase) => (porFase.get(f) ?? []).filter(p => passa(p) && noFiltro(p, filtro))
  const colunas = FASES.filter(f => filtro === 'todos' || filtro === f || listaDe(f).length > 0)

  // Gráfico: todos os casamentos com vídeo dos últimos 14 meses, entregues e em falta
  const partes = [
    { l: 'Entregues', v: dados?.entreguesTotal ?? 0, cor: '#9db58b' },
    { l: 'Com editor', v: abertos.filter(p => p.fase !== 'Por atribuir').length, cor: '#d8be93' },
    { l: 'Por atribuir', v: porFase.get('Por atribuir')!.length, cor: '#e3a090' },
    { l: 'Sem registo', v: semRegisto.length, cor: '#b5ada0' },
  ]
  const totalFilmes = partes.reduce((s, p) => s + p.v, 0)
  // Filmes em falta por mês do prazo (os que já passaram ficam juntos em Atrasados)
  const meses = useMemo(() => {
    const m = new Map<string, { com: number; sem: number }>()
    for (const p of projetos) {
      if (p.fase === 'Entregue' || p.fase === 'Sem registo') continue
      const k = p.diasPrazo < 0 ? 'atraso' : p.prazo.slice(0, 7)
      const x = m.get(k) ?? { com: 0, sem: 0 }
      if (p.fase === 'Por atribuir') x.sem++; else x.com++
      m.set(k, x)
    }
    return [...m].sort(([a], [b]) => a === 'atraso' ? -1 : b === 'atraso' ? 1 : a.localeCompare(b))
      .map(([k, x]) => ({ k, ...x, n: x.com + x.sem, l: k === 'atraso' ? 'Atrasados' : `${new Date(k + '-15T12:00:00Z').toLocaleDateString('pt-PT', { month: 'short', timeZone: 'UTC' }).replace('.', '')} ${k.slice(2, 4)}` }))
  }, [projetos])
  const maxMes = Math.max(1, ...meses.map(m => m.n))

  // Tempo de entrega: bom até 5 meses em média, com pelo menos 85% dentro do prazo
  const tp = dados?.tempos ?? null
  const emMeses = (d: number) => (d / 30.4).toLocaleString('pt-PT', { maximumFractionDigits: 1 })
  const nota = !tp ? null
    : tp.dentro / tp.n < 0.85 ? { l: 'Fora do prazo', cor: '#e3a090', t: 'Há demasiados filmes a sair depois do prazo.' }
    : tp.media > BOM_DIAS ? { l: 'Cumpre, mas é lento', cor: '#e6c98f', t: `Quase tudo sai dentro do prazo, mas a média passa dos ${Math.round(BOM_DIAS / 30.4)} meses.` }
    : { l: 'Bom', cor: '#9db58b', t: 'Dentro do prazo e com folga.' }
  // Ritmo mínimo: o mês mais apertado entre os filmes em falta e o tempo até ao prazo de cada um
  const ritmo = Math.ceil(Math.max(0, ...abertos.map(p => p.diasPrazo).filter(d => d >= 15).sort((a, b) => a - b)
    .map(d => abertos.filter(p => p.diasPrazo <= d).length / (d / 30.4))))

  const cargas = (dados?.editores ?? []).map(e => {
    const meus = abertos.filter(p => p.editorIds.includes(e.id) && ATIVAS.includes(p.fase as Fase))
    const prox = [...meus].sort((a, b) => a.diasPrazo - b.diasPrazo)[0]
    return { e, ativos: meus.length, atrasados: meus.filter(p => p.diasPrazo < 0).length, prox }
  }).sort((a, b) => a.ativos - b.ativos)

  return (
    <main className="crm-v ft vd">
      <div className="ft-fundo" aria-hidden />
      <RailCrm ativo="/edicao-video" itens={RAIL} />

      <div className="cv-wrap">
        {/* ── TOPO ── */}
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>Edição de vídeo</h1>
              <p>Produção · <b>Departamento</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <Link href="/edicao-video/fluxo" target="_blank" rel="noopener" className="cv-btn ouro">Fluxo de trabalho ↗</Link>
          <div className="cv-user"><span>RM</span><div><b>Rui M.</b><small>RL Photo.Video</small></div></div>
        </header>

        {/* ── Abertura: a câmara fica à vista à direita ── */}
        <section className="ft-hero">
          <h2>Editores, casamentos em curso e o nosso esquema de trabalho</h2>
          <p>Quantos casamentos estão em cada fase e quantos têm o prazo de entrega perto ou já passado.</p>
        </section>

        {erro && <p className="ft-erro">Não foi possível carregar os dados. Atualiza a página.</p>}

        {/* ── Ponto de situação: carregar num número filtra o quadro ── */}
        <div className="ft-kpis">
          {kpis.map(k => (
            <button key={k.label} type="button" className="cv-panel ft-kpi" onClick={() => {
              setFiltro(k.k)
              document.getElementById('quadro')?.scrollIntoView({ behavior: 'smooth' })
            }}>
              <span className="cv-ponto"><i style={{ background: k.cor }} />{k.label}</span>
              <b style={{ color: k.valor ? k.cor : undefined }}>{dados ? k.valor : '–'}</b>
            </button>
          ))}
        </div>

        {/* ── Gráficos: o que está entregue e o que falta ── */}
        <div className="vd-grafs">
          <section className="cv-panel">
            <div className="cv-ph"><h2>Entregues e em falta</h2></div>
            <p className="cv-nota">Casamentos com vídeo dos últimos 14 meses.</p>
            <div className="vd-mix">
              <Arcos partes={partes} total={totalFilmes} />
              <ul>
                {partes.map(p => (
                  <li key={p.l}>
                    <span className="cv-ponto"><i style={{ background: p.cor }} />{p.l}</span>
                    <b>{dados && totalFilmes ? `${Math.round((p.v / totalFilmes) * 100)}%` : '–'}<small>{dados ? p.v : ''}</small></b>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <section className="cv-panel">
            <div className="cv-ph"><h2>Filmes a entregar por mês</h2></div>
            <p className="cv-nota">Pelo prazo de cada casamento. <span className="cv-ponto"><i style={{ background: '#d8be93' }} />Com editor</span> <span className="cv-ponto"><i style={{ background: '#e3a090' }} />Por atribuir</span></p>
            {dados && !meses.length && <p className="cv-vazio">Não há filmes por entregar.</p>}
            <ul className="vd-meses">
              {meses.map(m => (
                <li key={m.k} title={`${m.l}: ${m.com} com editor, ${m.sem} por atribuir`}>
                  <b>{m.n}</b>
                  <div style={{ height: `${(m.n / maxMes) * 100}%` }}>
                    {m.sem > 0 && <i style={{ flex: m.sem, background: '#e3a090' }} />}
                    {m.com > 0 && <i style={{ flex: m.com, background: '#d8be93' }} />}
                  </div>
                  <small>{m.l}</small>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* ── Tempo médio de entrega ── */}
        {tp && nota && (
          <section className="cv-panel vd-tempo">
            <div className="cv-ph"><h2>Tempo médio de entrega</h2><span className="vd-nota" style={{ color: nota.cor, borderColor: `${nota.cor}66`, background: `${nota.cor}1a` }}>{nota.l}</span></div>
            <p className="cv-nota">{nota.t} Conta do casamento até o filme chegar aos noivos, nos {tp.n} filmes com data de entrega registada.</p>
            <div className="vd-tempo-g">
              <div className="vd-tempo-n"><b>{tp.media}</b><span>dias<small>cerca de {emMeses(tp.media)} meses</small></span></div>
              <div className="vd-linha">
                <div className="vd-trilho">
                  {tp.espera !== null && tp.edicao !== null
                    ? <>
                        <i style={{ width: `${Math.min(100, tp.media / tp.prazoMedio * 100) * tp.espera / (tp.espera + tp.edicao)}%`, background: '#e3a090' }} />
                        <i style={{ width: `${Math.min(100, tp.media / tp.prazoMedio * 100) * tp.edicao / (tp.espera + tp.edicao)}%`, background: '#d8be93' }} />
                      </>
                    : <i style={{ width: `${Math.min(100, tp.media / tp.prazoMedio * 100)}%`, background: '#d8be93' }} />}
                </div>
                <p>
                  <span>Casamento</span>
                  <span>Prazo: {tp.prazoMedio} dias (180 úteis)</span>
                </p>
                {tp.espera !== null && tp.edicao !== null && (
                  <p className="leg">
                    <span className="cv-ponto"><i style={{ background: '#e3a090' }} />À espera de editor: {tp.espera} dias</span>
                    <span className="cv-ponto"><i style={{ background: '#d8be93' }} />Do editor à entrega: {tp.edicao} dias</span>
                    <small>médias de {tp.nFases} filme{tp.nFases === 1 ? '' : 's'} com a nomeação registada</small>
                  </p>
                )}
              </div>
              <div className="cv-tile"><small>Dentro do prazo</small><b>{tp.dentro} de {tp.n}</b></div>
              <div className="cv-tile"><small>Entregues em 30 dias</small><b>{tp.ultimos30}</b></div>
              <div className="cv-tile"><small>Necessários por mês</small><b style={{ color: ritmo > tp.ultimos30 ? '#e3a090' : '#9db58b' }}>{ritmo}</b></div>
            </div>
          </section>
        )}

        <div className="ft-duas">
          {/* ── Equipa ── */}
          <section className="cv-panel">
            <div className="cv-ph"><h2>Quem está a editar</h2></div>
            <p className="cv-nota">Ordenados do mais livre para o mais ocupado: o primeiro é o melhor candidato para o próximo casamento.</p>
            <div className="ft-equipa">
              {cargas.map(({ e, ativos, atrasados, prox }) => (
                <Link key={e.id} href={`/painel-editor?freelancer=${e.id}`} className="ft-membro">
                  <span className="ft-av">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {e.foto_url ? <img src={e.foto_url} alt="" /> : primeiro(e.nome).charAt(0)}
                  </span>
                  <span className="ft-membro-n">
                    <b>{e.nome}</b>
                    <small>{prox ? <>Próximo prazo: <span className={prox.diasPrazo < 0 ? 'text-[#e3a090]' : 'text-white/70'}>{prox.cliente} · {prox.diasPrazo < 0 ? `${-prox.diasPrazo} dias atrasado` : `${prox.diasPrazo} dias`}</span></> : 'Sem projetos ativos'}</small>
                    {atrasados > 0 && <em>{atrasados} atrasado{atrasados > 1 ? 's' : ''}</em>}
                    {(dados?.porPagar[e.id] ?? 0) > 0 && <em className="pagar">{eur(dados!.porPagar[e.id])} por pagar</em>}
                  </span>
                  <span className="ft-membro-v"><b style={ativos ? undefined : { color: 'var(--tx3)' }}>{ativos}</b><small>ativos</small></span>
                  <span className="cv-sq" aria-hidden>›</span>
                </Link>
              ))}
            </div>
          </section>

          {/* ── Ranking: qualidade dos filmes por editor ── */}
          <section className="cv-panel">
            <div className="cv-ph"><h2>Ranking dos editores</h2></div>
            <p className="cv-nota">Média das notas da RL na aprovação (ritmo, cor, áudio e história, de 1 a 5) e da nota que os noivos dão ao filme no portal.</p>
            {dados && !dados.ranking.length && (
              <p className="cv-vazio">Ainda não há filmes avaliados. A partir de agora, cada aprovação pede as quatro notas e o ranking vai-se construindo.</p>
            )}
            <ol className="vd-rank">
              {(dados?.ranking ?? []).map((r, i) => (
                <li key={r.id} className={i === 0 ? 'um' : ''}>
                  <div className="vd-rank-t">
                    <span>{i + 1}</span>
                    <div>
                      <b>{r.nome}</b>
                      <small>{r.filmes} filme{r.filmes === 1 ? '' : 's'} avaliado{r.filmes === 1 ? '' : 's'} · {r.nNoivos} nota{r.nNoivos === 1 ? '' : 's'} dos noivos</small>
                    </div>
                    <p><small>RL</small>{r.rl ?? '–'}</p>
                    <p><small>Noivos</small>{r.noivos ?? '–'}</p>
                  </div>
                  <div className="vd-crit">
                    {CRITERIOS.map(([k, l]) => (
                      <div key={k}>
                        <p>{l}<b>{r[k] ?? '–'}</b></p>
                        <div className="cv-bar"><i style={{ width: `${((r[k] ?? 0) / 5) * 100}%` }} /></div>
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* ── Quadro por fases ── */}
        <section id="quadro" className="ft-quadro">
          <div className="cv-filtros">
            <h2 className="cv-h2">Casamentos em edição</h2>
            <label className="cv-search vd-busca">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Procurar noivos…" aria-label="Procurar noivos" />
            </label>
            <div className="cv-chips">
              {([
                { k: 'todos', l: 'Todos', cor: OURO },
                ...FASES.map(f => ({ k: f, l: f, cor: COR_FASE[f] })),
                { k: 'perto', l: 'Prazo < 30 dias', cor: '#e6c98f' },
                { k: 'atrasados', l: 'Atrasados', cor: '#e3a090' },
              ] as { k: Filtro; l: string; cor: string }[]).map(c => {
                const on = filtro === c.k || (filtro === 'curso' && (c.k === 'Aguardar' || c.k === 'Em Edição'))
                return (
                  <button key={c.k} type="button" onClick={() => setFiltro(c.k)} className={`cv-chip ft-chip${on ? ' on' : ''}`}>
                    <i style={{ background: c.cor }} />{c.l} <b>{dados ? noQuadro.filter(p => noFiltro(p, c.k)).length : '–'}</b>
                  </button>
                )
              })}
            </div>
          </div>
          <p className="cv-dica">O editor põe Em Edição (desbloqueia o download) e Em Revisão (envia o link). A RL aprova (Finalizado) e entrega o filme aos noivos (Entregue). O prazo conta 180 dias úteis desde o casamento.</p>
          <div className={colunas.length > 1 ? 'ft-colunas' : ''}>
            {!colunas.length && <p className="cv-panel cv-vazio">Nada aqui.</p>}
            {colunas.map(f => {
              const lista = listaDe(f)
              return (
                <div key={f} className={`cv-panel ft-col${colunas.length > 1 ? '' : ' larga'}`} style={{ borderTopColor: COR_FASE[f] }}>
                  <div className="ft-col-h">
                    <i style={{ background: COR_FASE[f], boxShadow: `0 0 8px ${COR_FASE[f]}` }} /><h3>{f}</h3><span>{lista.length}</span>
                  </div>
                  {!dados && <div className="h-28 rounded-[18px] bg-white/[0.03] animate-pulse" />}
                  {dados && !lista.length && <p className="cv-vazio">Nada aqui.</p>}
                  {lista.map(p => (
                    <div key={p.id} className="ft-cartao" style={{ borderLeftColor: COR_FASE[f] }}>
                      <div>
                        <p className="font-semibold leading-snug">{p.cliente || p.referencia}</p>
                        <p className="text-[11px] text-white/40 mt-0.5">{fmt(p.data)}{p.local ? ` · ${p.local}` : ''}</p>
                      </div>
                      {f !== 'Entregue' && (
                        <p className={`text-[12px] font-semibold tracking-[0.08em] ${p.diasPrazo < 0 ? 'text-[#e3a090]' : p.diasPrazo < 30 ? 'text-[#e6c98f]' : 'text-white/55'}`}>
                          {p.diasPrazo < 0 ? `Atrasado ${-p.diasPrazo} dias` : `Prazo em ${p.diasPrazo} dias`} · {fmt(p.prazo)}
                        </p>
                      )}
                      {f === 'Por atribuir' || trocar === p.id ? (
                        <div className="flex gap-2">
                          <select key={`${p.id}-${p.editores.join()}`} disabled={aGravar === p.id || !p.referencia} defaultValue="" onChange={e => atribuir(p, e.target.value)}
                            className="min-w-0 flex-1 rounded-xl border border-[#d8be93]/40 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[#d8be93]">
                            <option value="" disabled>{aGravar === p.id ? 'A gravar…' : f === 'Por atribuir' ? 'Atribuir editor…' : 'Novo editor…'}</option>
                            {cargas.filter(({ e }) => !p.editorIds.includes(e.id)).map(({ e, ativos }) => <option key={e.id} value={e.nome}>{e.nome} ({ativos} ativos)</option>)}
                          </select>
                          {trocar === p.id && (
                            <button type="button" onClick={() => setTrocar(null)} className="shrink-0 rounded-full border border-white/15 px-2.5 text-[10px] font-semibold tracking-[0.1em] uppercase text-white/45 hover:text-white">Cancelar</button>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[12px] text-white/60">Editor: <span className="text-white">{p.editores.join(', ') || '—'}</span></p>
                          {f !== 'Entregue' && (
                            <button type="button" onClick={() => setTrocar(p.id)} className="shrink-0 rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] uppercase text-white/45 hover:text-white">Trocar</button>
                          )}
                        </div>
                      )}
                      {!p.entregas.teaser && p.diaTeaser >= 0 && p.diaTeaser <= 60 && f !== 'Entregue' && (
                        <p className={`text-[11px] font-semibold tracking-[0.1em] uppercase ${p.diaTeaser > p.teaserDias ? 'text-[#e3a090]' : p.diaTeaser >= p.teaserDias - 2 ? 'text-[#e6c98f]' : 'text-[#9db58b]'}`}>
                          {p.diaTeaser > p.teaserDias ? `Teaser atrasado ${p.diaTeaser - p.teaserDias} dias` : `Teaser · dia ${p.diaTeaser} de ${p.teaserDias}`}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {([['teaser', 'Teaser'], ['sde', 'SDE'], ['prewedding', 'Pré-wedding'], ['filme', 'Filme']] as const).map(([k, l]) => (
                          <span key={k} className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase ${p.entregas[k] ? 'border-[#9db58b]/40 bg-[#9db58b]/10 text-[#9db58b]' : 'border-white/10 text-white/30'}`}>
                            {p.entregas[k] ? '✓ ' : ''}{l}
                          </span>
                        ))}
                      </div>
                      {(f === 'Aguardar' || f === 'Em Edição' || f === 'Em Revisão') && p.referencia && (
                        <div className="flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-black/25 p-3">
                          <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/40">Estado da edição</p>
                          <div className="flex gap-1.5">
                            {(['Aguardar', 'Em Edição', 'Em Revisão'] as const).map(e => (
                              <button key={e} type="button" disabled={aGravar === p.id || e === f} onClick={() => mudarEstado(p, e)}
                                className="flex-1 rounded-full border px-2 py-1.5 text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors disabled:cursor-default"
                                style={e === f
                                  ? { borderColor: `${COR_FASE[e]}99`, background: `${COR_FASE[e]}26`, color: COR_FASE[e] }
                                  : { borderColor: 'rgba(255,255,255,.12)', color: 'rgba(255,255,255,.5)' }}>
                                {e === f ? '● ' : ''}{e}
                              </button>
                            ))}
                          </div>
                          <p className="text-[11px] text-white/40">Para os vídeos que editas tu. Funciona como o editor no Painel do Editor.</p>
                        </div>
                      )}
                      {(f === 'Aguardar' || f === 'Em Edição') && (
                        <div className="flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-black/25 p-3">
                          <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/40">Material para o editor</p>
                          {materialAtual(p)?.link && materiais[p.id] === undefined ? (
                            <div className="flex items-center justify-between gap-2">
                              <a href={materialAtual(p)!.link} target="_blank" rel="noopener noreferrer" className="truncate text-[12px] font-semibold text-[#9db58b] hover:underline">✓ Link de download enviado</a>
                              <button type="button" onClick={() => setMateriais(m => ({ ...m, [p.id]: materialAtual(p)?.link ?? '' }))}
                                className="shrink-0 rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] uppercase text-white/45 hover:text-white">Alterar</button>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <input type="url" placeholder="Link de download (WeTransfer, Drive…)" value={materiais[p.id] ?? ''}
                                onChange={e => setMateriais(m => ({ ...m, [p.id]: e.target.value }))}
                                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-[12px] text-white outline-none focus:border-[#d8be93]/60" />
                              <button type="button" disabled={aGravar === p.id || !(materiais[p.id] ?? '').trim()} onClick={() => guardarMaterial(p)}
                                className="shrink-0 rounded-full border border-[#d8be93]/50 bg-[#d8be93]/10 px-3 py-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase text-white hover:bg-[#d8be93]/25 disabled:opacity-40">{aGravar === p.id ? '…' : 'Guardar'}</button>
                            </div>
                          )}
                          {f === 'Aguardar' && (
                            <p className="text-[11px] text-white/45">Para fazer o download, o editor tem de pôr o vídeo <span className="text-[#dba27c] font-semibold">Em Edição</span>.</p>
                          )}
                        </div>
                      )}
                      {f === 'Em Revisão' && (
                        <div className="flex flex-col gap-2 rounded-xl border border-[#a9b8c4]/25 bg-[#a9b8c4]/[0.06] p-3">
                          {p.revisao?.link
                            ? <a href={p.revisao.link} target="_blank" rel="noopener noreferrer" className="text-[12px] font-semibold text-[#a9b8c4] hover:underline">▶ Ver a versão para revisão</a>
                            : <>
                                <p className="text-[11px] text-white/45">O editor ainda não enviou o link de revisão.</p>
                                <button type="button" disabled={aGravar === p.id} onClick={() => setAvaliar({ id: p.id, semLink: true, notas: {}, texto: '' })}
                                  className="rounded-full border border-[#9db58b]/40 bg-[#9db58b]/[0.08] px-3 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#9db58b] hover:bg-[#9db58b]/20 disabled:opacity-40">✓ Marcar Finalizado</button>
                              </>}
                          {p.revisao?.status === 'Requer Alterações' && p.revisao.feedback && (
                            <p className="text-[11px] text-[#e6c98f]/80 whitespace-pre-line">Pedido: {p.revisao.feedback}</p>
                          )}
                          {p.revisao?.link && (
                            <div className="flex gap-2">
                              <button type="button" disabled={aGravar === p.id} onClick={() => setAvaliar({ id: p.id, semLink: false, notas: {}, texto: '' })}
                                className="flex-1 rounded-full border border-[#9db58b]/50 bg-[#9db58b]/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#9db58b] hover:bg-[#9db58b]/20 disabled:opacity-40">✓ Aprovar</button>
                              <button type="button" disabled={aGravar === p.id} onClick={() => decidir(p, 'Requer Alterações')}
                                className="flex-1 rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#e6c98f] hover:bg-amber-300/20 disabled:opacity-40">✎ Alterações</button>
                            </div>
                          )}
                        </div>
                      )}
                      {avaliar?.id === p.id && (
                        <div className="flex flex-col gap-2.5 rounded-xl border border-[#9db58b]/30 bg-[#9db58b]/[0.05] p-3">
                          <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#9db58b]">Avaliar antes de aprovar</p>
                          {CRITERIOS.map(([k, l]) => (
                            <div key={k} className="flex items-center justify-between gap-2">
                              <span className="text-[12px] text-white/70">{l}</span>
                              <span className="flex gap-1">
                                {[1, 2, 3, 4, 5].map(n => (
                                  <button key={n} type="button" onClick={() => setAvaliar(a => a && ({ ...a, notas: { ...a.notas, [k]: n } }))}
                                    className={`w-6 h-6 rounded-full border text-[11px] font-semibold ${(avaliar.notas[k] ?? 0) >= n ? 'border-[#d8be93] bg-[#d8be93]/25 text-white' : 'border-white/15 text-white/40 hover:border-white/40'}`}>{n}</button>
                                ))}
                              </span>
                            </div>
                          ))}
                          <textarea rows={2} placeholder="Notas para o editor (opcional)" value={avaliar.texto}
                            onChange={e => setAvaliar(a => a && ({ ...a, texto: e.target.value }))}
                            className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-[12px] text-white outline-none focus:border-[#d8be93]/60" />
                          <div className="flex gap-2">
                            <button type="button" disabled={aGravar === p.id} onClick={() => confirmarAprovacao(p)}
                              className="flex-1 rounded-full border border-[#9db58b]/50 bg-[#9db58b]/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#9db58b] hover:bg-[#9db58b]/20 disabled:opacity-40">{aGravar === p.id ? 'A aprovar…' : '✓ Aprovar'}</button>
                            <button type="button" onClick={() => setAvaliar(null)}
                              className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-white/50 hover:text-white">Cancelar</button>
                          </div>
                        </div>
                      )}
                      {(f === 'Finalizado' || f === 'Entregue') && p.avaliacao && (
                        <p className="text-[11px] text-white/55">
                          {mediaRL(p.avaliacao) !== null && <>Nota RL <b className="text-[#d8be93]">★ {mediaRL(p.avaliacao)}</b></>}
                          {p.avaliacao.nota_noivos ? <> · Noivos <b className="text-[#d8be93]">★ {p.avaliacao.nota_noivos}</b></> : null}
                        </p>
                      )}
                      {f === 'Finalizado' && (
                        <div className="flex flex-col gap-2 rounded-xl border border-[#d8be93]/30 bg-[#d8be93]/[0.06] p-3">
                          <input type="url" placeholder="Link do filme (Vimeo / YouTube)" defaultValue={p.filmeUrl ?? ''}
                            onChange={e => setLinks(l => ({ ...l, [p.id]: e.target.value }))}
                            className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[12px] text-white outline-none focus:border-[#d8be93]/60" />
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-white/45">Estreia (opcional): dia e hora</span>
                            <input type="datetime-local" value={estreias[p.id] ?? ''} onChange={e => setEstreias(s => ({ ...s, [p.id]: e.target.value }))}
                              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[12px] text-white outline-none focus:border-[#d8be93]/60 [color-scheme:dark]" />
                          </label>
                          <button type="button" disabled={aGravar === p.id} onClick={() => entregar(p)}
                            className="rounded-full border border-[#d8be93]/60 bg-[#d8be93]/15 px-3 py-2 text-[11px] font-semibold tracking-[0.15em] uppercase text-white hover:bg-[#d8be93]/30 disabled:opacity-40">
                            {aGravar === p.id ? 'A enviar…' : estreias[p.id] ? 'Marcar estreia →' : 'Enviar filme aos noivos →'}
                          </button>
                        </div>
                      )}
                      {f === 'Entregue' && p.referencia && (
                        <div className="rounded-xl border border-white/[0.08] bg-black/25 p-3 flex flex-col gap-2">
                          <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/40">Link do filme</p>
                          {novoLink[p.id] === undefined ? (
                            <div className="flex items-center justify-between gap-2">
                              {p.filmeUrl
                                ? <a href={p.filmeUrl} target="_blank" rel="noopener noreferrer" className="truncate text-[12px] font-semibold text-[#9db58b] hover:underline">▶ {p.filmeUrl.replace(/^https?:\/\/(www\.)?/i, '')}</a>
                                : <span className="text-[12px] text-white/40">Sem link guardado</span>}
                              <button type="button" onClick={() => setNovoLink(l => ({ ...l, [p.id]: p.filmeUrl ?? '' }))}
                                className="shrink-0 rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] uppercase text-white/45 hover:text-white">Trocar</button>
                            </div>
                          ) : (
                            <>
                              <input type="url" autoFocus placeholder="Novo link do filme (Vimeo / YouTube)" value={novoLink[p.id]}
                                onChange={e => setNovoLink(l => ({ ...l, [p.id]: e.target.value }))}
                                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[12px] text-white outline-none focus:border-[#d8be93]/60" />
                              <div className="flex gap-2">
                                <button type="button" disabled={aGravar === p.id} onClick={() => trocarLink(p)}
                                  className="flex-1 rounded-full border border-[#d8be93]/45 bg-[#d8be93]/10 px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase text-white hover:bg-[#d8be93]/25 disabled:opacity-40">{aGravar === p.id ? 'A guardar…' : 'Guardar'}</button>
                                <button type="button" onClick={() => setNovoLink(({ [p.id]: _, ...resto }) => resto)}
                                  className="rounded-full border border-white/15 px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase text-white/50 hover:text-white">Cancelar</button>
                              </div>
                              <p className="text-[10px] text-white/35">Muda só o link no portal. Os noivos não recebem novo email.</p>
                            </>
                          )}
                        </div>
                      )}
                      {p.referencia && (
                        <div className="rounded-xl border border-white/[0.08] bg-black/25 p-3 flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/40">Partilhar com a equipa</p>
                            {partilhar?.id !== p.id && (
                              <button type="button" onClick={() => setPartilhar({ id: p.id, ids: p.partilhas })}
                                className="shrink-0 rounded-full border border-[#d8be93]/45 bg-[#d8be93]/10 px-3 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase text-white hover:bg-[#d8be93]/25">
                                ↗ Partilhar{p.partilhas.length ? ` · ${p.partilhas.length}` : ''}
                              </button>
                            )}
                          </div>
                          {partilhar?.id !== p.id && p.partilhas.length > 0 && (
                            <p className="text-[11px] text-white/55 leading-snug">
                              {p.partilhas.map(fid => dados?.equipa.find(m => m.id === fid)?.nome ?? '?').join(', ')}
                              <span className="text-white/35"> · {f === 'Entregue' ? 'já veem na pasta Vídeos' : 'recebem ao marcar Entregue'}</span>
                            </p>
                          )}
                          {partilhar?.id === p.id && (
                            <>
                              <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto">
                                {(dados?.equipa ?? []).map(m => {
                                  const on = partilhar.ids.includes(m.id)
                                  return (
                                    <button key={m.id} type="button" title={m.status ?? ''}
                                      onClick={() => setPartilhar(s => s && ({ ...s, ids: on ? s.ids.filter(x => x !== m.id) : [...s.ids, m.id] }))}
                                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${on ? 'border-[#d8be93] bg-[#d8be93]/25 text-white' : 'border-white/15 text-white/50 hover:text-white hover:border-white/35'}`}>
                                      {on ? '✓ ' : ''}{m.nome}
                                    </button>
                                  )
                                })}
                              </div>
                              <div className="flex gap-2">
                                <button type="button" disabled={aGravar === p.id} onClick={() => guardarPartilha(p)}
                                  className="flex-1 rounded-full border border-[#d8be93]/50 bg-[#d8be93]/15 px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase text-white hover:bg-[#d8be93]/30 disabled:opacity-40">{aGravar === p.id ? 'A guardar…' : `Guardar (${partilhar.ids.length})`}</button>
                                <button type="button" onClick={() => setPartilhar(null)}
                                  className="rounded-full border border-white/15 px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase text-white/50 hover:text-white">Cancelar</button>
                              </div>
                              <p className="text-[10px] text-white/35">{f === 'Entregue' ? 'O filme aparece já na pasta Vídeos de quem escolheres.' : 'Quem escolheres recebe o filme na pasta Vídeos do portal quando o marcares Entregue.'}</p>
                            </>
                          )}
                        </div>
                      )}
                      {f !== 'Por atribuir' && (
                        <div className="rounded-xl border border-white/[0.08] bg-black/25 p-3 flex flex-col gap-2">
                          <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/40">Pagamento ao editor</p>
                          {p.pagamentos.map(pg => (
                            <div key={pg.id} className="flex items-center justify-between gap-2">
                              <span className={`text-[13px] font-semibold ${pg.pago ? 'text-[#9db58b]' : 'text-[#e6c98f]'}`}>
                                {eur(pg.valor)} · {pg.pago ? `Pago${pg.dataPago ? ` a ${fmt(pg.dataPago)}` : ''}` : 'Por pagar'}
                              </span>
                              <button type="button" disabled={aGravar === p.id} onClick={() => marcarPago(p, pg, !pg.pago)}
                                className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] uppercase disabled:opacity-40 ${pg.pago ? 'border-white/15 text-white/45 hover:text-white' : 'border-[#9db58b]/45 bg-[#9db58b]/10 text-[#9db58b] hover:bg-[#9db58b]/20'}`}>
                                {pg.pago ? 'Desfazer' : '✓ Pago'}
                              </button>
                            </div>
                          ))}
                          {!p.pagamentos.length && (
                            <div className="flex gap-2">
                              <input inputMode="decimal" placeholder="Valor €" value={valores[p.id] ?? ''}
                                onChange={e => setValores(v => ({ ...v, [p.id]: e.target.value }))}
                                className="w-24 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-[12px] text-white outline-none focus:border-[#d8be93]/60" />
                              <button type="button" disabled={aGravar === p.id} onClick={() => registarPagamento(p)}
                                className="flex-1 rounded-full border border-[#d8be93]/45 bg-[#d8be93]/10 px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase text-white hover:bg-[#d8be93]/25 disabled:opacity-40">Registar</button>
                            </div>
                          )}
                        </div>
                      )}
                      <details className="group/h">
                        <summary className="cursor-pointer list-none text-[10px] font-semibold tracking-[0.2em] uppercase text-white/40 hover:text-white/70">
                          <span className="group-open/h:hidden">+ Histórico</span><span className="hidden group-open/h:inline">− Histórico</span>
                        </summary>
                        <ol className="mt-2.5 ml-1 border-l border-white/10 pl-3.5 flex flex-col gap-2">
                          {linhaDoTempo(p).map((ev, i, l) => (
                            <li key={i} className="relative">
                              <i className="absolute -left-[19px] top-1.5 w-2 h-2 rounded-full" style={{ background: COR_FASE[ev.titulo as Fase] ?? OURO }} />
                              <p className="text-[12px] font-semibold text-white/85 leading-tight">{ev.titulo}{ev.quem ? <span className="font-normal text-white/40"> · {ev.quem}</span> : null}</p>
                              <p className="text-[11px] text-white/40">{fmt(ev.em.slice(0, 10))}{i > 0 ? ` · +${diasEntre(l[i - 1].em, ev.em)} dias` : ''}</p>
                            </li>
                          ))}
                          {p.historico.length === 0 && <li className="text-[11px] text-white/30">As mudanças de estado ficam registadas a partir de hoje.</li>}
                        </ol>
                      </details>
                      <div className="flex gap-3 text-[11px] font-semibold tracking-[0.15em] uppercase">
                        <Link href={`/eventos-2026/${p.fichaId}`} className="text-[#d8be93]/80 hover:text-[#d8be93]">Ficha →</Link>
                        {p.portalId && p.referencia && <Link href={`/portal-cliente/ref/${encodeURIComponent(p.referencia)}`} className="text-white/45 hover:text-white">Portal →</Link>}
                      </div>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        </section>

        {/* ── Estados do vídeo: quem muda o quê (regras em lib/videoEstado.ts) ── */}
        <section className="cv-panel cv-bloco">
          <div className="cv-ph"><h2>Estados do vídeo: quem faz o quê</h2></div>
          <p className="cv-nota">O estado aparece aos noivos no portal (Estado das Entregas, linha do vídeo). Só este departamento e o Painel do Editor o mudam; a ficha do evento apenas mostra.</p>
          <ol className="ft-fases">
            {ESTADOS_INFO.map((e, i) => (
              <li key={e.estado} className="cv-tile">
                <div className="ft-fase-t">
                  <span style={{ color: e.cor, borderColor: e.cor }}>{i + 1}</span>
                  <b>{e.estado}</b>
                  <em>{e.quem}</em>
                </div>
                <p>{e.quando}</p>
                <p className="vd-onde">Onde: {e.onde}</p>
                <p className="ft-noivos">Noivos: {e.noivos}</p>
              </li>
            ))}
          </ol>
        </section>

        {semRegisto.length > 0 && (
          <details className="cv-panel cv-bloco">
            <summary className="cursor-pointer text-[12px] font-semibold tracking-[0.2em] uppercase text-white/60">
              Sem registo, prazo já passou ({semRegisto.length})
            </summary>
            <p className="mt-3 text-sm text-white/45">Casamentos com vídeo sem editor nem fase registados e com o prazo ultrapassado. Quase sempre foram entregues antes de haver registo no portal: marca-os como Entregue na ficha (Estado das Entregas) para saírem daqui.</p>
            <ul className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1.5 text-sm">
              {semRegisto.map(p => (
                <li key={p.id} className="flex justify-between gap-3 border-b border-white/[0.05] py-1.5">
                  <Link href={`/eventos-2026/${p.fichaId}`} className="truncate text-white/75 hover:text-[#d8be93]">{p.cliente || p.referencia}</Link>
                  <span className="text-white/35 flex-none">{fmt(p.data)}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      {semPortal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-5 bg-black/70 backdrop-blur-sm" onClick={() => setSemPortal(null)}>
          <div role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}
            className="w-full max-w-md rounded-[22px] border border-[#d8be93]/40 bg-[#111111] p-7 text-center shadow-[0_0_60px_-20px_rgba(216,190,147,0.7)]">
            <p className="text-[11px] font-semibold tracking-[0.3em] uppercase" style={{ color: OURO }}>Sem portal</p>
            <p className="mt-3 text-[22px] font-semibold leading-tight">{semPortal.nome} não tem portal</p>
            <p className="mt-3 text-[14px] text-white/65 leading-relaxed">
              {semPortal.estreia ? 'A estreia ficou marcada' : 'O filme ficou entregue'} e o vídeo passou a <span className="text-[#9db58b] font-semibold">Entregue</span>.
              A equipa com quem foi partilhado já o vê na pasta Vídeos.
              Os noivos não recebem email nem ticket: envia-lhes o link por outro meio.
            </p>
            <button type="button" autoFocus onClick={() => setSemPortal(null)}
              className="mt-6 rounded-full border border-[#d8be93]/60 bg-[#d8be93]/15 px-8 py-2.5 text-[12px] font-semibold tracking-[0.18em] uppercase text-white hover:bg-[#d8be93]/30">Entendi</button>
          </div>
        </div>
      )}
    </main>
  )
}
