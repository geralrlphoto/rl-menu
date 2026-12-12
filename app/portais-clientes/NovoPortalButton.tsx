'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const TEMPLATE_PAGE_ID = '311220116d8a80d29468e817ae7bb79f'

// Keywords that identify each of the 11 desired sub-pages
const DESIRED_KEYWORDS = [
  'SOBRE', 'ATEND', 'CONTRATO', 'PAGAMENTO',
  'GUIA', 'FOTOGRAF', 'FILME', 'VIDEO',
  'BRIEFING', 'SAT', 'ÁREA', 'AREA', 'CRONOGRAMA',
]

function isDesiredSubpage(title: string): boolean {
  const t = title.toUpperCase()
  return DESIRED_KEYWORDS.some(kw => t.includes(kw))
}

export default function NovoPortalButton() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [ref, setRef] = useState('')
  const [step, setStep] = useState<'input' | 'loading' | 'confirm' | 'creating' | 'error'>('input')
  const [evento, setEvento] = useState<any>(null)
  const [errorMsg, setErrorMsg] = useState('')

  function reset() {
    setOpen(false)
    setRef('')
    setStep('input')
    setEvento(null)
    setErrorMsg('')
  }

  async function handleVerificar() {
    if (!ref.trim()) return
    setStep('loading')
    setErrorMsg('')
    try {
      const d = await fetch(`/api/evento-by-ref?ref=${encodeURIComponent(ref.trim())}`).then(r => r.json())
      if (!d.found) {
        setErrorMsg(`Referência "${ref.trim()}" não encontrada em Casamentos.`)
        setStep('error')
        return
      }
      setEvento(d.evento)
      setStep('confirm')
    } catch {
      setErrorMsg('Erro de ligação. Tenta novamente.')
      setStep('error')
    }
  }

  async function handleCriar() {
    setStep('creating')
    try {
      // 1. Create portal in Supabase
      const res = await fetch('/api/portais', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referencia: evento.referencia,
          noiva: evento.nome_noiva ?? '',
          noivo: evento.nome_noivo ?? '',
          data: evento.data_evento ?? null,
          local: evento.local ?? '',
          valorFoto: evento.valor_foto ?? null,
          valorVideo: evento.valor_video ?? null,
        }),
      })
      if (!res.ok) throw new Error('Erro ao criar portal')

      // 2. Fetch template blocks to compute hiddenNav
      const templateData = await fetch(`/api/portais-clientes?id=${TEMPLATE_PAGE_ID}`).then(r => r.json())
      const allChildPages: Array<{ id: string; title: string }> = (templateData.blocks ?? [])
        .filter((b: any) => b.type === 'child_page')
        .map((b: any) => ({ id: b.id, title: b.child_page?.title ?? '' }))

      const hiddenNav = allChildPages
        .filter(p => !isDesiredSubpage(p.title))
        .map(p => p.id)

      // 3. If there are pages to hide, patch the portal settings
      if (hiddenNav.length > 0) {
        await fetch('/api/portais', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            referencia: evento.referencia,
            updates: { settings: { hiddenNav } },
          }),
        })
      }

      // Mark as admin so edit controls appear immediately after redirect
      sessionStorage.setItem(`portalAdmin_${evento.referencia}`, 'true')
      reset()
      router.push(`/portal-cliente/ref/${encodeURIComponent(evento.referencia)}`)
    } catch {
      setErrorMsg('Erro ao criar portal. Tenta novamente.')
      setStep('error')
    }
  }

  const fmtDate = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="cv-btn ouro">Novo portal</button>

      {open && (
        <div className="pc-fundo" onClick={e => { if (e.target === e.currentTarget && step !== 'creating') reset() }}>
          <div className="pc-janela" role="dialog" aria-modal="true" aria-label="Novo portal">
            <div className="pc-jcab">
              <h2>Novo portal</h2>
              {step !== 'creating' && <button type="button" onClick={reset} aria-label="Fechar">✕</button>}
            </div>

            {(step === 'input' || step === 'error') && (
              <form onSubmit={e => { e.preventDefault(); handleVerificar() }}>
                <label>
                  <span className="pc-etq">Referência do evento</span>
                  <input autoFocus value={ref} onChange={e => setRef(e.target.value.toUpperCase())} placeholder="CAS_034_26_RL" className="pc-campo" />
                </label>
                {step === 'error' && <p className="pc-erro">{errorMsg}</p>}
                <div className="pc-botoes">
                  <button type="button" onClick={reset} className="cv-btn">Cancelar</button>
                  <button type="submit" disabled={!ref.trim()} className="cv-btn ouro">Verificar</button>
                </div>
              </form>
            )}

            {step === 'loading' && <p className="pc-espera">A verificar a referência…</p>}

            {step === 'confirm' && evento && (
              <>
                <div className="pc-ficha">
                  <small>{evento.referencia}</small>
                  <b>{[evento.nome_noiva, evento.nome_noivo].filter(Boolean).join(' & ') || 'Sem nomes'}</b>
                  <p>{[evento.data_evento && fmtDate(evento.data_evento), evento.local].filter(Boolean).join(' · ')}</p>
                </div>
                <p className="pc-nota">Vais criar um portal só para este cliente.</p>
                <div className="pc-botoes">
                  <button type="button" onClick={() => setStep('input')} className="cv-btn">Voltar</button>
                  <button type="button" onClick={handleCriar} className="cv-btn ouro">Criar portal</button>
                </div>
              </>
            )}

            {step === 'creating' && <p className="pc-espera">A criar o portal…</p>}
          </div>
        </div>
      )}
    </>
  )
}
