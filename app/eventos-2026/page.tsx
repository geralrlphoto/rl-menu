'use client'

// Eventos de um ano (casamentos, batizados…) em vidro, como o CRM e as Finanças:
// resumo da temporada, próximos eventos e a lista por mês.
import { useEffect, useRef, useState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import { VideosDrawer } from './VideosDrawer'
import {
  MESES, MESES_FULL, TIPOS_EVENTO, NovoEvento, Referencias,
  daysUntil, eur, legivel, nomeTipo, ticketMedio, valorEvento, valorFoto, valorVideo, type Evento,
} from './Pecas'
import Graficos, { type Fase } from './Graficos'
import '../crm/crm-vidro.css'
import '../photo/photo-vidro.css' // gaveta dos vídeos (.gv)
import './eventos-vidro.css'

const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/casamentos', 'Casamentos', 'M12 20s-7-4-7-10a4 4 0 017-3 4 4 0 017 3c0 6-7 10-7 10z'],
  ['/calendario', 'Calendário', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
  ['/crm', 'CRM', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/portais-clientes', 'Portais', 'M4 5h16v11H4zM9 20h6M12 16v4'],
  ['/edicao-fotografia', 'Departamento de Fotografia', 'M4 8h3l2-3h6l2 3h3v11H4zM12 16a3 3 0 100-6 3 3 0 000 6z'],
  ['/edicao-video', 'Departamento de Vídeo', 'M3 7h12v10H3zM15 11l6-3v8l-6-3'],
  ['/freelancers', 'Freelancers', 'M4 21a8 8 0 0116 0M12 12a4 4 0 100-8 4 4 0 000 8z'],
]

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Ações Fotografia mostradas na lista
type AcoesFoto = {
  galerias: string | null
  selecao:  string | null
  finais:   string | null
}

const ACOES_FOTO: Array<{ chave: keyof AcoesFoto; label: string }> = [
  { chave: 'galerias', label: 'Galerias Online' },
  { chave: 'selecao',  label: 'Fotos p/ Seleção' },
  { chave: 'finais',   label: 'Fotos Finais' },
]

function dataCurta(v: string) {
  const dt = new Date(v.split('T')[0] + 'T00:00:00')
  if (isNaN(dt.getTime())) return v
  return dt.toLocaleDateString('pt-PT')
}

function getDayOfWeek(d: string) {
  if (!d) return ''
  const days = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']
  return days[new Date(d + 'T00:00:00').getDay()]
}

function groupByMonth(events: Evento[]) {
  const groups: Record<string, Evento[]> = {}
  events.forEach(e => {
    if (!e.data_evento) return
    const key = e.data_evento.slice(0, 7)
    if (!groups[key]) groups[key] = []
    groups[key].push(e)
  })
  return groups
}

// Estado das entregas: entregue, a meio ou por começar
const fase = (v: string | null): Fase => v === 'Entregue' || v === 'S/SERVIÇO' ? 'feito' : !v || v === 'Aguardar' ? '' : 'meio'

function Eventos2026Inner() {
  const [events, setEvents] = useState<Evento[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [tipoFilter, setTipoFilter] = useState('Todos')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showNovoEvento, setShowNovoEvento] = useState(false)
  // Meses recolhidos (clicar no cabeçalho do mês)
  const [recolhidos, setRecolhidos] = useState<Set<string>>(new Set())
  // Set de referencias com portal ativo (existe row em `portais`)
  const [portaisAtivos, setPortaisAtivos] = useState<Set<string>>(new Set())
  // Map ref(upper) → ISO timestamp do backup confirmado em /eventos-2026/[id]
  const [backupsFeitos, setBackupsFeitos] = useState<Map<string, string>>(new Map())
  // Map ref(upper) → datas de envio das Ações Fotografia (portal settings)
  const [acoesFoto, setAcoesFoto] = useState<Map<string, AcoesFoto>>(new Map())
  const searchParams = useSearchParams()
  const anoFiltro = parseInt(searchParams.get('ano') ?? '2026')

  async function handleDelete({ id: supabaseId, notion_id: notionId, referencia, cliente }: Evento) {
    const nome = cliente || referencia || 'este cliente'
    if (!confirm(`Eliminar o evento de ${nome}?\n\nSai da lista e da agenda da equipa. Não dá para desfazer.`)) return
    setDeletingId(supabaseId)
    const notionPageId = notionId ?? supabaseId
    const qs = new URLSearchParams()
    if (referencia) qs.set('referencia', referencia)
    qs.set('supabaseId', supabaseId)
    const ok = await fetch(`/api/eventos-notion/${notionPageId}?${qs}`, { method: 'DELETE' }).then(r => r.ok).catch(() => false)
    if (ok) setEvents(prev => prev.filter(ev => ev.id !== supabaseId))
    else { alert('Houve um problema a eliminar o evento. Vou ler a lista outra vez para veres como ficou.'); loadEvents() }
    setDeletingId(null)
  }

  // Só conta a resposta do último pedido: trocar depressa de ano não mistura temporadas
  const pedido = useRef(0)
  function loadEvents() {
    const n = ++pedido.current
    setLoading(true)
    fetch(`/api/eventos-supabase?ano=${anoFiltro}`)
      .then(r => r.json())
      .then(d => {
        if (n !== pedido.current) return
        if (d.error) setError(d.error)
        else { setError(''); setEvents(d.events ?? []) }
        setLoading(false)
      })
      .catch(() => { if (n !== pedido.current) return; setError('Não consegui ligar. Atualiza a página para tentar outra vez.'); setLoading(false) })
  }

  function loadPortais() {
    fetch('/api/portais?compact=1')
      .then(r => r.json())
      .then(d => {
        const list = (d.portais ?? d.rows ?? []) as Array<{ referencia?: string | null; settings?: any }>
        const s = new Set<string>()
        const bk = new Map<string, string>()
        const af = new Map<string, AcoesFoto>()
        list.forEach(p => {
          if (p.referencia) {
            const ref = p.referencia.toUpperCase()
            s.add(ref)
            const ts = p.settings?.armazenamento_backup
            if (ts && typeof ts === 'string') bk.set(ref, ts)
            af.set(ref, {
              galerias: p.settings?.galerias_enviada ?? null,
              selecao:  p.settings?.selecao_enviada ?? null,
              finais:   p.settings?.fotos_finais_enviada ?? null,
            })
          }
        })
        setPortaisAtivos(s)
        setBackupsFeitos(bk)
        setAcoesFoto(af)
      })
      .catch(() => {/* silencioso */})
  }

  useEffect(() => { loadEvents(); loadPortais() }, [anoFiltro])

  const q = norm(search.trim())
  const filtered = events.filter(e =>
    (!e.data_evento || e.data_evento.startsWith(String(anoFiltro))) &&
    (!q || [e.cliente, e.local, e.referencia, ...(e.fotografo ?? []), ...(e.videografo ?? [])].some(c => norm(c ?? '').includes(q))) &&
    (tipoFilter === 'Todos' || e.tipo_evento?.includes(tipoFilter)))

  const grouped = groupByMonth(filtered)
  const totalFoto = events.reduce((s, e) => s + valorFoto(e), 0)
  const totalVideo = events.reduce((s, e) => s + valorVideo(e), 0)
  const totalGeral = totalFoto + totalVideo
  const ticketAno = ticketMedio(events)
  const eventosComValor = events.filter(e => valorEvento(e) > 0).length
  const casamentosCount = events.filter(e => (e.tipo_evento ?? []).includes('CASAMENTO')).length

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const upcoming = events
    .filter(e => e.data_evento && new Date(e.data_evento + 'T00:00:00') >= today)
    .slice(0, 3)
  const realizados = events.filter(e => e.data_evento && new Date(e.data_evento + 'T00:00:00') < today).length
  const heroSrc = [2026, 2027, 2028].includes(anoFiltro) ? `/eventos-hero-${anoFiltro}.webp` : '/eventos-hero-2026.webp'

  // ── Interação: anos, saltar para o mês, recolher meses ───────────────────
  const ANOS = Array.from(new Set([2025, 2026, 2027, 2028, anoFiltro])).sort()
  const mesesComEventos = Object.keys(grouped)
  const contagemTipo = (t: string) => t === 'Todos' ? events.length : events.filter(e => (e.tipo_evento ?? []).includes(t)).length
  const alternarMes = (k: string) => setRecolhidos(prev => {
    const n = new Set(prev); if (n.has(k)) n.delete(k); else n.add(k); return n
  })
  const irParaMes = (k: string) => {
    setRecolhidos(prev => { const n = new Set(prev); n.delete(k); return n })
    document.getElementById(`mes-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  // Filtro vindo dos gráficos (pessoa ou local): mostra a lista já filtrada
  const procurarNaLista = (texto: string) => {
    setSearch(texto); setTipoFilter('Todos')
    document.querySelector('.ev-filtros')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const doPortal = (feito: (ref: string) => boolean) => (e: Evento): Fase => e.referencia && feito(e.referencia.toUpperCase()) ? 'feito' : ''
  const doEvento = (k: 'fotos_edicao_estado' | 'video_estado' | 'album_estado') => (e: Evento) => e[k] === 'S/SERVIÇO' ? null : fase(e[k])
  const entregas = [
    { nome: 'Backup', fase: doPortal(r => backupsFeitos.has(r)) },
    { nome: 'Galeria online', fase: doPortal(r => !!acoesFoto.get(r)?.galerias) },
    { nome: 'Fotos para seleção', fase: doPortal(r => !!acoesFoto.get(r)?.selecao) },
    { nome: 'Fotos editadas', fase: doEvento('fotos_edicao_estado') },
    { nome: 'Vídeo', fase: doEvento('video_estado') },
    { nome: 'Álbum', fase: doEvento('album_estado') },
  ]
  const pronto = !loading && !error
  const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

  return (
    <main className="crm-v ft ev">
      <div className="ev-fundo" aria-hidden><span style={{ backgroundImage: `url(${heroSrc})` }} /></div>
      <RailCrm ativo="/casamentos" itens={RAIL} />

      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo" aria-hidden>✳</span>
            <div><h1>Casamentos</h1><p>Temporada · <b>{anoFiltro}</b></p></div>
          </div>
          <nav className="cv-anos" aria-label="Temporada">
            {ANOS.map(a => <Link key={a} href={`/eventos-2026?ano=${a}`} aria-current={a === anoFiltro ? 'page' : undefined} className={a === anoFiltro ? 'on' : ''}>{a}</Link>)}
          </nav>
          <span className="cv-sp" />
          <Referencias events={events} anoFiltro={anoFiltro} />
          <div className="ev-videos"><VideosDrawer vidro /></div>
          <button type="button" className="cv-btn ouro" onClick={() => setShowNovoEvento(true)}>Novo evento</button>
        </header>

        <div className="ev-abre">
          <section className="ft-hero">
            <h2>{loading ? `Temporada de ${anoFiltro}` : `${plural(casamentosCount, 'casamento', 'casamentos')} em ${anoFiltro}`}</h2>
            <p>{loading ? 'A carregar eventos…' : `${plural(events.length, 'evento', 'eventos')} no total, ${plural(realizados, 'já realizado', 'já realizados')}.`}</p>
            {pronto && events.length > 0 && (
              <div className="ev-feito" role="img" aria-label={`Temporada realizada a ${Math.round((realizados / events.length) * 100)}%`} title="Temporada realizada">
                <span><i style={{ width: `${(realizados / events.length) * 100}%` }} /></span><b>{Math.round((realizados / events.length) * 100)}%</b>
              </div>
            )}
          </section>
          {pronto && events.length > 0 && (
            <aside className="cv-panel ev-resumo" aria-label="Temporada em números">
              <div><span>Total geral</span><b className="ouro">{eur(totalGeral)}</b><small>Foto e vídeo</small></div>
              <div><span>Ticket médio</span><b>{eur(ticketAno)}</b><small>{plural(eventosComValor, 'evento', 'eventos')} com valor</small></div>
              <div><span>Fotografia</span><b>{eur(totalFoto)}</b></div>
              <div><span>Vídeo</span><b>{eur(totalVideo)}</b></div>
            </aside>
          )}
        </div>

        {/* ── Próximos eventos ── */}
        {pronto && upcoming.length > 0 && (
          <section className="ev-seccao">
            <h2 className="cv-h2">Próximos eventos</h2>
            <div className="ev-proximos">
              {upcoming.map(e => {
                const dias = daysUntil(e.data_evento)
                const dt = new Date(e.data_evento + 'T00:00:00')
                return (
                  <Link key={e.id} href={`/eventos-2026/${e.notion_id ?? e.id}`} className="cv-panel">
                    <span className={dias === 0 ? 'hoje' : ''}>{dias === 0 ? 'Hoje' : <>{dias}<small>{dias === 1 ? 'dia' : 'dias'}</small></>}</span>
                    <div><b>{legivel(e.cliente) || e.referencia}</b><small>{dt.getDate()} de {MESES_FULL[dt.getMonth()].toLowerCase()}{e.local ? ` · ${legivel(e.local)}` : ''}<br />{e.referencia || 'Sem referência'}</small></div>
                    <i aria-hidden>→</i>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {pronto && events.length > 0 && (
          <Graficos key={anoFiltro} events={events} ano={anoFiltro} entregas={entregas} onMes={irParaMes} onProcurar={procurarNaLista} />
        )}

        {/* ── Filtros (ficam presos no topo ao descer) ── */}
        <div className="cv-filtros ev-filtros">
          <label className="ev-procura">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input type="search" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setSearch('') }}
              placeholder="Cliente, local, equipa ou ref." aria-label="Procurar evento" />
          </label>
          <div className="cv-chips">
            {['Todos', ...TIPOS_EVENTO].map(t => {
              const n = contagemTipo(t)
              if (t !== 'Todos' && n === 0) return null
              return <button key={t} type="button" aria-pressed={tipoFilter === t} onClick={() => setTipoFilter(t)} className={`cv-chip${tipoFilter === t ? ' on' : ''}`}>{t === 'Todos' ? t : nomeTipo(t)} {n}</button>
            })}
          </div>
          {mesesComEventos.length > 1 && (
            <nav className="ev-meses" aria-label="Saltar para o mês">
              {mesesComEventos.map(k => (
                <button key={k} type="button" onClick={() => irParaMes(k)}>{MESES[parseInt(k.slice(5, 7)) - 1]} <small>{grouped[k].length}</small></button>
              ))}
            </nav>
          )}
        </div>

        {loading && <p className="cv-loading">A carregar…</p>}
        {error && <p className="cv-panel cv-vazio">{error}</p>}
        {pronto && mesesComEventos.length === 0 && (
          <p className="cv-panel cv-vazio">{events.length === 0 ? `Ainda não há eventos em ${anoFiltro}.` : 'Nenhum evento com estes filtros.'}</p>
        )}

        {pronto && mesesComEventos.length > 0 && (
          <p className="ev-legenda"><span><i className="feito" />Feito</span><span><i className="meio" />A meio</span><span><i />Por começar</span></p>
        )}

        {/* ── Meses ── */}
        {pronto && Object.entries(grouped).map(([monthKey, monthEvents]) => {
          const fechado = recolhidos.has(monthKey)
          const totalMes = monthEvents.reduce((s, e) => s + (e.valor_liquido ?? 0), 0)
          return (
            <section key={monthKey} id={`mes-${monthKey}`} className="ev-seccao ev-mes">
              <button type="button" className="ev-mes-h" aria-expanded={!fechado} onClick={() => alternarMes(monthKey)} title={fechado ? 'Abrir o mês' : 'Recolher o mês'}>
                <h2 className="cv-h2">{MESES_FULL[parseInt(monthKey.slice(5, 7)) - 1]}</h2>
                <span>{plural(monthEvents.length, 'evento', 'eventos')}{totalMes > 0 && ` · ${eur(totalMes)}`}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
              </button>

              {!fechado && (
                <ul className="cv-panel ev-lista">
                  {monthEvents.map(e => {
                    const ref = e.referencia?.toUpperCase()
                    const backupTs = ref ? backupsFeitos.get(ref) : null
                    const portalAtivo = !!ref && portaisAtivos.has(ref)
                    const acoes = ref ? acoesFoto.get(ref) : undefined
                    const enviadas = ACOES_FOTO.filter(a => acoes?.[a.chave]).length
                    const equipa = [
                      ...(e.fotografo ?? []).map(n => ['Fotógrafo', n]),
                      ...(e.videografo ?? []).map(n => ['Videógrafo', n]),
                      ...(e.editor_fotos ? [['Editor de fotos', e.editor_fotos]] : []),
                    ]
                    const tipos = (e.tipo_evento ?? []).filter(t => t !== 'CASAMENTO').map(nomeTipo)
                    const pormenor = [
                      ...equipa.map(([p, n]) => `${p}: ${legivel(n)}`),
                          portalAtivo ? 'Portal ativo' : 'Sem portal',
                          backupTs ? `Backup confirmado a ${new Date(backupTs).toLocaleString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}` : 'Backup por confirmar',
                          ...ACOES_FOTO.map(a => `${a.label}: ${acoes?.[a.chave] ? dataCurta(acoes[a.chave]!) : 'por enviar'}`),
                          ...([['Fotos', e.fotos_edicao_estado], ['Vídeo', e.video_estado], ['Álbum', e.album_estado]] as const).map(([t, v]) => `${t}: ${v === 'S/SERVIÇO' ? 'sem este serviço' : v ?? 'Aguardar'}`),
                        ].join('\n')
                    return (
                      <li key={e.id} className={daysUntil(e.data_evento) < 0 ? 'passado' : ''}>
                        <span className="ev-dia"><b>{new Date(e.data_evento + 'T00:00:00').getDate()}</b><small>{getDayOfWeek(e.data_evento)}</small></span>
                        <div className="ev-quem">
                          {/* o link cobre a linha toda (::after) */}
                          <Link href={`/eventos-2026/${e.notion_id ?? e.id}`} title={pormenor}>{legivel(e.cliente) || e.referencia || 'Sem nome'}</Link>
                          <small>{[e.referencia || 'Sem referência', ...tipos, legivel(e.local)].filter(Boolean).join(' · ')}</small>
                        </div>
                        <span className="ev-equipa">
                          {equipa.length > 0 ? Array.from(new Set(equipa.map(([, n]) => legivel(n).split(' ')[0]))).join(', ') : 'Sem equipa'}
                        </span>
                        <span className="ev-estados">
                          <span className={portalAtivo ? 'feito' : ''}><i />Portal</span>
                          <span className={backupTs ? 'feito' : ''}><i />Backup</span>
                          <span className={enviadas === 3 ? 'feito' : enviadas ? 'meio' : ''}><i />Envios {enviadas}/3</span>
                          {([['Fotos', e.fotos_edicao_estado], ['Vídeo', e.video_estado], ['Álbum', e.album_estado]] as const).map(([t, v]) => (
                            <span key={t} className={fase(v)}><i />{t}</span>
                          ))}
                        </span>
                        <strong title="Valor líquido">{e.valor_liquido ? eur(e.valor_liquido) : ''}</strong>
                        <button type="button" className="ev-lixo" disabled={deletingId === e.id} onClick={() => handleDelete(e)} title="Eliminar evento" aria-label={`Eliminar o evento de ${e.cliente || e.referencia}`}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></svg>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          )
        })}
      </div>

      {showNovoEvento && (
        <NovoEvento onClose={() => setShowNovoEvento(false)} onCreated={loadEvents} anoFiltro={anoFiltro} events={events} />
      )}
    </main>
  )
}

export default function Eventos2026() {
  return <Suspense><Eventos2026Inner /></Suspense>
}
