import { createClient } from '@supabase/supabase-js'
import PainelMedia, { type Tarefa } from '@/app/media/_components/PainelMedia'
import { lerFontesMedia, montarEventos, lerData, hojeLisboa, TIPOS } from '@/app/media/_lib/eventos'

export const dynamic = 'force-dynamic'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const ACCENT = '#5a8bff'

// Secções da tabela media_sections → página própria
const SECTION_HREF: Record<string, string> = {
  'CRM':              '/media/crm',
  'Recursos Humanos': '/media/recursos-humanos',
  'Finanças':         '/media/financas',
  'Portal Cliente':   '/media/portal-cliente',
}

// Áreas fixas que não vêm da tabela media_sections
const STATIC_CARDS = [
  { id: 'equipa',            name: 'Equipa',            href: '/media/equipa' },
  { id: 'proposta-criativa', name: 'Proposta Criativa', href: '/media/proposta-criativa' },
  { id: 'orcamentos',        name: 'Orçamentos',        href: '/media/orcamentos' },
  { id: 'ficha-cliente',     name: 'Ficha de Cliente',  href: '/media/ficha-cliente' },
]

const euros = (n: number) => n.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const diaCurto = (d: Date) => d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' })

export default async function MediaDashboard() {
  const [{ data: sections }, { data: todasLeads }, { portais, leads }] = await Promise.all([
    supabase.from('media_sections').select('id, name').order('order_index'),
    supabase.from('media_leads').select('id, nome, empresa, estado, created_at, updated_at').order('created_at', { ascending: false }).limit(300),
    lerFontesMedia(supabase),
  ])
  const listaLeads = (todasLeads ?? []) as { id: string; nome: string | null; empresa: string | null; estado: string; created_at: string; updated_at: string | null }[]
  const leadsNovas = listaLeads.filter(l => l.estado === 'Novo').length
  const propostasEnv = listaLeads.filter(l => l.estado === 'Negociação').length
  const eventos = montarEventos(portais, leads)

  // Pagamentos em falta: pendentes + em atraso de todos os portais
  let emFalta = 0
  let nEmFalta = 0
  // Próximos trabalhos: filmagens e entregas de hoje para a frente
  const hoje = hojeLisboa()
  const proximas: Date[] = []
  for (const p of portais) {
    for (const pg of Array.isArray(p.pagamentos) ? p.pagamentos : []) {
      if (pg?.estado === 'pendente' || pg?.estado === 'em_atraso') { emFalta += Number(pg.valor) || 0; nEmFalta++ }
    }
    for (const d of [lerData(p.filmagem), lerData(p.entrega)]) if (d && d >= hoje) proximas.push(d)
  }
  proximas.sort((a, b) => a.getTime() - b.getTime())

  const NUMEROS = [
    { valor: String(leadsNovas ?? 0), titulo: 'Leads novas', sub: 'por contactar', href: '/media/crm/leads' },
    { valor: String(propostasEnv ?? 0), titulo: 'Em negociação', sub: 'à espera de decisão', href: '/media/crm/leads' },
    { valor: euros(emFalta), titulo: 'Pagamentos em falta', sub: nEmFalta === 1 ? '1 prestação' : `${nEmFalta} prestações`, href: '/media/financas' },
    { valor: String(proximas.length), titulo: 'Próximos trabalhos', sub: proximas[0] ? `o próximo a ${diaCurto(proximas[0])}` : 'nada marcado', href: '/media/portal-cliente' },
  ]

  // ── Hoje: o que precisa de atenção ──────────────────────────────────────
  const DIA_MS = 86400000
  const diasDesde = (iso: string | null) => iso ? Math.floor((Date.now() - new Date(iso).getTime()) / DIA_MS) : 0
  const tarefas: Tarefa[] = []
  for (const l of listaLeads) {
    const nome = l.empresa || l.nome || 'Lead'
    if (l.estado === 'Novo' && diasDesde(l.created_at) >= 2) {
      tarefas.push({ cor: ACCENT, etiqueta: 'Contactar', titulo: nome, detalhe: `Entrou há ${diasDesde(l.created_at)} dias e ainda não foi contactada`, href: `/media/crm/leads?lead=${l.id}`, peso: 2 })
    }
    if (l.estado === 'Negociação' && diasDesde(l.updated_at ?? l.created_at) >= 5) {
      tarefas.push({ cor: '#a9c1ff', etiqueta: 'Seguimento', titulo: nome, detalhe: `Em negociação sem resposta há ${diasDesde(l.updated_at ?? l.created_at)} dias`, href: `/media/crm/leads?lead=${l.id}`, peso: 3 })
    }
  }
  for (const p of portais) {
    for (const pg of Array.isArray(p.pagamentos) ? p.pagamentos : []) {
      const d = lerData(pg?.data)
      if (pg?.estado === 'em_atraso' || (pg?.estado === 'pendente' && d && d < hoje)) {
        tarefas.push({ cor: '#ff4747', etiqueta: 'Cobrar', titulo: `${p.nome || p.ref}`, detalhe: `${pg?.descricao || 'Pagamento'} · ${euros(Number(pg?.valor) || 0)} em atraso`, href: '/media/financas', peso: 4 })
      }
    }
  }
  const em7 = new Date(hoje); em7.setDate(em7.getDate() + 7)
  for (const e of eventos) {
    const d = lerData(e.dia)
    if (d && d >= hoje && d <= em7) {
      tarefas.push({ cor: TIPOS[e.tipo].cor, etiqueta: TIPOS[e.tipo].nome, titulo: e.titulo, detalhe: d.getTime() === hoje.getTime() ? 'Hoje' : d.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'short' }), href: e.href, peso: 1 })
    }
  }
  tarefas.sort((a, b) => b.peso - a.peso)

  const areas = [
    ...(sections ?? []).map(s => ({
      id: String(s.id),
      // A secção "Portal Cliente" aparece como "Projetos" (o nome na tabela fica igual)
      name: s.name === 'Portal Cliente' ? 'Projetos' : s.name as string,
      href: SECTION_HREF[s.name] ?? `/media/secao/${s.id}`,
    })),
    ...STATIC_CARDS,
  ]

  return <PainelMedia numeros={NUMEROS} tarefas={tarefas} eventos={eventos} hoje={hoje} areas={areas} />
}
