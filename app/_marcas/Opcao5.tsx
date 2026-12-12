'use client'

// ─────────────────────────────────────────────────────────────────────────
// OPÇÃO 5 da página de marcas: "Entrada" (12/12/2026).
// Menu de escolha: a hora, o dia, a temperatura e um cartão de vidro por
// setor. O fundo é sempre a fotografia da câmara; só muda o logótipo grande, que é o do
// setor escolhido. De propósito sem números nem painéis: o Rui quer só escolher
// e entrar. Só há um ponto dourado no cartão com leads por contactar
// (/api/marcas-resumo).
// As outras versões continuam em /?opcao=1 a 4.
// ─────────────────────────────────────────────────────────────────────────

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import IconeTempo, { CoresTempo } from './IconeTempo'
import './opcao5.css'

/* ── edita aqui: setores e logótipos ── */
type Setor = { href: string; nome: string; area: string; logo: string; escala?: number; externo?: boolean; leads?: 'leads' | 'leadsMarcas' }
type Resumo = { leads: number; leadsMarcas: number }
const SETORES: Setor[] = [
  { href: '/photo', nome: 'RL Photo.Video', area: 'Casamentos', logo: '/logo-photovideo-hd.png', escala: 2.1, leads: 'leads' },
  { href: '/media', nome: 'RL Prod', area: 'Marcas', logo: '/logo-rl-prod-black.png', leads: 'leadsMarcas' },
  { href: '/wedding-mentor', nome: 'RL Wedding Mentor', area: 'Formação', logo: '/logo-mentor-hd.png' },
  { href: 'https://portal.seagup.com/pro', nome: 'Seagup Pro', area: 'Seagup', logo: '/seagup-logo.png', externo: true },
]
const TEMPO = 'https://api.open-meteo.com/v1/forecast?latitude=38.569&longitude=-8.901&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,sunset&forecast_days=1&timezone=Europe%2FLisbon'   // Palmela

type Tempo = { graus: number; codigo: number; noite: boolean; max: number; min: number; por: string }
function ceu(c: number) {
  if (c === 0) return 'céu limpo'
  if (c <= 2) return 'pouco nublado'
  if (c === 3) return 'nublado'
  if (c <= 48) return 'nevoeiro'
  if (c <= 57) return 'chuvisco'
  if (c <= 67 || (c >= 80 && c <= 82)) return 'chuva'
  if (c <= 77 || c === 85 || c === 86) return 'neve'
  return 'trovoada'
}

export default function MarcasOpcao5() {
  const router = useRouter()
  const cartoes = useRef<(HTMLAnchorElement | null)[]>([])
  const [ativo, setAtivo] = useState(0)
  const [agora, setAgora] = useState<Date | null>(null)     // só no browser: no servidor a hora seria outra
  const [tempo, setTempo] = useState<Tempo | null>(null)
  const [resumo, setResumo] = useState<Resumo | null>(null)

  useEffect(() => {
    setAgora(new Date())
    const relogio = setInterval(() => setAgora(new Date()), 1000)
    const ler = () => {
      if (document.hidden) return
      fetch(TEMPO).then(r => r.json()).then(j => setTempo({
        graus: Math.round(j.current.temperature_2m), codigo: j.current.weather_code, noite: !j.current.is_day,
        max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]), por: j.daily.sunset[0].slice(11, 16),
      })).catch(() => {})
      // o servidor guarda isto 10 min em cache, por isso não pesa no Supabase
      fetch('/api/marcas-resumo').then(r => r.ok ? r.json() : null).then(j => { if (j) setResumo(j) }).catch(() => {})
    }
    ler()
    document.addEventListener('visibilitychange', ler)
    const meteo = setInterval(ler, 15 * 60_000)
    return () => { clearInterval(relogio); clearInterval(meteo); document.removeEventListener('visibilitychange', ler) }
  }, [])

  // Setas e 1 a 4 escolhem o setor (o Enter entra, por ser um link com foco)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const n = SETORES.length
      const i = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (ativo + 1) % n
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (ativo + n - 1) % n
        : Number(e.key) >= 1 && Number(e.key) <= n ? Number(e.key) - 1 : -1
      if (i < 0) return
      e.preventDefault()
      setAtivo(i)
      cartoes.current[i]?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ativo])

  // Entra com o obturador (fecha no ponto do clique e abre já no setor)
  const entrar = (e: MouseEvent, s: Setor) => {
    if (s.externo || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    e.preventDefault()
    window.dispatchEvent(new CustomEvent('obturador', { detail: { href: s.href, ...(e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : {}) } }))
  }

  async function sair() {
    await fetch('/api/auth', { method: 'DELETE' })
    router.push('/login')
    router.refresh()
  }

  const h = agora?.getHours() ?? 12
  const ola = h >= 6 && h < 13 ? 'Bom dia' : h >= 13 && h < 20 ? 'Boa tarde' : 'Boa noite'

  return (
    <div className="mv">
      <div className="mv-fundo" aria-hidden><span><Image src="/entrada-camara.webp" alt="" fill priority unoptimized decoding="sync" /></span></div>
      <div className="mv-marca" aria-hidden>
        {SETORES.map((s, i) => (
          <div key={s.href} className={`${i === ativo ? 'on' : ''}${s.externo ? ' cor' : ''}`}>
            <Image src={s.logo} alt="" fill priority={i === 0} loading={i === 0 ? undefined : 'eager'} decoding="sync" sizes={s.escala ? '100vw' : '50vw'}
              style={{ transform: s.escala ? `translateY(27%) scale(${s.escala})` : undefined }} />
          </div>
        ))}
      </div>

      <header className="mv-topo">
        <h1>{agora ? `${ola}, Rui` : '\u00a0'}</h1>
        <button type="button" onClick={sair}>Sair</button>
      </header>

      <div className="mv-hora">
        <time>{agora?.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) ?? '\u00a0'}</time>
        <p className="mv-dia">{agora?.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' }) ?? '\u00a0'}</p>
        <div className="mv-tempo" role="group" aria-label="Tempo em Palmela">
          <CoresTempo />
          {tempo && <>
            <IconeTempo codigo={tempo.codigo} noite={tempo.noite} t={58} />
            <b>{tempo.graus}°</b>
            <p><span>{ceu(tempo.codigo)} em Palmela</span>Máx. {tempo.max}°, mín. {tempo.min}°<br />Pôr do sol às {tempo.por}</p>
          </>}
        </div>
      </div>

      <nav className="mv-setores" aria-label="Escolher setor">
        {SETORES.map((s, i) => { const novas = (s.leads && resumo?.[s.leads]) || 0; return (
          <Link key={s.href} href={s.href} ref={el => { cartoes.current[i] = el }} className={i === ativo ? 'on' : ''}
            {...(s.externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            aria-label={`${s.externo ? 'Abrir' : 'Entrar em'} ${s.nome}, ${s.area}${novas ? `, ${novas} por contactar` : ''}`}
            onPointerEnter={e => { if (e.pointerType === 'mouse') setAtivo(i) }} onFocus={() => setAtivo(i)} onClick={e => entrar(e, s)}>
            <span className="mv-logo"><span style={{ transform: s.escala ? `translateY(9%) scale(${s.escala})` : undefined }}><Image src={s.logo} alt="" fill loading="eager" decoding="sync" sizes="240px" /></span></span>
            <span className="mv-txt"><b>{s.area}</b><small>{s.nome}</small></span>
            {novas > 0 && <em aria-hidden title={`${novas} ${novas === 1 ? 'lead' : 'leads'} por contactar`} />}
            <i aria-hidden><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={s.externo ? 'M7 17L17 7M9 7h8v8' : 'M5 12h14M13 6l6 6-6 6'} /></svg></i>
          </Link>
        ) })}
      </nav>
    </div>
  )
}
