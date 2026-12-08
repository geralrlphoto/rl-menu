'use client'

// Card tipo telemóvel (ref. WoodNest): foto a toda a altura em tom azul-petróleo,
// borda fina; ao clicar vira em 3D e, acabada a rotação, abre a página.
// Mesmo estilo dos cards do Menu Finanças (/secao/...).
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export const CSS_CARTAO_VIRA = `
.cv{--g:#C9A84C;position:relative;height:100%;min-height:470px;perspective:1600px;cursor:pointer;outline:none;
  font-family:'Roboto Condensed',sans-serif;transition:transform .5s cubic-bezier(.2,.7,.2,1);}
.cv:hover{transform:translateY(-6px);}
.cv:focus-visible .cv-face{outline:2px solid var(--g);outline-offset:3px;}
.cv-in{position:relative;height:100%;min-height:inherit;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.2,.7,.2,1);}
.cv.virado .cv-in{transform:rotateY(180deg);}
.cv-face{position:absolute;inset:0;display:flex;flex-direction:column;border-radius:34px;padding:20px 16px 16px;overflow:hidden;isolation:isolate;
  color:#fff;backface-visibility:hidden;-webkit-backface-visibility:hidden;border:1.5px solid rgba(255,255,255,.22);background:#0c0a07;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 40px 80px -40px rgba(0,0,0,.95);transition:border-color .4s,box-shadow .4s;}
.cv-face.verso{transform:rotateY(180deg);}
.cv:hover .cv-face,.cv.destaque .cv-face{border-color:rgba(230,207,143,.6);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 40px 90px -30px rgba(201,168,76,.45);}
.cv-fundo{position:absolute;inset:0;z-index:-1;background-size:cover;background-position:center 30%;background-color:#174a5a;
  background-blend-mode:luminosity;filter:contrast(1.18) brightness(.66);transition:transform 1.2s cubic-bezier(.2,.7,.2,1);}
.cv-fundo::before{content:'';position:absolute;inset:0;mix-blend-mode:screen;
  background:radial-gradient(ellipse 70% 55% at 85% 55%,rgba(190,150,200,.22),transparent 70%),linear-gradient(180deg,rgba(20,70,90,.22),rgba(10,30,40,.1));}
.cv-fundo::after{content:'';position:absolute;inset:0;
  background:linear-gradient(180deg,rgba(8,22,30,.85) 0%,rgba(8,22,30,.35) 38%,rgba(8,22,30,.05) 58%,rgba(6,16,22,.8) 100%);}
.cv:hover .frente .cv-fundo{transform:scale(1.04);}
.verso .cv-fundo{filter:contrast(1.1) brightness(.4) blur(6px);transform:scale(1.1);}
.cv-barra{display:flex;align-items:center;justify-content:space-between;padding:0 6px;}
.cv-marca{display:flex;align-items:center;gap:9px;font-size:15px;font-weight:600;}
.cv-marca i{width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#f3e2ad,#C9A84C 55%,#7a5d22);box-shadow:0 0 14px rgba(201,168,76,.6);}
.cv-menu{display:flex;flex-direction:column;gap:4px;}
.cv-menu span{display:block;width:16px;height:1.5px;background:rgba(255,255,255,.75);}
.cv-menu span:last-child{width:10px;margin-left:auto;}
.cv-tit{margin:18px 6px 0;font-weight:300;font-size:clamp(32px,2.9vw,42px);line-height:1.02;letter-spacing:-.01em;}
.cv-tit em{font-style:normal;color:rgba(255,255,255,.42);}
.cv-sub{margin:10px 6px 0;font-size:14px;line-height:1.45;color:rgba(255,255,255,.7);}
.cv-nota{margin-top:auto;text-align:right;margin-bottom:14px;}
.cv-nota b{display:flex;justify-content:flex-end;align-items:center;gap:6px;font-size:32px;font-weight:400;line-height:1;}
.cv-nota b i{font-style:normal;color:var(--g);font-size:24px;}
.cv-nota span{font-size:15px;color:rgba(255,255,255,.8);}
.cv-btn{display:block;padding:13px;border-radius:12px;background:#fff;color:#070707;text-align:center;font-size:14px;font-weight:700;letter-spacing:.02em;transition:background .3s;}
.cv:not(.virado):hover .frente .cv-btn{background:#e6cf8f;}
.cv-num{margin:22px 6px 0;font-size:12px;letter-spacing:.28em;color:var(--g);}
.verso .cv-tit{margin-top:8px;}
.cv-caixas{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:18px 4px 0;}
.cv-caixas div{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:9px 11px;}
.cv-caixas small{display:block;font-size:11px;color:rgba(255,255,255,.4);}
.cv-caixas b{display:block;font-size:13px;font-weight:500;}
.cv-base{margin-top:auto;}
.cv-aviso{display:block;margin-top:10px;text-align:center;font-size:12px;color:rgba(255,255,255,.5);}
@media (prefers-reduced-motion:reduce){.cv-in{transition:none;}}
`

export type CartaoViraProps = {
  href: string
  foto: string
  titulo: string         // primeira linha, em branco
  titulo2?: string       // segunda linha, mais apagada
  sub: string
  nota: string           // número grande ao lado da estrela
  notaSub: string        // texto por baixo do número
  botao: string          // texto do botão branco
  caixas: { k: string; v: string }[]
  marca?: string
  destaque?: boolean
}

export default function CartaoVira(p: CartaoViraProps) {
  const [virado, setVirado] = useState(false)
  const router = useRouter()
  useEffect(() => { router.prefetch(p.href) }, [p.href, router])

  const abrir = () => {
    if (virado) return
    setVirado(true)
    window.setTimeout(() => router.push(p.href), 750)
  }

  const barra = (
    <div className="cv-barra">
      <span className="cv-marca"><i />{p.marca ?? 'RL Finanças'}</span>
      <span className="cv-menu" aria-hidden="true"><span /><span /></span>
    </div>
  )
  const titulo = <p className="cv-tit">{p.titulo}{p.titulo2 && <><br /><em>{p.titulo2}</em></>}</p>

  return (
    <div className={`cv${virado ? ' virado' : ''}${p.destaque ? ' destaque' : ''}`} role="link" tabIndex={0}
      aria-label={p.botao} onClick={abrir}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir() } }}>
      <div className="cv-in">
        <div className="cv-face frente" aria-hidden={virado}>
          <span className="cv-fundo" style={{ backgroundImage: `url(${p.foto})` }} />
          {barra}
          {titulo}
          <p className="cv-sub">{p.sub}</p>
          <div className="cv-nota"><b><i>★</i>{p.nota}</b><span>{p.notaSub}</span></div>
          <span className="cv-btn">{p.botao}</span>
        </div>
        <div className="cv-face verso" aria-hidden={!virado}>
          <span className="cv-fundo" style={{ backgroundImage: `url(${p.foto})` }} />
          {barra}
          <p className="cv-num">{p.nota}</p>
          {titulo}
          <p className="cv-sub">{p.sub}</p>
          <div className="cv-caixas">
            {p.caixas.map(c => <div key={c.k}><small>{c.k}</small><b>{c.v}</b></div>)}
          </div>
          <div className="cv-base">
            <span className="cv-btn">{p.botao} →</span>
            <span className="cv-aviso">A abrir…</span>
          </div>
        </div>
      </div>
    </div>
  )
}
