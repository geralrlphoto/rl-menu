'use client'

// A temporada em gráficos: meses (valor, eventos ou ticket médio), entregas dos
// eventos já realizados, equipa e locais. Clicar num mês leva à lista desse mês;
// clicar numa pessoa ou num local filtra a lista.
import { useEffect, useState } from 'react'
import { MESES, MESES_FULL, eur, legivel, ticketMedio, valorEvento, valorFoto, valorVideo, type Evento } from './Pecas'

export type Fase = 'feito' | 'meio' | ''
type Vista = 'valor' | 'eventos' | 'ticket'

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const milhares = (n: number) => n >= 1000 ? `${(n / 1000).toLocaleString('pt-PT', { maximumFractionDigits: 1 })}k` : String(n)
const mesDe = (e: Evento) => Number((e.data_evento ?? '').slice(5, 7)) - 1
const nEventos = (n: number) => `${n} ${n === 1 ? 'evento' : 'eventos'}`

// "QTA DAVID", "Quinta do David II" e "Quinta do David 1" são o mesmo sítio. Quando há
// igreja e quinta, conta a quinta. Devolve a parte do nome que também serve para procurar.
function chaveLocal(local: string): string {
  const s = norm(local).replace(/\bqta\b/g, 'quinta')
  const sitio = s.match(/(quinta|herdade|lagus)[^,+(–-]*/)?.[0] ?? s.split(/[,+(–-]/)[0]
  return sitio.trim()
    .replace(/^(quinta|herdade)\s+/, '')
    .replace(/^(d[aeou]s?)\s+/, '')
    .replace(/\s+(resort|palmela|i{1,3}|\d)$/, '')
    .trim()
}

export default function Graficos({ events, ano, entregas, onMes, onProcurar }: {
  events: Evento[]; ano: number
  entregas: Array<{ nome: string; fase: (e: Evento) => Fase | null }> // null = sem este serviço
  onMes: (chave: string) => void
  onProcurar: (texto: string) => void
}) {
  const [vista, setVista] = useState<Vista>('valor')
  // O ano anterior só é pedido quando se abre uma vista que o compara
  const [anterior, setAnterior] = useState<{ ano: number; events: Evento[] } | null>(null)
  const comparar = vista !== 'valor'
  useEffect(() => {
    if (!comparar) return
    let vivo = true
    fetch(`/api/eventos-supabase?ano=${ano - 1}`).then(r => r.json())
      .then(d => { if (vivo) setAnterior({ ano: ano - 1, events: d.events ?? [] }) })
      .catch(() => {/* fica sem comparação */})
    return () => { vivo = false }
  }, [comparar, ano])
  const antes = anterior?.ano === ano - 1 ? anterior.events : []

  // ── Meses ──
  let soma = 0, quantos = 0
  const meses = MESES.map((curto, i) => {
    const evs = events.filter(e => mesDe(e) === i)
    const comValor = evs.filter(e => valorEvento(e) > 0)
    comValor.forEach(e => { soma += valorEvento(e); quantos++ })
    const foto = evs.reduce((s, e) => s + valorFoto(e), 0)
    const video = evs.reduce((s, e) => s + valorVideo(e), 0)
    return {
      i, curto, n: evs.length, foto, video, total: foto + video, ticket: ticketMedio(evs),
      media: quantos ? Math.round(soma / quantos) : 0, antes: antes.filter(e => mesDe(e) === i).length,
    }
  })
  type Mes = typeof meses[number]
  const valorDe = (m: Mes) => vista === 'valor' ? m.total : vista === 'eventos' ? m.n : m.ticket
  const max = Math.max(1, ...meses.map(m => Math.max(valorDe(m), vista === 'eventos' ? m.antes : 0)))
  const alto = (v: number) => `${(v / max) * 86}%`
  const melhor = meses.reduce((a, b) => valorDe(b) > valorDe(a) ? b : a)
  const ticketAno = ticketMedio(events), ticketAntes = ticketMedio(antes)
  const frase = vista === 'valor'
    ? `${MESES_FULL[melhor.i]} é o mês mais forte, com ${eur(melhor.total)}.`
    : vista === 'eventos'
      ? antes.length ? `${nEventos(events.length)} em ${ano}, ${antes.length} em ${ano - 1}.` : `${MESES_FULL[melhor.i]} é o mês com mais trabalho, ${nEventos(melhor.n)}.`
      : `${eur(ticketAno)} por vídeo em ${ano}${ticketAntes ? `, ${eur(ticketAntes)} em ${ano - 1}` : ''}.`

  // ── Entregas: só contam os eventos que já passaram ──
  const agora = new Date()
  const hoje = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`
  const passados = events.filter(e => e.data_evento && e.data_evento < hoje)
  const linhas = entregas.map(x => {
    const f = passados.map(x.fase).filter(v => v !== null)
    const feito = f.filter(v => v === 'feito').length, meio = f.filter(v => v === 'meio').length
    return { nome: x.nome, total: f.length, feito, meio, falta: f.length - feito - meio }
  })

  // ── Equipa ──
  const pessoas = new Map<string, { nome: string; foto: number; video: number }>()
  const junta = (nomes: string[] | undefined, k: 'foto' | 'video') => (nomes ?? []).filter(Boolean).forEach(n => {
    const p = pessoas.get(norm(n)) ?? { nome: legivel(n), foto: 0, video: 0 }
    p[k]++; pessoas.set(norm(n), p)
  })
  events.forEach(e => { junta(e.fotografo, 'foto'); junta(e.videografo, 'video') })
  const equipa = Array.from(pessoas.values()).sort((a, b) => b.foto + b.video - a.foto - a.video).slice(0, 6)
  const maxEquipa = Math.max(1, ...equipa.map(p => p.foto + p.video))
  const semEquipa = events.filter(e => !e.fotografo?.length && !e.videografo?.length).length

  // ── Locais ──
  const sitios = new Map<string, { nomes: Map<string, number>; n: number }>()
  events.forEach(e => {
    const k = chaveLocal(e.local ?? '')
    if (!k) return
    const s = sitios.get(k) ?? { nomes: new Map<string, number>(), n: 0 }
    // no nome fica só o sítio, sem a igreja que vem antes
    const nome = legivel((e.local.match(/(quinta|qta|herdade)\b.*/i)?.[0] ?? e.local).split(/[,+(–-]/)[0])
    s.n++; s.nomes.set(nome, (s.nomes.get(nome) ?? 0) + 1); sitios.set(k, s)
  })
  const locais = Array.from(sitios, ([chave, s]) => ({
    chave, n: s.n, nome: Array.from(s.nomes).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0],
  })).sort((a, b) => b.n - a.n).slice(0, 6)
  const maxLocal = Math.max(1, ...locais.map(l => l.n))

  return (
    <section className="ev-seccao" aria-label="A temporada em gráficos">
      <h2 className="cv-h2">A temporada em gráficos</h2>
      <div className={`ev-graficos${passados.length ? '' : ' dois'}`}>
        {/* ── Por mês ── */}
        <article className="cv-panel eg-meses">
          <header>
            <div><h3>Por mês</h3><p>{frase}</p></div>
            <div className="eg-vistas" role="group" aria-label="O que mostrar por mês">
              {([['valor', 'Valor'], ['eventos', 'Eventos'], ['ticket', 'Ticket médio']] as const).map(([v, n]) => (
                <button key={v} type="button" aria-pressed={vista === v} className={vista === v ? 'on' : ''} onClick={() => setVista(v)}>{n}</button>
              ))}
            </div>
          </header>
          <div className="eg-colunas">
            {meses.map(m => {
              const v = valorDe(m)
              const linhasDica: Array<[string, string, string]> = vista === 'valor'
                ? [['foto', eur(m.foto), 'Fotografia'], ['video', eur(m.video), 'Vídeo'], ['', eur(m.total), 'Total']]
                : vista === 'eventos'
                  ? [['este', String(m.n), String(ano)], ...(antes.length ? [['antes', String(m.antes), String(ano - 1)] as [string, string, string]] : [])]
                  : [['este', m.ticket ? eur(m.ticket) : 'Sem valores', m.ticket ? 'neste mês' : ''], ...(m.media ? [['media', eur(m.media), 'média desde janeiro'] as [string, string, string]] : [])]
              return (
                <button key={m.i} type="button" disabled={m.n === 0 && !(vista === 'eventos' && m.antes)} className={m.i > 8 ? 'fim' : m.i < 3 ? 'ini' : ''}
                  onClick={() => { if (m.n) onMes(`${ano}-${String(m.i + 1).padStart(2, '0')}`) }}
                  aria-label={`${MESES_FULL[m.i]}: ${linhasDica.map(([, a, b]) => `${b} ${a}`).join(', ')}`}>
                  <span className="eg-area">
                    {v > 0 && <em style={{ bottom: alto(Math.max(v, vista === 'eventos' ? m.antes : 0)) }}>{vista === 'valor' ? milhares(v) : v}</em>}
                    {vista === 'valor' && v > 0 && (
                      <span className="eg-pilha" style={{ height: alto(v) }}>
                        {m.video > 0 && <i className="video" style={{ flexGrow: m.video }} />}
                        {m.foto > 0 && <i className="foto" style={{ flexGrow: m.foto }} />}
                      </span>
                    )}
                    {vista === 'eventos' && (
                      <span className="eg-par">
                        {antes.length > 0 && <i className="antes" style={{ height: alto(m.antes) }} />}
                        <i className="este" style={{ height: alto(m.n) }} />
                      </span>
                    )}
                    {vista === 'ticket' && <>
                      {v > 0 && <i className="este eg-so" style={{ height: alto(v) }} />}
                      {m.media > 0 && <u style={{ bottom: alto(m.media) }} />}
                    </>}
                  </span>
                  <small>{m.curto}</small>
                  <span className="eg-dica" aria-hidden>
                    <b>{MESES_FULL[m.i]}</b>
                    {linhasDica.map(([c, a, b]) => <span key={b}><i className={c} /><strong>{a}</strong> {b}</span>)}
                    {vista !== 'eventos' && <span><i /><strong>{m.n}</strong> {m.n === 1 ? 'evento' : 'eventos'}</span>}
                  </span>
                </button>
              )
            })}
          </div>
          <p className="eg-legenda">
            {vista === 'valor' && <><span><i className="foto" />Fotografia</span><span><i className="video" />Vídeo</span></>}
            {vista === 'eventos' && <>{antes.length > 0 && <span><i className="antes" />{ano - 1}</span>}<span><i className="este" />{ano}</span></>}
            {vista === 'ticket' && <><span><i className="este" />Valor médio do vídeo</span><span><i className="media" />Média desde janeiro</span></>}
          </p>
        </article>

        {/* ── Entregas ── */}
        {passados.length > 0 && (
          <article className="cv-panel">
            <header><div><h3>Entregas</h3><p>{passados.length === 1 ? 'Do evento já realizado.' : `Dos ${passados.length} eventos já realizados.`}</p></div></header>
            <ul className="eg-barras">
              {linhas.map(l => (
                <li key={l.nome}>
                  <span><b>{l.nome}</b><small>{l.feito} de {l.total}{l.meio > 0 && `, ${l.meio} a meio`}</small></span>
                  <span className="eg-tira" role="img" aria-label={`${l.nome}: ${l.feito} feitos, ${l.meio} a meio, ${l.falta} por fazer ou por marcar`}>
                    {l.feito > 0 && <i className="este" style={{ flexGrow: l.feito }} title={`Feito: ${l.feito}`} />}
                    {l.meio > 0 && <i className="meio" style={{ flexGrow: l.meio }} title={`A meio: ${l.meio}`} />}
                    {l.falta > 0 && <i className="falta" style={{ flexGrow: l.falta }} title={`Por fazer ou por marcar: ${l.falta}`} />}
                  </span>
                </li>
              ))}
            </ul>
            <p className="eg-legenda"><span><i className="este" />Feito</span><span><i className="meio" />A meio</span><span><i className="falta" />Por fazer ou por marcar</span></p>
          </article>
        )}

        {/* ── Equipa ── */}
        <article className="cv-panel">
          <header><div><h3>Equipa</h3><p>{equipa.length === 0 ? 'Nenhum evento tem equipa marcada.' : semEquipa ? `${nEventos(semEquipa)} sem equipa marcada.` : 'Todos os eventos têm equipa marcada.'}</p></div></header>
          {equipa.length > 0 && <>
            <ul className="eg-barras">
              {equipa.map(p => (
                <li key={p.nome}>
                  <button type="button" onClick={() => onProcurar(p.nome)} title={`Ver os eventos de ${p.nome}`}>
                    <span><b>{p.nome}</b><small>{p.foto > 0 && p.video > 0 ? `${p.foto} foto, ${p.video} vídeo` : nEventos(p.foto + p.video)}</small></span>
                    <span className="eg-tira eg-solta" style={{ width: `${((p.foto + p.video) / maxEquipa) * 100}%` }}>
                      {p.foto > 0 && <i className="foto" style={{ flexGrow: p.foto }} />}
                      {p.video > 0 && <i className="video" style={{ flexGrow: p.video }} />}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="eg-legenda"><span><i className="foto" />Fotografia</span><span><i className="video" />Vídeo</span></p>
          </>}
        </article>

        {/* ── Locais ── */}
        <article className="cv-panel">
          <header><div><h3>Locais</h3><p>{locais.length ? `${sitios.size} ${sitios.size === 1 ? 'local diferente' : 'locais diferentes'} nesta temporada.` : 'Nenhum evento tem local marcado.'}</p></div></header>
          <ul className="eg-barras">
            {locais.map(l => (
              <li key={l.chave}>
                <button type="button" onClick={() => onProcurar(l.chave)} title={`Ver os eventos em ${l.nome}`}>
                  <span><b>{l.nome}</b><small>{nEventos(l.n)}</small></span>
                  <span className="eg-tira eg-solta" style={{ width: `${(l.n / maxLocal) * 100}%` }}><i className="este" style={{ flexGrow: 1 }} /></span>
                </button>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  )
}
