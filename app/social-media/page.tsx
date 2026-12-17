import Link from 'next/link'
import RailCrm from '../crm/RailCrm'
import { CARTOES, RAIL_COM } from './menu'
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

// Stories reutilizadas: dia novo escolhido pelo Rui (substitui a data original)
async function datas(): Promise<Record<string, string>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return {}
  const { data } = await createClient(url, key).from('social_datas').select('item_id, data')
  return Object.fromEntries((data ?? []).map((r: { item_id: string; data: string }) => [r.item_id, r.data]))
}

/* /social-media (Departamento de Comunicação) em vidro: cartões com foto como os do Menu Geral
   e, por baixo, o que há para aprovar e o calendário. */

export default async function SocialMediaPage() {
  const [ex, ap, es, vi, da] = await Promise.all([extras(), aprovacoes(), estados(), videos(), datas()])
  return (
    <main className="crm-v ft fn sm">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: 'url(/boas-vindas-camera.webp)' }} /></div>
      <RailCrm ativo="/social-media" itens={RAIL_COM} />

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

        <CalendarioComunicacao extras={ex} aprovacoes={ap} estados={es} videos={vi} datas={da} />
      </div>
    </main>
  )
}
