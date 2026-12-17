'use client'

/* ============================================================
   AtmospherePortal — view home do portal de noivos no estilo
   "Atmosphère + Atelier". Toma os mesmos dados que a página
   actual já tem (settings, blocks, etc.) e renderiza no novo
   layout. Não muda lógica de negócio.
   ============================================================ */

import { type ReactNode, useState, useEffect } from 'react'
import {
  PortalShell, SidebarCouple, SidebarNav, SidebarMiniCountdown, useTemaRL,
  Countdown, Welcome, Gallery, DeliveriesGrid, DeliveryCard,
  TasksEmpty, FeatureGrid, ExploreCards, Footer, AtmButton,
  DEFAULT_FEATURES,
  type SidebarNavItem, type ExploreItem, type DeliveryState,
} from './PortalShell'
import { ArrowUpRightIcon, MailIcon } from './icons'
import { NoivosNotificationsBell } from './NoivosNotificationsBell'
import { paginaSempreAberta, type FaltaBloqueio } from '@/lib/portalBloqueio'
import InicioRelogio from './InicioRelogio'

export type PortalTipo = 'casamento' | 'batizado'

export type AtmosphereData = {
  /** Tipo de portal — controla labels (Os Noivos vs Os Pais), filtros de
   *  sub-páginas e defaults. Default 'casamento' para compatibilidade. */
  tipo?: PortalTipo
  /** Label do casal/pais (default conforme tipo). Override raro. */
  coupleLabel?: string

  // identidade do casal/pais
  noiva?: string | null            // batizado: mãe
  noivo?: string | null            // batizado: pai
  dataIso?: string | null         // ex: '2026-09-12' (YYYY-MM-DD)
  dataLabel?: string | null       // ex: '12 · Setembro · 2026'
  referencia?: string | null      // ex: 'CAS_150_26_RL' / 'BAT_001_26_RL'
  casalFotoUrl?: string | null    // foto redonda do casal na barra lateral

  // hero / welcome
  heroImageUrl?: string | null
  welcomeHeading?: string | null     // pode conter <em>
  welcomeParagraphs?: string[]
  welcomePull?: string | null

  // galeria
  galleryUrls?: Array<string | null | undefined>

  // sub-páginas (do Notion ou hard-coded)
  subPages: Array<{ id: string; title: string }>
  hiddenNav?: string[]
  activeNavId?: string | null
  /** Portal à espera da adjudicação e do contrato assinado: só Contrato e Pagamentos abrem */
  bloqueado?: boolean
  /** O que falta para desbloquear (caixa ao tocar numa página bloqueada) */
  falta?: FaltaBloqueio
  /** Contrato pronto mas ainda não enviado assinado: aviso central ao entrar */
  contratoPorAssinar?: boolean
  /**
   * Overrides de título por página (admin renomeou): `pageTitles[id] = 'novo'`.
   * Se ausente usa o título original.
   */
  pageTitles?: Record<string, string>
  /**
   * Builder do URL para uma sub-página. Recebe (pageId, displayTitle) e
   * devolve o href absoluto. Default: '/portal-cliente/<id>?title=<t>&portalRef=<ref>'.
   * Quando há `portalRefForLinks`, esse é o `<ref>` no fallback.
   */
  buildSubpageHref?: (pageId: string, displayTitle: string) => string
  /** Referência para o ?portalRef= no link default (necessário em /ref/<REF>) */
  portalRefForLinks?: string | null

  // entregas — se não passar usa default ilustrativo
  deliveries?: Array<{
    roman: string
    title: string
    meta?: string
    state: DeliveryState
    when?: string
  }>

  // notificações enviadas pelo admin para os noivos/pais
  noivosNotifications?: Array<{ id: string; titulo: string; texto: string; ts: string }>

  // tarefas (apenas para detectar empty state)
  hasTasks?: boolean
  tasksMessage?: string

  // botões do hero do Welcome
  primaryAction?: { label: string; onClick?: () => void; href?: string }
  secondaryAction?: { label: string; onClick?: () => void; href?: string }
}

export type AtmosphereCallbacks = {
  /** Chamado quando se clica numa nav item sem href (fallback). */
  onSelectSubpage?: (id: string) => void
}

const ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

/** Default real: tudo em "Aguarda" — usado quando settings não tem
 *  estado nenhum gravado. Não mostra mocks fakes. */
const DEFAULT_DELIVERIES: NonNullable<AtmosphereData['deliveries']> = [
  { roman: 'I',   title: 'Seleção de Fotos', meta: 'Prazo · 60 dias úteis',    state: 'wait' },
  { roman: 'II',  title: 'Entrega do Vídeo', meta: 'Prazo · 180 dias úteis',    state: 'wait' },
  { roman: 'III', title: 'Fotos para Edição', meta: 'Em curso no atelier',       state: 'wait' },
  { roman: 'IV',  title: 'Álbum',            meta: 'Em aprovação',               state: 'wait' },
  { roman: 'V',   title: 'Seleção · Acordos', meta: 'Galeria privada partilhada', state: 'wait' },
]

/** Mapeia um estado humano gravado em settings (vindo do Notion/admin)
 *  para o DeliveryState do design Atmosphère. */
function mapEstadoToDeliveryState(s: string | null | undefined): import('./PortalShell').DeliveryState {
  const v = String(s ?? '').trim().toLowerCase()
  if (v.startsWith('em sele')) return 'select'
  if (v.startsWith('em revis')) return 'review'
  if (v.startsWith('em edi')) return 'edit'
  if (v.startsWith('finaliz')) return 'final'
  if (!v || v === 'aguardar' || v === 'aguarda') return 'wait'
  if (v === 'entregue') return 'ok'
  if (v.startsWith('aprov') || v.startsWith('em aprov')) return 'info'
  if (v.startsWith('conclu') || v === 'selecionadas' || v === 'editadas') return 'done'
  return 'wait'
}

/** Constrói o array de deliveries a partir do settings do portal.
 *  Lê: sel_fotos_estado, video_estado, fotos_edicao_estado,
 *  album_estado, selecao_noivos_estado. Em falta → "wait". */
export function buildDeliveriesFromSettings(settings: Record<string, any> | null | undefined): NonNullable<AtmosphereData['deliveries']> {
  const s = settings ?? {}
  return [
    { roman: 'I',   title: 'Seleção de Fotos',  meta: 'Prazo · 60 dias úteis',    state: mapEstadoToDeliveryState(s.sel_fotos_estado) },
    // Prazo do vídeo segue o pacote do contrato (cláusula 7.1); os portais /ref/ preenchem prazo_video_dias
    { roman: 'II',  title: 'Entrega do Vídeo',  meta: `Prazo · ${s.prazo_video_dias ?? 180} dias úteis`, state: mapEstadoToDeliveryState(s.video_estado) },
    { roman: 'III', title: 'Fotos para Edição', meta: 'Em curso no atelier',       state: mapEstadoToDeliveryState(s.fotos_edicao_estado) },
    { roman: 'IV',  title: 'Álbum',             meta: 'Em aprovação',              state: mapEstadoToDeliveryState(s.album_estado) },
    { roman: 'V',   title: 'Seleção · Acordos', meta: 'Galeria privada partilhada', state: mapEstadoToDeliveryState(s.selecao_noivos_estado) },
  ]
}

export function AtmospherePortal({
  data,
  callbacks,
  adminBar,
  children, // conteúdo extra (ex: sub-página activa) renderizado entre Welcome e Gallery
}: {
  data: AtmosphereData
  callbacks: AtmosphereCallbacks
  adminBar?: ReactNode
  children?: ReactNode
}) {
  const temaRL = useTemaRL()
  // Tema RL: a mensagem de boas-vindas fica fechada atrás do botão Boas-vindas
  const [boasVindas, setBoasVindas] = useState(false)
  // Aviso central do contrato por assinar: aparece ao entrar (uma vez por sessão)
  const [avisoContrato, setAvisoContrato] = useState(false)
  useEffect(() => {
    if (!data.contratoPorAssinar) return
    const chave = `rl-aviso-contrato:${data.referencia ?? data.portalRefForLinks ?? ''}`
    try { if (sessionStorage.getItem(chave)) return; sessionStorage.setItem(chave, '1') } catch { /* sem storage: mostra */ }
    setAvisoContrato(true)
  }, [data.contratoPorAssinar, data.referencia, data.portalRefForLinks])
  const tipo: PortalTipo = data.tipo ?? 'casamento'
  const isBatizado = tipo === 'batizado'
  const portalBase = isBatizado ? '/portal-batizado' : '/portal-cliente'
  const coupleLabel = data.coupleLabel ?? (isBatizado ? 'Os Pais' : 'Os Noivos')
  const weddingDate = data.dataIso ? parseIsoDate(data.dataIso) : null

  // Builder de href para sub-página: usa custom, ou builder default
  const defaultHrefBuilder = (id: string, title: string) => {
    const ref = data.portalRefForLinks
    const qs = new URLSearchParams()
    qs.set('title', title)
    if (ref) qs.set('portalRef', ref)
    return `${portalBase}/${id}?${qs.toString()}`
  }
  const hrefFor = (id: string, title: string) =>
    data.buildSubpageHref ? data.buildSubpageHref(id, title) : defaultHrefBuilder(id, title)

  const titleFor = (p: { id: string; title: string }) =>
    (data.pageTitles?.[p.id] ?? p.title).replace(/\s*\(\d+\)\s*$/, '')

  // Ocultar "Guia dos Noivos/Pais" da nav (mantém só Guia Pré-Wedding)
  const isHiddenByTitle = (p: { id: string; title: string }) => {
    const t = (titleFor(p) || '').toUpperCase()
    if (isBatizado) {
      // Em batizado, esconde Pré-Wedding (não existe) e Guia Pré-Wedding
      return t.includes('GUIA DOS NOIVOS') || t.includes('PRÉ-WEDDING') || t.includes('PRE-WEDDING') || t.includes('GUIA DOS PAIS')
    }
    return t.includes('GUIA DOS NOIVOS')
  }

  // Item "Início" no topo da nav — leva à home do portal
  const homeHref = data.portalRefForLinks
    ? `${portalBase}/ref/${encodeURIComponent(data.portalRefForLinks)}`
    : portalBase
  const inicioItem: SidebarNavItem = {
    id: '__inicio__',
    label: 'Início',
    href: homeHref,
    // Activo quando não há activeNavId (estamos na home)
    active: !data.activeNavId,
  }

  // Sidebar nav — sub-páginas filtradas por hiddenNav, com href real
  const navItems: SidebarNavItem[] = [inicioItem, ...data.subPages
    .filter(p => !(data.hiddenNav ?? []).includes(p.id))
    .filter(p => !isHiddenByTitle(p))
    .map(p => {
      const t = titleFor(p)
      return {
        id: p.id,
        label: t,
        active: data.activeNavId === p.id,
        href: hrefFor(p.id, t),
        onClick: callbacks.onSelectSubpage ? () => callbacks.onSelectSubpage?.(p.id) : undefined,
        locked: !!data.bloqueado && !paginaSempreAberta(t),
      }
    })]

  const exploreItems: ExploreItem[] = data.subPages
    .filter(p => !(data.hiddenNav ?? []).includes(p.id))
    .filter(p => !isHiddenByTitle(p))
    .filter(p => !data.bloqueado || paginaSempreAberta(titleFor(p)))
    .slice(0, 6)
    .map(p => {
      const t = titleFor(p)
      return {
        id: p.id,
        title: t,
        href: hrefFor(p.id, t),
        onClick: callbacks.onSelectSubpage ? () => callbacks.onSelectSubpage?.(p.id) : undefined,
      }
    })

  const deliveries = data.deliveries ?? DEFAULT_DELIVERIES

  const defaultParagraphs = isBatizado
    ? [
        'Este é o vosso espaço dedicado. Aqui podem acompanhar todas as etapas do batizado, desde a sessão fotográfica até à entrega final das memórias.',
        'Cada secção foi pensada para vos manter informados e tornar o processo claro e tranquilo.',
      ]
    : [
        'Este é o vosso espaço dedicado. Aqui podem acompanhar todas as etapas do vosso casamento, desde a sessão pré-wedding até à entrega final das memórias.',
        'Cada secção foi pensada para vos manter informados e tornar o processo claro e tranquilo.',
      ]
  const defaultPull = isBatizado
    ? 'O dia do batizado, contado com tempo e detalhe.'
    : 'A vossa história, contada com tempo e detalhe.'

  const sidebar = (
    <>
      <SidebarCouple noiva={data.noiva} noivo={data.noivo} data={data.dataLabel} coupleLabel={coupleLabel} fotoUrl={data.casalFotoUrl} />
      <SidebarNav items={navItems} falta={data.bloqueado ? data.falta : undefined} />
      <SidebarMiniCountdown weddingDate={weddingDate} coupleCode={data.referencia} coupleLabel={coupleLabel} />
    </>
  )

  return (
    <PortalShell
      sidebar={sidebar}
      headerRight={
        <NoivosNotificationsBell
          notifs={data.noivosNotifications ?? []}
          refKey={data.referencia ?? data.portalRefForLinks ?? 'portal'}
        />
      }
    >
      {adminBar}

      {avisoContrato && (
        <AvisoContrato
          href={navItems.find(i => /CONTRATO/i.test(i.label))?.href}
          onClose={() => setAvisoContrato(false)}
        />
      )}

      {/* Novo design (tema RL): relógio, dia e frase do dia no topo */}
      {temaRL && <InicioRelogio fotoUrl={data.heroImageUrl} noiva={data.noiva} noivo={data.noivo} dataCasamento={weddingDate} />}

      {/* No tema RL a contagem vai para o topo, por baixo da frase */}
      {!temaRL && <Countdown
        weddingDate={weddingDate}
        noiva={data.noiva}
        noivo={data.noivo}
        dateLabel={data.dataLabel}
        coupleLabel={coupleLabel}
      />}

      {temaRL && (
        <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0 4px' }}>
          <button type="button" className={`atm-btn${boasVindas ? '' : ' solid'}`} onClick={() => setBoasVindas(v => !v)} aria-expanded={boasVindas}>
            {boasVindas ? 'Fechar boas-vindas' : 'Boas-vindas'}
            <span aria-hidden style={{ display: 'inline-block', transition: 'transform .4s', transform: boasVindas ? 'rotate(180deg)' : 'none' }}>⌄</span>
          </button>
        </div>
      )}

      {(!temaRL || boasVindas) && <Welcome
        photoUrl={data.heroImageUrl}
        heading={data.welcomeHeading ?? 'Bem-vindos ao <em>vosso</em> portal'}
        paragraphs={data.welcomeParagraphs ?? defaultParagraphs}
        pull={data.welcomePull ?? defaultPull}
        actions={
          <>
            {data.primaryAction && (
              <AtmButton solid {...actionProps(data.primaryAction)}>
                {data.primaryAction.label}
              </AtmButton>
            )}
            {data.secondaryAction && (
              <AtmButton {...actionProps(data.secondaryAction)}>
                {data.secondaryAction.label}
              </AtmButton>
            )}
          </>
        }
      />}

      {children /* sub-página activa renderiza-se aqui */}

      <Gallery
        title="Momentos selecionados"
        subtitle="Pequena selecção do trabalho recente do estúdio — para vos inspirar."
        images={(data.galleryUrls ?? []).slice(0, 3)}
      />

      <DeliveriesGrid>
        {deliveries.map((d, i) => (
          <DeliveryCard
            key={i}
            roman={d.roman || ROMANS[i] || '—'}
            title={d.title}
            meta={d.meta}
            state={d.state}
            when={d.when}
          />
        ))}
        <TasksEmpty
          message={
            data.hasTasks
              ? (data.tasksMessage ?? 'Tarefas em curso — verifiquem a área de tarefas.')
              : 'Sem tarefas pendentes — tudo em dia.'
          }
        />
      </DeliveriesGrid>

      <FeatureGrid items={DEFAULT_FEATURES} />

      <ExploreCards items={exploreItems} />

      <Footer />
    </PortalShell>
  )
}

/* ── aviso central: contrato por assinar ─────────────────────── */
function AvisoContrato({ href, onClose }: { href?: string; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  // Novo design (vidro): Montserrat, cartão de vidro escuro, botão dourado
  const f = "'RL Montserrat', Montserrat, system-ui, sans-serif"
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(8,6,4,.62)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, fontFamily: f }}>
      <div role="dialog" aria-modal="true" aria-labelledby="aviso-contrato-t" onClick={e => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 420, padding: '30px 26px 22px', borderRadius: 24, background: 'rgba(15,12,9,.84)', color: '#f3ede2', border: '1px solid rgba(255,255,255,.08)', backdropFilter: 'blur(22px) saturate(1.1)', WebkitBackdropFilter: 'blur(22px) saturate(1.1)', boxShadow: '0 20px 50px -24px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.04)', textAlign: 'center', position: 'relative', fontFamily: f }}>
        <button type="button" onClick={onClose} aria-label="Fechar" style={{ position: 'absolute', top: 14, right: 14, width: 32, height: 32, borderRadius: 10, border: '1px solid rgba(255,255,255,.08)', background: 'rgba(255,255,255,.05)', color: 'rgba(243,237,226,.7)', fontSize: 18, lineHeight: 1, cursor: 'pointer' }}>×</button>
        <span style={{ display: 'inline-flex', width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(216,190,147,.35)', background: 'rgba(216,190,147,.1)' }}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#d8be93" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M8.5 16.5c1.2-1.6 2-1.6 2.6 0 .5 1.3 1.3 1.3 2.4 0" />
          </svg>
        </span>
        <div style={{ marginTop: 16, fontSize: 12.5, fontWeight: 500, color: '#d8be93' }}>Contrato por assinar</div>
        <h2 id="aviso-contrato-t" style={{ fontFamily: f, fontWeight: 600, fontSize: 24, letterSpacing: '-.015em', lineHeight: 1.2, margin: '6px 0 10px', color: '#f3ede2' }}>Falta o vosso contrato assinado</h2>
        <p style={{ margin: '0 0 22px', fontSize: 14, lineHeight: 1.6, color: 'rgba(243,237,226,.72)' }}>
          O vosso contrato já está pronto. Para deixarmos tudo garantido, só falta assiná-lo e enviá-lo por aqui, na página Contrato. Demora poucos minutos.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {href && <a href={href} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 46, borderRadius: 14, fontSize: 14, fontWeight: 600, color: '#1a140c', background: 'linear-gradient(160deg,#ecdcbc,#d8be93)', textDecoration: 'none' }}>Assinar o contrato →</a>}
          <button type="button" onClick={onClose} style={{ minHeight: 42, borderRadius: 14, fontSize: 13.5, fontWeight: 500, color: 'rgba(243,237,226,.82)', border: '1px solid rgba(255,255,255,.08)', background: 'rgba(255,255,255,.035)', cursor: 'pointer', fontFamily: f }}>Mais tarde</button>
        </div>
      </div>
    </div>
  )
}

/* ── helpers ─────────────────────────────────────────────────── */
function parseIsoDate(iso: string): Date | null {
  // aceita YYYY-MM-DD ou YYYY-MM-DDTHH:mm:ss
  try {
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (!m) return null
    const y = Number(m[1]), mo = Number(m[2]) - 1, d = Number(m[3])
    return new Date(y, mo, d, 12, 0, 0)
  } catch { return null }
}

function actionProps(a: { onClick?: () => void; href?: string }) {
  return {
    onClick: a.onClick,
    href: a.href,
    target: a.href?.startsWith('http') ? '_blank' : undefined,
  }
}
