'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/* Reunião por voz com o Account Manager, sem custos:
   - a página lê o resumo e cada prioridade em voz alta (speechSynthesis do browser);
   - o Rui responde a falar (reconhecimento de voz do Chrome, pt-PT);
   - no fim grava a ata em /api/account-manager/reuniao.
   Depois, no Claude Code, "lê a reunião" executa o que ficou decidido. */

type Prioridade = { titulo: string; detalhe?: string }
type Props = { notaId: string | null; resumo: string; prioridades: Prioridade[]; onFechar: () => void }

const OURO = '#C9A84C'
const PALAVRAS_SEGUINTE = /\b(seguinte|próximo|proximo|passa|avança|avanca)\.?\s*$/i

export default function ReuniaoVoz({ notaId, resumo, prioridades, onFechar }: Props) {
  // passo -1 = abertura (resumo); 0..n-1 = prioridades; n = "mais alguma coisa?"; n+1 = fim
  const n = prioridades.length
  const [passo, setPasso] = useState(-1)
  const [respostas, setRespostas] = useState<string[]>(() => prioridades.map(() => ''))
  const [notasLivres, setNotasLivres] = useState('')
  const [aFalar, setAFalar] = useState(false)   // a página está a ler
  const [aOuvir, setAOuvir] = useState(false)   // o microfone está ligado
  const [parcial, setParcial] = useState('')
  const [estado, setEstado] = useState<'' | 'a gravar' | 'gravada' | 'erro'>('')
  const [erro, setErro] = useState('')
  const recRef = useRef<any>(null)
  const passoRef = useRef(passo)
  passoRef.current = passo

  const semVoz = typeof window !== 'undefined' && !('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)

  const textoDoPasso = useCallback((p: number) => {
    if (p === -1) return `Bom dia Rui. Vamos à reunião. ${resumo} Temos ${n} pontos. Em cada um, responde a falar e diz "seguinte" para avançar.`
    if (p >= 0 && p < n) return `Ponto ${p + 1}. ${prioridades[p].titulo}. ${prioridades[p].detalhe ?? ''}`
    if (p === n) return 'Mais alguma coisa que queiras que eu trate?'
    return 'Reunião terminada. Grava a ata e diz-me no Claude Code: lê a reunião.'
  }, [resumo, prioridades, n])

  const pararOuvir = useCallback(() => {
    try { recRef.current?.stop() } catch { /* já parado */ }
    recRef.current = null
    setAOuvir(false)
    setParcial('')
  }, [])

  const juntar = useCallback((p: number, txt: string) => {
    const t = txt.trim()
    if (!t) return
    if (p >= 0 && p < n) setRespostas(r => r.map((v, i) => (i === p ? (v ? `${v} ${t}` : t) : v)))
    else if (p === n) setNotasLivres(v => (v ? `${v} ${t}` : t))
  }, [n])

  const ouvir = useCallback(() => {
    if (semVoz) return
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    const rec = new SR()
    rec.lang = 'pt-PT'
    rec.continuous = true
    rec.interimResults = true
    rec.onresult = (ev: any) => {
      let interino = ''
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i]
        if (r.isFinal) {
          let txt: string = r[0].transcript
          const avancar = PALAVRAS_SEGUINTE.test(txt.trim())
          if (avancar) txt = txt.trim().replace(PALAVRAS_SEGUINTE, '')
          juntar(passoRef.current, txt)
          if (avancar) { pararOuvir(); setPasso(p => p + 1) }
        } else interino += r[0].transcript
      }
      setParcial(interino)
    }
    rec.onerror = (e: any) => { if (e.error !== 'no-speech' && e.error !== 'aborted') setErro(`Microfone: ${e.error}`) }
    rec.onend = () => { if (recRef.current === rec) { recRef.current = null; setAOuvir(false); setParcial('') } }
    recRef.current = rec
    setErro('')
    try { rec.start(); setAOuvir(true) } catch { /* já a ouvir */ }
  }, [semVoz, juntar, pararOuvir])

  const falar = useCallback((p: number) => {
    pararOuvir()
    const s = window.speechSynthesis
    s.cancel()
    const u = new SpeechSynthesisUtterance(textoDoPasso(p))
    const vozes = s.getVoices()
    u.voice = vozes.find(v => v.lang === 'pt-PT') ?? vozes.find(v => v.lang?.startsWith('pt')) ?? null
    u.lang = 'pt-PT'
    u.rate = 1.02
    u.onstart = () => setAFalar(true)
    u.onend = () => { setAFalar(false); if (p <= n && passoRef.current === p) ouvir() }
    u.onerror = () => setAFalar(false)
    s.speak(u)
  }, [textoDoPasso, ouvir, pararOuvir, n])

  // Cada passo novo é lido em voz alta (as vozes do Chrome carregam com atraso)
  useEffect(() => {
    const s = window.speechSynthesis
    const iniciar = () => falar(passo)
    if (s.getVoices().length) { iniciar(); return }
    const t = setTimeout(iniciar, 500)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passo])

  useEffect(() => () => { window.speechSynthesis.cancel(); try { recRef.current?.stop() } catch { /* */ } }, [])

  async function gravar() {
    pararOuvir()
    window.speechSynthesis.cancel()
    setEstado('a gravar')
    try {
      const r = await fetch('/api/account-manager/reuniao', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nota_id: notaId, notas_livres: notasLivres, respostas: prioridades.map((p, i) => ({ titulo: p.titulo, resposta: respostas[i] })) }),
      })
      const j = await r.json()
      if (!r.ok || !j.ok) throw new Error(j.error ?? 'erro')
      setEstado('gravada')
    } catch (e) {
      setEstado('erro'); setErro(e instanceof Error ? e.message : 'erro')
    }
  }

  const irPara = (p: number) => { pararOuvir(); setPasso(Math.max(-1, Math.min(n + 1, p))) }
  const respondidas = respostas.filter(Boolean).length
  const titulo = passo === -1 ? 'Abertura' : passo < n ? prioridades[passo].titulo : passo === n ? 'Mais alguma coisa?' : 'Fim da reunião'
  const detalhe = passo === -1 ? resumo : passo < n ? prioridades[passo].detalhe ?? '' : ''
  const atual = passo >= 0 && passo < n ? respostas[passo] : passo === n ? notasLivres : ''
  const pilula = 'rounded-full px-5 py-2.5 font-semibold text-[15px] border transition-all disabled:opacity-40'

  return (
    <div className="fixed inset-0 z-[80] bg-[#070707]/[0.97] backdrop-blur-md overflow-y-auto">
      <div className="max-w-3xl mx-auto px-6 py-10 sm:py-16 min-h-full flex flex-col">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] font-medium tracking-[0.3em] uppercase" style={{ color: OURO }}>Reunião · Account Manager</p>
          <button onClick={() => { window.speechSynthesis.cancel(); pararOuvir(); onFechar() }} className="text-white/45 hover:text-white text-[15px]">Fechar ✕</button>
        </div>

        {/* progresso */}
        <div className="mt-6 flex gap-1.5">
          {[-1, ...prioridades.map((_, i) => i), n].map(p => (
            <button key={p} onClick={() => irPara(p)} className="h-1.5 flex-1 rounded-full transition-colors"
              style={{ background: p === passo ? OURO : p < passo || (p >= 0 && p < n && respostas[p]) ? 'rgba(201,168,76,.45)' : 'rgba(255,255,255,.1)' }} />
          ))}
        </div>

        {/* orbe a falar / a ouvir */}
        <div className="flex justify-center mt-12">
          <div className={`am-orbe ${aFalar ? 'am-fala' : aOuvir ? 'am-ouve' : ''}`} />
        </div>
        <p className="text-center mt-5 text-[14px] tracking-[0.15em] uppercase text-white/45">
          {aFalar ? 'A ler…' : aOuvir ? 'A ouvir-te… diz "seguinte" para avançar' : passo > n ? '' : 'Em pausa'}
        </p>

        <div className="mt-10">
          <p className="text-[13px] text-white/40">{passo >= 0 && passo < n ? `Ponto ${passo + 1} de ${n}` : ''}</p>
          <h2 className="text-white font-semibold text-[26px] sm:text-[32px] leading-tight mt-1">{titulo}</h2>
          {detalhe && <p className="text-white/55 text-[16px] mt-3 leading-relaxed">{detalhe}</p>}
        </div>

        {passo >= 0 && passo <= n && (
          <div className="mt-8">
            <p className="text-[11px] tracking-[0.2em] uppercase text-white/35 mb-2">A tua resposta (podes corrigir à mão)</p>
            <textarea value={atual + (parcial ? (atual ? ' ' : '') + parcial : '')}
              onChange={e => passo < n ? setRespostas(r => r.map((v, i) => (i === passo ? e.target.value : v))) : setNotasLivres(e.target.value)}
              rows={4} className="w-full rounded-[16px] bg-black/50 border border-white/[0.12] focus:border-[#C9A84C]/60 outline-none px-4 py-3 text-[17px] text-white" />
          </div>
        )}

        {passo > n && (
          <div className="mt-8 space-y-3">
            {prioridades.map((p, i) => (
              <div key={i} className="rounded-[14px] border border-white/[0.08] bg-black/40 px-4 py-3">
                <p className="text-[15px] font-semibold text-white">{i + 1}. {p.titulo}</p>
                <p className={`text-[15px] mt-1 ${respostas[i] ? 'text-[#e8d9b0]' : 'text-white/30'}`}>{respostas[i] || 'Sem resposta'}</p>
              </div>
            ))}
            {notasLivres && <div className="rounded-[14px] border border-white/[0.08] bg-black/40 px-4 py-3"><p className="text-[15px] font-semibold">Outros assuntos</p><p className="text-[15px] mt-1 text-[#e8d9b0]">{notasLivres}</p></div>}
          </div>
        )}

        {erro && <p className="mt-4 text-red-300 text-[15px]">{erro}</p>}
        {semVoz && <p className="mt-4 text-amber-300 text-[15px]">Este browser não tem reconhecimento de voz. Usa o Chrome, ou escreve as respostas à mão.</p>}

        <div className="mt-auto pt-10 flex flex-wrap gap-2.5 justify-center">
          {passo <= n && <>
            <button onClick={() => irPara(passo - 1)} disabled={passo === -1} className={`${pilula} border-white/15 text-white/70 hover:border-white/35`}>‹ Anterior</button>
            <button onClick={() => falar(passo)} className={`${pilula} border-white/15 text-white/70 hover:border-white/35`}>Repetir</button>
            {!semVoz && (aOuvir
              ? <button onClick={pararOuvir} className={`${pilula} border-red-400/50 text-red-200`}>Parar microfone</button>
              : <button onClick={ouvir} className={`${pilula} border-[#C9A84C]/50 text-white`}>Falar</button>)}
            <button onClick={() => irPara(passo + 1)} className={`${pilula} text-black`} style={{ background: OURO, borderColor: OURO }}>Seguinte ›</button>
          </>}
          {passo > n && (estado === 'gravada'
            ? <p className="text-[16px] text-emerald-300 text-center w-full">Ata gravada ({respondidas} de {n} pontos respondidos). Diz-me no Claude Code: <b>lê a reunião</b>.</p>
            : <>
                <button onClick={() => irPara(n)} className={`${pilula} border-white/15 text-white/70`}>‹ Voltar</button>
                <button onClick={gravar} disabled={estado === 'a gravar'} className={`${pilula} text-black`} style={{ background: OURO, borderColor: OURO }}>
                  {estado === 'a gravar' ? 'A gravar…' : 'Gravar ata da reunião'}
                </button>
              </>)}
        </div>
      </div>

      <style>{`
        .am-orbe { width: 120px; height: 120px; border-radius: 9999px; background: radial-gradient(circle at 35% 30%, #f3e6c4, ${OURO} 45%, #5c4a1c 100%); box-shadow: 0 0 60px -10px rgba(201,168,76,.55); transition: transform .3s; }
        .am-fala { animation: amFala 1.1s ease-in-out infinite; }
        .am-ouve { animation: amOuve 1.6s ease-in-out infinite; box-shadow: 0 0 0 0 rgba(248,113,113,.5), 0 0 60px -10px rgba(201,168,76,.55); }
        @keyframes amFala { 0%,100% { transform: scale(1) } 50% { transform: scale(1.12) } }
        @keyframes amOuve { 0% { box-shadow: 0 0 0 0 rgba(201,168,76,.45) } 100% { box-shadow: 0 0 0 28px rgba(201,168,76,0) } }
      `}</style>
    </div>
  )
}
