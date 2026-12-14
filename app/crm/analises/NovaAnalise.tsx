'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseAdmin'
import { createPortal } from 'react-dom'
import { preencherPrompt } from './promptAnalista'
import { ENCERRADA_STATUSES } from '@/lib/crm'

// Botão "Analisar nova reunião": preenche o prompt oficial do analista (promptAnalista.ts) para a lead
// escolhida, copia-o e abre a app Claude (o Claude Code faz a transcrição e
// grava o relatório em crm_analises_reuniao).

type LeadReuniao = { id: string; nome: string | null; reuniao_data: string | null; status: string | null; reuniao_gravacao: string | null }

// Como acabou a lead: fechou, não fechou (inclui Encerrado, Sem resposta e Cancelado) ou ainda em conversa
const RESULTADOS = ['Fecharam', 'Não fecharam', 'Ainda sem decisão'] as const
const resultado = (l: LeadReuniao): typeof RESULTADOS[number] =>
  l.status === 'Fechou' ? 'Fecharam' : ENCERRADA_STATUSES.includes(l.status ?? '') ? 'Não fecharam' : 'Ainda sem decisão'
// Só se escreve o estado quando o título do grupo não o diz
const detalhe = (l: LeadReuniao) => l.status && !['Fechou', 'NÃO FECHOU'].includes(l.status) ? ` · ${l.status}` : ''

// variante 'rail': ícone + na barra da esquerda do painel /crm/analises
export default function NovaAnalise({ variante }: { variante?: 'rail' } = {}) {
  const [aberto, setAberto] = useState(false)
  const [leads, setLeads] = useState<LeadReuniao[]>([])
  const [leadId, setLeadId] = useState('')
  const [video, setVideo] = useState('E:\\reunioes\\')
  const [copiado, setCopiado] = useState(false)
  const [analisadas, setAnalisadas] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!aberto || leads.length) return
    // reuniao_gravacao é preenchido por analise_reunioes/sincronizar_gravacoes.py (data/hora do ficheiro)
    Promise.all([
      supabase.from('crm_contacts').select('id,nome,reuniao_data,status,reuniao_gravacao')
        .not('reuniao_gravacao', 'is', null).order('reuniao_data', { ascending: false }).limit(200),
      supabase.from('eventos_2026').select('crm_contact_id').not('crm_contact_id', 'is', null).limit(1000),
    ]).then(([l, e]) => {
      // Lead repetida (mesmo casal e mesmo vídeo): fica só a que está ligada ao evento
      const comEvento = new Set((e.data ?? []).map(x => x.crm_contact_id))
      const unicas = new Map<string, LeadReuniao>()
      for (const x of (l.data ?? []) as LeadReuniao[]) {
        const k = `${(x.nome ?? '').trim().toLowerCase()}|${x.reuniao_gravacao}`
        if (!unicas.has(k) || comEvento.has(x.id)) unicas.set(k, x)
      }
      setLeads([...unicas.values()])
    })
    supabase.from('crm_analises_reuniao').select('contact_id')
      .then(({ data }) => setAnalisadas(new Set((data ?? []).map(d => d.contact_id))))
  }, [aberto, leads.length])

  // Botão "Analisar" da lista Por analisar (painel.ts): abre já com a lead escolhida
  useEffect(() => {
    const abrir = (e: Event) => {
      const { id, video } = (e as CustomEvent).detail
      setLeadId(id); setVideo(video); setCopiado(false); setAberto(true)
    }
    window.addEventListener('analisar-lead', abrir)
    return () => window.removeEventListener('analisar-lead', abrir)
  }, [])

  const lead = leads.find(l => l.id === leadId)

  async function copiarEAbrir() {
    if (!lead) return
    try { await navigator.clipboard.writeText(preencherPrompt(lead, video.trim())) } catch { /* sem clipboard */ }
    setCopiado(true)
    // Traz a app Claude para a frente (se estiver instalada; caso contrário não faz nada)
    window.location.href = 'claude://'
  }

  return (
    <>
      {variante === 'rail' ? (
        <a href="#" role="button" data-tip="Analisar nova reunião" className="nova"
          onClick={e => { e.preventDefault(); setAberto(true); setCopiado(false) }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        </a>
      ) : <button onClick={() => { setAberto(true); setCopiado(false) }}
        className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase px-4 py-2.5 rounded-xl border border-gold/50 text-gold bg-gold/10 hover:bg-gold/20 transition-all">
        <span className="text-base leading-none">+</span> Analisar nova reunião
      </button>}

      {aberto && createPortal(
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAberto(false)}>
          <div className="w-full max-w-lg bg-[#121212] border border-white/10 rounded-2xl p-6 flex flex-col gap-4" onClick={e => e.stopPropagation()}>
            <div>
              <h2 className="text-xs tracking-[0.3em] text-gold uppercase">Analisar nova reunião</h2>
              <p className="text-[12px] text-white/40 mt-1">Analista crítico especializado em reuniões de casamento</p>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs tracking-widest text-white/30 uppercase">Reunião gravada</span>
              <select value={leadId} onChange={e => {
                const l = leads.find(x => x.id === e.target.value)
                setLeadId(e.target.value); setCopiado(false)
                if (l?.reuniao_gravacao) setVideo(l.reuniao_gravacao)
              }}
                className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold/50">
                <option value="" className="bg-[#121212]">{leads.length ? 'Escolher reunião gravada…' : 'A carregar…'}</option>
                {[false, true].flatMap(feita => RESULTADOS.map(r => ({
                  titulo: `${feita ? 'Já analisadas' : 'Por analisar'} · ${r}`, marca: feita ? '✓ ' : '',
                  itens: leads.filter(l => analisadas.has(l.id) === feita && resultado(l) === r),
                }))).filter(g => g.itens.length).map(g => (
                  <optgroup key={g.titulo} label={`${g.titulo} (${g.itens.length})`} className="bg-[#121212]">
                    {g.itens.map(l => (
                      <option key={l.id} value={l.id} className="bg-[#121212]">
                        {g.marca}{l.nome} · {l.reuniao_data?.split('-').reverse().join('/')}{detalhe(l)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {lead && (
              <p className={`-mt-2 text-[12px] ${resultado(lead) === 'Fecharam' ? 'text-green-400/80' : resultado(lead) === 'Não fecharam' ? 'text-red-300/80' : 'text-white/50'}`}>
                {{ 'Fecharam': 'Fechou connosco', 'Não fecharam': 'Não fechou', 'Ainda sem decisão': 'Ainda sem decisão' }[resultado(lead)]}{detalhe(lead)}
              </p>
            )}
            {lead && analisadas.has(lead.id) && (
              <p className="-mt-2 text-[12px] text-yellow-200/80">
                Esta reunião já tem relatório. Uma nova análise acrescenta outro, sem apagar o anterior.
              </p>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-xs tracking-widest text-white/30 uppercase">
                Caminho do vídeo{lead?.reuniao_gravacao && video === lead.reuniao_gravacao ? <span className="normal-case tracking-normal text-green-400/80"> · encontrado pela data da reunião</span> : ''}
              </span>
              <input value={video} onChange={e => { setVideo(e.target.value); setCopiado(false) }}
                placeholder="E:\reunioes\2026-09-14 13-59-28.mp4"
                className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono placeholder-white/20 focus:outline-none focus:border-gold/50" />
            </label>

            {copiado ? (
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl px-4 py-3 text-[13px] text-green-300 leading-relaxed">
                Prompt copiado. Na app Claude, abre o separador <b>Code</b> na pasta <span className="font-mono">rui claude code</span>, cola (Ctrl+V) e envia. Quando terminar, o relatório aparece aqui e na ficha.
              </div>
            ) : (
              <p className="text-[12px] text-white/35 leading-relaxed">
                O prompt é copiado e a app Claude abre. A transcrição e a análise correm no teu computador (cerca de 30 min para 1 h de reunião).
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button onClick={() => setAberto(false)} className="text-[11px] tracking-[0.2em] uppercase px-4 py-2 rounded-lg text-white/40 hover:text-white/70">Fechar</button>
              <button onClick={copiarEAbrir} disabled={!lead || !video.trim().toLowerCase().match(/\.(mp4|mov|mkv|m4a|mp3|wav|webm)$/)}
                className="text-[11px] tracking-[0.2em] uppercase px-4 py-2 rounded-lg border border-gold/50 text-gold bg-gold/10 hover:bg-gold/20 disabled:opacity-30 transition-all">
                {copiado ? 'Copiar de novo' : 'Copiar e abrir Claude'}
              </button>
            </div>
          </div>
        </div>
      , document.body)}
    </>
  )
}
