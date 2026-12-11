'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '@/lib/supabaseAdmin'
import { ANALISE_COLS } from './RelatorioReuniao'
import NovaAnalise from './NovaAnalise'
import PromptAnalistaPainel from './PromptAnalistaPainel'
import { montarPainel } from './painel'
import './painel.css'

// /crm/analises: painel em vidro sobre a sala de reuniões (design aprovado a 2026-12-11).
// O ecrã é desenhado por painel.ts; aqui só se carregam os dados e se põem os botões de sempre.

export default function AnalisesPage() {
  const raiz = useRef<HTMLDivElement>(null)
  const [dados, setDados] = useState<any[] | null>(null)
  const [acoes, setAcoes] = useState<HTMLElement | null>(null)
  const [verPrompt, setVerPrompt] = useState(false)

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('crm_analises_reuniao').select(ANALISE_COLS)
        .order('data_reuniao', { ascending: false }).limit(300)
      const lista = (data ?? []) as any[]
      const ids = Array.from(new Set(lista.map(a => a.contact_id)))
      const leads: Record<string, { nome: string | null; status: string | null }> = {}
      if (ids.length) {
        const { data: ls } = await supabase.from('crm_contacts').select('id,nome,status').in('id', ids)
        ;(ls ?? []).forEach((l: any) => { leads[l.id] = l })
      }
      setDados(lista.map(a => ({ ...a, nome: leads[a.contact_id]?.nome ?? null, status: leads[a.contact_id]?.status ?? null })))
    })()
  }, [])

  useEffect(() => {
    const el = raiz.current
    if (!el || !dados) return
    // altura certa por baixo da barra do menu
    const medir = () => el.style.setProperty('--an-topo', Math.max(0, el.getBoundingClientRect().top + window.scrollY) + 'px')
    medir()
    const parar = montarPainel(el, dados)
    setAcoes(el.querySelector('#acoes') as HTMLElement)
    window.addEventListener('resize', medir)
    return () => { parar(); window.removeEventListener('resize', medir); setAcoes(null) }
  }, [dados])

  return (
    <>
      <div ref={raiz} className="an-root">
        {!dados && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'rgba(243,237,226,.5)', letterSpacing: '.3em', fontSize: 11 }}>A CARREGAR…</div>}
      </div>
      {acoes && createPortal(
        <>
          <NovaAnalise />
          <button onClick={() => setVerPrompt(true)}
            className="text-[11px] tracking-[0.2em] uppercase px-4 py-2.5 rounded-xl border border-white/15 text-white/70 bg-black/30 hover:bg-white/10 transition-all">
            Prompt
          </button>
        </>, acoes)}
      {verPrompt && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 pt-16 overflow-y-auto" onClick={() => setVerPrompt(false)}>
          <div className="w-full max-w-3xl" onClick={e => e.stopPropagation()}>
            <PromptAnalistaPainel />
          </div>
        </div>
      )}
    </>
  )
}
