'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import Image from 'next/image'
import './login.css'

/* ─────────────────────────────────────────────────────────────────────────── *
 *  RL PHOTO.VIDEO — Acesso ao Portal
 *
 *  Layout (13/12/2026, login.css): a fotografia das objetivas a toda a largura
 *  (login-lentes.webp, com o espaço do meio aberto) e o formulário ao centro,
 *  entre elas, com a hora e uma frase fixa por cima. No telemóvel, só a objetiva da direita (login-lentes-m.webp).
 *  Dois modos:
 *    1) FREELANCER  (default) → email + palavra-passe da Dados Pessoais
 *    2) ADMIN       → palavra-passe global (AUTH_PASSWORD env)
 *
 *  Em ambos, o cookie é HttpOnly setado pelo respetivo endpoint:
 *    - /api/freelancer-auth (email/password)   → cookie  fl_session
 *    - /api/auth            (admin password)   → cookie  rl_auth
 * ─────────────────────────────────────────────────────────────────────────── */

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="lg" />}>
      <LoginPageInner />
    </Suspense>
  )
}

function LoginPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextFromUrl = searchParams?.get('next') ?? null

  const [mode, setMode] = useState<'freelancer' | 'admin'>('freelancer')
  // freelancer fields
  const [email, setEmail]       = useState('')
  const [pwd, setPwd]           = useState('')
  const [showPwd, setShowPwd]   = useState(false)
  // admin fields
  const [adminPwd, setAdminPwd] = useState('')
  // state
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const [toast, setToast]     = useState<string | null>(null)

  // Hora: só no browser, porque no servidor seria outra
  const [agora, setAgora] = useState<Date | null>(null)
  useEffect(() => {
    setAgora(new Date())
    const relogio = setInterval(() => setAgora(new Date()), 1000)
    return () => clearInterval(relogio)
  }, [])

  // Abre no separador usado da última vez neste browser
  useEffect(() => {
    try { if (localStorage.getItem('login_modo') === 'admin') setMode('admin') } catch { /* sem localStorage */ }
  }, [])
  function escolher(m: 'freelancer' | 'admin') {
    setMode(m); setError(null)
    try { localStorage.setItem('login_modo', m) } catch { /* sem localStorage */ }
  }

  // Auto-toast helper
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  // Sessão de freelancer já ativa neste browser (para mostrar opção "continuar").
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)

  // Se já existe sessão E o utilizador veio de um link protegido (?next=), segue
  // direto. Se entrou em /login sem next, NÃO reencaminha — mostra o formulário
  // (permite iniciar sessão com outra conta) + um atalho para o portal.
  useEffect(() => {
    let canceled = false
    ;(async () => {
      try {
        const r = await fetch('/api/freelancer-auth', { cache: 'no-store' })
        if (canceled) return
        const j = await r.json().catch(() => ({}))
        if (j?.ok && j?.session?.id) {
          const validNext = !!nextFromUrl && (nextFromUrl.startsWith('/freelancers/') || nextFromUrl.startsWith('/painel-editor') || nextFromUrl.startsWith('/freelancer-view/') || nextFromUrl.startsWith('/fluxo-trabalho'))
          if (validNext) {
            router.replace(nextFromUrl!)
          } else {
            setActiveSessionId(j.session.id)
          }
        }
      } catch { /* offline / erro — fica em login */ }
    })()
    return () => { canceled = true }
  }, [router, nextFromUrl])

  async function handleFreelancerSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !pwd) {
      setError('Preenche o e-mail e a palavra-passe.')
      return
    }
    setLoading(true); setError(null)
    try {
      const res = await fetch('/api/freelancer-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password: pwd }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok || !j?.ok) {
        setError('E-mail ou palavra-passe incorretos.')
        setLoading(false)
        return
      }
      // smooth transition — pequena pausa para a animação registar
      setToast('Acesso concedido. A abrir o teu portal…')
      // Aceita ?next= legítimo (novo /freelancers/<id>?view=freelancer
      // ou antigo /freelancer-view/<id>); caso contrário usa redirect do servidor.
      const flId = j.freelancer?.id ?? ''
      const isEditor = j.freelancer?.status === 'EDITORES'
      // Editores têm portal próprio (/painel-editor); restantes vão ao portal de freelancer.
      let target = isEditor
        ? `/painel-editor?freelancer=${flId}`
        : (j.redirect ?? `/freelancers/${flId}?view=freelancer`)
      // Para editores, ignora um next que aponte para /freelancers (evita hop/loop).
      if (nextFromUrl && !isEditor) {
        if (nextFromUrl.startsWith('/freelancer-view/')) {
          // Mantém para compatibilidade — middleware redireciona depois.
          target = nextFromUrl
        } else if (nextFromUrl.startsWith('/freelancers/') && nextFromUrl.includes('view=freelancer')) {
          target = nextFromUrl
        } else if (nextFromUrl.startsWith('/fluxo-trabalho')) {
          // Fluxo de Trabalho do fotógrafo — acessível com fl_session.
          target = nextFromUrl
        }
      }
      setTimeout(() => {
        router.push(target)
        router.refresh()
      }, 650)
    } catch (err) {
      setError('Não foi possível ligar ao servidor. Tenta novamente.')
      setLoading(false)
    }
  }

  async function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!adminPwd) { setError('Introduz a palavra-passe de admin.'); return }
    setLoading(true); setError(null)
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPwd }),
      })
      if (!res.ok) {
        setError('Palavra-passe de admin incorreta.')
        setLoading(false)
        return
      }
      setToast('Bem-vindo de volta.')
      // Redirect imediato via window.location para o browser mostrar a sua
      // própria barra de progresso (em vez do botão a girar enquanto o
      // /photo server component faz 8 fetches paralelos ao Notion).
      // Default = / (brand selector — pura client component, instantâneo).
      setTimeout(() => {
        // só caminhos deste site (um ?next= para fora seria um desvio)
        const target = nextFromUrl && /^\/(?![/\\])/.test(nextFromUrl) ? nextFromUrl : '/'
        window.location.assign(target)
      }, 350)
    } catch {
      setError('Erro de ligação. Tenta novamente.')
      setLoading(false)
    }
  }

  const equipa = mode === 'freelancer'
  return (
    <main className="lg">
      <div className="lg-cena" aria-hidden><picture>
        <source media="(max-width:900px)" srcSet="/login-lentes-m.webp" />
        <img src="/login-lentes.webp" alt="" fetchPriority="high" />
      </picture></div>

      <section className="lg-cartao">
        <span className="lg-logo"><Image src="/logo_rl_gold.png" alt="RL Photo.Video" fill priority sizes="300px" /></span>
        <h1 className="lg-oculto">Entrar no portal</h1>
        <div className="lg-hora">
          <time>{agora?.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) ?? '\u00a0'}</time>
          <p>{agora?.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' }) ?? '\u00a0'}</p>
        </div>
        <p className="lg-frase">Cada um de nós faz a marca crescer.</p>

        <div className="lg-modo" role="group" aria-label="Tipo de acesso">
          <button type="button" aria-pressed={equipa} className={equipa ? 'on' : ''} onClick={() => escolher('freelancer')}>Equipa</button>
          <button type="button" aria-pressed={!equipa} className={equipa ? '' : 'on'} onClick={() => escolher('admin')}>Admin</button>
        </div>

        {equipa && activeSessionId && (
          <div className="lg-sessao">
            <p>Já tens uma sessão iniciada.</p>
            <button type="button" className="ouro" onClick={() => router.push(`/freelancers/${activeSessionId}?view=freelancer`)}>Continuar</button>
            <button type="button" onClick={async () => {
              try { await fetch('/api/freelancer-auth', { method: 'DELETE' }) } catch {}
              setActiveSessionId(null)
            }}>Sair</button>
          </div>
        )}

        <form onSubmit={equipa ? handleFreelancerSubmit : handleAdminSubmit}>
          {equipa && (
            <label>
              <span>E-mail</span>
              <input key="email" type="email" value={email} autoComplete="email" placeholder="o-teu-email@dominio.pt"
                onChange={e => { setEmail(e.target.value); setError(null) }} />
            </label>
          )}
          <label>
            <span>Palavra-passe</span>
            <span className="lg-campo">
              <input key={mode} type={showPwd ? 'text' : 'password'} value={equipa ? pwd : adminPwd} autoComplete="current-password" autoFocus={!equipa}
                onChange={e => { (equipa ? setPwd : setAdminPwd)(e.target.value); setError(null) }} />
              <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => setShowPwd(v => !v)} aria-label={showPwd ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M1.500 12S5.500 5 12 5s10.500 7 10.500 7-4 7-10.500 7S1.500 12 1.500 12z" /><circle cx="12" cy="12" r="3" />{showPwd && <path d="M4 20L20 4" />}</svg>
              </button>
            </span>
          </label>

          {error && <p className="lg-erro" role="alert">{error}</p>}
          <button type="submit" className="lg-entrar" disabled={loading}>{loading ? 'A entrar…' : 'Entrar'}</button>
        </form>

        <p className="lg-nota">
          {equipa && <button type="button" onClick={() => setToast('Pede ao Rui para repor a tua palavra-passe.')}>Esqueci-me da palavra-passe</button>}
          <span>A sessão termina ao fim de 30 minutos ou quando fechas o browser.</span>
        </p>
      </section>

      {toast && <div className="lg-aviso" role="status">{toast}</div>}
    </main>
  )
}
