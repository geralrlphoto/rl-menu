import Link from 'next/link'
import { chaveDia, lerData, TIPOS, type EventoMedia } from '@/app/media/_lib/eventos'
import AcoesRapidas, { BotaoMovimento } from './AcoesRapidas'
import FunilLeads from './FunilLeads'
import { Icone, SETA } from './Icone'
import '@/app/media/media-vidro.css'

// Desenho da página inicial da RL PROD. Os dados chegam prontos de app/media/page.tsx.

export type LeadPainel = {
  id: string; nome: string | null; empresa: string | null; estado: string; email: string | null; telefone: string | null
  website: string | null; instagram: string | null; ramo: string | null; reuniao_data: string | null; reuniao_hora: string | null
  created_at: string; updated_at: string | null
}
export type Projeto = {
  ref: string; nome: string; fase: string | null; feitas: number; total: number
  valor: number; pago: number; enviado: boolean; filmagem: string | null; entrega: string | null
}
type Ligacao = { nome: string; href: string }

const GRUPOS: { titulo: string; itens: Ligacao[] }[] = [
  { titulo: 'Vender', itens: [
    { nome: 'CRM', href: '/media/crm' },
    { nome: 'Agente de prospeção', href: '/media/crm/agente' },
    { nome: 'Proposta criativa', href: '/media/proposta-criativa' },
    { nome: 'Orçamentos', href: '/media/orcamentos' },
  ] },
  { titulo: 'Produzir', itens: [
    { nome: 'Projetos', href: '/media/portal-cliente' },
    { nome: 'Calendário', href: '/media/calendario' },
    { nome: 'Ficha de cliente', href: '/media/ficha-cliente' },
  ] },
  { titulo: 'Gerir', itens: [
    { nome: 'Finanças', href: '/media/financas' },
    { nome: 'Equipa', href: '/media/equipa' },
    { nome: 'Recursos humanos', href: '/media/recursos-humanos' },
  ] },
]

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const euros = (n: number) => `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} €`
const cor = (c: string) => ({ '--c': c }) as React.CSSProperties
const diaMes = (d: Date) => `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export default function PainelMedia({ hoje, leads, projetos, eventos, dinheiro, extras }: {
  hoje: Date; leads: LeadPainel[]; projetos: Projeto[]; eventos: EventoMedia[]
  dinheiro: { porReceber: number; recebido: number; gasto: number; atrasos: { nome: string; descricao: string; valor: number }[] }
  extras: Ligacao[]
}) {
  const hora = Number(new Date().toLocaleString('en-GB', { timeZone: 'Europe/Lisbon', hour: '2-digit', hour12: false }))
  const saudacao = hora >= 5 && hora < 12 ? 'Bom dia' : hora >= 12 && hora < 20 ? 'Boa tarde' : 'Boa noite'
  const novas = leads.filter(l => l.estado === 'Novo').length
  const mes = MESES[hoje.getMonth()]

  const dia = (n: number) => new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + n)
  const trinta = eventos.filter(e => e.dia >= chaveDia(hoje) && e.dia <= chaveDia(dia(29)))
  const atraso = dinheiro.atrasos.reduce((s, a) => s + a.valor, 0)

  return (
    <main className="rlp mp">
      <div className="mp-foto" aria-hidden />
      <div className="mp-dentro">

        <header className="mp-abre">
          <h1 className="rlp-t">{saudacao}, Rui</h1>
          <p>
            {novas ? `Tens ${contar(novas, 'lead', 'leads')} por contactar` : 'Não tens leads por contactar'}
            {` e ${contar(projetos.length, 'projeto', 'projetos')} em curso.`}
          </p>
        </header>

        <AcoesRapidas />

        <div className="mp-corpo">
          <div className="mp-col">
            <FunilLeads leads={leads} />
          </div>

          <div className="mp-col">
            <section className="mp-vidro mp-painel">
              <div className="mp-cab">
                <h2 className="rlp-t">Dinheiro</h2>
                <Link href="/media/financas">Finanças</Link>
              </div>
              <p className="mp-grande"><b className="rlp-t">{euros(dinheiro.porReceber)}</b> por receber</p>
              <dl className="mp-contas">
                <div><dt>Recebido em {mes}</dt><dd>{euros(dinheiro.recebido)}</dd></div>
                <div><dt>Gasto em {mes}</dt><dd>{euros(dinheiro.gasto)}</dd></div>
                {atraso > 0 && <div className="mal"><dt>Em atraso</dt><dd>{euros(atraso)}</dd></div>}
              </dl>
              {dinheiro.atrasos.map((a, i) => (
                <Link key={i} href="/media/financas" className="mp-atraso"><b>{a.nome}</b><span>{a.descricao}, {euros(a.valor)}</span></Link>
              ))}
              <BotaoMovimento projetos={projetos.map(p => ({ ref: p.ref, nome: p.nome, cliente: '' }))} hoje={chaveDia(hoje)} />
            </section>

            <section className="mp-vidro mp-painel">
              <div className="mp-cab">
                <h2 className="rlp-t">Agenda</h2>
                <Link href="/media/calendario">Ver o ano</Link>
              </div>
              <div className="mp-cal">
                {Array.from({ length: 14 }, (_, i) => dia(i)).map((d, i) => {
                  const evs = trinta.filter(e => e.dia === chaveDia(d))
                  return (
                    <div key={i} className={`mp-dia${evs.length ? ' tem' : ''}${i === 0 ? ' hoje' : ''}`} aria-current={i === 0 ? 'date' : undefined}
                      title={evs.map(e => `${TIPOS[e.tipo].nome}: ${e.titulo}`).join('\n') || undefined}>
                      <i>{SEMANA[d.getDay()]}</i>{d.getDate()}
                      {evs.length > 0 && <span>{evs.slice(0, 3).map((e, j) => <u key={j} style={cor(i === 0 ? '#fff' : TIPOS[e.tipo].cor)} />)}</span>}
                    </div>
                  )
                })}
              </div>
              <div className="mp-seguir">
                <p>{trinta.length ? `${contar(trinta.length, 'evento', 'eventos')} nos próximos 30 dias` : 'Nada marcado nos próximos 30 dias.'}</p>
                {trinta.map((e, i) => (
                  <Link key={i} href={e.href}>
                    <time dateTime={e.dia}>{diaMes(lerData(e.dia)!)}</time>
                    <span><b>{e.titulo}</b><small className="mp-etq" style={cor(TIPOS[e.tipo].cor)}>{TIPOS[e.tipo].nome}</small></span>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>

        <section className="mp-vidro mp-painel mp-larga">
          <div className="mp-cab">
            <h2 className="rlp-t">Projetos em curso</h2>
            <Link href="/media/portal-cliente">Ver todos</Link>
          </div>
          {projetos.length === 0 && <p className="mp-vazio">Sem projetos em curso. Uma lead validada no CRM passa a projeto.</p>}
          <div className="mp-projetos">
            {projetos.slice(0, 6).map(p => {
              const f = lerData(p.filmagem), e = lerData(p.entrega)
              const data = f && f >= hoje ? `Filmagem a ${diaMes(f)}` : e ? `Entrega a ${diaMes(e)}` : 'Por marcar'
              return (
                <article key={p.ref}>
                  <h3>{p.nome}</h3>
                  <p>{p.fase ?? (p.total ? 'Todas as fases feitas' : 'Sem fases definidas')}</p>
                  {p.total > 0 && (
                    <div className="mp-fases" aria-hidden>
                      {Array.from({ length: p.total }, (_, i) => <i key={i} className={i < p.feitas ? 'feita' : i === p.feitas ? 'atual' : ''} />)}
                    </div>
                  )}
                  <dl>
                    <div><dt>Fases feitas</dt><dd>{p.feitas} de {p.total}</dd></div>
                    <div><dt>Pago</dt><dd>{p.valor ? `${euros(p.pago)} de ${euros(p.valor)}` : 'Valor por definir'}</dd></div>
                    <div><dt>Próxima data</dt><dd>{data}</dd></div>
                    {!p.enviado && <div><dt>Portal</dt><dd>Por enviar ao cliente</dd></div>}
                  </dl>
                  <div className="mp-botoes">
                    <Link href={`/portal-media/${p.ref}`} className="mp-mini cheio">Abrir portal</Link>
                    <Link href={`/portal-media/${p.ref}/workflow?admin=1`} className="mp-mini">Fases</Link>
                    <Link href={`/portal-media/${p.ref}/atendimento?admin=1`} className="mp-mini">Mensagens</Link>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <nav className="mp-grupos" aria-label="Todas as páginas da RL Prod">
          {GRUPOS.map(g => (
            <div key={g.titulo}>
              <h2 className="rlp-t">{g.titulo}</h2>
              {[...g.itens, ...(g.titulo === 'Gerir' ? extras : [])].map(l => (
                <Link key={l.href} href={l.href}>{l.nome}<Icone d={SETA} t={16} /></Link>
              ))}
            </div>
          ))}
        </nav>
      </div>
    </main>
  )
}
