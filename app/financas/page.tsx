'use client'

// Pagamentos dos noivos em vidro (mesmo sistema do CRM, das Tarefas e do Menu Finanças).
// Duas listas: "Por confirmar" (novas entradas) e "Confirmados". Um pagamento só passa a
// confirmado quando o confirmamos aqui. Todos os campos se editam na própria linha.
import { useEffect, useState, useRef, useCallback, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import RailCrm from '../crm/RailCrm'
import { CAPA_FINANCAS } from '../secao/[id]/menusVidro'
import '../crm/crm-vidro.css'
import './financas.css'

type Pagamento = {
  id: string
  nome_noivos: string
  referencia: string
  data_casamento: string | null
  data_pagamento: string | null
  fase_pagamento: string[]
  metodo_pagamento: string[]
  valor_liquidado: number | null
  atualizado: boolean
  confirmado: boolean
  confirmado_em: string | null
  criado_em: string | null
  comprovativo_url: string | null
  notas: string | null
}
type DataBase = 'pagamento' | 'casamento'
type Guardar = (field: string, val: unknown) => Promise<boolean>

const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
const MESES_LONGOS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']
const POR_PAGINA = 30

// Valor que se grava → nome que se vê
const FASES: Array<[string, string]> = [['ADJUDICAÇÃO', 'Adjudicação'], ['REFORÇO', 'Reforço'], ['FINAL', 'Final']]
const METODOS: Array<[string, string]> = [['NUMERÁRIO', 'Numerário'], ['TRANSFERENCIA', 'Transferência'], ['MBWAY', 'MB WAY']]

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const eur = (n: number) => `${n.toLocaleString('pt-PT', { minimumFractionDigits: 0, maximumFractionDigits: 2, useGrouping: 'always' } as Intl.NumberFormatOptions)} €`
function fmt(d: string | null) {
  if (!d) return ''
  const dt = new Date(d.split('T')[0] + 'T00:00:00')
  return isNaN(dt.getTime()) ? '' : `${String(dt.getDate()).padStart(2, '0')} ${MESES[dt.getMonth()]} ${dt.getFullYear()}`
}

async function patchRow(id: string, field: string, value: unknown): Promise<boolean> {
  try {
    const res = await fetch(`/api/pagamentos-noivos/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    })
    const data = await res.json()
    return res.ok && !data.error
  } catch { return false }
}

// ── Campo que se edita ao clicar ───────────────────────────────────────────────
function Campo({ value, field, nome, vazio, guardar, type = 'text', className = '' }: {
  value: string | number | null; field: string; nome: string; vazio: string
  guardar: Guardar; type?: 'text' | 'number' | 'date'; className?: string
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (editing) ref.current?.focus() }, [editing])

  const original = type === 'date' ? String(value ?? '').split('T')[0] : String(value ?? '')

  async function save() {
    setEditing(false)
    if (draft === original) return
    setSaving(true)
    await guardar(field, type === 'number' ? (draft === '' ? null : Number(draft)) : (draft || null))
    setSaving(false)
  }

  if (editing) return (
    <input ref={ref} type={type} step={type === 'number' ? 'any' : undefined} value={draft} aria-label={nome}
      onChange={e => setDraft(e.target.value)} onBlur={save}
      onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false) }}
      className={`pg-input ${className}`} />
  )
  const texto = type === 'date' ? fmt(value as string | null) : type === 'number' && value !== null ? eur(Number(value)) : String(value ?? '')
  return (
    <button type="button" onClick={() => { setDraft(original); setEditing(true) }} title={`Editar ${nome.toLowerCase()}`}
      className={`pg-campo ${className}${texto ? '' : ' vazio'}${saving ? ' a-guardar' : ''}`}>{texto || vazio}</button>
  )
}

// ── Fase e método: uma escolha ─────────────────────────────────────────────────
function Escolha({ value, field, nome, vazio, opcoes, guardar }: {
  value: string[]; field: string; nome: string; vazio: string; opcoes: Array<[string, string]>; guardar: Guardar
}) {
  const [saving, setSaving] = useState(false)
  // Há registos antigos escritos de outra forma ("MBWay", "Transferência"): contam como o mesmo
  const limpo = value.map(v => opcoes.find(([o]) => norm(o) === norm(v))?.[0] ?? v)
  const atual = limpo.join(' + ')
  const conhecido = !atual || opcoes.some(([o]) => o === atual)
  return (
    <select aria-label={nome} value={atual} disabled={saving} className={`pg-escolha${atual ? '' : ' vazio'}`}
      onChange={async e => { setSaving(true); await guardar(field, e.target.value ? [e.target.value] : []); setSaving(false) }}>
      <option value="">{vazio}</option>
      {!conhecido && <option value={atual}>{limpo.map(v => opcoes.find(([o]) => o === v)?.[1] ?? (v.length > 20 ? 'Desconhecido' : v)).join(' + ')}</option>}
      {opcoes.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
    </select>
  )
}

function Linha({ row, guardar, confirmar, apagar, abrirFicha }: {
  row: Pagamento; guardar: Guardar
  confirmar: (valor: boolean) => Promise<void>; apagar: () => Promise<void>; abrirFicha: () => Promise<void>
}) {
  const [ocupado, setOcupado] = useState(false)
  const [aApagar, setAApagar] = useState(false)
  const fazer = async (f: () => Promise<void>) => { setOcupado(true); await f(); setOcupado(false) }

  return (
    <li className="pg-linha">
      <div className="pg-quem">
        <Campo value={row.nome_noivos} field="nome_noivos" nome="Nome dos noivos" vazio="Sem nome" guardar={guardar} className="pg-nome" />
        <span className="pg-ref">
          <Campo value={row.referencia} field="referencia" nome="Referência" vazio="Sem referência" guardar={guardar} />
          {row.referencia && <button type="button" className="pg-ficha" disabled={ocupado} onClick={() => fazer(abrirFicha)} title="Abrir a ficha do cliente">Ficha ↗</button>}
        </span>
      </div>
      <div className="pg-c-cas"><small>Casamento</small><Campo value={row.data_casamento} field="data_casamento" nome="Data do casamento" vazio="Sem data" type="date" guardar={guardar} /></div>
      <div className="pg-c-pag"><small>Pagamento</small><Campo value={row.data_pagamento} field="data_pagamento" nome="Data do pagamento" vazio="Sem data" type="date" guardar={guardar} /></div>
      <div className="pg-c-fase"><small>Fase</small><Escolha value={row.fase_pagamento} field="fase_pagamento" nome="Fase" vazio="Sem fase" opcoes={FASES} guardar={guardar} /></div>
      <div className="pg-c-met"><small>Método</small><Escolha value={row.metodo_pagamento} field="metodo_pagamento" nome="Método" vazio="Sem método" opcoes={METODOS} guardar={guardar} /></div>
      <div className="pg-c-valor"><Campo value={row.valor_liquidado} field="valor_liquidado" nome="Valor" vazio="Sem valor" type="number" guardar={guardar} className="pg-valor" /></div>
      <div className="pg-fim">
        {aApagar ? (
          <>
            <span className="pg-pergunta">Apagar de vez?</span>
            <button type="button" className="pg-bt mau" disabled={ocupado} onClick={() => fazer(apagar)}>Apagar</button>
            <button type="button" className="pg-bt" onClick={() => setAApagar(false)}>Não</button>
          </>
        ) : (
          <>
            {row.comprovativo_url && <a href={row.comprovativo_url} target="_blank" rel="noopener noreferrer" className="pg-comp">Comprovativo ↗</a>}
            {row.confirmado ? (
              <>
                {!row.comprovativo_url && row.confirmado_em && <span className="pg-ok">Confirmado a {fmt(row.confirmado_em).slice(0, 6)}</span>}
                <button type="button" className="pg-bt" disabled={ocupado} onClick={() => fazer(() => confirmar(false))} title={row.confirmado_em ? `Confirmado a ${fmt(row.confirmado_em)}. Volta a Por confirmar` : 'Volta a Por confirmar'}>Anular</button>
              </>
            ) : (
              <>
                {!row.comprovativo_url && <span className="pg-ok">Sem ficheiro</span>}
                <button type="button" className="pg-bt ouro" disabled={ocupado} onClick={() => fazer(() => confirmar(true))}>{ocupado ? 'Um momento…' : 'Confirmar'}</button>
              </>
            )}
            <button type="button" className="pg-lixo" onClick={() => setAApagar(true)} title="Apagar" aria-label={`Apagar pagamento de ${row.nome_noivos}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></svg>
            </button>
          </>
        )}
      </div>
    </li>
  )
}

function FinancasPageInner() {
  const [rows, setRows] = useState<Pagamento[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [search, setSearch] = useState('')
  const [base, setBase] = useState<DataBase>('pagamento')
  const [ano, setAno] = useState('')
  const [mes, setMes] = useState<number | null>(null)
  const [quantos, setQuantos] = useState(POR_PAGINA)
  const router = useRouter()
  const refFilter = useSearchParams().get('ref') ?? ''

  const loadRows = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    else setRefreshing(true)
    try {
      const d = await fetch('/api/pagamentos-noivos').then(r => r.json())
      if (d.error) { setError(d.error); return }
      setRows(d.rows) // substitui sempre, nunca duplica
      setError('')
    } catch { setError('Não consegui ligar. Carrega em Atualizar para tentar outra vez.') }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => { loadRows() }, [loadRows])
  useEffect(() => { setQuantos(POR_PAGINA) }, [search, base, ano, mes, refFilter])
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 6000)
    return () => clearTimeout(t)
  }, [aviso])

  const dataDe = (r: Pagamento) => (base === 'pagamento' ? r.data_pagamento : r.data_casamento) ?? ''
  const anos = Array.from(new Set(rows.map(r => dataDe(r).slice(0, 4)).filter(Boolean))).sort().reverse()

  const q = norm(search.trim())
  const filteredRows = rows.filter(r => {
    if (refFilter && r.referencia?.toLowerCase() !== refFilter.toLowerCase()) return false
    const d = dataDe(r)
    if (ano && d.slice(0, 4) !== ano) return false
    if (mes !== null && Number(d.slice(5, 7)) !== mes + 1) return false
    if (!q) return true
    return [
      r.nome_noivos, r.referencia, fmt(r.data_casamento), fmt(r.data_pagamento), r.data_casamento, r.data_pagamento,
      ...r.fase_pagamento, ...r.metodo_pagamento, r.valor_liquidado,
    ].some(c => norm(String(c ?? '')).includes(q))
  })

  const porConfirmar = filteredRows.filter(r => !r.confirmado)
    .sort((a, b) => (b.criado_em ?? '').localeCompare(a.criado_em ?? ''))
  const confirmados = filteredRows.filter(r => r.confirmado)
    .sort((a, b) => (b.data_pagamento ?? '').localeCompare(a.data_pagamento ?? ''))
  const soma = (l: Pagamento[]) => eur(l.reduce((s, r) => s + Number(r.valor_liquidado ?? 0), 0))
  const filtrosAtivos = !!(q || ano || mes !== null)
  const limpar = () => { setSearch(''); setAno(''); setMes(null) }

  async function guardar(id: string, field: string, val: unknown) {
    const ok = await patchRow(id, field, val)
    if (ok) setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: val } : r))
    else setAviso('A alteração não ficou guardada. Tenta outra vez.')
    return ok
  }

  async function confirmar(row: Pagamento, valor: boolean) {
    const ok = await patchRow(row.id, 'confirmado', valor)
    if (ok) setRows(prev => prev.map(x => x.id === row.id ? { ...x, confirmado: valor, confirmado_em: valor ? new Date().toISOString() : null } : x))
    else setAviso(`O pagamento de ${row.nome_noivos} não ficou ${valor ? 'confirmado' : 'anulado'}. Tenta outra vez.`)
  }

  async function addRow() {
    setAdding(true)
    try {
      const d = await fetch('/api/pagamentos-noivos', { method: 'POST' }).then(r => r.json())
      if (!d.row) throw new Error()
      limpar() // senão um filtro ativo podia esconder a linha nova
      setRows(prev => [...prev, { ...d.row, confirmado: false, confirmado_em: null, criado_em: new Date().toISOString(), comprovativo_url: null, notas: null }])
      document.getElementById('por-confirmar')?.scrollIntoView({ behavior: 'smooth' })
    } catch { setAviso('Não consegui criar o registo. Tenta outra vez.') }
    setAdding(false)
  }

  async function deleteRow(id: string) {
    const ok = await fetch(`/api/pagamentos-noivos/${id}`, { method: 'DELETE' }).then(r => r.ok).catch(() => false)
    if (ok) setRows(prev => prev.filter(r => r.id !== id))
    else setAviso('O pagamento não foi apagado. Tenta outra vez.')
  }

  async function abrirFicha(referencia: string) {
    const d = await fetch(`/api/eventos-by-ref?ref=${encodeURIComponent(referencia)}`).then(r => r.json()).catch(() => ({}))
    if (d.id) router.push(`/eventos-2026/${d.id}`)
    else setAviso(`Não encontrei nenhum evento com a referência ${referencia}.`)
  }

  const periodo = ano || mes !== null ? `${mes !== null ? MESES_LONGOS[mes] : ''} ${ano}`.trim() : 'Todos os meses'
  const lista = (l: Pagamento[]) => (
    <ul className="cv-panel pg-lista">
      {l.map(r => (
        <Linha key={r.id} row={r} guardar={(f, v) => guardar(r.id, f, v)} confirmar={v => confirmar(r, v)}
          apagar={() => deleteRow(r.id)} abrirFicha={() => abrirFicha(r.referencia)} />
      ))}
    </ul>
  )

  return (
    <main className="crm-v ft pg">
      <div className="pg-fundo" aria-hidden />
      <RailCrm ativo="/financas" itens={CAPA_FINANCAS.rail} />
      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo" aria-hidden>✳</span>
            <div><h1>Pagamentos</h1><p>Finanças · <b>Noivos</b></p></div>
          </div>
          <span className="cv-sp" />
          <button type="button" className="cv-btn" onClick={() => loadRows(true)} disabled={refreshing}>{refreshing ? 'A atualizar…' : 'Atualizar'}</button>
          <button type="button" className="cv-btn" onClick={addRow} disabled={adding}>{adding ? 'A criar…' : 'Novo registo'}</button>
          <Link href="/registar-pagamento" className="cv-btn ouro">Registar pagamento</Link>
        </header>

        <div className="pg-abre">
          <section className="ft-hero">
            <h2>O que os noivos já pagaram</h2>
            <p>As novas entradas ficam por confirmar até as validarmos aqui. Só os pagamentos confirmados contam no portal dos noivos.</p>
          </section>
          {!loading && !error && (
            <aside className="cv-panel pg-resumo" aria-label="Resumo">
              <p>{periodo}</p>
              <div><span>Por confirmar</span><b>{soma(porConfirmar)}</b><small>{porConfirmar.length === 1 ? '1 pagamento' : `${porConfirmar.length} pagamentos`}</small></div>
              <div><span>Confirmado</span><b className="ouro">{soma(confirmados)}</b><small>{confirmados.length === 1 ? '1 pagamento' : `${confirmados.length} pagamentos`}</small></div>
            </aside>
          )}
        </div>

        {loading && <p className="cv-loading">A carregar…</p>}
        {error && <p className="cv-panel cv-vazio">{error}</p>}

        {!loading && !error && (
          <>
            <div className="cv-filtros pg-filtros">
              <label className="pg-procura">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                <input type="search" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setSearch('') }}
                  placeholder="Noivos, referência, valor…" aria-label="Procurar pagamento" />
              </label>
              {/* a que data se aplicam o mês e o ano */}
              <select className="cv-sel" aria-label="Filtrar pela data" value={base} onChange={e => setBase(e.target.value as DataBase)}>
                <option value="pagamento">Data do pagamento</option>
                <option value="casamento">Data do casamento</option>
              </select>
              <select className="cv-sel" aria-label="Ano" value={ano} onChange={e => setAno(e.target.value)}>
                <option value="">Todos os anos</option>
                {anos.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
              {refFilter && <button type="button" className="cv-chip on" onClick={() => router.push('/financas')}>Só {refFilter} ✕</button>}
              {filtrosAtivos && <button type="button" className="pg-limpar" onClick={limpar}>Limpar filtros</button>}
              <div className="pg-meses">
                <button type="button" className={`cv-chip${mes === null ? ' on' : ''}`} aria-pressed={mes === null} onClick={() => setMes(null)}>Todos</button>
                {MESES.map((m, k) => <button key={m} type="button" title={MESES_LONGOS[k]} className={`cv-chip${mes === k ? ' on' : ''}`} aria-pressed={mes === k} onClick={() => setMes(mes === k ? null : k)}>{m}</button>)}
              </div>
            </div>

            <section id="por-confirmar" className="pg-seccao">
              <h2 className="cv-h2">Por confirmar <small>{porConfirmar.length}</small></h2>
              {porConfirmar.length > 0 ? lista(porConfirmar)
                : <p className="cv-panel cv-vazio">{filtrosAtivos || refFilter ? 'Nada por confirmar com estes filtros.' : 'Está tudo confirmado.'}</p>}
            </section>

            <section className="pg-seccao">
              <h2 className="cv-h2">Confirmados <small>{confirmados.length}</small></h2>
              {confirmados.length > 0 ? lista(confirmados.slice(0, quantos))
                : <p className="cv-panel cv-vazio">Sem pagamentos confirmados com estes filtros.</p>}
              {confirmados.length > quantos && (
                <button type="button" className="cv-btn pg-mais" onClick={() => setQuantos(n => n + POR_PAGINA)}>Mostrar mais ({confirmados.length - quantos})</button>
              )}
            </section>

            <p className="cv-dica">Para corrigir um pagamento, clica no campo que queres mudar.</p>
          </>
        )}
      </div>
      {aviso && <p className="pg-aviso" role="alert">{aviso}</p>}
    </main>
  )
}

export default function FinancasPage() {
  return <Suspense><FinancasPageInner /></Suspense>
}
