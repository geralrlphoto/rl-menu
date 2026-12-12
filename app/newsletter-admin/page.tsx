import Link from 'next/link'
import { createClient } from '@supabase/supabase-js'
import Moldura, { CATEGORIAS } from './Moldura'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export const dynamic = 'force-dynamic'

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
function data(d: string | null) {
  if (!d) return 'Sem data'
  const [a, m, dia] = d.split('T')[0].split('-').map(Number)
  return `${dia} ${MESES[m - 1]} ${a}`
}
const dias = (d: string, hoje: string) => Math.round((Date.parse(d) - Date.parse(hoje)) / 86400000)
const quando = (n: number) =>
  n < -1 ? `há ${-n} dias` : n === -1 ? 'ontem' : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `daqui a ${n} dias`

export default async function NewsletterAdmin() {
  const [{ data: newsletters }, { count: ativos }] = await Promise.all([
    supabase.from('newsletters').select('*').order('scheduled_for', { ascending: true }),
    supabase.from('newsletter_subscribers').select('*', { count: 'exact', head: true }).eq('status', 'active'),
  ])

  const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' })
  const todas = newsletters ?? []
  const agendadas = todas.filter(n => n.status === 'approved' || n.status === 'sending')
  const enviadas = todas.filter(n => n.status === 'sent').sort((a, b) => String(b.sent_at ?? b.scheduled_for ?? '').localeCompare(String(a.sent_at ?? a.scheduled_for ?? '')))
  const esquecidas = todas.filter(n => n.status === 'skipped')
  const rascunhos = todas.filter(n => n.status === 'draft')
  // As que ficaram por enviar com a data já passada: as mais recentes primeiro
  const passadas = rascunhos.filter(n => n.scheduled_for && n.scheduled_for < hoje).reverse()
  const futuras = rascunhos.filter(n => !n.scheduled_for || n.scheduled_for >= hoje)
  const proxima = futuras[0] ?? passadas[0]

  return (
    <Moldura titulo="Newsletter" sub={<>Envio <b>quinzenal</b></>} acoes={<Link href="/newsletter-admin/subscritores" className="cv-btn">Subscritores</Link>}>
      <div className="nl-topo">
        {proxima && (
          <Link href={`/newsletter-admin/${proxima.id}`} className="nl-prox">
            <small>A seguir</small>
            <b>{proxima.title}</b>
            <span>{data(proxima.scheduled_for)}{proxima.scheduled_for && `, ${quando(dias(proxima.scheduled_for, hoje))}`}</span>
            <em>Rever e aprovar →</em>
          </Link>
        )}
        <section className="cv-panel nl-nums">
          {([['Subscritores ativos', ativos || 0], ['Por enviar', futuras.length], ['Com a data passada', passadas.length], ['Enviadas', enviadas.length]] as const).map(([l, v]) =>
            <div key={l} className="cv-tile"><p className="cv-tl">{l}</p><p className="cv-tv">{v}</p></div>)}
        </section>
      </div>

      <Seccao titulo="Aprovadas" itens={agendadas} />
      <Seccao titulo="Por enviar" itens={futuras} />
      <Seccao titulo="Enviadas" itens={enviadas} />
      <Seccao titulo="Com a data passada" nota="Ficaram em rascunho e nunca saíram. Podes abri-las e enviar na mesma." itens={passadas} />
      <Seccao titulo="Esquecidas" itens={esquecidas} />
      {todas.length === 0 && <p className="cv-panel cv-vazio">Ainda não há newsletters.</p>}
    </Moldura>
  )
}

function Seccao({ titulo, nota, itens }: { titulo: string; nota?: string; itens: any[] }) {
  if (itens.length === 0) return null
  return (
    <section>
      <div className="nl-cab"><h2 className="cv-h2">{titulo} <small>{itens.length}</small></h2>{nota && <p>{nota}</p>}</div>
      <div className="nl-grelha">{itens.map(n => <Cartao key={n.id} n={n} />)}</div>
    </section>
  )
}

function Cartao({ n }: { n: any }) {
  const enviada = n.status === 'sent'
  const incompleta = n.status === 'draft' && (!n.intro || !n.sections?.length)
  return (
    <Link href={`/newsletter-admin/${n.id}`} className="cv-panel nl-cartao">
      <small>{data(enviada ? n.sent_at || n.scheduled_for : n.scheduled_for)}{n.category && ` · ${CATEGORIAS[n.category] ?? n.category}`}</small>
      <b>{n.title}</b>
      {enviada && (
        <span>
          {n.sent_to_count || 0} destinatários · {n.unique_opens || 0} aberturas · {n.total_clicks || 0} cliques
          {(n.ig_clicks || n.share_clicks) ? ` (Instagram ${n.ig_clicks || 0}, site ${n.share_clicks || 0})` : ''}
        </span>
      )}
      {n.status === 'sending' && <span>Metade enviada, o resto sai amanhã às 8h</span>}
      {incompleta && <span className="falta">Conteúdo por completar</span>}
    </Link>
  )
}
