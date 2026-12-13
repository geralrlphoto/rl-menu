import Link from 'next/link'
import { chaveDia, TIPOS, type EventoMedia } from '@/app/media/_lib/eventos'
import '@/app/media/media-vidro.css'

// Desenho da página inicial da RL PROD. Os dados chegam prontos de app/media/page.tsx.

export type Tarefa = { cor: string; etiqueta: string; titulo: string; detalhe: string; href: string; peso: number }
type Numero = { valor: string; titulo: string; sub: string; href: string }
type Area = { id: string; name: string; href: string }

// Por página: o que se faz lá e o desenho do ícone
const AREA: Record<string, [descricao: string, icone: string]> = {
  '/media/crm':               ['Leads e propostas',      'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  '/media/recursos-humanos':  ['Gestão de pessoas',      'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-2a5 5 0 015-5h4a5 5 0 015 5v2M16 3.2a4 4 0 010 7.6M22 21v-2a5 5 0 00-3.5-4.8'],
  '/media/financas':          ['Pagamentos e receitas',  'M4 20h16M7 16v-5M12 16V5M17 16v-8'],
  '/media/portal-cliente':    ['Portais dos clientes',   'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z'],
  '/media/equipa':            ['Vídeo, foto e edição',   'M3 7a2 2 0 012-2h9a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM16 10l5-3v10l-5-3'],
  '/media/proposta-criativa': ['A ideia para a marca',   'M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9V15h7v-1.1A6 6 0 0012 3z'],
  '/media/orcamentos':        ['Valores por projeto',    'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6'],
  '/media/ficha-cliente':     ['Dados de cada cliente',  'M4 5h16v14H4zM9 12a2 2 0 100-4 2 2 0 000 4zM6.5 16a2.6 2.6 0 015 0M14.5 10H17M14.5 14H17'],
}

function Icone({ d, t = 20 }: { d: string; t?: number }) {
  return (
    <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  )
}
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const SETA = 'M5 12h14M13 6l6 6-6 6'
const cor = (c: string) => ({ '--c': c }) as React.CSSProperties

export default function PainelMedia({ numeros, tarefas, eventos, hoje, areas }: {
  numeros: Numero[]; tarefas: Tarefa[]; eventos: EventoMedia[]; hoje: Date; areas: Area[]
}) {
  const porDia = new Map<string, EventoMedia[]>()
  for (const e of eventos) porDia.set(e.dia, [...(porDia.get(e.dia) ?? []), e])

  // 30 dias a contar de hoje, em semanas completas (segunda a domingo)
  const antes = (hoje.getDay() + 6) % 7
  const dias = Array.from({ length: Math.ceil((antes + 30) / 7) * 7 }, (_, i) => {
    const n = i - antes
    return { n, d: new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + n) }
  })
  const limite = chaveDia(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 29))
  const aSeguir = eventos.filter(e => e.dia >= chaveDia(hoje) && e.dia <= limite)
  const dataCurta = (dia: string) => {
    const [, m, d] = dia.split('-').map(Number)
    return `${d} ${MESES[m - 1]}`
  }

  return (
    <main className="rlp mp">
      <div className="mp-foto" aria-hidden />
      <div className="mp-dentro">

        <section className="mp-abre">
          <h1 className="rlp-t">Photography &amp; Video <span>for brands</span></h1>
          <p>Leads, propostas, projetos e finanças da RL Prod num só lugar.</p>
          <div className="mp-acoes">
            <Link href="/media/crm" className="mp-btn cheio">Abrir o CRM <Icone d={SETA} t={17} /></Link>
            <Link href="/media/crm/nova-lead?interno=1" className="mp-btn"><Icone d="M12 5v14M5 12h14" t={17} /> Registar lead</Link>
          </div>
        </section>

        <section className="mp-vidro mp-numeros" aria-label="Números do dia">
          {numeros.map(n => (
            <Link key={n.titulo} href={n.href}>
              <b className="rlp-t">{n.valor}</b>
              <strong>{n.titulo}</strong>
              <small>{n.sub}</small>
            </Link>
          ))}
        </section>

        <div className="mp-grelha">
          <section className="mp-vidro mp-painel">
            <div className="mp-cab">
              <h2 className="rlp-t">O que precisa de ti</h2>
              <span>{tarefas.length === 0 ? 'Tudo em dia' : `${tarefas.length} por tratar`}</span>
            </div>
            {tarefas.length === 0 ? (
              <p className="mp-vazio">Sem leads paradas, pagamentos em atraso ou trabalhos nos próximos 7 dias.</p>
            ) : (
              <ul className="mp-lista">
                {tarefas.slice(0, 7).map((t, i) => (
                  <li key={i}>
                    <Link href={t.href}>
                      <span className="mp-etq" style={cor(t.cor)}>{t.etiqueta}</span>
                      <span style={{ minWidth: 0 }}><b>{t.titulo}</b><small>{t.detalhe}</small></span>
                      <Icone d={SETA} t={17} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {tarefas.length > 7 && <Link href="/media/crm/leads" className="mp-mais">Ver mais {tarefas.length - 7} no CRM</Link>}
          </section>

          <section className="mp-vidro mp-painel">
            <div className="mp-cab">
              <h2 className="rlp-t">Próximos 30 dias</h2>
              <Link href="/media/calendario">Ver o ano</Link>
            </div>
            <div className="mp-cal">
              {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(d => <i key={d}>{d}</i>)}
              {dias.map(({ n, d }) => {
                const evs = n >= 0 && n < 30 ? porDia.get(chaveDia(d)) ?? [] : []
                const classe = `mp-dia${n < 0 || n >= 30 ? ' fora' : ''}${evs.length ? ' tem' : ''}${n === 0 ? ' hoje' : ''}`
                if (!evs.length) return <div key={n} className={classe} aria-current={n === 0 ? 'date' : undefined}>{d.getDate()}</div>
                const nomes = evs.map(e => `${TIPOS[e.tipo].nome}: ${e.titulo}`).join('\n')
                return (
                  <Link key={n} href={evs[0].href} className={classe} title={nomes} aria-label={`${dataCurta(evs[0].dia)}. ${nomes}`}>
                    {d.getDate()}
                    <span>{evs.slice(0, 3).map((e, i) => <u key={i} style={cor(n === 0 && e.tipo === 'filmagem' ? '#ffffff' : TIPOS[e.tipo].cor)} />)}</span>
                  </Link>
                )
              })}
            </div>
            <div className="mp-seguir">
              {aSeguir.length === 0 && <p>Nada marcado nos próximos 30 dias.</p>}
              {aSeguir.slice(0, 4).map((e, i) => (
                <Link key={i} href={e.href}>
                  <time dateTime={e.dia}>{dataCurta(e.dia)}</time>
                  <b>{e.titulo}</b>
                  <span className="mp-etq" style={cor(TIPOS[e.tipo].cor)}>{TIPOS[e.tipo].nome}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <h2 className="rlp-t mp-h2">Áreas</h2>
        <nav className="mp-areas" aria-label="Áreas da RL Prod">
          {areas.map(a => (
            <Link key={a.id} href={a.href}>
              <em><Icone d={AREA[a.href]?.[1] ?? 'M4 4h16v16H4z'} /></em>
              <span><b>{a.name}</b>{AREA[a.href] && <small>{AREA[a.href][0]}</small>}</span>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  )
}
