'use client'

/* Intro do login dos noivos: fotos do portfólio a girar numa roda em leque (~2 s);
   depois desenrolam-se numa parede inclinada que vai subindo devagar e desvanece
   no topo. A mesma lista de transformações nos dois estados permite passar de um
   ao outro com uma interpolação suave. */

import { useEffect, useRef } from 'react'

const FOTOS = Array.from({ length: 40 }, (_, i) => `/login-noivos/${String(i + 1).padStart(2, '0')}.jpg`)
const COLS = 9, LINHAS = 8, N = COLS * LINHAS
const CW = 150, CH = 200, GAP = 22
export const INTRO = 2.0, PASSA = 1.6
const ORDEM = Array.from({ length: N }, (_, i) => FOTOS[(i * 7 + Math.floor(i / COLS) * 3) % FOTOS.length])

type P = { rx: number; rz: number; x: number; y: number; ry: number; tz: number; rr: number; s: number }
const css = (p: P) => `rotateX(${p.rx}deg) rotateZ(${p.rz}deg) translate3d(${p.x}px, ${p.y}px, 0px) rotateY(${p.ry}deg) translateZ(${p.tz}px) rotateY(${p.rr}deg) scale(${p.s})`
const mistura = (a: P, b: P, t: number): P => { const o = { ...a }; for (const k in a) (o as any)[k] = (a as any)[k] + ((b as any)[k] - (a as any)[k]) * t; return o }
const suave = (t: number) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

function roda(i: number, giro: number, w: number): P {
  const a = i / N * 360 + giro
  // folhas em leque (como um ficheiro rotativo): o plano da foto contém o raio
  return { rx: -16, rz: 0, x: 0, y: 0, ry: ((a % 360) + 540) % 360 - 180, tz: Math.min(w * .3, 360), rr: 90, s: w < 860 ? .78 : 1.35 }
}
function parede(i: number, deriva: number): P {
  const c = i % COLS, l = Math.floor(i / COLS)
  const W = COLS * (CW + GAP), H = LINHAS * (CH + GAP)
  let x = (c - (COLS - 1) / 2) * (CW + GAP) + (l % 2 ? (CW + GAP) / 2 : 0)
  let y = (l - (LINHAS - 1) / 2) * (CH + GAP) - deriva
  y = ((y + H / 2) % H + H) % H - H / 2
  x = ((x + W / 2) % W + W) % W - W / 2
  return { rx: 46, rz: -32, x, y, ry: 0, tz: 0, rr: 0, s: 1 }
}
function giroEm(t: number) { const u = Math.min(t, INTRO + PASSA); return 70 * u + 450 * (1 - Math.exp(-u * 1.6)) / 1.6 }

export function RodaFotos({ onFase2 }: { onFase2: () => void }) {
  const mundo = useRef<HTMLDivElement>(null)
  const t0 = useRef(0)
  const avisou = useRef(false)
  const cb = useRef(onFase2); cb.current = onFase2

  useEffect(() => {
    const els = Array.from(mundo.current?.children ?? []) as HTMLElement[]
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches
    t0.current = performance.now() - (reduzir ? (INTRO + PASSA) * 1000 : 0)
    let raf = 0
    const quadro = (agora: number) => {
      const t = (agora - t0.current) / 1000
      const w = window.innerWidth
      const deriva = Math.max(0, t - INTRO) * 22
      const e = suave(Math.min(1, Math.max(0, (t - INTRO) / PASSA)))
      if (t >= INTRO && !avisou.current) { avisou.current = true; cb.current() }
      const vel = t < INTRO + PASSA ? 450 * Math.exp(-t * 1.6) + 70 : 0
      const blur = Math.min(3, vel / 140) * (1 - e)
      const giro = giroEm(t)
      els.forEach((el, i) => {
        const b = parede(i, deriva)
        el.style.transform = css(e >= 1 ? b : mistura(roda(i, giro, w), b, e))
        el.style.filter = blur > .15 ? `blur(${blur.toFixed(2)}px)` : ''
      })
      raf = requestAnimationFrame(quadro)
    }
    raf = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <>
      <div className="ln-palco">
        <div className="ln-cena">
          <div className="ln-mundo" ref={mundo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {ORDEM.map((src, i) => <div key={i} className="ln-foto"><img src={src} alt="" draggable={false} /></div>)}
          </div>
        </div>
        <div className="ln-vinheta" />
      </div>
      <button type="button" className="ln-saltar" onClick={() => { t0.current = performance.now() - (INTRO + PASSA) * 1000 }}>Saltar →</button>
    </>
  )
}

export const CSS_LOGIN = `
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap');
.ln { --ouro: #b08d57; --tinta: #2b2218; --t: rgba(43,34,24,.62); position: fixed; inset: 0; overflow: hidden; color: var(--tinta);
  font-family: 'Geist', system-ui, sans-serif; -webkit-font-smoothing: antialiased;
  background: radial-gradient(ellipse 70% 60% at 75% 40%, #fbf7f0, transparent 70%), linear-gradient(160deg, #f8f2e8 0%, #efe3cf 100%); }
.ln *, .ln *::before, .ln *::after { box-sizing: border-box; }
.ln button, .ln input { font: inherit; color: inherit; }
.ln em { font-family: 'Instrument Serif', serif; font-style: italic; font-weight: 400; color: var(--ouro); }
.ln .mono { font-family: 'Geist Mono', monospace; font-size: 11px; letter-spacing: .22em; text-transform: uppercase; }

.ln-palco { position: absolute; z-index: 1; left: 0; top: 0; bottom: 0; width: 100%; overflow: hidden; background: radial-gradient(ellipse at 50% 45%, #f6efe3, #e9dcc5 80%);
  transition: width 1.4s cubic-bezier(.7,0,.2,1), height 1.4s cubic-bezier(.7,0,.2,1); }
.ln-cena { position: absolute; inset: 0; perspective: 1300px; perspective-origin: 50% 45%; }
.ln.fase2 .ln-cena { -webkit-mask-image: linear-gradient(180deg, transparent 0%, rgba(0,0,0,.15) 10%, rgba(0,0,0,.6) 24%, #000 42%); mask-image: linear-gradient(180deg, transparent 0%, rgba(0,0,0,.15) 10%, rgba(0,0,0,.6) 24%, #000 42%); }
.ln-mundo { position: absolute; left: 50%; top: 50%; width: 0; height: 0; transform-style: preserve-3d; }
.ln-foto { position: absolute; width: 150px; height: 200px; margin: -100px 0 0 -75px; border-radius: 10px; overflow: hidden; background: #e8dcc6; will-change: transform;
  box-shadow: 0 22px 40px -16px rgba(90,64,30,.45), 0 0 0 1px rgba(176,141,87,.18); }
.ln-foto img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; user-select: none; }
.ln-vinheta { position: absolute; inset: 0; z-index: 2; pointer-events: none; opacity: 0; transition: opacity 1.4s;
  background: radial-gradient(ellipse 90% 80% at 45% 50%, transparent 55%, rgba(239,227,207,.75)), linear-gradient(90deg, transparent 80%, rgba(244,236,223,.9)); }
.ln.fase2 .ln-vinheta { opacity: 1; }
.ln.fase2 .ln-palco { width: 52%; }
.ln-saltar { position: absolute; z-index: 6; right: 22px; bottom: 22px; padding: 9px 14px; border-radius: 999px; border: 1px solid rgba(176,141,87,.4); background: rgba(255,252,246,.6); backdrop-filter: blur(10px); color: var(--ouro); cursor: pointer; transition: opacity .4s;
  font-family: 'Geist Mono', monospace; font-size: 11px; letter-spacing: .22em; text-transform: uppercase; }
.ln.fase2 .ln-saltar { opacity: 0; pointer-events: none; }

.ln-lado { position: absolute; z-index: 4; right: 0; top: 0; bottom: 0; width: 48%; display: flex; flex-direction: column; justify-content: center; padding: 48px clamp(32px, 6vw, 110px); overflow-y: auto; }
.ln-lado > * { opacity: 0; transform: translateY(26px); }
.ln.fase2 .ln-lado > * { animation: ln-subir 1s cubic-bezier(.2,.8,.2,1) forwards; }
.ln.fase2 .ln-lado > *:nth-child(1) { animation-delay: .7s; }
.ln.fase2 .ln-lado > *:nth-child(2) { animation-delay: .82s; }
.ln.fase2 .ln-lado > *:nth-child(3) { animation-delay: .94s; }
.ln.fase2 .ln-lado > *:nth-child(4) { animation-delay: 1.06s; }
.ln.fase2 .ln-lado > *:nth-child(5) { animation-delay: 1.18s; }
@keyframes ln-subir { to { opacity: 1; transform: none; } }
.ln-topo { position: absolute; top: 28px; left: clamp(32px, 6vw, 110px); right: 28px; display: flex; justify-content: space-between; align-items: center; }
.ln-topo img { height: 44px; }
.ln-topo .mono { color: var(--ouro); font-size: 10px; }
.ln h1 { margin: 0; color: var(--tinta); font-weight: 500; font-size: clamp(46px, 5.2vw, 92px); line-height: .92; letter-spacing: -.045em; }
.ln h1 em { letter-spacing: -.02em; }
.ln-sub { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 30px; margin-top: 30px; max-width: 520px; font-weight: 500; font-size: 15px; line-height: 1.35; letter-spacing: -.01em; }
.ln-sub p { margin: 0; }
.ln-sub p:nth-child(2) { margin-top: 36px; }
.ln form { margin: 36px 0 0; max-width: 460px; display: flex; flex-direction: column; gap: 12px; }
.ln-campo { position: relative; display: block; }
.ln-campo > span { display: block; margin: 0 0 8px 4px; color: #8b7549; font-size: 10.5px; }
.ln-campo > span i { font-style: normal; color: var(--ouro); }
.ln-campo input { width: 100%; padding: 16px 18px; border-radius: 16px; border: 1px solid rgba(176,141,87,.35); background: rgba(255,253,249,.75); color: var(--tinta); outline: none; font-size: 16px; box-shadow: 0 6px 18px -10px rgba(120,90,40,.25); transition: border-color .25s, background .25s; }
.ln-campo input::placeholder { color: rgba(43,34,24,.35); }
.ln-campo input:focus { border-color: var(--ouro); background: #fffdf9; }
.ln-mostrar { position: absolute; right: 10px; bottom: 11px; padding: 8px 10px; border: 0; background: none; color: #8b7549; cursor: pointer; font-size: 12px; }
.ln-mostrar:hover { color: var(--tinta); }
.ln-linha { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 12px; color: rgba(43,34,24,.55); margin: 2px 4px 6px; }
.ln-linha button { border: 0; background: none; padding: 0; color: var(--ouro); cursor: pointer; }
.ln-linha button:hover { text-decoration: underline; }
.ln-erro { margin: 0 4px; font-size: 13px; color: #a8553d; }
.ln-acoes { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-top: 6px; }
.ln-btn { position: relative; display: inline-flex; align-items: center; gap: 12px; padding: 15px 26px; border-radius: 999px; border: 0; background: linear-gradient(135deg, #d9bd7f, #b8954f); color: #fff; font-weight: 500; font-size: 15px; cursor: pointer; overflow: hidden; text-decoration: none; box-shadow: 0 12px 28px -12px rgba(150,110,40,.7); }
.ln-btn::before { content: ''; position: absolute; inset: 0; background: #2b2218; transform: translateY(101%); transition: transform .45s cubic-bezier(.2,.8,.2,1); border-radius: inherit; }
.ln-btn:hover::before { transform: none; }
.ln-btn > * { position: relative; }
.ln-btn .seta { transition: transform .3s; }
.ln-btn:hover .seta { transform: translateX(4px); }
.ln-btn[disabled] { opacity: .6; pointer-events: none; }
.ln-btn.vidro { background: rgba(255,253,249,.55); color: #8b7549; border: 1px solid rgba(176,141,87,.55); box-shadow: none; }
.ln-btn.vidro::before { background: #f1e4c9; }
.ln-ajuda { margin: 30px 0 0; font-size: 13px; color: rgba(43,34,24,.55); }
.ln-ajuda button { border: 0; background: none; padding: 0; cursor: pointer; color: var(--ouro); border-bottom: 1px solid rgba(176,141,87,.4); }
.ln-ajuda button:hover { color: var(--tinta); border-color: var(--tinta); }
.ln-toast { position: fixed; bottom: 22px; right: 22px; z-index: 50; max-width: 360px; padding: 14px 18px; border-radius: 16px; background: rgba(255,253,250,.97); border: 1px solid rgba(176,141,87,.45); box-shadow: 0 18px 44px -10px rgba(120,90,40,.3); color: var(--tinta); font-size: 13.5px; animation: ln-subir .4s both; opacity: 0; transform: translateY(10px); }

@media (max-width: 860px) {
  .ln { position: relative; inset: auto; min-height: 100vh; min-height: 100dvh; overflow: visible; }
  .ln:not(.fase2) { height: 100vh; height: 100dvh; overflow: hidden; }
  .ln-palco { position: fixed; height: 100%; }
  .ln.fase2 .ln-palco { position: absolute; width: 100%; bottom: auto; height: 36vh; }
  .ln-lado { position: relative; width: 100%; min-height: 100vh; justify-content: flex-start; padding: calc(36vh + 34px) 22px 40px; overflow: visible; }
  .ln-topo { top: 16px; left: 18px; right: 18px; z-index: 5; }
  .ln-topo .mono { display: none; }
  .ln-sub { grid-template-columns: 1fr; margin-top: 18px; font-size: 14px; }
  .ln-sub p:nth-child(2) { margin-top: 0; color: var(--t); }
  .ln form { margin-top: 26px; }
  .ln-acoes { flex-direction: column; align-items: stretch; }
  .ln-acoes .ln-btn { justify-content: center; }
  .ln-vinheta { background: linear-gradient(180deg, rgba(244,236,223,.4), transparent 30%, transparent 60%, #f4ecdf); }
  .ln-toast { left: 16px; right: 16px; bottom: 16px; max-width: none; }
}
@media (prefers-reduced-motion: reduce) { .ln-palco { transition: none; } .ln-lado > * { animation-duration: .01s !important; animation-delay: 0s !important; } }
`
