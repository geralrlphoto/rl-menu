'use client'

import { useEffect, useState, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { RodaFotos, CSS_LOGIN } from './RodaFotos'

/* RL PHOTO.VIDEO · Acesso ao Portal dos noivos
 *
 * Entrada: fotos do portfólio a girar numa roda (~2 s) que se desenrola numa parede
 * inclinada à esquerda (RodaFotos.tsx); à direita o formulário. Marfim e dourado.
 * Auth: POST /api/noivos-auth; recuperação: RecoverChatModal (/api/noivos-recover). */

export default function NoivosLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF7F2]" />}>
      <NoivosLoginInner />
    </Suspense>
  )
}

function NoivosLoginInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextFromUrl = searchParams?.get('next') ?? null

  const [email, setEmail]       = useState('')
  const [pwd, setPwd]           = useState('')
  const [showPwd, setShowPwd]   = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [toast, setToast]       = useState<string | null>(null)

  // Se já existe sessão de noivos válida, redireciona para o portal próprio.
  useEffect(() => {
    let canceled = false
    ;(async () => {
      try {
        const r = await fetch('/api/noivos-auth', { cache: 'no-store' })
        if (canceled) return
        const j = await r.json().catch(() => ({}))
        if (j?.ok && j?.session?.redirect) {
          router.replace(j.session.redirect)
        }
      } catch { /* offline / erro — fica em login */ }
    })()
    return () => { canceled = true }
  }, [router])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3600)
    return () => clearTimeout(t)
  }, [toast])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !pwd) {
      setError('Preencham e-mail e palavra-passe.')
      return
    }
    setLoading(true); setError(null)
    try {
      const res = await fetch('/api/noivos-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password: pwd }),
      })
      const j = await res.json().catch(() => ({}))
      if (res.status === 404 && j?.reason === 'no_portal') {
        setError('O vosso portal ainda não está activo. Falem connosco para activar o acesso.')
        setToast('Portal ainda não activo. Falem connosco.')
        setLoading(false)
        return
      }
      if (!res.ok || !j?.ok) {
        setError('E-mail ou palavra-passe incorretos.')
        setToast('E-mail ou palavra-passe incorretos.')
        setLoading(false)
        return
      }
      setToast('Bem-vindos. A abrir o vosso portal…')
      // Marca este tab como "sessão activa" — quando fechar o tab/janela,
      // sessionStorage é limpo automaticamente pelo browser e na próxima
      // visita o portal vai exigir novo login (mesmo se o cookie ainda for
      // tecnicamente válido).
      try {
        sessionStorage.setItem('nv_active', '1')
        // Também marca o gate antigo do portal (portalAuth_<REF>) como
        // autenticado, para não pedir a password do portal outra vez —
        // o login já foi feito com email + password do casamento.
        const ref = j.noivos?.referencia
        if (ref) sessionStorage.setItem(`portalAuth_${ref}`, 'true')
      } catch {}
      const target = j.redirect ?? nextFromUrl ?? '/'
      setTimeout(() => {
        router.push(target)
        router.refresh()
      }, 700)
    } catch {
      setError('Não foi possível ligar ao servidor. Tentem novamente.')
      setLoading(false)
    }
  }

  function handlePortalToken() {
    // Botão secundário: redireciona para introdução manual do token
    // (ou abre Fala connosco se ainda não tiverem link).
    setToast('Procurem o vosso link directo no e-mail RL, ou falem connosco.')
  }

  const [recoverOpen, setRecoverOpen] = useState(false)
  function handleForgot() {
    setRecoverOpen(true)
  }

  const [fase2, setFase2] = useState(false)

  return (
    <main className={`ln${fase2 ? ' fase2' : ''}`}>
      <style dangerouslySetInnerHTML={{ __html: CSS_LOGIN }} />
      <RodaFotos onFase2={() => setFase2(true)} />

      <section className="ln-lado">
        <div className="ln-topo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/login-noivos/logo-ouro.png" alt="RL Photo Video" />
          <span className="mono">Portal privado dos noivos</span>
        </div>
        <h1>O vosso dia,<br />a vossa <em>história.</em></h1>
        <div className="ln-sub">
          <p>Fotografias, vídeos e memórias do vosso casamento, num só lugar.</p>
          <p>Entrem com o e-mail da noiva. Simples e seguro.</p>
        </div>
        <form onSubmit={handleSubmit} autoComplete="on">
          <label className="ln-campo">
            <span className="mono">E-mail <i>(noiva)</i></span>
            <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(null) }}
              autoComplete="email" placeholder="exemplo@dominio.com" />
          </label>
          <label className="ln-campo">
            <span className="mono">Palavra-passe</span>
            <input type={showPwd ? 'text' : 'password'} value={pwd} onChange={e => { setPwd(e.target.value); setError(null) }}
              autoComplete="current-password" placeholder="A vossa palavra-passe" style={{ paddingRight: 90 }} />
            <button type="button" className="ln-mostrar" onClick={() => setShowPwd(v => !v)}>{showPwd ? 'Esconder' : 'Mostrar'}</button>
          </label>
          <div className="ln-linha">
            <span>🔒 A sessão termina após 10 min sem atividade</span>
            <button type="button" onClick={handleForgot}>Recuperar palavra-passe</button>
          </div>
          {error && <p className="ln-erro">{error}</p>}
          <div className="ln-acoes">
            <button className="ln-btn" type="submit" disabled={loading}><span>{loading ? 'A entrar…' : 'Iniciar sessão'}</span><span className="seta">→</span></button>
            <button className="ln-btn vidro" type="button" onClick={handlePortalToken}><span>Entrar com o link do portal</span></button>
          </div>
        </form>
        <p className="ln-ajuda">Precisam de ajuda? <button type="button" onClick={() => setToast('Email: geral@rlphotovideo.pt · WhatsApp: +351 968 000 000')}>Falem connosco</button></p>
      </section>

      {toast && <div className="ln-toast">{toast}</div>}

      {/* ── Modal de recuperação de palavra-passe (chat-agente) ────────── */}
      {recoverOpen && <RecoverChatModal onClose={() => setRecoverOpen(false)} />}
    </main>
  )
}

/* ──────────────────────────────────────────────────────────────────────── *
 *  Recover Chat Modal — fluxo estilo agente para recuperar password.
 *  Pergunta: email → telemóvel → NIF. Envia POST /api/noivos-recover.
 *  Em sucesso o servidor envia a password para o email oficial da noiva.
 * ──────────────────────────────────────────────────────────────────────── */

type ChatMsg = {
  role: 'agent' | 'user'
  text: string
}

type ChatStep = 'email' | 'phone' | 'nif' | 'submitting' | 'done' | 'error'

function RecoverChatModal({ onClose }: { onClose: () => void }) {
  const [step, setStep]       = useState<ChatStep>('email')
  const [messages, setMsgs]   = useState<ChatMsg[]>([
    { role: 'agent', text: 'Olá! ♡ Estou aqui para ajudar a recuperar a vossa palavra-passe.' },
    { role: 'agent', text: 'Primeiro, preciso de confirmar a vossa identidade. Qual é o vosso e-mail (o que deram à RL)?' },
  ])
  const [input, setInput]     = useState('')
  const [emailV, setEmailV]   = useState('')
  const [phoneV, setPhoneV]   = useState('')
  const [nifV,   setNifV]     = useState('')
  const [errMsg, setErrMsg]   = useState<string | null>(null)

  const scrollRef = (typeof window !== 'undefined') ? null : null
  const containerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = containerRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, step])

  // Mantém o foco no input quando o utilizador está a responder
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (step === 'email' || step === 'phone' || step === 'nif') {
      inputRef.current?.focus()
    }
  }, [step])

  function addAgent(text: string) {
    setMsgs(m => [...m, { role: 'agent', text }])
  }
  function addUser(text: string) {
    setMsgs(m => [...m, { role: 'user', text }])
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const v = input.trim()
    if (!v) return
    addUser(v)
    setInput('')

    if (step === 'email') {
      setEmailV(v)
      // pequena pausa para parecer mais natural
      setTimeout(() => addAgent('Obrigado. E agora o vosso número de telemóvel?'), 350)
      setStep('phone')
      return
    }
    if (step === 'phone') {
      setPhoneV(v)
      setTimeout(() => addAgent('E por último, o vosso NIF (número de contribuinte).'), 350)
      setStep('nif')
      return
    }
    if (step === 'nif') {
      setNifV(v)
      setStep('submitting')
      setTimeout(() => addAgent('Um momento, vou confirmar os vossos dados…'), 250)
      try {
        const res = await fetch('/api/noivos-recover', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emailV, telefone: phoneV, nif: v }),
        })
        const j = await res.json().catch(() => ({}))

        if (res.status === 429 || j?.reason === 'rate_limit') {
          setErrMsg('rate_limit')
          addAgent('Recebi muitos pedidos do vosso lado nos últimos minutos. Por segurança, esperem ~30 minutos antes de tentar de novo, ou falem connosco directamente.')
          setStep('error')
          return
        }
        if (j?.ok) {
          addAgent(`Confirmado ♡ Enviei a vossa palavra-passe para ${j.sentTo ?? 'o vosso e-mail'}.`)
          addAgent('Verifiquem também a pasta de spam. Boa sessão!')
          setStep('done')
          return
        }
        if (j?.reason === 'no_password') {
          addAgent('Encontrei o vosso casamento, mas o portal ainda não foi activado pela nossa equipa. Falem connosco para activar o acesso.')
          setStep('error')
          return
        }
        // no_match, no_email_on_file, email_failed
        addAgent('Não consegui confirmar a vossa identidade com esses dados. Verifiquem que escreveram correctamente o e-mail, telemóvel e NIF que deram à RL — ou cliquem "Fala connosco" se preferirem ajuda directa.')
        setStep('error')
      } catch {
        addAgent('Houve um problema na ligação. Tentem outra vez ou falem connosco.')
        setStep('error')
      }
    }
  }

  function handleRetry() {
    setMsgs([
      { role: 'agent', text: 'Vamos tentar de novo ♡' },
      { role: 'agent', text: 'Qual é o vosso e-mail?' },
    ])
    setEmailV(''); setPhoneV(''); setNifV(''); setInput(''); setErrMsg(null)
    setStep('email')
  }

  const inputDisabled = step === 'submitting' || step === 'done' || step === 'error'

  const placeholder =
    step === 'email' ? 'O vosso e-mail…' :
    step === 'phone' ? 'O vosso telemóvel…' :
    step === 'nif'   ? 'O vosso NIF…' :
    ''

  const inputType =
    step === 'email' ? 'email' :
    step === 'phone' ? 'tel' :
    'text'

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center px-4 animate-in fade-in"
      style={{ background: 'rgba(15,10,5,0.65)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}>
      <div onClick={e => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-3"
        style={{
          background: 'linear-gradient(180deg, #FAF7F2 0%, #F5EFE6 100%)',
          border: '1.4px solid rgba(201,164,92,0.55)',
          boxShadow: '0 30px 80px -20px rgba(0,0,0,0.55), 0 0 60px -20px rgba(201,164,92,0.45)',
        }}>

        {/* Header com avatar agente */}
        <div className="flex items-center justify-between px-6 py-5 border-b"
          style={{ borderColor: 'rgba(201,164,92,0.20)' }}>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, #D4B870 0%, #C9A84C 100%)',
                boxShadow: '0 4px 14px -4px rgba(201,164,92,0.6)',
              }}>
              <span className="text-[18px]" style={{ color: '#FAF7F2' }}>♡</span>
            </div>
            <div>
              <p className="text-[13px] font-semibold" style={{ color: '#3D2E1A', fontFamily: '"Cormorant Garamond", serif', fontSize: 18 }}>
                Apoio aos Noivos
              </p>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" style={{ boxShadow: '0 0 6px rgba(16,185,129,0.7)' }} />
                <p className="text-[10px] tracking-[0.25em] uppercase" style={{ color: '#8B7549' }}>Online · RL Photo</p>
              </div>
            </div>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
            style={{ color: '#8B7549' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(201,164,92,0.12)'; e.currentTarget.style.color = '#3D2E1A' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#8B7549' }}>
            ✕
          </button>
        </div>

        {/* Conversa */}
        <div ref={containerRef}
          className="px-5 py-5 max-h-[55vh] overflow-y-auto"
          style={{ scrollBehavior: 'smooth' }}>
          <div className="space-y-3">
            {messages.map((m, i) => (
              <div key={i}
                className={`flex ${m.role === 'agent' ? 'justify-start' : 'justify-end'} animate-in fade-in slide-in-from-bottom-1`}>
                <div className="max-w-[78%] px-4 py-2.5 rounded-2xl text-[13px] leading-[1.55]"
                  style={
                    m.role === 'agent'
                      ? {
                          background: 'rgba(255,253,250,0.95)',
                          border: '1px solid rgba(201,164,92,0.30)',
                          color: '#3D2E1A',
                          fontFamily: 'Georgia, serif',
                          borderTopLeftRadius: 6,
                        }
                      : {
                          background: 'linear-gradient(135deg, #D4B870 0%, #C9A84C 100%)',
                          color: '#1F1608',
                          fontFamily: 'Georgia, serif',
                          fontWeight: 500,
                          borderTopRightRadius: 6,
                          boxShadow: '0 4px 12px -4px rgba(201,164,92,0.55)',
                        }
                  }>
                  {m.text}
                </div>
              </div>
            ))}

            {step === 'submitting' && (
              <div className="flex justify-start">
                <div className="px-4 py-2.5 rounded-2xl"
                  style={{ background: 'rgba(255,253,250,0.95)', border: '1px solid rgba(201,164,92,0.30)', borderTopLeftRadius: 6 }}>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: '#C9A84C', animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: '#C9A84C', animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: '#C9A84C', animationDelay: '300ms' }} />
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Input ou estado final */}
        {!inputDisabled && (
          <form onSubmit={handleSend}
            className="flex items-center gap-2 px-5 py-4 border-t"
            style={{ borderColor: 'rgba(201,164,92,0.18)', background: 'rgba(248,239,221,0.4)' }}>
            <input
              ref={inputRef}
              type={inputType}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={placeholder}
              autoFocus
              inputMode={step === 'phone' ? 'tel' : step === 'nif' ? 'numeric' : undefined}
              className="flex-1 px-4 py-2.5 rounded-xl outline-none transition-all text-[13px]"
              style={{
                background: 'rgba(255,253,250,0.85)',
                border: '1.3px solid rgba(201,164,92,0.35)',
                color: '#2D2218',
                fontFamily: 'Georgia, serif',
              }}
              onFocus={e => {
                e.currentTarget.style.borderColor = 'rgba(201,164,92,0.75)'
                e.currentTarget.style.boxShadow = '0 0 0 4px rgba(201,164,92,0.12)'
              }}
              onBlur={e => {
                e.currentTarget.style.borderColor = 'rgba(201,164,92,0.35)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            />
            <button type="submit" disabled={!input.trim()}
              className="px-4 py-2.5 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: 'linear-gradient(135deg, #D4B870 0%, #C9A84C 100%)',
                color: '#1F1608',
                fontFamily: 'Georgia, serif',
                fontWeight: 700,
                fontSize: 12,
                letterSpacing: '0.25em',
                textTransform: 'uppercase',
                boxShadow: '0 6px 18px -6px rgba(201,164,92,0.55)',
              }}>
              Enviar →
            </button>
          </form>
        )}

        {step === 'error' && (
          <div className="px-5 py-4 border-t flex items-center justify-between"
            style={{ borderColor: 'rgba(201,164,92,0.18)', background: 'rgba(248,239,221,0.5)' }}>
            <button onClick={handleRetry}
              className="text-[11px] tracking-[0.3em] uppercase font-semibold transition-colors"
              style={{ color: '#8B7549' }}>
              ↻ Tentar de novo
            </button>
            <button onClick={onClose}
              className="text-[11px] tracking-[0.3em] uppercase font-semibold transition-colors"
              style={{ color: '#C9A84C' }}>
              Fechar
            </button>
          </div>
        )}

        {step === 'done' && (
          <div className="px-5 py-4 border-t flex items-center justify-center"
            style={{ borderColor: 'rgba(201,164,92,0.18)', background: 'rgba(248,239,221,0.5)' }}>
            <button onClick={onClose}
              className="text-[11px] tracking-[0.3em] uppercase font-bold px-6 py-2 rounded-xl"
              style={{
                background: 'linear-gradient(135deg, #D4B870 0%, #C9A84C 100%)',
                color: '#1F1608',
                boxShadow: '0 6px 16px -4px rgba(201,164,92,0.55)',
              }}>
              ✓ Concluído
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
