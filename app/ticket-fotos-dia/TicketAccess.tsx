'use client'

import { useState } from 'react'
import TicketForm from './TicketForm'
import './ticket-vidro.css'

export default function TicketAccess({ isAdmin, comAcesso, adminPassword }: { isAdmin: boolean; comAcesso: boolean; adminPassword: string }) {
  const [authed, setAuthed] = useState(comAcesso)
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [checking, setChecking] = useState(false)

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    if (checking) return
    setChecking(true); setErr('')
    try {
      const d = await fetch('/api/ticket-auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'check', password: pw }) }).then(r => r.json())
      if (d?.ok) setAuthed(true) // o servidor deixou o cookie que abre a página e os registos
      else setErr('Palavra-passe incorreta.')
    } catch { setErr('Erro. Tenta novamente.') }
    setChecking(false)
  }

  // ── Ecrã de acesso (não-admin sem sessão) ──
  if (!authed) {
    return (
      <main className="tk tk-entrada">
        <div className="tk-fundo" aria-hidden />
        <form onSubmit={entrar} className="vidro">
          <span className="tk-logo">✳</span>
          <h1>Ticket Fotos/Dia</h1>
          <p>Introduz a palavra-passe de acesso.</p>
          <input type="password" value={pw} onChange={e => setPw(e.target.value)} autoFocus placeholder="Palavra-passe" aria-label="Palavra-passe" />
          {err && <p className="tk-erro">{err}</p>}
          <button type="submit" className="tk-btn" disabled={checking || !pw}>{checking ? 'A verificar…' : 'Entrar'}</button>
        </form>
      </main>
    )
  }

  // ── Acesso concedido → vai direto ao formulário ──
  return (
    <main className="tk">
      <div className="tk-fundo" aria-hidden />
      <div className={`tk-pag${isAdmin ? ' admin' : ''}`}>
        <header className="tk-topo">
          <span className="tk-logo">✳</span>
          <div>
            <h1>Ticket Fotos/Dia</h1>
            <p>RL Photo.Video</p>
          </div>
        </header>
        <TicketForm />
        {isAdmin && <PasswordManager initial={adminPassword} />}
      </div>
    </main>
  )
}

function PasswordManager({ initial }: { initial: string }) {
  const [val, setVal] = useState(initial)
  const [stored, setStored] = useState(initial)
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function save() {
    if (!val.trim() || busy) return
    setBusy(true); setMsg('')
    try {
      const d = await fetch('/api/ticket-auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save', password: val.trim() }) }).then(r => r.json())
      if (d?.ok) { setStored(val.trim()); setMsg('Palavra-passe guardada.') } else setMsg(d?.error || 'Erro ao guardar.')
    } catch { setMsg('Erro de rede.') }
    setBusy(false)
  }
  async function apagar() {
    if (busy) return
    setBusy(true); setMsg('')
    try {
      const d = await fetch('/api/ticket-auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete' }) }).then(r => r.json())
      if (d?.ok) { setVal(''); setStored(''); setMsg('Palavra-passe apagada. Acesso livre.') } else setMsg('Erro ao apagar.')
    } catch { setMsg('Erro de rede.') }
    setBusy(false)
  }

  const dirty = val.trim() !== stored

  return (
    <details className="vidro tk-senha">
      <summary>Palavra-passe de acesso <small>{stored ? 'ativa' : 'acesso livre'}</small></summary>
      <p>{stored ? 'Quem souber a palavra-passe acede a esta página.' : 'Sem palavra-passe, a página está de acesso livre.'}</p>
      <div>
        <input type={show ? 'text' : 'password'} value={val} onChange={e => setVal(e.target.value)} placeholder="Definir palavra-passe" aria-label="Palavra-passe de acesso" />
        <button type="button" onClick={() => setShow(s => !s)}>{show ? 'Ocultar' : 'Ver'}</button>
        <button type="button" className="ouro" onClick={save} disabled={!dirty || !val.trim() || busy}>Guardar</button>
        <button type="button" className="apagar" onClick={apagar} disabled={!stored || busy}>Apagar</button>
      </div>
      {msg && <p className="tk-msg">{msg}</p>}
    </details>
  )
}
