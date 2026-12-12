import Link from 'next/link'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import { createClient } from '@supabase/supabase-js'
import CalendarioComunicacao, { type Extra, type Aprovacao } from './_components/CalendarioComunicacao'
import '../crm/crm-vidro.css'
import '../secao/[id]/menu-vidro.css'
import './social-media.css'

// Newsletter e blog vêm do Supabase (no servidor). Leitura leve e em cache 5 min por causa do egress.
export const revalidate = 300

async function extras(): Promise<Extra[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return []
  const db = createClient(url, key)
  const [nl, bl] = await Promise.all([
    db.from('newsletters').select('id, title, intro, status, category, scheduled_for, sent_at, sent_to_count').order('scheduled_for', { ascending: true }),
    db.from('blog_articles').select('id, title, subtitle, category, status, used_at, created_at, scheduled_for, approved_at, site_url, story_img').order('created_at', { ascending: false }).limit(60),
  ])
  const out: Extra[] = []
  for (const n of nl.data ?? []) {
    if (n.status === 'skipped') continue
    const data = (n.sent_at as string | null)?.slice(0, 10) || (n.scheduled_for as string | null)?.slice(0, 10) || null
    out.push({
      id: `n-${n.id}`, tipo: 'newsletter', data, titulo: n.title || 'Newsletter sem título',
      estado: n.status === 'sent' ? 'publicado' : n.status === 'approved' ? 'pronto' : 'por fazer',
      texto: [n.intro, n.status === 'sent' && n.sent_to_count ? `Enviada a ${n.sent_to_count} pessoas.` : ''].filter(Boolean).join('\n\n'),
      href: `/newsletter-admin/${n.id}`, categoria: n.category ?? undefined,
    })
  }
  // Rascunhos com data prevista: o corpo vem à parte (só estes, poucos) para o Rui ler e aprovar no calendário.
  const porAprovar = (bl.data ?? []).filter(a => a.status !== 'used' && a.scheduled_for).map(a => a.id)
  const corpos = new Map<string, string>()
  if (porAprovar.length) {
    const { data } = await db.from('blog_articles').select('id, body').in('id', porAprovar)
    for (const c of data ?? []) corpos.set(c.id, c.body ?? '')
  }
  for (const a of bl.data ?? []) {
    const usado = a.status === 'used'
    out.push({
      id: `b-${a.id}`, tipo: 'blog',
      data: usado ? ((a.used_at as string | null)?.slice(0, 10) ?? null) : ((a.scheduled_for as string | null) ?? null),
      titulo: a.title, estado: usado ? 'publicado' : a.approved_at ? 'pronto' : 'por fazer', texto: a.subtitle ?? '', href: a.site_url || '/social-media/blog',
      categoria: a.category ?? undefined, artigoId: a.id, aprovado: !!a.approved_at, corpo: corpos.get(a.id), storyImg: a.story_img ?? undefined,
    })
  }
  return out
}

async function aprovacoes(): Promise<Aprovacao[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return []
  const { data } = await createClient(url, key).from('social_aprovacoes').select('item_id, approved_at, agendado_para, musica, decisao, alteracoes, alteracoes_feitas_em, notas')
  return (data ?? []) as Aprovacao[]
}

async function videos(): Promise<Record<string, string>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return {}
  const { data } = await createClient(url, key).from('social_videos_pedidos').select('item_id, video_url').eq('estado', 'feito')
  return Object.fromEntries((data ?? []).filter((r: { video_url: string | null }) => r.video_url).map((r: { item_id: string; video_url: string }) => [r.item_id, r.video_url]))
}

async function estados(): Promise<Record<string, 'agendado' | 'publicado'>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return {}
  const { data } = await createClient(url, key).from('social_estado').select('item_id, estado')
  return Object.fromEntries((data ?? []).map((r: { item_id: string; estado: 'agendado' | 'publicado' }) => [r.item_id, r.estado]))
}

/* /social-media (Departamento de Comunicação) em vidro: cartões com foto como os do Menu Geral
   e, por baixo, o que há para aprovar e o calendário. */

type Cartao = { href: string; titulo: string; desc: string; img: string; icone: string }

const CARTOES: Cartao[] = [
  { href: '/social-media/instagram', titulo: 'Instagram', desc: 'Publicações, guiões, teleponto e stories', img: '/casamentos-2028.webp', icone: 'M4 4h16v16H4zM12 16a4 4 0 100-8 4 4 0 000 8zM16.5 7.5h.01' },
  { href: '/social-media/anuncios', titulo: 'Anúncios', desc: 'Investimento, resultados e custo por lead', img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=900&q=70&auto=format&fit=crop', icone: 'M4 20h16M7 16V10M12 16V5M17 16v-4' },
  { href: '/social-media/blog', titulo: 'Blog', desc: 'Artigos prontos a copiar para o blog', img: '/eventos-hero-2026.webp', icone: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3' },
  { href: '/newsletter-admin', titulo: 'Newsletter', desc: 'Calendário editorial, envios e subscritores', img: '/testemunho-catarina-ruben-1200.webp', icone: 'M3 6h18v12H3zM3 7l9 7 9-7' },
  { href: '/social-media/12-meses-12-videos', titulo: '12 Meses 12 Vídeos', desc: 'Guiões prontos, de setembro 2026 a agosto 2027', img: '/eventos-hero-2027.webp', icone: 'M3 7h12v10H3zM15 11l6-3v8l-6-3' },
  { href: '/social-media/podcast', titulo: 'Antes do Sim', desc: 'Episódios, candidaturas e leads do podcast', img: '/prewedding-hero.webp', icone: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6' },
  { href: '/social-media/whatsapp', titulo: 'WhatsApp', desc: 'Respostas sugeridas, prontas a enviar', img: '/whatsapp-hero.webp', icone: 'M4 20l1.3-4A8 8 0 118.500 18.800z' },
  { href: '/comunicacao', titulo: 'Landing pages', desc: 'Páginas para entregar aos clientes', img: '/boas-vindas-camera.webp', icone: 'M3 5h18v14H3zM3 9h18' },
]

const MENU_GERAL = '/secao/490653af-115b-4a9b-9d88-902c1a60f9c1'
const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  [MENU_GERAL, 'Menu geral', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/social-media', 'Comunicação', 'M4 10v4h4l7 5V5l-7 5zM18 9a4 4 0 010 6'],
  ...CARTOES.map((c): ItemRail => [c.href, c.titulo, c.icone]),
]

export default async function SocialMediaPage() {
  const [ex, ap, es, vi] = await Promise.all([extras(), aprovacoes(), estados(), videos()])
  return (
    <main className="crm-v ft fn sm">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: 'url(/boas-vindas-camera.webp)' }} /></div>
      <RailCrm ativo="/social-media" itens={RAIL} />

      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>Comunicação</h1>
              <p>Anúncios · <b>Conteúdo</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <a href="#calendario" className="cv-btn ouro">Ver o calendário</a>
        </header>

        <section className="ft-hero">
          <h2>Tudo o que há para publicar, num só sítio</h2>
          <p>Escolhe uma área ou desce até ao calendário para aprovar e agendar.</p>
        </section>

        <nav className="fn-grelha varias" aria-label="Áreas">
          {CARTOES.map(c => (
            <Link key={c.href} href={c.href} className="fn-cartao">
              <span className="fn-foto" style={{ backgroundImage: `url(${c.img})` }} aria-hidden />
              <span className="fn-texto"><b>{c.titulo}</b><small>{c.desc}</small></span>
              <i aria-hidden>→</i>
            </Link>
          ))}
        </nav>

        <CalendarioComunicacao extras={ex} aprovacoes={ap} estados={es} videos={vi} />
      </div>
    </main>
  )
}
