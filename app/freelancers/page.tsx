'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import '../crm/crm-vidro.css'
import './equipa.css'
import { linkPublico } from '@/lib/site-url'

type Freelancer = {
  id: string
  nome: string
  status: string | null
  contato: string | null
  email: string | null
  nome_sos: string | null
  contato_sos: string | null
  order_index: number
  password?: string | null
  is_template?: boolean | null
  foto_url?: string | null
}

type FormData = Omit<Freelancer, 'id' | 'order_index'>

const STATUS_OPTIONS = ['FOTOGRAFO', 'VIDEOGRAFO', 'ASSISTENTE', 'EDITORES', 'OUTRO']

const CATEGORIAS = [
  { key: 'FOTOGRAFO',  label: 'Fotógrafos',  um: 'Fotógrafo' },
  { key: 'VIDEOGRAFO', label: 'Videógrafos', um: 'Videógrafo' },
  { key: 'ASSISTENTE', label: 'Assistentes', um: 'Assistente' },
  { key: 'EDITORES',   label: 'Editores',    um: 'Editor' },
  { key: 'OUTRO',      label: 'Outros',      um: 'Outro' },
]

const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/freelancers', 'Equipa', 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 010 6M18 14.5c2 .8 3 2.6 3 5.5'],
  ['/freelancers/novos', 'Novos freelancers', 'M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM4 20c0-3.5 2.5-6 6-6s6 2.5 6 6M19 8v6M16 11h6'],
  ['/recrutamento', 'Recrutamento', 'M4 8h16v11H4zM9 8V5h6v3M4 13h16'],
  ['/edicao-fotografia', 'Dep. de Fotografia', 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  ['/edicao-video', 'Dep. de Vídeo', 'M3 7h12v10H3zM15 11l6-3v8l-6-3z'],
  ['/account-manager', 'Account Manager', 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2'],
]

const FUNCAO = Object.fromEntries(CATEGORIAS.map(c => [c.key, c.um])) as Record<string, string>

const EMPTY_FORM: FormData = { nome: '', status: 'FOTOGRAFO', contato: '', email: '', nome_sos: '', contato_sos: '' }

// Número em formato WhatsApp: tira espaços e assume Portugal quando vem só com 9 dígitos
function linkWhatsapp(contato?: string | null): string | null {
  const so = (contato ?? '').replace(/[^\d+]/g, '')
  if (!so) return null
  let digitos = so.replace(/\D/g, '')
  if (digitos.startsWith('00')) digitos = digitos.slice(2)   // 00351… → 351…
  if (digitos.length < 9) return null
  if (digitos.length === 9) digitos = `351${digitos}`        // número nacional sem indicativo
  return `https://wa.me/${digitos}`
}

const iniciais = (nome: string) =>
  nome.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase() || '?'

const catDe = (status: string | null) =>
  STATUS_OPTIONS.includes(status ?? '') ? (status as string) : 'OUTRO'

// ── Som: blips curtos gerados no browser, sem ficheiros ──────────────────────
function useSfx() {
  const [ligado, setLigado] = useState(true)
  const ctxRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    setLigado(localStorage.getItem('rl-sfx') !== '0')
  }, [])

  function alternar() {
    setLigado(v => { localStorage.setItem('rl-sfx', v ? '0' : '1'); return !v })
  }

  function tocar(freq: number, dur = 0.06, vol = 0.05, tipo: OscillatorType = 'sine') {
    if (!ligado || typeof window === 'undefined') return
    try {
      const Ctx = window.AudioContext ?? (window as any).webkitAudioContext
      if (!Ctx) return
      const ctx = ctxRef.current ?? new Ctx()
      ctxRef.current = ctx
      if (ctx.state === 'suspended') ctx.resume()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = tipo
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      gain.gain.setValueAtTime(0, ctx.currentTime)
      gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
      osc.connect(gain); gain.connect(ctx.destination)
      osc.start(); osc.stop(ctx.currentTime + dur + 0.02)
    } catch { /* som é acessório, nunca parte a página */ }
  }

  return {
    ligado,
    alternar,
    clique:  () => tocar(760, 0.075, 0.045),
    sucesso: () => { tocar(880, 0.09, 0.05); setTimeout(() => tocar(1320, 0.12, 0.045), 90) },
    erro:    () => tocar(180, 0.16, 0.05, 'triangle'),
  }
}

// Painel de trabalho da pessoa, visto pelo admin
const painelDe = (f: Freelancer) => f.status === 'FOTOGRAFO'
  ? `/painel-fotografo?freelancer=${f.id}`
  : `/painel-editor?freelancer=${f.id}&admin=1`

// Enviar o acesso ao portal (link + email + password): por WhatsApp (mensagem pronta, sem emojis)
// ou por email no card da equipa (/api/freelancer-acesso-email). Precisa de email e password na ficha.
function EnviarAcesso({ f, onSom }: { f: Freelancer; onSom?: () => void }) {
  const [estado, setEstado] = useState<'' | 'a enviar' | 'enviado' | 'erro'>('')
  const url = f.status === 'EDITORES'
    ? linkPublico(`/painel-editor?freelancer=${f.id}`)
    : linkPublico(`/freelancers/${f.id}?view=freelancer`)
  const falta = !f.email ? 'Falta o email na ficha' : !f.password ? 'Falta definir a password' : ''
  const primeiro = f.nome.trim().split(/\s+/)[0] ?? ''
  const msg = `Olá ${primeiro}! Segue o acesso ao teu portal da RL Photo.Video:\n\n${url}\n\nEmail: ${f.email ?? ''}\nPassword: ${f.password ?? ''}\n\nNo portal tens os teus eventos, os briefings e tudo o que precisas para cada trabalho. Qualquer dúvida diz.`
  const wa = linkWhatsapp(f.contato)
  const waUrl = wa ? `${wa}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`

  async function enviarEmail() {
    if (falta || estado === 'a enviar') return
    if (!window.confirm(`Enviar o acesso ao portal por email para ${f.email}?`)) return
    setEstado('a enviar')
    const r = await fetch('/api/freelancer-acesso-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: f.id }) }).catch(() => null)
    const d = await r?.json().catch(() => ({}))
    if (r?.ok) { setEstado('enviado'); onSom?.(); setTimeout(() => setEstado(''), 4000) }
    else { setEstado('erro'); alert(d?.error ?? 'Não foi possível enviar o email.'); setTimeout(() => setEstado(''), 3000) }
  }

  return (
    <div className="eq-acesso">
      <p>Enviar acesso ao portal{falta && <small>{falta}</small>}</p>
      <div>
        {falta
          ? <span className="eq-bt off" title={falta}>WhatsApp</span>
          : <a href={waUrl} target="_blank" rel="noopener noreferrer" onClick={onSom} title={`Enviar a ${f.nome} o link do portal com o email e a password`} className="eq-bt">WhatsApp</a>}
        <button type="button" onClick={enviarEmail} disabled={!!falta || estado === 'a enviar'} title={falta || `Enviar por email para ${f.email}`} className="eq-bt">
          {estado === 'a enviar' ? 'A enviar…' : estado === 'enviado' ? 'Email enviado ✓' : 'Email'}
        </button>
      </div>
    </div>
  )
}

function CopiarUrlButton({ id, status, onSom }: { id: string; status?: string | null; onSom?: () => void }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    const url = status === 'EDITORES'
      ? linkPublico(`/painel-editor?freelancer=${id}`)
      : linkPublico(`/freelancers/${id}?view=freelancer`)
    navigator.clipboard.writeText(url).then(() => {
      onSom?.()
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <button type="button" onClick={copy} className="eq-bt">{copied ? 'Copiado ✓' : 'Copiar link'}</button>
  )
}

export default function FreelancersPage() {
  const [list, setList]           = useState<Freelancer[]>([])
  const [loading, setLoading]     = useState(true)
  const [falhou, setFalhou]       = useState(false)
  const [abertoId, setAbertoId]   = useState<string | null>(null)   // cartão com o «Mais» aberto
  const [filtro, setFiltro]       = useState<string | null>(null)
  const [busca, setBusca]         = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showAdd, setShowAdd]     = useState(false)
  const [form, setForm]           = useState<FormData>(EMPTY_FORM)
  const [saving, setSaving]       = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [pwEditId, setPwEditId]   = useState<string | null>(null)
  const [pwDraft, setPwDraft]     = useState('')
  const [pwSaving, setPwSaving]   = useState(false)
  const [removendoId, setRemovendo] = useState<string | null>(null)
  const [removidoIds, setRemovidoIds] = useState<Set<string>>(new Set())

  const sfx = useSfx()

  async function load() {
    setLoading(true)
    try {
      const r = await fetch('/api/freelancers')
      if (!r.ok) throw new Error(String(r.status))
      setList((await r.json()).freelancers ?? [])
      setFalhou(false)
    } catch { setFalhou(true) }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  function startEdit(f: Freelancer) {
    sfx.clique()
    setEditingId(f.id)
    setForm({ nome: f.nome, status: f.status ?? '', contato: f.contato ?? '', email: f.email ?? '', nome_sos: f.nome_sos ?? '', contato_sos: f.contato_sos ?? '' })
    setShowAdd(false)
  }

  async function handleSave() {
    setSaving(true)
    try {
      if (editingId) {
        await fetch('/api/freelancers', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: editingId, ...form }) })
        setEditingId(null)
      } else {
        await fetch('/api/freelancers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, order_index: list.length + 1 }) })
        setShowAdd(false)
      }
      setForm(EMPTY_FORM)
      sfx.sucesso()
      await load()
    } finally { setSaving(false) }
  }

  async function handleDelete(id: string) {
    if (!confirm('Remover este membro da equipa?')) return
    setDeletingId(id)
    await fetch(`/api/freelancers?id=${id}`, { method: 'DELETE' })
    setDeletingId(null)
    sfx.erro()
    await load()
  }

  async function handleSavePassword(id: string) {
    setPwSaving(true)
    await fetch('/api/freelancers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, password: pwDraft.trim() || null }),
    })
    setList(prev => prev.map(f => f.id === id ? { ...f, password: pwDraft.trim() || null } : f))
    setPwEditId(null)
    setPwDraft('')
    setPwSaving(false)
    sfx.sucesso()
  }

  function statusToFuncao(status: string | null): string {
    if (status === 'EDITORES') return 'EDITOR'
    return status ?? 'OUTRO'
  }

  async function handleRemoverDaEquipa(f: Freelancer) {
    if (!confirm(`Mover "${f.nome}" de volta para Novos Freelancers?`)) return
    setRemovendo(f.id)
    try {
      const r = await fetch('/api/freelancers-novos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: f.nome, funcao: statusToFuncao(f.status), telefone: f.contato ?? '', tipo_eventos: [], zona: '', avaliacao: [] }),
      })
      if (!r.ok) { alert('Não foi possível mover para Novos Freelancers. Nada foi alterado.'); return }
      await fetch(`/api/freelancers?id=${f.id}`, { method: 'DELETE' })
      setRemovidoIds(prev => new Set([...prev, f.id]))
      setTimeout(() => {
        setList(prev => prev.filter(x => x.id !== f.id))
        setRemovidoIds(prev => { const s = new Set(prev); s.delete(f.id); return s })
      }, 1200)
    } finally { setRemovendo(null) }
  }

  // ── Contagens e lista visível ──────────────────────────────────────────────
  const contagens = useMemo(() => {
    const c: Record<string, number> = {}
    for (const f of list) { const k = catDe(f.status); c[k] = (c[k] ?? 0) + 1 }
    return c
  }, [list])

  const visiveis = useMemo(() => {
    const q = busca.trim().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    return list.filter(f => {
      if (filtro && catDe(f.status) !== filtro) return false
      if (!q) return true
      const alvo = `${f.nome} ${f.email ?? ''} ${f.contato ?? ''}`.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      return alvo.includes(q)
    })
  }, [list, filtro, busca])

  const comPassword = list.filter(f => f.password).length

  const porCategoria = CATEGORIAS.filter(c => (contagens[c.key] ?? 0) > 0)

  const formulario = (titulo: string, cancelar: () => void, remover?: () => void) => (
    <section className="cv-panel eq-form">
      <div className="cv-ph"><h2>{titulo}</h2></div>
      <FormFields form={form} setForm={setForm} />
      <div className="eq-form-b">
        {remover && <button type="button" onClick={remover} disabled={!!deletingId} className="eq-bt mal">Remover da equipa</button>}
        <span />
        <button type="button" onClick={() => { sfx.clique(); cancelar() }} className="cv-btn">Cancelar</button>
        <button type="button" onClick={handleSave} disabled={saving || !form.nome} className="cv-btn ouro">{saving ? 'A guardar…' : 'Guardar'}</button>
      </div>
    </section>
  )

  return (
    <main className="crm-v ft eq">
      <div className="eq-fundo" aria-hidden />
      <RailCrm ativo="/freelancers" itens={RAIL} />

      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo" aria-hidden>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d={RAIL[1][2]} /></svg>
            </span>
            <div>
              <h1>Equipa</h1>
              <p>Gestão · <b>Freelancers</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <button type="button" onClick={() => { sfx.alternar(); sfx.clique() }} className="cv-btn eq-som" aria-pressed={sfx.ligado} aria-label={sfx.ligado ? 'Desligar o som' : 'Ligar o som'} title={sfx.ligado ? 'Desligar o som' : 'Ligar o som'}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={sfx.ligado ? 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11' : 'M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4'} /></svg>
          </button>
          <Link href="/recrutamento" onClick={sfx.clique} className="cv-btn">Recrutamento</Link>
          <Link href="/freelancers/novos" onClick={sfx.clique} className="cv-btn">Novos</Link>
          <button type="button" onClick={() => { sfx.clique(); setShowAdd(true); setEditingId(null); setForm(EMPTY_FORM) }} className="cv-btn ouro">Adicionar membro</button>
        </header>

        <section className="ft-hero">
          <h2>Quem faz cada casamento acontecer</h2>
          <p>{loading ? 'A carregar a equipa…' : falhou ? '' : `${list.length} pessoas na equipa, ${comPassword} com acesso ao portal.`}</p>
        </section>

        {falhou && <p className="ft-erro" role="alert">Não foi possível carregar a equipa. Atualiza a página.</p>}

        <div className="cv-filtros">
          <div className="cv-chips">
            {[{ key: null as string | null, label: 'Todos', n: list.length }, ...porCategoria.map(c => ({ key: c.key as string | null, label: c.label, n: contagens[c.key] ?? 0 }))].map(c => (
              <button key={c.label} type="button" aria-pressed={filtro === c.key} onClick={() => { sfx.clique(); setFiltro(filtro === c.key ? null : c.key) }}
                className={`cv-chip ft-chip${filtro === c.key ? ' on' : ''}`}>{c.label} <b>{c.n}</b></button>
            ))}
          </div>
          <label className="eq-procura">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M21 21l-4-4" /></svg>
            <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Procurar pessoa" aria-label="Procurar pessoa" />
          </label>
        </div>

        {showAdd && formulario('Novo membro', () => setShowAdd(false))}

        {loading ? <p className="cv-loading" role="status">A carregar…</p>
          : visiveis.length === 0 ? (!falhou && <p className="cv-panel cv-vazio">Ninguém encontrado.</p>)
          : (
          <div className="eq-grelha">
            {visiveis.map(f => {
              if (editingId === f.id) return <div key={f.id} className="eq-larga">{formulario(`A editar ${f.nome.trim()}`, () => setEditingId(null), () => handleDelete(f.id))}</div>
              const wa = linkWhatsapp(f.contato)
              const aberto = abertoId === f.id
              return (
                <article key={f.id} className="cv-panel eq-cartao">
                  <Link href={`/freelancers/${f.id}`} onClick={sfx.clique} className="eq-quem">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <span className="eq-foto">{f.foto_url ? <img src={f.foto_url} alt="" loading="lazy" /> : iniciais(f.nome)}</span>
                    <span className="eq-nome">
                      <b>{f.nome.trim().toLocaleLowerCase('pt-PT')}</b>
                      <small>{FUNCAO[catDe(f.status)]}{f.is_template ? ' · Modelo' : ''}</small>
                      <em className={f.password ? 'sim' : ''}>{f.password ? 'Com acesso' : 'Sem acesso'}</em>
                    </span>
                  </Link>

                  <dl className="eq-dados">
                    <div><dt>Telefone</dt><dd>{f.contato || 'Por preencher'}</dd></div>
                    <div><dt>Email</dt><dd title={f.email ?? undefined}>{f.email || 'Por preencher'}</dd></div>
                    {f.nome_sos && <div><dt>SOS</dt><dd>{f.nome_sos}{f.contato_sos ? ` · ${f.contato_sos}` : ''}</dd></div>}
                  </dl>

                  <div className="eq-acoes">
                    <Link href={painelDe(f)} onClick={sfx.clique} className="eq-bt ouro" title={`Ver o painel de ${f.nome}`}>Painel</Link>
                    {wa && <a href={wa} target="_blank" rel="noopener noreferrer" onClick={sfx.clique} className="eq-bt" title={`Falar com ${f.nome} no WhatsApp`}>WhatsApp</a>}
                    <button type="button" onClick={() => startEdit(f)} className="eq-bt">Editar</button>
                    <button type="button" aria-expanded={aberto} onClick={() => { sfx.clique(); setAbertoId(aberto ? null : f.id); setPwEditId(null) }} className="eq-bt eq-mais">{aberto ? 'Menos' : 'Mais'}</button>
                  </div>

                  {aberto && (
                    <div className="eq-extra">
                      <EnviarAcesso f={f} onSom={sfx.sucesso} />
                      <div className="eq-acoes">
                        <Link href={`/login?next=${encodeURIComponent(`/freelancers/${f.id}?view=freelancer`)}`} target="_blank" rel="noopener noreferrer" onClick={sfx.clique} className="eq-bt" title={`Entrar como ${f.nome} (novo separador)`}>Entrar como</Link>
                        <CopiarUrlButton id={f.id} status={f.status} onSom={sfx.sucesso} />
                        <button type="button" aria-expanded={pwEditId === f.id} onClick={() => { sfx.clique(); setPwEditId(pwEditId === f.id ? null : f.id); setPwDraft(f.password ?? '') }} className="eq-bt">Password</button>
                        {removidoIds.has(f.id)
                          ? <span className="eq-bt off">Movido ✓</span>
                          : <button type="button" onClick={() => handleRemoverDaEquipa(f)} disabled={removendoId === f.id} className="eq-bt mal" title="Tira da equipa e volta a pôr em Novos Freelancers">{removendoId === f.id ? 'A mover…' : 'Passar a Novos'}</button>}
                      </div>
                      {pwEditId === f.id && (
                        <div className="eq-pw">
                          <input type="text" value={pwDraft} onChange={e => setPwDraft(e.target.value)} placeholder="ex: rl2026" aria-label={`Password de ${f.nome}`} autoFocus />
                          <button type="button" onClick={() => handleSavePassword(f.id)} disabled={pwSaving} className="eq-bt ouro">{pwSaving ? 'A guardar…' : 'Guardar'}</button>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}

        <h2 className="eq-titulo">Painéis e gestão</h2>
        <nav className="eq-paineis" aria-label="Painéis e gestão">
          {[
            ['/account-manager', '/quinta-da-ria-aerea.webp', 'Account Manager', 'Prazos de todos os projetos, equipas, custos e objetivos do ano.'],
            ['/painel-editor', '/video/timeline.webp', 'Painel do editor', 'Escolhe um editor e vê projetos, pagamentos, calendário e tarefas.'],
            ['/painel-fotografo', '/fotografia/camara.webp', 'Painel do fotógrafo', 'Escolhe um fotógrafo e vê projetos, entregas, calendário e pagamentos.'],
          ].map(([href, img, titulo, texto]) => (
            <Link key={href} href={href} onClick={sfx.clique} className="eq-painel">
              <span style={{ backgroundImage: `url(${img})` }} aria-hidden />
              <b>{titulo}</b>
              <small>{texto}</small>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  )
}

function FormFields({ form, setForm }: { form: FormData; setForm: React.Dispatch<React.SetStateAction<FormData>> }) {
  const campo = (k: 'nome' | 'contato' | 'email' | 'nome_sos' | 'contato_sos', nome: string, exemplo: string) => (
    <label><span>{nome}</span><input value={form[k] ?? ''} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} placeholder={exemplo} /></label>
  )
  return (
    <div className="eq-campos">
      {campo('nome', 'Nome (obrigatório)', 'Nome')}
      <label><span>Função</span>
        <select value={form.status ?? ''} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
          {CATEGORIAS.map(c => <option key={c.key} value={c.key}>{c.um}</option>)}
        </select>
      </label>
      {campo('contato', 'Telefone', '9XX XXX XXX')}
      {campo('email', 'Email', 'email@exemplo.com')}
      {campo('nome_sos', 'Contacto SOS (nome)', 'Familiar')}
      {campo('contato_sos', 'Contacto SOS (número)', '9XX XXX XXX')}
    </div>
  )
}
