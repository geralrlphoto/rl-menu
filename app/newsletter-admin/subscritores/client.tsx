'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Moldura from '../Moldura'

const ESTADO: Record<string, string> = { active: 'Ativo', pending: 'Por confirmar', unsubscribed: 'Cancelado', bounced: 'Email devolvido', complained: 'Marcou como spam' }
const PLURAL: Record<string, string> = { active: 'Ativos', pending: 'Por confirmar', unsubscribed: 'Cancelados', bounced: 'Devolvidos' }
const ORIGEM: Record<string, string> = { 'import-crm': 'CRM', 'import-notion': 'Notion', admin: 'Adicionado à mão', site: 'Site', landing: 'Site' }

export default function SubscribersClient({ initial }: { initial: any[] }) {
  const router = useRouter()
  const [subs, setSubs] = useState(initial)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [adding, setAdding] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [newNome, setNewNome] = useState('')
  const [importing, setImporting] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)

  const filtered = useMemo(() => {
    return subs.filter(s => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (search && !(s.email?.toLowerCase().includes(search.toLowerCase()) || s.nome?.toLowerCase().includes(search.toLowerCase()))) return false
      return true
    })
  }, [subs, search, statusFilter])

  const counts = useMemo(() => ({
    all: subs.length,
    active: subs.filter(s => s.status === 'active').length,
    pending: subs.filter(s => s.status === 'pending').length,
    unsubscribed: subs.filter(s => s.status === 'unsubscribed').length,
    bounced: subs.filter(s => s.status === 'bounced').length,
  }), [subs])

  async function addSubscriber() {
    if (!newEmail) return
    setAdding(true)
    try {
      const r = await fetch('/api/newsletter-subscriber-add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newEmail, nome: newNome, skip_confirmation: true }),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error)
      setSubs([data.subscriber, ...subs])
      setNewEmail(''); setNewNome('')
    } catch (e: any) {
      alert('Erro: ' + e.message)
    } finally {
      setAdding(false)
    }
  }

  async function importFromEvents(source: 'supabase' | 'notion') {
    setImporting(true)
    setImportResult(null)
    try {
      const url = source === 'notion' ? '/api/newsletter-import-notion' : '/api/newsletter-import-noivos'
      const r = await fetch(url, { method: 'POST' })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error)
      setImportResult(data)
      router.refresh()
    } catch (e: any) {
      alert('Erro: ' + e.message)
    } finally {
      setImporting(false)
    }
  }

  async function deleteSubscriber(id: string) {
    if (!confirm('Remover este subscritor?')) return
    try {
      await fetch(`/api/newsletter-subscriber-delete?id=${id}`, { method: 'DELETE' })
      setSubs(subs.filter(s => s.id !== id))
    } catch (e: any) {
      alert(e.message)
    }
  }

  return (
    <Moldura titulo="Subscritores" sub={<b>Newsletter</b>} acoes={<>
      <Link href="/newsletter-admin" className="cv-btn">Voltar às newsletters</Link>
      <button type="button" className="cv-btn" aria-expanded={showImport} onClick={() => setShowImport(!showImport)}>{showImport ? 'Fechar importação' : 'Importar noivos'}</button>
    </>}>
      {showImport && (
        <section className="cv-panel nl-bloco">
          <h2 className="cv-h2">Importar emails dos noivos</h2>
          <p className="nl-nota">Junta à lista, já como ativos, os emails dos casais que tens guardados. Não é enviado nenhum email de confirmação, por isso conta com o consentimento que já te deram como clientes.</p>
          <div className="nl-botoes">
            <button type="button" onClick={() => importFromEvents('notion')} disabled={importing} className="cv-btn ouro">{importing ? 'A importar…' : 'Importar do Notion'}</button>
            <button type="button" onClick={() => importFromEvents('supabase')} disabled={importing} className="cv-btn">{importing ? 'A importar…' : 'Importar do CRM e portais'}</button>
          </div>
          {importResult && (
            <p className="nl-aviso" role="status">
              Importação completa: {importResult.imported} novos, {importResult.skipped} já existiam, {importResult.total_found} emails encontrados
              {importResult.pages_scanned && <>, {importResult.pages_scanned} eventos lidos</>}.
            </p>
          )}
        </section>
      )}

      <section className="cv-panel nl-bloco">
        <h2 className="cv-h2">Adicionar subscritor</h2>
        <form className="nl-junta" onSubmit={e => { e.preventDefault(); addSubscriber() }}>
          <input type="email" required aria-label="Email" placeholder="email@exemplo.com" value={newEmail} onChange={e => setNewEmail(e.target.value)} className="nl-campo" />
          <input aria-label="Nome" placeholder="Nome (opcional)" value={newNome} onChange={e => setNewNome(e.target.value)} className="nl-campo" />
          <button type="submit" disabled={adding || !newEmail} className="cv-btn ouro">{adding ? 'A adicionar…' : 'Adicionar'}</button>
        </form>
      </section>

      <section className="cv-filtros nl-barra">
        <div className="cv-chips">
          {(['all', 'active', 'pending', 'unsubscribed', 'bounced'] as const).map(s => (
            <button key={s} type="button" aria-pressed={statusFilter === s} onClick={() => setStatusFilter(s)} className={`cv-chip ${statusFilter === s ? 'on' : ''}`}>
              {s === 'all' ? 'Todos' : PLURAL[s]} <b>{counts[s]}</b>
            </button>
          ))}
        </div>
        <input type="search" aria-label="Procurar email ou nome" placeholder="Procurar email ou nome…" value={search} onChange={e => setSearch(e.target.value)} className="nl-campo" />
      </section>

      <section className="cv-panel">
        {filtered.length === 0 ? <p className="cv-vazio">Nenhum subscritor com este filtro.</p> : (
          <table className="nl-tabela">
            <thead><tr><th>Email</th><th>Nome</th><th>Estado</th><th>Origem</th><th>Desde</th><th><span className="sr-only">Ações</span></th></tr></thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id}>
                  <td className="email">{s.email}</td>
                  <td className="nome">{s.nome}</td>
                  <td><span className={`nl-est ${s.status === 'active' ? 'ok' : s.status === 'pending' ? '' : 'nao'}`}>{ESTADO[s.status] ?? s.status}</span></td>
                  <td className="leve origem">{ORIGEM[s.source] ?? s.source}</td>
                  <td className="leve">{new Date(s.created_at).toLocaleDateString('pt-PT', { timeZone: 'Europe/Lisbon' })}</td>
                  <td className="acao"><button type="button" onClick={() => deleteSubscriber(s.id)}>Remover</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Moldura>
  )
}
