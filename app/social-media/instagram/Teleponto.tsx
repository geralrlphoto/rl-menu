'use client'

import { useEffect, useRef, useState } from 'react'

// Teleponto em ecrã inteiro: o texto vem do guião da publicação, pode ser editado
// (fica guardado neste browser) e passa sozinho à velocidade escolhida.

/** Tira as marcas de tempo «(0 a 5 s)», as aspas «» e as notas de ecrã do guião. */
export function textoDoGuiao(guiao: string[]): string {
  return guiao
    .map(l => l
      .replace(/^\s*\([^)]*\d[^)]*\)\s*/, '')
      .replace(/\s*\((no ecrã|visual)[^)]*\)/gi, '')
      .replace(/[«»]/g, '')
      .trim())
    .filter(Boolean)
    .join('\n\n')
}

/** Bloco por baixo de cada publicação: o texto pronto a ler (editável) e o botão para abrir o teleponto. */
export function TelepontoBloco({ chave, titulo, inicial }: { chave: string; titulo: string; inicial: string }) {
  const K = 'rl-teleponto-' + chave
  const [texto, setTexto] = useState(inicial)
  const [aberto, setAberto] = useState(false)
  useEffect(() => { try { const g = localStorage.getItem(K); if (g) setTexto(g) } catch {} }, [K, aberto])
  const guardar = (t: string) => { setTexto(t); try { localStorage.setItem(K, t) } catch {} }
  return (
    <div className="tpb">
      <div className="tpb-top">
        <h5>teleponto</h5>
        <button className="tpb-abrir" onClick={() => setAberto(true)}>▶ abrir teleponto</button>
        {texto !== inicial && <button className="tpb-repor" onClick={() => guardar(inicial)}>repor o guião</button>}
      </div>
      <textarea className="tpb-txt" value={texto} onChange={e => guardar(e.target.value)} rows={Math.min(12, texto.split('\n').length + 2)} />
      {aberto && <Teleponto chave={chave} titulo={titulo} inicial={inicial} ler fechar={() => setAberto(false)} />}
      <style>{`
        .tpb{margin-top:12px;padding-top:10px;border-top:1px solid rgba(201,168,76,.18)}
        .tpb-top{display:flex;align-items:center;gap:10px;margin-bottom:6px}
        .tpb h5{margin:0;font-size:10.5px;letter-spacing:.16em;color:#9a8f7e;text-transform:uppercase;font-weight:600}
        .tpb-abrir{background:#C9A84C;color:#140f08;border:0;border-radius:999px;padding:5px 14px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
        .tpb-repor{background:transparent;color:#9a8f7e;border:1px solid rgba(201,168,76,.18);border-radius:999px;padding:4px 10px;font:inherit;font-size:11px;cursor:pointer}
        .tpb-txt{width:100%;background:#0e0c0a;color:#efe7d6;border:1px solid rgba(201,168,76,.18);border-radius:8px;padding:10px 12px;font:inherit;font-size:15px;line-height:1.6;resize:vertical}
      `}</style>
    </div>
  )
}

export default function Teleponto({ chave, titulo, inicial, fechar, ler = false }: { chave: string; titulo: string; inicial: string; fechar: () => void; ler?: boolean }) {
  const K = 'rl-teleponto-' + chave
  const [texto, setTexto] = useState(inicial)
  const [aEditar, setAEditar] = useState(!ler)
  const [aCorrer, setACorrer] = useState(false)
  const [velocidade, setVelocidade] = useState(40) // píxeis por segundo
  const [tamanho, setTamanho] = useState(56)
  const [espelho, setEspelho] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try { const g = localStorage.getItem(K); if (g) setTexto(g) } catch {}
  }, [K])
  const guardar = (t: string) => { setTexto(t); try { localStorage.setItem(K, t) } catch {} }

  // passar o texto
  useEffect(() => {
    if (!aCorrer) return
    let raf = 0; let antes = performance.now()
    // posição guardada com casas decimais: o browser arredonda o scrollTop e a 40 px/s
    // cada passo (< 1 px) perdia-se e o texto nunca andava
    let pos = caixa.current?.scrollTop ?? 0
    const passo = (agora: number) => {
      const el = caixa.current
      if (el) {
        if (Math.abs(el.scrollTop - pos) > 2) pos = el.scrollTop // mexeram à mão
        pos += velocidade * (agora - antes) / 1000
        el.scrollTop = pos
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) setACorrer(false)
      }
      antes = agora; raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [aCorrer, velocidade])

  // teclas: espaço = começar/pausa, setas = velocidade, Esc = fechar
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (aEditar) { if (e.key === 'Escape') fechar(); return }
      // tira o foco do botão carregado antes: senão o espaço também "clica" nele e anula
      if (e.key === ' ') { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur?.(); if (!e.repeat) setACorrer(c => !c) }
      else if (e.key === 'ArrowUp') setVelocidade(v => Math.min(200, v + 10))
      else if (e.key === 'ArrowDown') setVelocidade(v => Math.max(10, v - 10))
      else if (e.key === 'Escape') fechar()
    }
    const solta = (e: KeyboardEvent) => { if (!aEditar && e.key === ' ') e.preventDefault() }
    window.addEventListener('keydown', k); window.addEventListener('keyup', solta)
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('keyup', solta) }
  }, [aEditar, fechar])

  const recomecar = () => { setACorrer(false); if (caixa.current) caixa.current.scrollTop = 0 }

  return (
    <div className="tp">
      <div className="tp-barra">
        <b>{titulo}</b>
        {aEditar ? <>
          <button onClick={() => guardar(inicial)}>repor o guião</button>
          <button className="on" onClick={() => { setAEditar(false); recomecar() }}>usar este texto ▶</button>
        </> : <>
          <button className="on" onClick={() => setACorrer(c => !c)}>{aCorrer ? 'pausa' : 'começar'}</button>
          <button onClick={recomecar}>do início</button>
          <label>velocidade <input type="range" min={10} max={200} step={5} value={velocidade} onChange={e => setVelocidade(+e.target.value)} /></label>
          <label>letra <input type="range" min={28} max={110} step={2} value={tamanho} onChange={e => setTamanho(+e.target.value)} /></label>
          <label><input type="checkbox" checked={espelho} onChange={e => setEspelho(e.target.checked)} /> espelho</label>
          <button onClick={() => { setACorrer(false); setAEditar(true) }}>editar texto</button>
        </>}
        <button onClick={fechar}>fechar ✕</button>
      </div>

      {aEditar
        ? <textarea className="tp-edit" value={texto} onChange={e => guardar(e.target.value)} placeholder="Escreve ou cola aqui o texto para ler." autoFocus />
        : <div ref={caixa} className="tp-ler" onClick={() => setACorrer(c => !c)} style={{ fontSize: tamanho, transform: espelho ? 'scaleX(-1)' : undefined }}>
            <div className="tp-folga" />{texto}<div className="tp-folga" />
          </div>}
      {!aEditar && <div className="tp-linha" />}
      {!aEditar && <p className="tp-ajuda">espaço ou toque = começar/pausa · setas ↑↓ = velocidade · Esc = fechar</p>}

      <style>{`
        .tp{position:fixed;inset:0;z-index:9999;background:#000;color:#fff;display:flex;flex-direction:column;font-family:'Hanken Grotesk',system-ui,sans-serif}
        .tp-barra{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 16px;background:#0e0c0a;border-bottom:1px solid rgba(201,168,76,.25);font-size:13px;color:#cfc6b4}
        .tp-barra b{color:#C9A84C;margin-right:auto;font-size:14px}
        .tp-barra button{border:1px solid rgba(201,168,76,.35);background:transparent;color:#efe7d6;border-radius:999px;padding:6px 14px;font:inherit;cursor:pointer}
        .tp-barra button.on{background:#C9A84C;color:#140f08;border-color:#C9A84C;font-weight:700}
        .tp-barra label{display:flex;align-items:center;gap:6px} .tp-barra input[type=range]{width:110px;accent-color:#C9A84C}
        .tp-edit{flex:1;margin:16px;background:#0e0c0a;color:#efe7d6;border:1px solid rgba(201,168,76,.25);border-radius:12px;padding:18px;font:inherit;font-size:20px;line-height:1.6;resize:none}
        .tp-ler{flex:1;overflow-y:auto;padding:0 8vw;line-height:1.35;font-weight:600;white-space:pre-wrap;text-align:center;cursor:pointer;scrollbar-width:none}
        .tp-ler::-webkit-scrollbar{display:none}
        .tp-folga{height:42vh}
        .tp-linha{position:fixed;left:0;right:0;top:45%;height:2px;background:rgba(201,168,76,.55);pointer-events:none}
        .tp-ajuda{position:fixed;bottom:8px;left:0;right:0;text-align:center;font-size:12px;color:#6f675a;margin:0;pointer-events:none}
      `}</style>
    </div>
  )
}
