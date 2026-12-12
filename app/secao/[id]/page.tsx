import { supabase } from '@/lib/supabase'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import MagazineViewer from './MagazineViewer'
import EnvioAutoToggle from '@/app/components/EnvioAutoToggle'
import MenuGrid, { type MenuItem } from './MenuGrid'
import FinancasVidro from './FinancasVidro'
import { CSS_BRIEFING } from '@/app/_briefing/estilo'
import { CSS_SECAO_NOVA } from './estiloNovo'

export const revalidate = 60

type Props = {
  params: Promise<{ id: string }>
}

/* ============================================================
   Re-skin "Atmosphère + Atelier" — back-office Menu Geral
   Design tokens directamente do handoff:
     bg: #120d08
     surfaces: #1e1812 / #181410
     gold: #c8a866  gold-soft: #d7bd87  gold-deep: #9c7c47
     ink: #efe7d6  ink-2: #c3b8a3  ink-3: #8c8170  ink-4: #5f574b
     line: rgba(239,231,214,.10)
     raios: 6/12/20px
   Tipografia: Cormorant Garamond (títulos+numerais) + Hanken Grotesk (UI)

   NOTA: lógica/destinos/comportamentos exactamente IGUAIS ao
   ficheiro original. Só muda o aspecto.
   ============================================================ */

/* ── Mapping de descrição e ícone por título do item ─────────── */
type Meta = { desc: string; group: 'op' | 'cli' | 'eq' }
function metaFor(label: string): Meta {
  const k = label.toUpperCase().trim()
  if (k.includes('FORMUL'))
    return { desc: 'Todos os formulários dos noivos', group: 'cli' }
  if (k.includes('FUNIL'))
    return { desc: 'Da atração do casal à recomendação', group: 'cli' }
  if (k.includes('NEWSLETTER'))
    return { desc: 'Campanhas e subscritores', group: 'cli' }
  if (k.includes('CASAMENTO') || k.includes('EVENTOS 2026'))
    return { desc: 'Gestão dos eventos do ano', group: 'op' }
  if (k === 'CRM' || k.includes('CRM'))
    return { desc: 'Leads, contactos e propostas', group: 'cli' }
  if (k.includes('TAREFA'))
    return { desc: 'Lista de afazeres da equipa', group: 'op' }
  if (k.includes('FREELANC'))
    return { desc: 'Membros e equipa externa', group: 'eq' }
  if (k.includes('OBJECTIVO') || k.includes('OBJETIVO'))
    return { desc: 'Metas e indicadores do estúdio', group: 'eq' }
  if (k.includes('SCRIPT') || k.includes('REUNIÃO') || k.includes('REUNIAO'))
    return { desc: 'Guião para reuniões com noivos', group: 'op' }
  if (k.includes('RELATÓRIO') || k.includes('RELATORIO'))
    return { desc: 'Resumos pós-casamento e métricas', group: 'eq' }
  if (k.includes('CALENDARIO') || k.includes('CALENDÁRIO'))
    return { desc: 'Agenda de toda a operação', group: 'op' }
  if (k.includes('PAGAMENTOS NOIVOS'))
    return { desc: 'Prestações e recibos dos noivos', group: 'op' }
  if (k.includes('REGISTAR PAGAMENTO'))
    return { desc: 'Lançar um pagamento recebido', group: 'op' }
  if (k.includes('RL PROD'))
    return { desc: 'Receitas e despesas da produtora', group: 'op' }
  if (k.includes('DESLOCA'))
    return { desc: 'Custos de viagem por evento', group: 'op' }
  if (k.includes('FINANÇ') || k.includes('FINANCEIRO') || k.includes('PAGAMENTO'))
    return { desc: 'Fluxo financeiro do estúdio', group: 'op' }
  if (k.includes('SELEÇ') || k.includes('SELEC'))
    return { desc: 'Selecções enviadas pelos noivos', group: 'cli' }
  if (k.includes('ÁLBUM') || k.includes('ALBUM'))
    return { desc: 'Maquetes e produção de álbuns', group: 'cli' }
  if (k.includes('PORTAL'))
    return { desc: 'Portais dos noivos', group: 'cli' }
  if (k.includes('CONTRATO') || k.includes('CPS'))
    return { desc: 'Cláusulas e dados contratuais', group: 'cli' }
  if (k.includes('CONVIDADO'))
    return { desc: 'Fotos enviadas pelos convidados', group: 'cli' }
  if (k.includes('TICKET'))
    return { desc: 'Tickets de fotos do dia', group: 'cli' }
  if (k.includes('REDES') || k.includes('SOCIAL'))
    return { desc: 'Conteúdo para Instagram e redes', group: 'cli' }
  if (k.includes('ORÇAMENTO') || k.includes('ORCAMENTO'))
    return { desc: 'Cálculo de orçamentos', group: 'op' }
  return { desc: 'Aceder a esta secção', group: 'eq' }
}

/* ── Ícone de linha fina (stroke 1.3) por nome ─────────────── */
function iconFor(label: string): JSX.Element {
  const k = label.toUpperCase().trim()
  // Formulários / prancheta
  if (k.includes('FORMUL')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3" />
    </svg>
  )
  // Funil de crescimento / gravata-borboleta
  if (k.includes('FUNIL')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 5c4 0 6 4 8 5.5v3C8 15 6 19 2 19Z" /><path d="M22 5c-4 0-6 4-8 5.5v3c2 1.5 4 5.5 8 5.5Z" /><circle cx="12" cy="12" r="2" />
    </svg>
  )
  // Newsletter / email
  if (k.includes('NEWSLETTER')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" />
    </svg>
  )
  // Casamentos / coração
  if (k.includes('CASAMENTO') || k.includes('EVENTOS 2026')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 5.65-7 10-7 10Z" />
    </svg>
  )
  // CRM / users
  if (k === 'CRM' || k.includes('CRM')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" />
      <path d="M21 21v-2a4 4 0 0 0-3-3.87" /><path d="M17 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
  // Tarefas / checklist
  if (k.includes('TAREFA')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  )
  // Freelancers / equipa
  if (k.includes('FREELANC')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" /><path d="M4 22a8 8 0 0 1 16 0" />
    </svg>
  )
  // Objectivos / target
  if (k.includes('OBJECTIVO') || k.includes('OBJETIVO')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  )
  // Script / livro
  if (k.includes('SCRIPT') || k.includes('REUNIÃO') || k.includes('REUNIAO')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  )
  // Relatório / barras
  if (k.includes('RELATÓRIO') || k.includes('RELATORIO')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
  // Calendário
  if (k.includes('CALENDARIO') || k.includes('CALENDÁRIO')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
  // Finanças
  if (k.includes('FINANÇ') || k.includes('FINANCEIRO') || k.includes('PAGAMENTO') || k.includes('ORÇAMENTO') || k.includes('ORCAMENTO')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v20M17 6H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H7" />
    </svg>
  )
  // Foto / câmara (selecção, álbum, portal cliente, convidados)
  if (k.includes('SELEÇ') || k.includes('SELEC') || k.includes('ÁLBUM') || k.includes('ALBUM') || k.includes('PORTAL') || k.includes('CONVIDADO')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  )
  // Contrato
  if (k.includes('CONTRATO') || k.includes('CPS')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
      <line x1="9" y1="13" x2="15" y2="13" /><line x1="9" y1="17" x2="15" y2="17" />
    </svg>
  )
  // Redes sociais
  if (k.includes('REDES') || k.includes('SOCIAL')) return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  )
  // Default — losango
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l10 10-10 10L2 12 12 2z" />
    </svg>
  )
}

/* ── Cartão (interno ou externo) ─────────────────────────────── */

export default async function SecaoPage({ params }: Props) {
  const { id } = await params

  const cookieStore = await cookies()
  const isAdmin = cookieStore.get('rl_auth')?.value === process.env.AUTH_SECRET

  const [{ data: section }, { data: pages }, { data: images }] = await Promise.all([
    supabase.from('menu_sections').select('*').eq('id', id).single(),
    supabase.from('pages').select('*').eq('section_id', id).order('order_index'),
    supabase.from('section_images').select('*').eq('section_id', id).order('order_index'),
  ])

  if (!section) notFound()

  /* ── Recolher botões extra (fixos) ─────────────────────────── */
  const extraButtons: { href: string; label: string; internal: boolean }[] = []

  if (section.name?.toUpperCase().includes('CLIENTE')) {
    extraButtons.push(
      { href: '/edicao-fotografia', label: 'Departamento de Fotografia', internal: true },
      { href: '/edicao-fotografia/albuns', label: 'Álbuns de Casamento',  internal: true },
      { href: '/portais-clientes', label: 'Portal do Cliente',    internal: true },
      { href: '/contrato-cps',     label: 'Dados para Contrato CPS', internal: true },
      { href: '/galeria-convidados', label: 'Fotos Convidados',   internal: true },
      { href: '/ticket-fotos-dia',   label: 'Ticket Fotos/Dia',   internal: true },
    )
  }

  if (section.name?.toUpperCase().includes('FINANÇ') || id === '657aa823-19f0-4bc8-a1a1-a0a712f6d6e0') {
    extraButtons.push(
      { href: '/financas',                label: 'Pagamentos Noivos',       internal: true },
      { href: '/financas-gerais',         label: 'Finanças Gerais',          internal: true },
      { href: '/registar-pagamento',      label: 'Registar Pagamento',       internal: true },
      { href: '/media/financas',          label: 'Finanças RL PROD',         internal: true },
      { href: '/orcamento-deslocacao',    label: 'Orçamento de Deslocação',  internal: true },
      { href: '/orcamento-servico',       label: 'Orçamento Serviço',        internal: true },
    )
  }

  // Menu Geral: Departamento de Comunicação (/social-media)
  if (
    section.name?.toUpperCase().includes('GERAL') ||
    id === '490653af-115b-4a9b-9d88-902c1a60f9c1'
  ) {
    extraButtons.push(
      { href: '/social-media', label: 'Comunicação', internal: true },
      { href: '/crescimento', label: 'Funil de Crescimento', internal: true },
      { href: '/formularios', label: 'Formulários', internal: true },
    )
  }

  /* ── Filtrar páginas (excluir eventos 2025/2027) ─────────── */
  const filteredPages = (pages ?? []).filter(page => {
    const t = page.title?.toUpperCase() ?? ''
    return !(t.includes('EVENTO') && (t.includes('2025') || t.includes('2027')))
  })

  /* ── Mapear páginas → botões ─────────────────────────────── */
  type Btn = { href: string; label: string; internal: boolean }
  const pageButtons: Btn[] = filteredPages.map(page => {
    const t = page.title?.toUpperCase() ?? ''
    const isInternal =
      page.title === 'CRM'          ||
      page.title === 'EVENTOS 2026' ||
      t.includes('FINANÇ')          ||
      t.includes('SELEÇÃO')         ||
      t.includes('SELECAO')         ||
      t.includes('FREELANC')        ||
      t.includes('CALENDARIO')      ||
      t.includes('CALENDÁRIO')      ||
      t.includes('NEWSLETTER')      ||
      t.includes('TAREFA')          ||
      t.includes('OBJECTIVO')       ||
      t.includes('OBJETIVO')        ||
      t.includes('REDES')           ||
      t.includes('SOCIAL')          ||
      t.includes('CONVIDADO')

    const href = isInternal
      ? page.title === 'CRM'          ? '/crm'
      : page.title === 'EVENTOS 2026' ? '/casamentos'
      : t.includes('FINANÇ')          ? '/financas'
      : t.includes('SELEÇÃO') || t.includes('SELECAO') ? '/edicao-fotografia'
      : t.includes('FREELANC')        ? '/freelancers'
      : t.includes('CALENDARIO') || t.includes('CALENDÁRIO') ? '/calendario'
      : t.includes('NEWSLETTER')      ? '/newsletter-admin'
      : t.includes('TAREFA')                                    ? '/tarefas'
      : t.includes('OBJECTIVO') || t.includes('OBJETIVO')        ? '/objetivos'
      : t.includes('REDES')    || t.includes('SOCIAL')          ? '/redes'
      : t.includes('CONVIDADO')                                  ? '/fotos-convidados'
      : '/'
      : (page.notion_url ?? '#')

    return {
      href,
      label: page.title === 'EVENTOS 2026' ? 'CASAMENTOS' : (page.title ?? ''),
      internal: isInternal,
    }
  })

  const allButtons: Btn[] = [...extraButtons, ...pageButtons]

  /* ── Agrupar visualmente (Operação / Clientes / Equipa & Metas)
       só para Menu Geral. Mantém ordem original. */
  // Ordem: Operação, Clientes, Equipa & Metas. A numeração segue essa ordem
  // e não muda quando se filtra, para cada secção ter sempre o mesmo número.
  const ordemGrupos = ['op', 'cli', 'eq'] as const
  const itensMenu: MenuItem[] = ordemGrupos
    .flatMap(g => allButtons.filter(b => metaFor(b.label).group === g))
    .map((b, i) => {
      const meta = metaFor(b.label)
      return {
        href: b.href,
        label: b.label,
        desc: meta.desc,
        group: meta.group,
        internal: b.internal,
        idx: i + 1,
        icon: iconFor(b.label),
      }
    })

  const ehMenuGeral = section.name?.toUpperCase().includes('GERAL')

  const titulo = ehMenuGeral ? 'Menu geral' : (section.name ?? '')
  const grupos = new Set(itensMenu.map(i => i.group))

  // Foto de cada card pelo tema (Unsplash, ligadas pelo link: não ocupam espaço nem egress)
  const unsplash = (idFoto: string) => `https://images.unsplash.com/photo-${idFoto}?w=900&q=70&auto=format&fit=crop`
  const fotoDoTema = (label: string) => {
    const k = label.toUpperCase()
    if (k.includes('NOIVOS')) return unsplash('1562249004-1f7289c19c49')        // alianças
    if (k.includes('REGISTAR')) return unsplash('1556742031-c6961e8560b0')      // terminal de pagamento
    if (k.includes('RL PROD')) return unsplash('1612548403247-aa2873e9422d')    // câmara de vídeo no tripé
    if (k.includes('DESLOCA')) return unsplash('1603638725730-233a04d9dca4')    // estrada à noite
    if (k.includes('SERVI')) return unsplash('1580707221190-bd94d9087b7f')      // câmara de fotógrafo
    if (k.includes('FINAN')) return unsplash('1642043175009-5997b3a078d8')      // calculadora e papéis
    return unsplash('1791288382317-235ad88a81f9')                               // cartões
  }
  const fotosPaineis = id === '657aa823-19f0-4bc8-a1a1-a0a712f6d6e0'
    ? itensMenu.map(i => fotoDoTema(i.label))
    : undefined

  if (fotosPaineis) return (
    <FinancasVidro itens={itensMenu} fotos={fotosPaineis}>
      {images && images.length > 0 && (
        <div style={{ marginBottom: '38px' }}>
          <MagazineViewer images={images} sectionId={id} isAdmin={isAdmin} />
        </div>
      )}
    </FinancasVidro>
  )

  return (
    <main className="nlead secao-nova font-cond" style={{ minHeight: '100vh', background: '#070707', overflowX: 'clip' }}>
      <style>{CSS_BRIEFING}</style>
      <style>{CSS_SECAO_NOVA}</style>

      {/* ── CAPA (foto local da Vercel: não gasta egress do Supabase) ── */}
      <section className="relative min-h-[460px] lg:min-h-[62vh] flex flex-col overflow-hidden">
        <div className="absolute inset-y-0 right-0 w-full lg:w-[62%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/eventos-hero-2027.webp" alt="" className="absolute inset-0 w-full h-full object-cover object-center grayscale opacity-35 lg:opacity-50" />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, #070707 0%, rgba(7,7,7,0.75) 30%, rgba(7,7,7,0.15) 70%, rgba(7,7,7,0.5) 100%)' }} />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(0deg, #070707 0%, transparent 35%, transparent 75%, rgba(7,7,7,0.6) 100%)' }} />
        </div>
        <div className="absolute top-0 bottom-0 left-6 sm:left-10 lg:left-14 w-px bg-[#C9A84C]/45" />
        <p className="hidden md:block absolute right-6 top-1/2 -translate-y-1/2 text-[11px] tracking-[0.4em] uppercase text-white/30 [writing-mode:vertical-rl]">
          Back-office · {new Date().getFullYear()}
        </p>
        <span className="hidden lg:block absolute left-[36%] top-[28%] w-2.5 h-2.5 rounded-full bg-[#C9A84C]" />
        <span className="hidden lg:block absolute left-[35.2%] top-[33%] w-11 h-11 rounded-full border border-[#C9A84C]/45" />

        <div className="relative flex-1 flex flex-col pl-11 sm:pl-16 lg:pl-24 pr-5 sm:pr-16 pt-8 pb-12 lg:pb-14 min-w-0">
          <Link href="/photo" className="self-start text-[14px] text-white/45 hover:text-[#C9A84C] transition-colors">‹ Menu principal</Link>
          <div className="mt-auto pt-16">
            <p className="text-[13px] sm:text-[17px] font-bold tracking-[0.5em] uppercase text-[#C9A84C]">RL Photo.Video</p>
            <h1 className="font-bold uppercase text-white leading-[0.88] text-[54px] sm:text-[110px] lg:text-[140px] mt-2 break-words">{titulo}</h1>
            <div className="flex items-center gap-4 mt-5">
              <span className="hidden sm:block w-12 h-px bg-[#C9A84C]" />
              <p className="text-[13px] sm:text-[17px] tracking-[0.22em] uppercase text-white/70">
                {itensMenu.length} {itensMenu.length === 1 ? 'secção' : 'secções'} · <span className="text-[#C9A84C]">{grupos.size} {grupos.size === 1 ? 'área' : 'áreas'}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '8px clamp(16px,4vw,48px) 80px' }}>

        {/* ── Interruptor do envio automático (só na secção Cliente, admin) ── */}
        {isAdmin && section.name?.toUpperCase().includes('CLIENTE') && (
          <div style={{ display: 'flex', justifyContent: 'center', margin: '0 0 30px' }}>
            <EnvioAutoToggle />
          </div>
        )}

        {/* Revista de fotos (só quando há fotos) */}
        {(images && images.length > 0) && (
          <div style={{ marginBottom: '38px' }}>
            <MagazineViewer images={images ?? []} sectionId={id} isAdmin={isAdmin} />
          </div>
        )}

        {/* ── Secções: procura, filtros e cartões ─────────── */}
        {itensMenu.length > 0
          ? <MenuGrid items={itensMenu} />
          : <p className="lead" style={{ padding: '54px 0', textAlign: 'center' }}>Sem conteúdo ainda</p>}
      </div>
    </main>
  )
}
