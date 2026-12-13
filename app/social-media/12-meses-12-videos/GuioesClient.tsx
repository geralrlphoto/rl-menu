'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GUIOES, PLANO, type Estado, type Guiao } from './_data/guioes'

/* ============================================================
   Os 12 meses + guião do mês seleccionado.
   Estado e link do vídeo são guardados em /api/guioes-12meses.
   Modo teleponto em ecrã inteiro com rolagem automática.
   ============================================================ */

const ESTADOS: Estado[] = ['por gravar', 'gravado', 'editado', 'publicado']
const PALAVRAS_POR_SEG = 2.5

type Campos = { estado: Estado; link: string }
type Filtro = Estado | 'todos'

/** Mês do projecto que corresponde a hoje (setembro 2026 = 1). */
function mesAtual(): number | null {
  const d = new Date()
  const n = (d.getFullYear() - 2026) * 12 + d.getMonth() + 1 - 8
  return n >= 1 && n <= 12 ? n : null
}

function diasAteFimDoMes(): number {
  const d = new Date()
  const fim = new Date(d.getFullYear(), d.getMonth() + 1, 0)
  return fim.getDate() - d.getDate()
}

function palavras(g: Guiao): number {
  return g.teleponto
    .map(p => `${p.label ?? ''} ${p.text ?? ''}`)
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length
}

/** por gravar → Por gravar */
const nome = (e: Estado) => e[0].toUpperCase() + e.slice(1)
const slug = (e: Estado) => e.replace(/\s+/g, '-')

export default function GuioesClient() {
  const hoje = useMemo(mesAtual, [])
  const [dados, setDados]       = useState<Record<number, Campos>>({})
  const [loading, setLoading]   = useState(true)
  const [sel, setSel]           = useState<number>(hoje ?? 1)
  const [filtro, setFiltro]     = useState<Filtro>('todos')
  const [aba, setAba]           = useState<'teleponto' | 'nota'>('teleponto')
  const [prompter, setPrompter] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const [erro, setErro]         = useState<string | null>(null)
  const stripRef = useRef<HTMLDivElement>(null)

  // Uma leitura por abertura da página
  useEffect(() => {
    fetch('/api/guioes-12meses')
      .then(r => r.json())
      .then(j => {
        const map: Record<number, Campos> = {}
        for (const m of j.meses ?? []) {
          map[m.n] = { estado: (m.estado ?? 'por gravar') as Estado, link: m.link ?? '' }
        }
        setDados(map)
      })
      .catch(() => setErro('Não foi possível carregar o estado dos meses.'))
      .finally(() => setLoading(false))
  }, [])

  const campos = useCallback(
    (n: number): Campos => dados[n] ?? { estado: 'por gravar', link: '' },
    [dados],
  )

  const escolher = useCallback((n: number) => setSel(n), [])

  // Setas do teclado para mudar de mês (fora de campos e do teleponto)
  useEffect(() => {
    if (prompter) return
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement
      if (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA') return
      if (e.key === 'ArrowRight') escolher(Math.min(12, sel + 1))
      if (e.key === 'ArrowLeft')  escolher(Math.max(1, sel - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sel, prompter, escolher])

  // No telemóvel os meses são uma fila que desliza: manter o escolhido à vista
  useEffect(() => {
    const fila = stripRef.current, el = fila?.querySelector<HTMLElement>(`[data-n="${sel}"]`)
    if (fila && el) fila.scrollTo({ left: el.offsetLeft - (fila.clientWidth - el.clientWidth) / 2, behavior: 'smooth' })
  }, [sel])

  async function guardar(n: number, patch: Partial<Campos>) {
    setDados(prev => ({ ...prev, [n]: { ...campos(n), ...patch } }))
    setErro(null)
    try {
      const r = await fetch('/api/guioes-12meses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ n, ...patch }),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error ?? 'erro')
      setGuardado(true)
      setTimeout(() => setGuardado(false), 1800)
    } catch (e: any) {
      setErro(`Não foi possível guardar: ${e.message}`)
    }
  }

  const contagem = useMemo(() => {
    const c: Record<Estado, number> = { 'por gravar': 0, gravado: 0, editado: 0, publicado: 0 }
    for (const g of GUIOES) c[campos(g.n).estado]++
    return c
  }, [campos])

  const guiao = GUIOES.find(g => g.n === sel)!
  const c = campos(sel)
  const nPal = palavras(guiao)
  const segs = Math.round(nPal / PALAVRAS_POR_SEG)
  const passo = ESTADOS.indexOf(c.estado)
  const progresso = Math.round((contagem.publicado / 12) * 100)
  const guiaoHoje = hoje ? GUIOES.find(g => g.n === hoje) : null

  return (
    <>
      {/* ── Progresso + este mês ── */}
      <div className="dm-topo">
        <section className="cv-panel">
          <div className="dm-prog"><b>{loading ? '…' : contagem.publicado}</b><span>de 12 vídeos publicados</span></div>
          <div className="pv-barra"><i style={{ width: `${progresso}%` }} /></div>
          <div className="pv-bts">
            <button type="button" aria-pressed={filtro === 'todos'} className={`cv-chip${filtro === 'todos' ? ' on' : ''}`} onClick={() => setFiltro('todos')}>Todos<b>12</b></button>
            {ESTADOS.map(e => (
              <button key={e} type="button" aria-pressed={filtro === e} className={`cv-chip e-${slug(e)}${filtro === e ? ' on' : ''}`} onClick={() => setFiltro(filtro === e ? 'todos' : e)}>
                <i />{nome(e)}<b>{loading ? '·' : contagem[e]}</b>
              </button>
            ))}
          </div>
        </section>
        {guiaoHoje && (
          <button type="button" className="cv-panel dm-agora" onClick={() => escolher(guiaoHoje.n)}>
            <span className="pv-tag ouro">Este mês</span>
            <strong>{guiaoHoje.titulo}</strong>
            <small>{guiaoHoje.mes} · {nome(campos(guiaoHoje.n).estado)} · {diasAteFimDoMes() === 1 ? 'falta 1 dia' : `faltam ${diasAteFimDoMes()} dias`} para o fim do mês</small>
          </button>
        )}
      </div>

      {erro && <p className="pv-nota mau" role="alert">{erro}</p>}

      {/* ── Os 12 meses ── */}
      <div className="dm-meses" ref={stripRef}>
        {GUIOES.map(g => {
          const e = campos(g.n).estado
          return (
            <button key={g.n} data-n={g.n} type="button" aria-pressed={g.n === sel} onClick={() => escolher(g.n)}
              className={`cv-panel dm-mes e-${slug(e)}${g.n === sel ? ' on' : ''}${filtro !== 'todos' && e !== filtro ? ' fora' : ''}`}>
              <span>{g.mes} {g.ano}</span>
              <strong>{g.titulo}</strong>
              <small><i />{loading ? '·' : nome(e)}{campos(g.n).link && ' · com link'}</small>
            </button>
          )
        })}
      </div>

      {/* ── Guião do mês escolhido ── */}
      <article className="cv-panel dm-palco">
        <div className="dm-lado">
          <div>
            <p className="pv-nota">{guiao.mes} {guiao.ano} · {guiao.duracao}{guiao.publicacao && ` · publicar ${guiao.publicacao}`}</p>
            <h2>{guiao.titulo}</h2>
          </div>
          <div>
            <p className="pv-etq">Em que fase está</p>
            <div className="dm-fases">
              {ESTADOS.map((e, i) => (
                <button key={e} type="button" aria-pressed={i === passo} className={i === passo ? 'on' : i < passo ? 'feito' : ''} onClick={() => guardar(sel, { estado: e })}>
                  <i>{i < passo ? '✓' : i + 1}</i>{nome(e)}
                </button>
              ))}
            </div>
          </div>
          <label>
            <span className="pv-etq">Link do vídeo publicado</span>
            <input
              type="url"
              className="pv-campo"
              placeholder="https://"
              defaultValue={c.link}
              key={`link-${sel}-${loading}`}
              onBlur={e => {
                const v = e.target.value.trim()
                if (v !== c.link) guardar(sel, { link: v })
              }}
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
            />
          </label>
          <div className="pv-bts">
            <button type="button" className="cv-btn ouro" onClick={() => setPrompter(true)}>Abrir teleponto</button>
            {c.link && <a className="cv-btn" href={c.link} target="_blank" rel="noreferrer">Ver vídeo</a>}
            <span role="status" className="pv-nota bom">{guardado && 'Guardado'}</span>
          </div>
          <div className="dm-nav">
            <button type="button" className="pv-bt" disabled={sel === 1} onClick={() => escolher(sel - 1)}>‹ {sel > 1 ? GUIOES[sel - 2].mes : 'Anterior'}</button>
            <button type="button" className="pv-bt" disabled={sel === 12} onClick={() => escolher(sel + 1)}>{sel < 12 ? GUIOES[sel].mes : 'Seguinte'} ›</button>
          </div>
        </div>

        <div className="dm-texto">
          <div className="pv-bts">
            <button type="button" aria-pressed={aba === 'teleponto'} className={`cv-chip${aba === 'teleponto' ? ' on' : ''}`} onClick={() => setAba('teleponto')}>Guião</button>
            <button type="button" aria-pressed={aba === 'nota'} className={`cv-chip${aba === 'nota' ? ' on' : ''}`} onClick={() => setAba('nota')}>Como gravar</button>
            <span className="pv-nota">{nPal} palavras, cerca de {segs} segundos</span>
          </div>
          {aba === 'teleponto' ? guiao.teleponto.map((par, i) => (
            <p key={i}>
              {par.label && <strong>{par.label}</strong>}
              {par.label && par.text ? ' ' : null}
              {par.text}
            </p>
          )) : <p>{guiao.nota}</p>}
        </div>
      </article>

      {/* ── Plano ── */}
      <div className="dm-plano">
        {([['producao', 'Produção'], ['formatos', 'Formatos'], ['distribuicao', 'Distribuição']] as const).map(([k, titulo]) => (
          <section key={k} className="cv-panel">
            <h2 className="pv-h3">{titulo}</h2>
            <ul className="dm-lista">{PLANO[k].map(t => <li key={t}>{t}</li>)}</ul>
          </section>
        ))}
      </div>

      {prompter && <Prompter guiao={guiao} onClose={() => setPrompter(false)} />}
    </>
  )
}

/* ── Modo teleponto: ecrã inteiro, rolagem automática ── */
export function Prompter({ guiao, onClose }: { guiao: Pick<Guiao, 'teleponto'>; onClose: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [play, setPlay]   = useState(false)
  const [vel, setVel]     = useState(40) // píxeis por segundo
  const [espelho, setEspelho] = useState(false)
  const [pct, setPct]     = useState(0)
  const pos = useRef(0)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key === ' ') { e.preventDefault(); setPlay(p => !p) }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setVel(v => Math.min(160, v + 10)) }
      if (e.key === 'ArrowDown') { e.preventDefault(); setVel(v => Math.max(10, v - 10)) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (!play) return
    let raf = 0
    let last = performance.now()
    const box = boxRef.current
    if (box) pos.current = box.scrollTop
    function tick(t: number) {
      const b = boxRef.current
      if (!b) return
      pos.current += (vel * (t - last)) / 1000
      last = t
      b.scrollTop = pos.current
      if (b.scrollTop + b.clientHeight >= b.scrollHeight - 1) { setPlay(false); return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [play, vel])

  function onScroll() {
    const b = boxRef.current
    if (!b) return
    const max = b.scrollHeight - b.clientHeight
    setPct(max > 0 ? b.scrollTop / max : 0)
    if (!play) pos.current = b.scrollTop
  }

  return (
    <div className="dt" role="dialog" aria-modal="true" aria-label="Teleponto">
      <div className="dt-bar"><div style={{ width: `${pct * 100}%` }} /></div>
      <div className="dt-guide" aria-hidden="true" />
      <div
        className={`dt-box ${espelho ? 'espelho' : ''}`}
        ref={boxRef}
        onScroll={onScroll}
        onClick={() => setPlay(p => !p)}
      >
        <div className="dt-pad" />
        {guiao.teleponto.map((par, i) => (
          <p key={i}>
            {par.label && <strong>{par.label}</strong>}
            {par.label && par.text ? ' ' : null}
            {par.text}
          </p>
        ))}
        <p className="dt-fim">Fim</p>
        <div className="dt-pad" />
      </div>

      <div className="dt-ctrl">
        <button type="button" className="dt-b ouro" aria-label={play ? 'Pausa' : 'Começar'} onClick={() => setPlay(p => !p)}>
          {play ? '❚❚' : '▶'}
        </button>
        <button type="button" className="dt-b" aria-label="Mais devagar" onClick={() => setVel(v => Math.max(10, v - 10))}>−</button>
        <span className="dt-vel">{vel}</span>
        <button type="button" className="dt-b" aria-label="Mais depressa" onClick={() => setVel(v => Math.min(160, v + 10))}>+</button>
        <button
          type="button"
          className={`dt-b ${espelho ? 'on' : ''}`}
          onClick={() => setEspelho(e => !e)}
        >Espelho</button>
        <button
          type="button"
          className="dt-b"
          onClick={() => { setPlay(false); boxRef.current?.scrollTo({ top: 0, behavior: 'smooth' }) }}
        >Início</button>
        <button type="button" className="dt-b" onClick={onClose}>Fechar</button>
      </div>
      <p className="dt-dica">Espaço começa e pausa, ↑ e ↓ mudam a velocidade, Esc fecha</p>
    </div>
  )
}
