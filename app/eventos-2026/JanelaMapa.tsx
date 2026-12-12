'use client'

// Mapa grande dos locais, numa janela ao centro: arrastar, roda do rato ou dois dedos
// para aproximar. Locais muito juntos aparecem num só ponto, que se abre ao aproximar.
// A lista ao lado diz que eventos houve em cada sítio.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import Link from 'next/link'
import { MESES, legivel, type Evento } from './Pecas'
import { agruparLocais, type Sitio } from './locais'
import { ALTURA, CENTROS, CIDADES, CONTORNO, DISTRITOS, LARGURA, projetar } from './mapaPortugal'
import { CONCELHOS } from './mapaConcelhos'

const ANOS = [2025, 2026, 2027, 2028]
const K_MAX = 90 // pontos de ecrã por unidade do mapa (cerca de 800 m)
const limitar = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const quantos = (n: number) => `${n} ${n === 1 ? 'evento' : 'eventos'}`
const dataDe = (e: Evento) => e.data_evento ? `${Number(e.data_evento.slice(8, 10))} ${MESES[Number(e.data_evento.slice(5, 7)) - 1].toLowerCase()} ${e.data_evento.slice(0, 4)}` : 'Sem data'

type Vista = { cx: number; cy: number; k: number }
type NoMapa = Sitio & { x: number; y: number }
type Grupo = { sitios: NoMapa[]; n: number; sx: number; sy: number; r: number }

export default function JanelaMapa({ events, ano, onClose }: { events: Evento[]; ano: number; onClose: () => void }) {
  const janela = useRef<HTMLDialogElement>(null)
  const caixa = useRef<HTMLDivElement>(null)
  const lista = useRef<HTMLUListElement>(null)
  const [tam, setTam] = useState({ l: 0, a: 0 })
  const [vista, setVista] = useState<Vista | null>(null) // null = país inteiro
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [todos, setTodos] = useState(false)
  const [outros, setOutros] = useState<Evento[] | null>(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    const raiz = document.documentElement, antes = raiz.style.overflow
    if (!janela.current?.open) janela.current?.showModal()
    raiz.style.overflow = 'hidden'
    return () => { raiz.style.overflow = antes }
  }, [])
  useLayoutEffect(() => {
    const el = caixa.current!
    const o = new ResizeObserver(() => setTam({ l: el.clientWidth, a: el.clientHeight }))
    o.observe(el)
    return () => o.disconnect()
  }, [])
  // Os outros anos só são pedidos quando se quer ver tudo
  useEffect(() => {
    if (!todos || outros) return
    let vivo = true
    Promise.all(ANOS.filter(a => a !== ano).map(a => fetch(`/api/eventos-supabase?ano=${a}`).then(r => r.json()).then(d => {
      if (d.error) throw new Error(d.error)
      return (d.events ?? []) as Evento[]
    }))).then(l => { if (vivo) { setOutros(l.flat()); setErro(false) } }).catch(() => { if (vivo) { setErro(true); setTodos(false) } })
    return () => { vivo = false }
  }, [todos, outros, ano])

  const sitios = useMemo(() => {
    const vistos = new Set<string>()
    const evs = (todos && outros ? [...events, ...outros] : events).filter(e => !vistos.has(e.id) && vistos.add(e.id))
    return agruparLocais(evs)
  }, [events, outros, todos])
  const noMapa: NoMapa[] = useMemo(() => sitios.flatMap(s => {
    if (!s.ponto) return []
    const [x, y] = projetar(s.ponto.lat, s.ponto.lon)
    return [{ ...s, x, y }]
  }), [sitios])
  const semPonto = sitios.filter(s => !s.ponto)

  // ── Vista ──
  const kMin = tam.l ? Math.min(tam.l / (LARGURA + 24), tam.a / (ALTURA + 24)) : 1
  const pais: Vista = { cx: LARGURA / 2, cy: ALTURA / 2, k: kMin }
  const v = vista ?? pais
  const atual = useRef(v); atual.current = v
  const voo = useRef(0)
  const certa = (n: Vista): Vista => ({ k: limitar(n.k, kMin, K_MAX), cx: limitar(n.cx, 0, LARGURA), cy: limitar(n.cy, 0, ALTURA) })
  const mudar = (n: Vista) => { atual.current = certa(n); setVista(atual.current) }
  const voar = (alvo: Vista) => {
    cancelAnimationFrame(voo.current)
    const a = atual.current, b = certa(alvo), t0 = performance.now()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { mudar(b); return }
    const passo = (t: number) => {
      const p = Math.min(1, (t - t0) / 480), s = 1 - (1 - p) ** 3
      const k = a.k * (b.k / a.k) ** s
      // o centro acompanha a escala, para o destino não fugir do ecrã
      const c = Math.abs(b.k - a.k) < a.k * 0.01 ? s : (1 / k - 1 / a.k) / (1 / b.k - 1 / a.k)
      mudar({ k, cx: a.cx + (b.cx - a.cx) * c, cy: a.cy + (b.cy - a.cy) * c })
      if (p < 1) voo.current = requestAnimationFrame(passo)
    }
    voo.current = requestAnimationFrame(passo)
  }
  useEffect(() => () => cancelAnimationFrame(voo.current), [])
  const enquadrar = (pts: Array<{ x: number; y: number }>, kTeto = K_MAX) => {
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y)
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    voar({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k: Math.min(kTeto, (tam.l - 150) / Math.max(.01, x1 - x0), (tam.a - 130) / Math.max(.01, y1 - y0)) })
  }
  const zoomEm = (px: number, py: number, f: number) => {
    cancelAnimationFrame(voo.current)
    const a = atual.current, k = limitar(a.k * f, kMin, K_MAX), dx = px - tam.l / 2, dy = py - tam.a / 2
    mudar({ k, cx: a.cx + dx / a.k - dx / k, cy: a.cy + dy / a.k - dy / k })
  }
  const zoomRef = useRef(zoomEm); zoomRef.current = zoomEm
  useEffect(() => {
    const el = caixa.current!
    const roda = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomRef.current(e.clientX - r.left, e.clientY - r.top, Math.exp(-limitar(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * 0.0032))
    }
    el.addEventListener('wheel', roda, { passive: false })
    return () => el.removeEventListener('wheel', roda)
  }, [])

  // ── Arrastar e aproximar com dois dedos ──
  const dedos = useRef(new Map<number, { x: number; y: number }>())
  const pousar = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('button')) return
    cancelAnimationFrame(voo.current)
    e.currentTarget.setPointerCapture(e.pointerId)
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  const mover = (e: PointerEvent<HTMLDivElement>) => {
    const d = dedos.current, antes = d.get(e.pointerId)
    if (!antes) return
    const outro = Array.from(d).find(([id]) => id !== e.pointerId)?.[1]
    d.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (outro) {
      const r = e.currentTarget.getBoundingClientRect()
      const dist = (p: { x: number; y: number }) => Math.max(12, Math.hypot(p.x - outro.x, p.y - outro.y))
      zoomEm((e.clientX + outro.x) / 2 - r.left, (e.clientY + outro.y) / 2 - r.top, dist({ x: e.clientX, y: e.clientY }) / dist(antes))
    }
    const a = atual.current, parte = outro ? 2 : 1
    mudar({ k: a.k, cx: a.cx - (e.clientX - antes.x) / a.k / parte, cy: a.cy - (e.clientY - antes.y) / a.k / parte })
  }
  const largar = (e: PointerEvent<HTMLDivElement>) => { dedos.current.delete(e.pointerId) }

  // ── Pontos e nomes em posições de ecrã ──
  const ecra = (x: number, y: number): [number, number] => [(x - v.cx) * v.k + tam.l / 2, (y - v.cy) * v.k + tam.a / 2]
  const raio = (n: number) => 11 + Math.min(11, Math.sqrt(n - 1) * 2.2)
  const grupos: Grupo[] = []
  noMapa.forEach(s => { // já vêm do sítio com mais eventos para o que tem menos
    const [sx, sy] = ecra(s.x, s.y)
    const g = grupos.find(q => Math.hypot(q.sx - sx, q.sy - sy) < q.r + 9)
    if (g) { g.sitios.push(s); g.n += s.events.length; g.r = raio(g.n) }
    else grupos.push({ sitios: [s], n: s.events.length, sx, sy, r: raio(s.events.length) })
  })
  type Caixa = [number, number, number, number]
  const ocupado: Caixa[] = grupos.map(g => [g.sx - g.r, g.sy - g.r, g.sx + g.r, g.sy + g.r])
  const cabe = (c: Caixa) => c[0] > 4 && c[2] < tam.l - 4 && !ocupado.some(o => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1])
  const nomes: Array<{ chave: string; texto: string; x: number; y: number; terra?: boolean }> = []
  grupos.forEach(g => {
    const texto = g.sitios.length > 1 ? `${g.sitios.length} locais` : g.sitios[0].nome, l = texto.length * 7.1 + 6
    for (const x of [g.sx + g.r + 8, g.sx - g.r - 8 - l]) {
      const c: Caixa = [x, g.sy - 9, x + l, g.sy + 9]
      if (cabe(c)) { ocupado.push(c); nomes.push({ chave: g.sitios[0].id, texto, x, y: g.sy }); return }
    }
  })
  ;(v.k > 4.2 ? CENTROS : CIDADES).forEach(([texto, lat, lon]) => {
    const [x, y] = ecra(...projetar(lat, lon)), l = texto.length * 6.8 + 8
    const c: Caixa = [x - l / 2, y - 9, x + l / 2, y + 9]
    if (y > 8 && y < tam.a - 8 && cabe(c)) { ocupado.push(c); nomes.push({ chave: `t-${texto}`, texto, x: x - l / 2, y, terra: true }) }
  })

  const escolher = (id: string | null, irAoMapa: boolean) => {
    setEscolhido(id)
    const s = noMapa.find(p => p.id === id)
    if (s && irAoMapa) voar({ cx: s.x, cy: s.y, k: Math.max(atual.current.k, 16) })
    if (id && !irAoMapa) requestAnimationFrame(() => lista.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }
  const tocar = (g: Grupo) => {
    const xs = g.sitios.map(s => s.x), ys = g.sitios.map(s => s.y)
    const separa = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * K_MAX > 30
    if (g.sitios.length > 1 && separa && v.k < K_MAX * .98) enquadrar(g.sitios)
    else escolher(g.sitios[0].id, false)
  }

  const fechar = () => janela.current?.close() // devolve o foco ao sinal mais
  const total = sitios.reduce((s, x) => s + x.events.length, 0)
  const linha = (s: Sitio) => (
    <li key={s.id} className={escolhido === s.id ? 'on' : ''}>
      <button type="button" aria-expanded={escolhido === s.id} onClick={() => escolher(escolhido === s.id ? null : s.id, true)}>
        <b>{s.nome}</b><small>{quantos(s.events.length)}</small>
      </button>
      {escolhido === s.id && (
        <div>
          {s.ponto?.aprox && <p>Ponto aproximado: só a zona é certa.</p>}
          {s.events.slice().sort((a, b) => (a.data_evento ?? '').localeCompare(b.data_evento ?? '')).map(e => (
            <Link key={e.id} href={`/eventos-2026/${e.notion_id ?? e.id}`}><span>{legivel(e.cliente) || e.referencia || 'Sem nome'}</span><small>{dataDe(e)}</small></Link>
          ))}
        </div>
      )}
    </li>
  )

  return (
    <dialog ref={janela} className="em-janela" aria-label="Mapa dos locais" onClose={onClose} onClick={e => { e.stopPropagation(); if (e.target === e.currentTarget) fechar() }}>
      <div className="em-corpo">
        <header>
          <div><h2 className="cv-h2">Os nossos locais</h2><p aria-live="polite">{erro ? 'Não consegui ler os outros anos. Tenta outra vez.' : todos && !outros ? 'A ler os outros anos…' : `${quantos(total)} em ${sitios.length} ${sitios.length === 1 ? 'local' : 'locais'}${todos ? `, de ${ANOS[0]} a ${ANOS[ANOS.length - 1]}` : ` em ${ano}`}`}</p></div>
          <div className="eg-vistas" role="group" aria-label="Anos no mapa">
            <button type="button" aria-pressed={!todos} className={todos ? '' : 'on'} onClick={() => setTodos(false)}>{ano}</button>
            <button type="button" aria-pressed={todos} className={todos ? 'on' : ''} onClick={() => setTodos(true)}>Todos os anos</button>
          </div>
          <button type="button" className="cv-sq" onClick={fechar} aria-label="Fechar o mapa">✕</button>
        </header>

        <div ref={caixa} className="em-mapa" onPointerDown={pousar} onPointerMove={mover} onPointerUp={largar} onPointerCancel={largar}
          onDoubleClick={e => { if ((e.target as Element).closest('button')) return; const r = e.currentTarget.getBoundingClientRect(); zoomEm(e.clientX - r.left, e.clientY - r.top, 2) }}>
          {tam.l > 0 && <>
            <svg viewBox={`${v.cx - tam.l / 2 / v.k} ${v.cy - tam.a / 2 / v.k} ${tam.l / v.k} ${tam.a / v.k}`} aria-hidden>
              <path className="terra" d={CONTORNO} />
              {v.k > 2 && <path className="concelhos" d={CONCELHOS} />}
              <path className="distritos" d={DISTRITOS} />
            </svg>
            {nomes.map(n => <span key={n.chave} className={n.terra ? 'terra' : ''} style={{ transform: `translate(${n.x}px,${n.y}px) translateY(-50%)` }} aria-hidden>{n.texto}</span>)}
            {grupos.map(g => {
              const varios = g.sitios.length > 1, aqui = g.sitios.some(s => s.id === escolhido)
              const nome = varios ? `${g.sitios.length} locais, ${quantos(g.n)}: aproximar` : `${g.sitios[0].nome}, ${quantos(g.n)}`
              return (
                <button key={g.sitios[0].id} type="button" className={`${varios ? 'varios' : g.sitios[0].ponto?.aprox ? 'aprox' : ''}${aqui ? ' on' : ''}`} title={nome} aria-label={nome} onClick={() => tocar(g)}
                  style={{ width: g.r * 2, height: g.r * 2, transform: `translate(${g.sx - g.r}px,${g.sy - g.r}px)` }}>{g.n}</button>
              )
            })}
          </>}
          <div className="em-zoom">
            <button type="button" aria-label="Aproximar" disabled={v.k >= K_MAX} onClick={() => voar({ ...atual.current, k: atual.current.k * 2 })}>+</button>
            <button type="button" aria-label="Afastar" disabled={v.k <= kMin * 1.001} onClick={() => voar({ ...atual.current, k: atual.current.k / 2 })}>−</button>
          </div>
          <div className="em-atalhos">
            <button type="button" onClick={() => voar(pais)}>Portugal</button>
            <button type="button" onClick={() => enquadrar([{ x: 30, y: 476 }, { x: 98, y: 528 }])}>Lisboa e Setúbal</button>
          </div>
        </div>

        <aside>
          <ul ref={lista}>
            {noMapa.map(linha)}
            {semPonto.length > 0 && <li className="em-titulo">Sem ponto no mapa</li>}
            {semPonto.map(linha)}
          </ul>
          <p className="em-legenda"><span><i />Local certo</span><span><i className="aprox" />Aproximado</span><span><i className="varios" />Vários locais</span></p>
        </aside>
      </div>
    </dialog>
  )
}
