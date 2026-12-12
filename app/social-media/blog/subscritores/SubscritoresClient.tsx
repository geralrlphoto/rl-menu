'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

type Subscriber = {
  id: string
  email: string
  status: 'active' | 'unsubscribed'
  source?: string | null
  created_at: string
  unsubscribed_at?: string | null
}

export default function SubscritoresClient() {
  const [subs, setSubs] = useState<Subscriber[]>([])
  const [loading, setLoading] = useState(true)
  const [setupHint, setSetupHint] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [adding, setAdding] = useState(false)
  const [addErr, setAddErr] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'active' | 'unsubscribed'>('all')
  const [search, setSearch] = useState('')

  // Import CSV
  const [importing, setImporting] = useState(false)
  const [importMsg, setImportMsg] = useState<string | null>(null)
  const [importProgress, setImportProgress] = useState<{ done: number; total: number } | null>(null)

  async function load() {
    setLoading(true)
    try {
      const r = await fetch('/api/blog-subscribers', { cache: 'no-store' })
      const d = await r.json()
      setSubs(Array.isArray(d?.subscribers) ? d.subscribers : [])
      if (d?.setup) setSetupHint(d.setup)
    } catch {/* ignore */}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function addSub(e: React.FormEvent) {
    e.preventDefault()
    const v = email.trim().toLowerCase()
    if (!v) return
    setAdding(true)
    setAddErr(null)
    try {
      const r = await fetch('/api/blog-subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: v, source: 'admin' }),
      })
      const d = await r.json()
      if (!d.ok) {
        setAddErr(d.error || 'Erro ao adicionar')
      } else {
        setEmail('')
        await load()
      }
    } catch (err: any) {
      setAddErr(err?.message ?? 'Erro de rede')
    }
    setAdding(false)
  }

  async function toggleStatus(s: Subscriber) {
    const next = s.status === 'active' ? 'unsubscribed' : 'active'
    try {
      await fetch(`/api/blog-subscribers/${s.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      })
      load()
    } catch {/* */}
  }

  async function removeSub(s: Subscriber) {
    if (!confirm(`Eliminar ${s.email} definitivamente?`)) return
    try {
      await fetch(`/api/blog-subscribers/${s.id}`, { method: 'DELETE' })
      load()
    } catch {/* */}
  }

  /** Extrai emails únicos de um texto/CSV. Aceita:
   *  - 1 email por linha
   *  - CSV com várias colunas (procura a coluna com formato de email)
   *  - Separadores: vírgula, ponto e vírgula, tab, nova linha */
  function extractEmails(text: string): string[] {
    const seen = new Set<string>()
    const lines = text.split(/\r?\n/)
    for (const line of lines) {
      const cells = line.split(/[,;\t]/)
      for (const cell of cells) {
        const c = cell.trim().replace(/^["']|["']$/g, '').toLowerCase()
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) {
          seen.add(c)
        }
      }
    }
    return Array.from(seen)
  }

  async function handleCsvImport(file: File) {
    setImporting(true)
    setImportMsg(null)
    setImportProgress(null)
    try {
      const text = await file.text()
      const emails = extractEmails(text)
      if (emails.length === 0) {
        setImportMsg('Nenhum email válido encontrado no ficheiro.')
        setImporting(false)
        return
      }
      setImportProgress({ done: 0, total: emails.length })
      let success = 0
      let errors = 0
      for (let i = 0; i < emails.length; i++) {
        try {
          const r = await fetch('/api/blog-subscribers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: emails[i], source: 'import' }),
          })
          const d = await r.json()
          if (d.ok) success++
          else errors++
        } catch { errors++ }
        setImportProgress({ done: i + 1, total: emails.length })
      }
      setImportMsg(
        `✓ Importação concluída: ${success} guardados, ${errors} erros (de ${emails.length} emails detectados).`,
      )
      await load()
    } catch (e: any) {
      setImportMsg(`Erro: ${e?.message ?? 'desconhecido'}`)
    }
    setImporting(false)
    setImportProgress(null)
  }

  function exportCsv() {
    const visible = filteredSubs
    if (!visible.length) return
    const header = ['email', 'status', 'source', 'created_at', 'unsubscribed_at']
    const rows = visible.map(s => [
      s.email,
      s.status,
      s.source ?? '',
      s.created_at,
      s.unsubscribed_at ?? '',
    ])
    const csv = [header, ...rows]
      .map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `blog-subscribers-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const filteredSubs = useMemo(() => {
    return subs.filter(s => {
      if (filter !== 'all' && s.status !== filter) return false
      if (search && !s.email.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [subs, filter, search])

  const stats = useMemo(() => ({
    total: subs.length,
    active: subs.filter(s => s.status === 'active').length,
    unsubscribed: subs.filter(s => s.status === 'unsubscribed').length,
  }), [subs])

  return (
    <>
      <header className="cv-top">
        <div className="cv-brand">
          <span className="cv-logo">✉</span>
          <div>
            <h1>Subscritores</h1>
            <p><b>Blog</b></p>
          </div>
        </div>
        <div className="cv-sp" />
        <Link href="/social-media/blog" className="cv-btn">Voltar ao blog</Link>
      </header>

      <div className="sub-topo">
        <section className="cv-panel sub-nums">
          {([['Total', stats.total], ['Ativos', stats.active], ['Cancelados', stats.unsubscribed]] as const).map(([l, v]) =>
            <div key={l} className="cv-tile"><p className="cv-tl">{l}</p><p className="cv-tv">{v}</p></div>)}
        </section>
        <section className="cv-panel">
          <h2 className="cv-h2">Adicionar subscritor</h2>
          <form onSubmit={addSub} className="bl-junta">
            <input type="email" required aria-label="Email" placeholder="email@exemplo.com" value={email} onChange={e => setEmail(e.target.value)} className="bl-campo" />
            <button type="submit" disabled={adding || !email.trim()} className="cv-btn ouro">{adding ? 'A adicionar…' : 'Adicionar'}</button>
          </form>
          {addErr && <p className="bl-erro" role="alert">{addErr}</p>}
        </section>
      </div>

      <section className="cv-filtros sub-barra">
        <div className="cv-chips">
          {(['all', 'active', 'unsubscribed'] as const).map(f => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`cv-chip ${filter === f ? 'on' : ''}`}>
              {f === 'all' ? 'Todos' : f === 'active' ? 'Ativos' : 'Cancelados'}
            </button>
          ))}
        </div>
        <input type="search" aria-label="Procurar email" placeholder="Procurar email…" value={search} onChange={e => setSearch(e.target.value)} className="bl-campo" />
        <label className={`cv-btn ${importing ? 'a-importar' : ''}`}>
          {importing ? importProgress ? `A importar ${importProgress.done}/${importProgress.total}…` : 'A preparar…' : 'Importar CSV'}
          <input
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            disabled={importing}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleCsvImport(f)
              e.target.value = ''
            }}
            style={{ display: 'none' }}
          />
        </label>
        <button type="button" onClick={exportCsv} disabled={!filteredSubs.length} className="cv-btn">Exportar CSV</button>
      </section>
      {importMsg && <p className="bl-nota sub-msg" role="status">{importMsg}</p>}

      {/* Tabela */}
      <section className="cv-panel sub-list">
        {setupHint && (
          <div className="sub-setup">
            <strong>Falta preparar a base de dados:</strong> {setupHint.slice(0, 300)}
          </div>
        )}

        {loading ? (
          <p className="cv-vazio">A carregar…</p>
        ) : filteredSubs.length === 0 ? (
          <p className="cv-vazio">
            {subs.length === 0
              ? 'Sem subscritores ainda. Adiciona o primeiro no formulário acima ou importa um CSV/TXT com emails.'
              : 'Nenhum subscritor corresponde aos filtros.'}
          </p>
        ) : (
          <table className="sub-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Email</th>
                <th>Estado</th>
                <th>Origem</th>
                <th>Subscrito em</th>
                <th>Cancelado em</th>
                <th><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {filteredSubs.map((s, i) => (
                <tr key={s.id} className={s.status === 'unsubscribed' ? 'is-off' : ''}>
                  <td className="sub-num">{String(i + 1).padStart(3, '0')}</td>
                  <td className="sub-email">{s.email}</td>
                  <td>
                    <span className={`bl-est ${s.status === 'active' ? 'ok' : 'nao'}`}>
                      {s.status === 'active' ? 'Ativo' : 'Cancelado'}
                    </span>
                  </td>
                  <td className="sub-src">{s.source ?? ''}</td>
                  <td className="sub-date">{formatDate(s.created_at)}</td>
                  <td className="sub-date">{s.unsubscribed_at ? formatDate(s.unsubscribed_at) : ''}</td>
                  <td className="sub-actions">
                    <button type="button" onClick={() => toggleStatus(s)} className="sub-act">
                      {s.status === 'active' ? 'Cancelar' : 'Reativar'}
                    </button>
                    <button type="button" onClick={() => removeSub(s)} className="sub-act sub-act--danger">
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <p className="bl-nota sub-msg">
        Esta página guarda a lista, não envia emails. Para enviar uma newsletter, exporta o CSV e usa a tua ferramenta de envio.
        Ao importar, os emails podem vir um por linha ou separados por vírgulas, e os repetidos são ignorados.
      </p>
    </>
  )
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso)
    return d.toLocaleString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}
