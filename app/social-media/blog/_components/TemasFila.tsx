'use client'

/* ============================================================
   Temas para escrever — o Rui escolhe os temas, o Claude escreve.
   Cada tema fica "Por escrever" até o Claude criar o artigo
   (pedido "blog" no chat ou tarefa agendada), que aparece em
   rascunho na lista abaixo, já com o código pronto.
   ============================================================ */

import { useEffect, useState } from 'react'

type Tema = {
  id: string
  tema: string
  categoria: string | null
  status: 'pendente' | 'escrito'
  article_id?: string | null
  artigo?: { title: string } | null
  created_at: string
}

type Props = {
  themes: Array<{ key: string; label: string }>
  onChange?: () => void
}

export default function TemasFila({ themes }: Props) {
  const [temas, setTemas] = useState<Tema[]>([])
  const [texto, setTexto] = useState('')
  const [categoria, setCategoria] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function carregar() {
    try {
      const r = await fetch('/api/blog-temas', { cache: 'no-store' })
      const d = await r.json()
      setTemas(Array.isArray(d?.temas) ? d.temas : [])
    } catch {/* */}
  }
  useEffect(() => { carregar() }, [])

  async function adicionar(e?: React.FormEvent) {
    e?.preventDefault()
    const tema = texto.trim() || (categoria ? `Tema livre: ${themes.find(t => t.key === categoria)?.label ?? categoria}` : '')
    if (!tema) { setErro('Escreve o tema ou escolhe uma categoria.'); return }
    setBusy(true); setErro(null)
    try {
      const r = await fetch('/api/blog-temas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tema, categoria }),
      })
      const d = await r.json()
      if (!d?.ok) setErro(d?.error ?? 'Não foi possível guardar.')
      else { setTexto(''); setCategoria(null); setTemas(prev => [d.tema, ...prev]) }
    } catch { setErro('Erro de rede.') }
    setBusy(false)
  }

  async function remover(id: string) {
    setTemas(prev => prev.filter(t => t.id !== id))
    await fetch(`/api/blog-temas?id=${id}`, { method: 'DELETE' }).catch(() => {})
  }

  const pendentes = temas.filter(t => t.status === 'pendente')
  const escritos = temas.filter(t => t.status === 'escrito').slice(0, 5)
  const nome = (t: string) => t.charAt(0) + t.slice(1).toLowerCase()
  const label = (k: string | null) => (k ? nome(themes.find(t => t.key === k)?.label ?? k) : null)

  return (
    <section className="cv-panel bl-temas">
      <div>
        <h2 className="cv-h2">Temas para escrever</h2>
        <p className="bl-nota">Escolhe os temas e o Claude escreve os artigos, que aparecem em baixo como rascunho, já com o código para o site. Para escrever agora, diz <b>«blog»</b> no chat do Claude.</p>
        <form onSubmit={adicionar}>
          <div className="cv-chips">
            {themes.map(t => (
              <button key={t.key} type="button" aria-pressed={categoria === t.key} className={`cv-chip ${categoria === t.key ? 'on' : ''}`}
                onClick={() => setCategoria(c => (c === t.key ? null : t.key))}>{nome(t.label)}</button>
            ))}
          </div>
          <div className="bl-junta">
            <input className="bl-campo" aria-label="Tema" value={texto} onChange={e => setTexto(e.target.value)} maxLength={300}
              placeholder="Escreve um tema, ou escolhe só a categoria" />
            <button type="submit" className="cv-btn ouro" disabled={busy}>{busy ? 'A guardar…' : 'Adicionar'}</button>
          </div>
          {erro && <p className="bl-erro" role="alert">{erro}</p>}
        </form>
      </div>

      <ul>
        {pendentes.map(t => (
          <li key={t.id}>
            <span><small className="por">Por escrever{label(t.categoria) && ` · ${label(t.categoria)}`}</small>{t.tema}</span>
            <button type="button" className="bl-x" onClick={() => remover(t.id)} aria-label="Remover tema">✕</button>
          </li>
        ))}
        {escritos.map(t => (
          <li key={t.id}>
            <span><small>Escrito · {t.tema}</small>{t.artigo?.title}</span>
            {t.article_id && <a href={`#artigo-${t.article_id}`}>Abrir</a>}
          </li>
        ))}
        {temas.length === 0 && <li className="cv-vazio">Sem temas na fila.</li>}
      </ul>
    </section>
  )
}
