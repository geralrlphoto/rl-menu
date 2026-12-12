'use client'

// Botão de gravar: escreve o que é dito (reconhecimento de voz do navegador) e
// entrega o texto quando a pessoa para de falar ou carrega em Terminar.

import { useEffect, useRef, useState } from 'react'

const ERROS: Record<string, string> = {
  'not-allowed': 'O microfone está bloqueado. Autoriza-o nas definições do navegador e tenta outra vez.',
  'service-not-allowed': 'O ditado está desligado neste aparelho. No iPhone, liga-o em Definições > Geral > Teclado > Ativar ditado.',
  'audio-capture': 'Não encontrei nenhum microfone.',
  'network': 'Sem ligação para passar a voz a texto. Tenta outra vez.',
  'language-not-supported': 'Este navegador não reconhece português.',
  'no-speech': 'Não ouvi nada. Tenta outra vez.',
}

// No Android cada resultado pode repetir o anterior com mais palavras: fica só o mais completo
function juntar(partes: string[]) {
  let t = ''
  for (const p of partes.map(x => x.trim()).filter(Boolean)) t = p.toLowerCase().startsWith(t.toLowerCase()) ? p : `${t} ${p}`
  return t
}

export default function GravarTarefa({ onTexto, onInicio }: { onTexto: (t: string) => void; onInicio: () => void }) {
  const [ativo, setAtivo] = useState(false)
  const [ouvido, setOuvido] = useState('')
  const [erro, setErro] = useState('')
  const rec = useRef<any>(null)
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  function largar() {
    clearTimeout(espera.current)
    const r = rec.current
    rec.current = null
    if (r) { r.onend = null; r.onresult = null; r.abort() }
  }
  useEffect(() => largar, [])

  function comecar() {
    const w = window as any
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!SR) { setErro('Este navegador não grava. Usa o Chrome ou o Safari, ou o microfone do teclado em Nova tarefa.'); return }
    setErro(''); setOuvido(''); onInicio()
    let texto = '', falha = ''
    const r = new SR()
    r.lang = 'pt-PT'; r.continuous = true; r.interimResults = true
    const parar = (ms: number) => { clearTimeout(espera.current); espera.current = setTimeout(() => r.stop(), ms) }
    r.onresult = (ev: any) => {
      texto = juntar(Array.from(ev.results as any[], (x: any) => x[0].transcript))
      setOuvido(texto)
      parar(4000) // 4 s em silêncio: acabou
    }
    r.onerror = (ev: any) => { falha = ev.error }
    r.onend = () => {
      clearTimeout(espera.current)
      rec.current = null
      setAtivo(false)
      if (texto) onTexto(texto)
      else setErro(ERROS[falha || 'no-speech'] ?? 'Não consegui gravar. Tenta outra vez.')
    }
    try { r.start() } catch { setErro('Não consegui gravar. Tenta outra vez.'); return }
    rec.current = r
    setAtivo(true)
    parar(12000)
  }

  return (
    <>
      <button type="button" className="cv-btn ouro" onClick={ativo ? () => rec.current?.stop() : comecar}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
        {ativo ? 'Terminar' : 'Gravar tarefa'}
      </button>
      {ativo && (
        <div className="cv-panel tf-ouvir" role="status">
          <span className="tf-ondas" aria-hidden>{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ animationDelay: `${i * 0.13}s` }} />)}</span>
          <p className={ouvido ? '' : 'vazio'}>{ouvido || 'Estou a ouvir. Diz, por exemplo: enviar as fotos à Ana até sexta.'}</p>
          <button type="button" className="cv-btn" onClick={() => { largar(); setAtivo(false) }}>Cancelar</button>
        </div>
      )}
      {erro && <p className="ft-erro tf-erro" role="alert">{erro}</p>}
    </>
  )
}
