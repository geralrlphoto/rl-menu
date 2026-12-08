'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export type MenuItem = {
  href: string
  label: string
  desc: string
  group: 'op' | 'cli' | 'eq'
  internal: boolean
  idx: number
  icon: React.ReactNode
}

type Grupo = 'all' | 'op' | 'cli' | 'eq'

const GRUPOS: { k: Grupo; n: string }[] = [
  { k: 'all', n: 'Tudo' },
  { k: 'op', n: 'Operação' },
  { k: 'cli', n: 'Clientes' },
  { k: 'eq', n: 'Equipa & Metas' },
]

const NOME_GRUPO: Record<'op' | 'cli' | 'eq', string> = {
  op: 'Operação', cli: 'Clientes', eq: 'Equipa & Metas',
}

// Ignora acentos e maiúsculas: "orcamento" encontra "Orçamento"
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// Nome em duas linhas, com a segunda parte mais apagada (ref. WoodNest)
function nomeDoisTons(label: string) {
  const p = label.split(' ')
  if (p.length < 2) return <>{label}</>
  return <>{p[0]}<br /><em>{p.slice(1).join(' ')}</em></>
}

// Card de Finanças: frente com a foto; ao clicar vira e mostra o resumo e o botão Abrir
function CartaoTel({ it, foto, sel, onFoco }: {
  it: MenuItem; foto: string; sel: boolean; onFoco: () => void
}) {
  const [virado, setVirado] = useState(false)
  const router = useRouter()
  useEffect(() => { if (it.internal) router.prefetch(it.href) }, [it.internal, it.href, router])
  const num = String(it.idx).padStart(2, '0')
  const accao = `${it.internal ? 'Abrir' : 'Abrir no Notion'} ${it.label}`
  const barra = (
    <div className="mg-barra-tel">
      <span className="mg-marca"><i />RL Finanças</span>
      <span className="mg-menu" aria-hidden="true"><span /><span /></span>
    </div>
  )
  // Vira o card e, acabada a rotação, entra na página respectiva
  const virar = () => {
    if (virado) return
    setVirado(true)
    window.setTimeout(() => {
      if (it.internal) router.push(it.href)
      else { window.open(it.href, '_blank', 'noopener'); setVirado(false) }
    }, 750)
  }
  return (
    <div className={`mg-flip${virado ? ' virado' : ''}${sel ? ' sel' : ''}`} role="button" tabIndex={0}
      aria-pressed={virado} aria-label={`Abrir ${it.label}`}
      onClick={virar} onMouseEnter={onFoco} onFocus={onFoco}
      onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && e.target === e.currentTarget) { e.preventDefault(); virar() } }}>
      <div className="mg-flip-in">
        {/* Frente */}
        <div className="mg-tel cheio frente" aria-hidden={virado}>
          <span className="fundo" style={{ backgroundImage: `url(${foto})` }} />
          {barra}
          <p className="mg-tit">{nomeDoisTons(it.label)}</p>
          <p className="mg-sub">{it.desc}. Tudo à mão, num só sítio.</p>
          <div className="mg-nota"><b><i>★</i>{num}</b><span>{NOME_GRUPO[it.group]}</span></div>
          <span className="mg-btn">{accao}</span>
        </div>
        {/* Verso */}
        <div className="mg-tel cheio verso" aria-hidden={!virado}>
          <span className="fundo" style={{ backgroundImage: `url(${foto})` }} />
          {barra}
          <p className="mg-num-verso">{num}</p>
          <p className="mg-tit">{nomeDoisTons(it.label)}</p>
          <p className="mg-sub">{it.desc}.</p>
          <div className="mg-caixas">
            <div><small>Área</small><b>{NOME_GRUPO[it.group]}</b></div>
            <div><small>Abre em</small><b>{it.internal ? 'Portal RL' : 'Notion'}</b></div>
          </div>
          <div className="mg-verso-base">
            {it.internal
              ? <Link href={it.href} className="mg-btn" tabIndex={virado ? 0 : -1} onClick={e => e.stopPropagation()}>{accao} →</Link>
              : <a href={it.href} target="_blank" rel="noopener noreferrer" className="mg-btn" tabIndex={virado ? 0 : -1} onClick={e => e.stopPropagation()}>{accao} ↗</a>}
            <span className="mg-voltar">A abrir…</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function MenuGrid({ items, fotos }: { items: MenuItem[]; fotos?: string[] }) {
  const [q, setQ] = useState('')
  const [grupo, setGrupo] = useState<Grupo>('all')
  const [sel, setSel] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const contagem = useMemo(() => {
    const c: Record<Grupo, number> = { all: items.length, op: 0, cli: 0, eq: 0 }
    items.forEach(i => { c[i.group] += 1 })
    return c
  }, [items])

  const visiveis = useMemo(() => {
    const termo = norm(q.trim())
    return items.filter(it =>
      (grupo === 'all' || it.group === grupo) &&
      (!termo || norm(it.label).includes(termo) || norm(it.desc).includes(termo))
    )
  }, [items, q, grupo])

  useEffect(() => { setSel(0) }, [q, grupo])

  // Uma fila por grupo presente no que está visível
  const filas = useMemo(() => (['op', 'cli', 'eq'] as const)
    .map(g => ({ g, itens: visiveis.filter(i => i.group === g) }))
    .filter(f => f.itens.length > 0), [visiveis])

  // Teclado: "/" procura, setas navegam, Enter abre, Esc limpa
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const noCampo = document.activeElement === inputRef.current
      if (e.key === '/' && !noCampo) { e.preventDefault(); inputRef.current?.focus(); return }
      if (e.key === 'Escape') { setQ(''); inputRef.current?.blur(); return }
      if (visiveis.length === 0) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setSel(s => (s + 1) % visiveis.length) }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setSel(s => (s - 1 + visiveis.length) % visiveis.length) }
      if (e.key === 'Enter' && noCampo) {
        const it = visiveis[sel]
        if (it) window.location.href = it.href
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visiveis, sel])

  return (
    <div className={`mg${fotos ? ' mg-fotos' : ''}`}>
      <style>{`
        .mg .mg-barra { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 22px; margin-bottom: 40px; }
        .mg .mg-busca { position: relative; flex: 1 1 260px; min-width: 220px; }
        .mg .mg-busca input {
          width: 100%; background: transparent; border: none;
          border-bottom: 1px solid var(--line); color: var(--tx);
          font-family: var(--fd); font-weight: 300; font-size: 19px;
          padding: 8px 64px 13px 0; outline: none; transition: border-color .4s var(--ease);
        }
        .mg .mg-busca input::placeholder { color: var(--tx-dim); }
        .mg .mg-busca input:focus { border-color: var(--g); }
        .mg .mg-atalho {
          position: absolute; right: 0; top: 10px; pointer-events: none;
          font-family: var(--fm); font-size: 10px; letter-spacing: .14em; color: var(--tx-dim);
          border: 1px solid var(--line-soft); border-radius: 5px; padding: 3px 8px;
        }
        .mg .mg-chips { display: flex; flex-wrap: wrap; gap: 8px; }

        .mg .mg-seccao { margin-bottom: 34px; }
        .mg .mg-rotulo { margin-bottom: 14px; }
        .mg .mg-fila { display: flex; gap: 10px; height: clamp(250px, 38vh, 340px); }

        .mg .mg-painel {
          position: relative; flex: 1 1 0; min-width: 64px; overflow: hidden;
          border: 1px solid var(--line-soft); border-radius: 16px; text-decoration: none;
          background: rgba(243,237,226,.015);
          transition: flex-grow .6s var(--ease), border-color .45s var(--ease), background .45s var(--ease);
        }
        .mg .mg-painel.aberto, .mg .mg-painel:hover {
          flex-grow: 4.4; border-color: rgba(216,190,147,.55); background: rgba(216,190,147,.055);
        }
        /* Com o rato dentro da fila é o rato que manda, não o painel seleccionado */
        .mg .mg-fila:hover .mg-painel.aberto:not(:hover) {
          flex-grow: 1; border-color: var(--line-soft); background: rgba(243,237,226,.015);
        }
        .mg .mg-painel:focus-visible { outline: 2px solid var(--g); outline-offset: 3px; }

        /* Fechado: nome na vertical, a ler de baixo para cima */
        .mg .mg-fechado {
          position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
          gap: 18px; flex-direction: column; padding: 18px 0;
          opacity: 1; transition: opacity .35s var(--ease);
        }
        .mg .mg-painel.aberto .mg-fechado, .mg .mg-painel:hover .mg-fechado { opacity: 0; pointer-events: none; }
        .mg .mg-fila:hover .mg-painel.aberto:not(:hover) .mg-fechado { opacity: 1; }
        .mg .mg-vert {
          writing-mode: vertical-rl; transform: rotate(180deg);
          font-family: var(--fs); font-weight: 300; font-size: clamp(19px, 2.1vw, 25px);
          letter-spacing: .06em; color: var(--tx-mid); white-space: nowrap;
          overflow: hidden; text-overflow: ellipsis; max-height: 74%;
        }
        .mg .mg-vert-num { font-family: var(--fm); font-size: 10px; letter-spacing: .28em; color: var(--tx-dim); }

        /* Aberto: conteúdo completo */
        .mg .mg-conteudo {
          position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between;
          padding: clamp(18px, 2.6vh, 28px) clamp(20px, 2vw, 30px);
          opacity: 0; transition: opacity .45s var(--ease) .12s; pointer-events: none;
        }
        .mg .mg-painel.aberto .mg-conteudo, .mg .mg-painel:hover .mg-conteudo { opacity: 1; }
        .mg .mg-fila:hover .mg-painel.aberto:not(:hover) .mg-conteudo { opacity: 0; }
        .mg .mg-topo { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
        .mg .mg-num { font-family: var(--fm); font-size: 10px; letter-spacing: .28em; color: var(--g); }
        .mg .mg-icone { width: 30px; height: 30px; color: var(--g); opacity: .8; }
        .mg .mg-icone svg { width: 100%; height: 100%; }
        .mg .mg-nome {
          font-family: var(--fs); font-weight: 300; font-size: clamp(30px, 3.6vw, 52px);
          line-height: 1.02; letter-spacing: -.01em; color: var(--tx);
        }
        .mg .mg-desc { font-family: var(--fb); font-weight: 300; font-size: 13.5px; line-height: 1.55; color: var(--tx-mid); margin-top: 10px; max-width: 34ch; }
        .mg .mg-risca { height: 1px; background: var(--g); opacity: .55; margin: 18px 0 16px; transform-origin: left; transform: scaleX(0); transition: transform .7s var(--ease) .18s; }
        .mg .mg-painel.aberto .mg-risca, .mg .mg-painel:hover .mg-risca { transform: scaleX(1); }
        .mg .mg-fila:hover .mg-painel.aberto:not(:hover) .mg-risca { transform: scaleX(0); }
        .mg .mg-accao { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
        .mg .mg-accao span { font-family: var(--fm); font-size: 10px; letter-spacing: .3em; text-transform: uppercase; color: var(--tx-mid); }
        .mg .mg-bola {
          width: 42px; height: 42px; flex: none; border-radius: 50%; border: 1px solid rgba(216,190,147,.5);
          display: grid; place-items: center; color: var(--g); font-size: 15px;
          transition: background .35s var(--ease), transform .35s var(--ease);
        }
        .mg .mg-painel:hover .mg-bola { background: rgba(216,190,147,.14); transform: translateX(3px); }

        .mg .mg-vazio { padding: 54px 0; text-align: center; }

        /* Variante com fotos (Finanças), ref. WoodNest: cards tipo telemóvel lado a lado sobre cenário com névoa */
        .mg.mg-fotos .mg-rotulo { position: relative; }

        .mg .mg-tels { display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-rows: 1fr; gap: 26px; align-items: stretch; max-width: 1060px; margin: 0 auto; }
        .mg .mg-flip { position: relative; height: 100%; min-height: 470px; perspective: 1600px; cursor: pointer; outline: none;
          transition: transform .5s var(--ease); }
        .mg .mg-flip:hover { transform: translateY(-6px); }
        .mg .mg-flip:focus-visible .mg-tel { outline: 2px solid var(--g); outline-offset: 3px; }
        .mg .mg-flip-in { position: relative; height: 100%; transform-style: preserve-3d; transition: transform .8s cubic-bezier(.2,.7,.2,1); }
        .mg .mg-flip.virado .mg-flip-in { transform: rotateY(180deg); }
        .mg .mg-tel { position: absolute; inset: 0; display: flex; flex-direction: column; border-radius: 34px; padding: 20px 16px 16px;
          overflow: hidden; isolation: isolate; color: #fff; backface-visibility: hidden; -webkit-backface-visibility: hidden;
          border: 1.5px solid rgba(255,255,255,.22); background: #0c0a07;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.12), 0 40px 80px -40px rgba(0,0,0,.95);
          transition: border-color .4s, box-shadow .4s; }
        .mg .mg-tel.verso { transform: rotateY(180deg); }
        .mg .mg-flip:hover .mg-tel, .mg .mg-flip.sel .mg-tel { border-color: rgba(230,207,143,.6);
          box-shadow: inset 0 1px 0 rgba(255,255,255,.12), 0 40px 90px -30px rgba(201,168,76,.45); }
        .mg .mg-tel.verso .fundo { filter: contrast(1.1) brightness(.4) blur(6px) !important; transform: scale(1.1); }
        .mg .mg-num-verso { margin: 22px 6px 0; font-family: var(--fm); font-size: 12px; letter-spacing: .28em; color: var(--g); }
        .mg .mg-tel.verso .mg-tit { margin-top: 8px; }
        .mg .mg-tel.verso .mg-caixas { margin: 18px 4px 0; }
        .mg .mg-caixas div { background: rgba(255,255,255,.08) !important; border: 1px solid rgba(255,255,255,.1); }
        .mg .mg-verso-base { margin-top: auto; }
        .mg .mg-voltar { display: block; margin-top: 10px; text-align: center; font-family: var(--fb); font-size: 12px; color: rgba(255,255,255,.5); }
        
        .mg .mg-barra-tel { display: flex; align-items: center; justify-content: space-between; padding: 0 6px; }
        .mg .mg-marca { display: flex; align-items: center; gap: 9px; font-family: var(--fb); font-size: 15px; font-weight: 600; color: #fff; }
        .mg .mg-marca i { width: 20px; height: 20px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #f3e2ad, #C9A84C 55%, #7a5d22); box-shadow: 0 0 14px rgba(201,168,76,.6); }
        .mg .mg-menu { display: flex; flex-direction: column; gap: 4px; }
        .mg .mg-menu span { display: block; width: 16px; height: 1.5px; background: rgba(255,255,255,.75); }
        .mg .mg-menu span:last-child { width: 10px; margin-left: auto; }
        .mg .mg-tit { margin: 18px 6px 0; font-family: var(--fb); font-weight: 300; font-size: clamp(26px, 2.4vw, 34px); line-height: 1.02; letter-spacing: -.01em; }
        .mg .mg-tit em { font-style: normal; color: rgba(255,255,255,.42); }
        .mg .mg-sub { margin: 10px 6px 0; font-family: var(--fb); font-size: 14px; line-height: 1.45; color: rgba(255,255,255,.68); }
        .mg .mg-btn { display: block; padding: 13px; border-radius: 12px; background: #fff; color: #070707;
          text-align: center; font-family: var(--fb); font-size: 14px; font-weight: 700; letter-spacing: .02em; transition: background .3s; }
        .mg .mg-tel .mg-btn:hover, .mg .mg-flip:not(.virado):hover .frente .mg-btn { background: #e6cf8f; }

        /* tipo A: lista (título, cartão com foto, preço/botão, foto a espreitar) */
        .mg .mg-cart { margin-top: auto; border-radius: 26px; overflow: hidden; background: rgba(12,11,9,.6); }
        .mg .mg-cart .img { height: 120px; background-size: cover; background-position: center; filter: saturate(.75); transition: transform 1s var(--ease); }
        .mg .mg-tel:hover .mg-cart .img { transform: scale(1.05); }
        .mg .mg-cart .info { padding: 16px 18px 18px; }
        .mg .mg-cart .nome { font-family: var(--fb); font-size: 18px; }
        .mg .mg-cart .lin { display: flex; justify-content: space-between; align-items: baseline; margin: 4px 0 14px; font-family: var(--fb); }
        .mg .mg-cart .lin b { font-size: 26px; font-weight: 400; }
        .mg .mg-cart .lin b small { font-size: 15px; color: rgba(255,255,255,.4); }
        .mg .mg-cart .lin span { font-size: 12px; color: rgba(255,255,255,.7); }

        /* tipo B: foto a toda a moldura */
        
        .mg .mg-tel.cheio .fundo { position: absolute; inset: 0; z-index: -1; background-size: cover; background-position: center 30%;
          background-color: #174a5a; background-blend-mode: luminosity; filter: contrast(1.18) brightness(.66); transition: transform 1.2s var(--ease); }
        /* tom azul-petróleo da noite igual em todos (ref. cards RL PROD e Deslocação) */
        .mg .mg-tel.cheio .fundo::before { content: ''; position: absolute; inset: 0;
          background: radial-gradient(ellipse 70% 55% at 85% 55%, rgba(190,150,200,.22), transparent 70%), linear-gradient(180deg, rgba(20,70,90,.22), rgba(10,30,40,.1)); mix-blend-mode: screen; }
        .mg .mg-flip:hover .frente .fundo { transform: scale(1.04); }
        .mg .mg-tel.cheio .fundo::after { content: ''; position: absolute; inset: 0;
          background: linear-gradient(180deg, rgba(8,22,30,.85) 0%, rgba(8,22,30,.35) 38%, rgba(8,22,30,.05) 58%, rgba(6,16,22,.8) 100%); }
        .mg .mg-tel.cheio .mg-tit { font-size: clamp(32px, 2.9vw, 42px); }
        .mg .mg-nota { margin-top: auto; text-align: right; margin-bottom: 14px; font-family: var(--fb); }
        .mg .mg-nota b { display: flex; justify-content: flex-end; align-items: center; gap: 6px; font-size: 32px; font-weight: 400; line-height: 1; }
        .mg .mg-nota b i { font-style: normal; color: var(--g); font-size: 24px; }
        .mg .mg-nota span { font-size: 15px; color: rgba(255,255,255,.8); }

        /* tipo C: detalhe (foto, nome com lápis, caixas de info, preço, botão) */
        .mg .mg-det { margin-top: auto; border-radius: 26px; overflow: hidden; background: rgba(12,11,9,.62); }
        .mg .mg-det .img { height: 110px; background-size: cover; background-position: center; filter: saturate(.75); transition: transform 1s var(--ease); }
        .mg .mg-tel:hover .mg-det .img { transform: scale(1.05); }
        .mg .mg-det .info { padding: 16px 18px 18px; }
        .mg .mg-det .cab { display: flex; justify-content: space-between; align-items: center; gap: 10px; font-family: var(--fb); font-size: 18px; line-height: 1.2; }
        .mg .mg-det .lapis { flex: none; width: 34px; height: 34px; border-radius: 50%; background: rgba(255,255,255,.1); display: grid; place-items: center; color: var(--g); }
        .mg .mg-det .lapis svg { width: 17px; height: 17px; }
        .mg .mg-caixas { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 10px; }
        .mg .mg-caixas div { background: rgba(255,255,255,.06); border-radius: 10px; padding: 9px 11px; font-family: var(--fb); }
        .mg .mg-caixas small { display: block; font-size: 11px; color: rgba(255,255,255,.38); }
        .mg .mg-caixas b { display: block; font-size: 13px; font-weight: 500; }
        .mg .mg-det .lin { display: flex; justify-content: space-between; align-items: baseline; margin: 10px 0 10px; font-family: var(--fb); }
        .mg .mg-det .lin b { font-size: 26px; font-weight: 400; }
        .mg .mg-det .lin b small { font-size: 15px; color: rgba(255,255,255,.4); }
        .mg .mg-det .lin span { font-size: 12px; color: rgba(255,255,255,.7); }

        @media (max-width: 960px) {
          .mg .mg-tels { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: min(80vw, 340px); overflow-x: auto;
            scroll-snap-type: x mandatory; scrollbar-width: none; padding-bottom: 8px; }
          .mg .mg-tels::-webkit-scrollbar { display: none; }
          .mg .mg-flip { scroll-snap-align: center; min-height: 470px; }
        }

        @media (max-width: 760px) {
          .mg .mg-fila { flex-direction: column; height: auto; }
          .mg .mg-painel { min-height: 68px; flex: none; }
          .mg .mg-painel.aberto { min-height: 240px; }
          .mg .mg-fechado { flex-direction: row; justify-content: flex-start; padding: 0 20px; gap: 14px; }
          .mg .mg-vert { writing-mode: horizontal-tb; transform: none; font-size: 21px; max-height: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .mg .mg-painel, .mg .mg-fechado, .mg .mg-conteudo, .mg .mg-risca { transition: none; }
          .mg .mg-risca { transform: scaleX(1); }
        }
      `}</style>

      <div className="mg-barra">
        <div className="mg-busca">
          <label htmlFor="mg-q" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
            Procurar secção
          </label>
          <input id="mg-q" ref={inputRef} type="search" value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Procurar secção..." autoComplete="off" />
          <span className="mg-atalho" aria-hidden="true">{q ? 'esc' : '/'}</span>
        </div>

        <div className="mg-chips">
          {GRUPOS.map(g => (
            <button key={g.k} type="button" onClick={() => setGrupo(g.k)}
              aria-pressed={grupo === g.k}
              className={`pill${grupo === g.k ? ' on' : ''}`}>
              {g.n} <span style={{ opacity: .55 }}>{contagem[g.k]}</span>
            </button>
          ))}
        </div>
      </div>

      {fotos && filas.length > 0 ? filas.map(fila => (
        <section key={fila.g} className="mg-seccao">
          <p className="eyebrow mg-rotulo">{NOME_GRUPO[fila.g]}</p>
          <div className="mg-tels">
            {fila.itens.map(it => (
              <CartaoTel key={it.href + it.idx} it={it}
                foto={fotos[(it.idx - 1) % fotos.length]}
                sel={visiveis.indexOf(it) === sel} onFoco={() => setSel(visiveis.indexOf(it))} />
            ))}
          </div>
        </section>
      )) : filas.length > 0 ? filas.map(fila => {
        // O painel aberto é o seleccionado; se a selecção estiver noutra fila, abre o primeiro
        const naFila = fila.itens.findIndex(i => visiveis.indexOf(i) === sel)
        const aberto = naFila >= 0 ? naFila : 0
        return (
          <section key={fila.g} className="mg-seccao">
            <p className="eyebrow mg-rotulo">{NOME_GRUPO[fila.g]}</p>
            <div className="mg-fila">
              {fila.itens.map((it, i) => {
                const estaAberto = i === aberto
                const conteudo = (
                  <>
                    <div className="mg-fechado" aria-hidden="true">
                      <span className="mg-vert-num">{String(it.idx).padStart(2, '0')}</span>
                      <span className="mg-vert">{it.label}</span>
                    </div>
                    <div className="mg-conteudo" aria-hidden="true">
                      <div className="mg-topo">
                        <span className="mg-num">{String(it.idx).padStart(2, '0')}</span>
                        <span className="mg-icone">{it.icon}</span>
                      </div>
                      <div>
                        <p className="mg-nome">{it.label}</p>
                        <p className="mg-desc">{it.desc}</p>
                        <div className="mg-risca" />
                        <div className="mg-accao">
                          <span>{it.internal ? 'Abrir secção' : 'Abrir no Notion'}</span>
                          <span className="mg-bola" aria-hidden="true">{it.internal ? '→' : '↗'}</span>
                        </div>
                      </div>
                    </div>
                  </>
                )
                const cls = `mg-painel${estaAberto ? ' aberto' : ''}`
                const aoFocar = () => setSel(visiveis.indexOf(it))
                return it.internal
                  ? <Link key={it.href + it.idx} href={it.href} className={cls}
                      onMouseEnter={aoFocar} onFocus={aoFocar} aria-label={it.label}>{conteudo}</Link>
                  : <a key={it.href + it.idx} href={it.href} target="_blank" rel="noopener noreferrer" className={cls}
                      onMouseEnter={aoFocar} onFocus={aoFocar} aria-label={it.label}>{conteudo}</a>
              })}
            </div>
          </section>
        )
      }) : (
        <div className="mg-vazio">
          <p style={{ fontFamily: 'var(--fs)', fontSize: '26px', fontWeight: 300, color: 'var(--tx-mid)' }}>
            Nada com <em style={{ color: 'var(--g)' }}>{q}</em>
          </p>
          <button type="button" className="btn-ghost" style={{ marginTop: '16px' }}
            onClick={() => { setQ(''); setGrupo('all') }}>
            Limpar procura
          </button>
        </div>
      )}
    </div>
  )
}
