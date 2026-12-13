'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Prompter } from './GuioesClient'
import { CATEGORIAS, DICAS_STORIES, STORIES, type Categoria, type Story } from './_data/stories'

/* ============================================================
   Stories de 1 minuto: negócio, empreendedorismo e confiança.
   Lista por categoria + palco com gancho, guião, sticker e nota.
   Reutiliza o modo teleponto dos 12 meses.
   ============================================================ */

const PALAVRAS_POR_SEG = 2.5

function textoCompleto(s: Story): string {
  return [s.gancho, ...s.teleponto.map(p => p.text ?? '')].join('\n\n')
}

export default function StoriesClient() {
  const [cat, setCat]           = useState<Categoria | 'todas'>('todas')
  const [sel, setSel]           = useState<string>(STORIES[0].id)
  const [prompter, setPrompter] = useState(false)
  const [copiado, setCopiado]   = useState(false)
  const [usadas, setUsadas]     = useState<Set<string>>(new Set())
  const palcoRef = useRef<HTMLElement>(null)

  // Uma leitura por abertura da página
  useEffect(() => {
    fetch('/api/stories-utilizadas')
      .then(r => r.json())
      .then(j => setUsadas(new Set(j.ids ?? [])))
      .catch(() => {})
  }, [])

  async function alternarUsada(id: string) {
    const utilizada = !usadas.has(id)
    const antes = usadas
    const nova = new Set(usadas)
    if (utilizada) nova.add(id); else nova.delete(id)
    setUsadas(nova)
    try {
      const r = await fetch('/api/stories-utilizadas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, utilizada }),
      })
      if (!r.ok) throw new Error()
    } catch { setUsadas(antes) }
  }

  const lista = useMemo(
    () => (cat === 'todas' ? STORIES : STORIES.filter(s => s.categoria === cat)),
    [cat],
  )
  const story = STORIES.find(s => s.id === sel)!
  const nPal = textoCompleto(story).split(/\s+/).filter(Boolean).length
  const segs = Math.round(nPal / PALAVRAS_POR_SEG)

  function escolher(id: string) {
    setSel(id)
    requestAnimationFrame(() =>
      palcoRef.current?.scrollIntoView({ behavior: 'smooth', block: window.innerWidth > 1100 ? 'nearest' : 'start' }),
    )
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(textoCompleto(story))
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1800)
    } catch { /* sem permissão de clipboard */ }
  }

  return (
    <>
      <header className="dm-tit">
        <h2 className="cv-h2">Stories de 1 minuto<small>{STORIES.length}</small></h2>
        <p className="pv-nota">Temas sobre negócio, empreendedorismo e confiança, fora do calendário. Um minuto, a olhar para a lente, sem produção.</p>
      </header>

      <div className="dm-stories">
        <section className="cv-panel dm-temas">
          <div className="pv-bts">
            <button type="button" aria-pressed={cat === 'todas'} className={`cv-chip${cat === 'todas' ? ' on' : ''}`} onClick={() => setCat('todas')}>Todas<b>{STORIES.length}</b></button>
            {CATEGORIAS.map(c => (
              <button key={c} type="button" aria-pressed={cat === c} className={`cv-chip${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>{c}<b>{STORIES.filter(s => s.categoria === c).length}</b></button>
            ))}
          </div>
          <div className="dm-rolo">
            {lista.map(s => (
              <button key={s.id} type="button" aria-pressed={s.id === sel} className={s.id === sel ? 'on' : ''} onClick={() => escolher(s.id)}>
                <strong>{s.titulo}</strong>
                <small>{s.categoria}{usadas.has(s.id) && <span className="bom"> · Utilizada</span>}</small>
              </button>
            ))}
          </div>
        </section>

        <article ref={palcoRef} className="cv-panel dm-story">
          <div>
            <p className="pv-nota">{story.categoria} · {nPal} palavras, cerca de {segs} segundos</p>
            <h3>{story.titulo}</h3>
          </div>
          <div className="pv-bts">
            <button type="button" className="cv-btn ouro" onClick={() => setPrompter(true)}>Abrir teleponto</button>
            <button type="button" className="cv-btn" onClick={copiar}>{copiado ? 'Copiado' : 'Copiar texto'}</button>
            <button type="button" aria-pressed={usadas.has(story.id)} className={`cv-btn${usadas.has(story.id) ? ' usada' : ''}`} onClick={() => alternarUsada(story.id)}>
              {usadas.has(story.id) ? '✓ Já utilizada' : 'Marcar como utilizada'}
            </button>
          </div>
          <div className="dm-gancho"><p className="pv-etq">Gancho, primeiros 3 segundos</p><p>{story.gancho}</p></div>
          <div className="dm-texto">{story.teleponto.map((par, i) => <p key={i}>{par.text}</p>)}</div>
          <dl>
            <div><dt>Sticker</dt><dd>{story.sticker}</dd></div>
            <div><dt>Como gravar</dt><dd>{story.nota}</dd></div>
          </dl>
        </article>
      </div>

      <section className="cv-panel">
        <h2 className="pv-h3">Como gravar as stories</h2>
        <ul className="dm-lista colunas">{DICAS_STORIES.map(t => <li key={t}>{t}</li>)}</ul>
      </section>

      {prompter && (
        <Prompter
          guiao={{ teleponto: [{ text: story.gancho }, ...story.teleponto] }}
          onClose={() => setPrompter(false)}
        />
      )}
    </>
  )
}
