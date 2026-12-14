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

// Noivos que fecharam, ainda vão casar e não têm nenhuma análise da reunião.
// Leads repetidas (mesmo nome e data) contam uma vez: fica a que está ligada ao evento.
async function carregarFalta(analisadas: Set<string>) {
  const hoje = new Date().toLocaleDateString('sv-SE')
  const [l, e] = await Promise.all([
    supabase.from('crm_contacts').select('id,nome,data_casamento,tipo_evento,reuniao_data,reuniao_gravacao')
      .eq('status', 'Fechou').order('data_casamento', { ascending: true }).limit(1000),
    supabase.from('eventos_2026').select('referencia,crm_contact_id').not('crm_contact_id', 'is', null).limit(1000),
  ])
  if (l.error || e.error) return null
  const refs = new Map((e.data ?? []).map((x: any) => [x.crm_contact_id, x.referencia]))
  const chave = (x: any) => `${(x.nome ?? '').trim().toLowerCase()}|${x.data_casamento}`
  const todas = (l.data ?? []) as any[]
  const feitas = new Set(todas.filter(x => analisadas.has(x.id)).map(chave))
  const unicas = new Map<string, any>()
  for (const x of todas) {
    const k = chave(x)
    if (!x.data_casamento || x.data_casamento < hoje || feitas.has(k) || /^teste\b/i.test((x.nome ?? '').trim())) continue
    if (!unicas.has(k) || (refs.has(x.id) && !refs.has(unicas.get(k).id))) unicas.set(k, x)
  }
  return [...unicas.values()].map(x => ({ ...x, referencia: refs.get(x.id) ?? null }))
}

export default function AnalisesPage() {
  const raiz = useRef<HTMLDivElement>(null)
  const [dados, setDados] = useState<any[] | null>(null)
  const [falta, setFalta] = useState<any[] | null>(null)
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
      setFalta(await carregarFalta(new Set(ids)))
      setDados(lista.map(a => ({ ...a, nome: leads[a.contact_id]?.nome ?? null, status: leads[a.contact_id]?.status ?? null })))
    })()
  }, [])

  useEffect(() => {
    const el = raiz.current
    if (!el || !dados) return
    // altura certa por baixo da barra do menu
    const medir = () => el.style.setProperty('--an-topo', Math.max(0, el.getBoundingClientRect().top + window.scrollY) + 'px')
    medir()
    const parar = montarPainel(el, dados, falta)
    setAcoes(el.querySelector('#railAcoes') as HTMLElement)
    window.addEventListener('resize', medir)
    return () => { parar(); window.removeEventListener('resize', medir); setAcoes(null) }
  }, [dados, falta])

  return (
    <>
      <div ref={raiz} className="an-root">
        {!dados && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'rgba(243,237,226,.5)', letterSpacing: '.3em', fontSize: 11 }}>A CARREGAR…</div>}
      </div>
      {acoes && createPortal(
        <>
          <NovaAnalise variante="rail" />
          <a href="#" role="button" data-tip="Prompt do analista" onClick={e => { e.preventDefault(); setVerPrompt(true) }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></svg>
          </a>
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
