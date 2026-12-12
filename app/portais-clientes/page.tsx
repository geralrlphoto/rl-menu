import Link from 'next/link'
import { createClient } from '@supabase/supabase-js'
import NovoPortalButton from './NovoPortalButton'
import CopiarLinkButton from './CopiarLinkButton'
import Lista, { type Portal } from './Lista'
import AdminPortalLink from './AdminPortalLink'
import EditorialAdminButton from './EditorialAdminButton'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import '../crm/crm-vidro.css'
import '../secao/[id]/menu-vidro.css'
import './portais.css'

export const revalidate = 0

const EVENTOS_DB = '1ad220116d8a804b839ddc36f1e7ecf1'

// Portais de editoriais (páginas em /editorial/…), mostrados à parte dos casamentos
const EDITORIAIS = [
  { slug: 'zankyou-quinta-da-ria', nome: 'Zankyou × Quinta da Ria', sub: 'Editorial · Plano de vídeo', href: '/editorial/zankyou-quinta-da-ria' },
  { slug: 'zankyou-sud-lisboa', nome: 'Zankyou Wedding Club × SUD Lisboa', sub: 'Evento · 16 nov 2026 · Vídeo oficial', href: '/editorial/zankyou-sud-lisboa' },
  // Portal de parceria do Sirius Park (portal e apresentação com a password de app/parceria/sirius-park/apresentacao/acesso.ts): sem o botão Senha e entregas
  { slug: 'sirius-park', nome: 'Sirius Park · Portal de parceria', sub: 'Parceria · Números, biblioteca e mood board', href: '/parceria/sirius-park', semAdmin: true },
]

const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/casamentos', 'Casamentos', 'M9 20a6 6 0 100-12 6 6 0 000 12zM15 20a6 6 0 100-12 6 6 0 000 12zM10 4h4'],
  ['/calendario', 'Calendário', 'M4 6h16v14H4zM8 3v4M16 3v4M4 11h16'],
  ['/crm', 'CRM', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/portais-clientes', 'Portais', 'M4 5a1 1 0 011-1h5v7H4V5zM14 4h5a1 1 0 011 1v4h-6V4zM14 13h6v6a1 1 0 01-1 1h-5v-7zM4 15h6v5H5a1 1 0 01-1-1v-4z'],
  ['/edicao-fotografia', 'Dep. de Fotografia', 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  ['/edicao-video', 'Dep. de Vídeo', 'M3 7h12v10H3zM15 11l6-3v8l-6-3z'],
]

// Nomes gravados em maiúsculas ou minúsculas aparecem todos com a mesma escrita
const PARTICULAS = new Set(['de', 'da', 'do', 'dos', 'das', 'e'])
const escrita = (s: string | null) => (s ?? '').trim().toLocaleLowerCase('pt-PT').split(/\s+/)
  .map((p, i) => i > 0 && PARTICULAS.has(p) ? p : p.replace(/(^|[-('])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('pt-PT'))).join(' ')

function quando(data: string, hoje: string) {
  const n = Math.round((Date.parse(data) - Date.parse(hoje)) / 86400000)
  return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `daqui a ${n} dias`
}

function getText(props: any, key: string) {
  return props[key]?.rich_text?.map((t: any) => t.plain_text).join('') || null
}
function getTitle(props: any, key: string) {
  return props[key]?.title?.map((t: any) => t.plain_text).join('') || null
}

type Linha = { referencia: string; noiva: string | null; noivo: string | null; data: string | null; local: string | null; tipo: string | null }

export default async function PortaisClientesPage() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  // Só os campos que a página mostra: os settings inteiros de todos os portais pesam muito na quota do Supabase
  const { data, error } = await supabase.from('portais')
    .select('referencia,noiva,noivo,data,noivaS:settings->>noiva,noivoS:settings->>noivo,dataS:settings->>data,local:settings->>local,tipo:settings->>tipoPortal')
    .order('data', { ascending: true, nullsFirst: false })
  const linhas: Linha[] = (data ?? [])
    .filter(p => !p.referencia.startsWith('__')) // registos internos da app, não são portais
    .map((p: any) => ({
      referencia: p.referencia, local: p.local || null, tipo: p.tipo || null,
      noiva: p.noiva || p.noivaS || null, noivo: p.noivo || p.noivoS || null, data: (p.data || p.dataS || '').slice(0, 10) || null,
    }))

  // Nomes em falta — buscar ao Notion
  const missing = linhas.filter(p => !p.noiva && !p.noivo)
  if (missing.length > 0 && process.env.NOTION_TOKEN) {
    try {
      const orFilter = missing.map(p => ({ property: 'REFERÊNCIA DO EVENTO', title: { equals: p.referencia } }))
      const res = await fetch(`https://api.notion.com/v1/databases/${EVENTOS_DB}/query`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.NOTION_TOKEN}`, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' },
        body: JSON.stringify({ filter: orFilter.length === 1 ? orFilter[0] : { or: orFilter }, page_size: 50 }),
        cache: 'no-store',
      })
      if (res.ok) {
        const nd = await res.json()
        for (const page of nd.results ?? []) {
          const ref = getTitle(page.properties, 'REFERÊNCIA DO EVENTO')
          const portal = linhas.find(p => p.referencia === ref)
          if (portal) {
            portal.noiva = getText(page.properties, 'Nome da Noiva') || portal.noiva
            portal.noivo = getText(page.properties, 'nome do noivo') || portal.noivo
          }
        }
      }
    } catch { /* silently ignore */ }
  }

  const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' })
  const portais: Portal[] = linhas
    .map(l => ({
      referencia: l.referencia, nome: [escrita(l.noiva), escrita(l.noivo)].filter(Boolean).join(' & '),
      data: l.data && /^\d{4}-\d{2}-\d{2}$/.test(l.data) ? l.data : null, local: l.local, tipo: l.tipo,
    }))
    .sort((a, b) => (a.data ?? '9999').localeCompare(b.data ?? '9999'))
  const futuros = portais.filter(p => p.data && p.data >= hoje)
  const proximo = futuros.find(p => !p.referencia.includes('TESTE'))

  return (
    <main className="crm-v ft fn pc">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: 'url(/eventos-hero-2026.webp)' }} /></div>
      <RailCrm ativo="/portais-clientes" itens={RAIL} />
      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">♡</span>
            <div><h1>Portais dos clientes</h1><p><b>{portais.length}</b> portais</p></div>
          </div>
          <div className="cv-sp" />
          <Link href="/portal-cliente" className="cv-btn">Portal principal</Link>
          <Link href="/portal-batizado" className="cv-btn">Portal batizado</Link>
          <NovoPortalButton />
        </header>

        {error && <p className="cv-panel pc-erro">Não foi possível ler os portais. Atualiza a página daqui a pouco.</p>}

        <div className="pc-topo">
          {proximo && (
            <AdminPortalLink referencia={proximo.referencia} tipoPortal={proximo.tipo ?? undefined} className="pc-prox">
              <small>Próximo evento</small>
              <b>{proximo.nome || proximo.referencia}</b>
              <span>{new Date(proximo.data + 'T12:00:00').toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })}, {quando(proximo.data!, hoje)}</span>
              <em>Abrir portal →</em>
            </AdminPortalLink>
          )}
          <section className="cv-panel pc-nums">
            {([
              ['Por acontecer', futuros.length], ['Já realizados', portais.filter(p => p.data && p.data < hoje).length],
              ['Sem data', portais.filter(p => !p.data).length], ['Editoriais e parcerias', EDITORIAIS.length],
            ] as const).map(([l, v]) => <div key={l} className="cv-tile"><p className="cv-tl">{l}</p><p className="cv-tv">{v}</p></div>)}
          </section>
        </div>

        <Lista portais={portais} hoje={hoje} />

        <section>
          <h2 className="cv-h2 pc-mes">Editoriais e parcerias <small>{EDITORIAIS.length}</small></h2>
          <div className="pc-grelha">
            {EDITORIAIS.map(ed => (
              <div key={ed.href} className="cv-panel pc-cartao pc-editorial">
                <Link href={ed.href} target="_blank" className="pc-abrir"><span><b>{ed.nome}</b><small>{ed.sub}</small></span></Link>
                <CopiarLinkButton url={ed.href} nome={ed.nome} />
                {!('semAdmin' in ed && ed.semAdmin) && <EditorialAdminButton slug={ed.slug} nome={ed.nome} />}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
