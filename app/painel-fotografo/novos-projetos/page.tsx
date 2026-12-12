'use client'

// Painel do Fotógrafo › Os meus casamentos: os casamentos em que o fotógrafo está na
// equipa, com a fase e o prazo do Departamento de Fotografia (lib/fotografiaFluxo.ts):
// sneak peek 48 h → galeria online 7 dias → fotos p/ seleção 30 dias → seleção dos
// noivos → edição 30 dias → entregue. As fases mudam no Departamento (RL); aqui só se vê.
// Design em vidro do Departamento de Fotografia (MolduraPainel).

import { Suspense, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { MolduraPainel, NumerosPainel } from '../_components/MolduraPainel'
import { getFotografoId } from '../_data/freelancer-profile'

type Casamento = {
  referencia: string
  noivos: string | null
  data: string
  local: string | null
  funcoes: string[]
  fase: string
  faseTitulo: string
  prazo: string | null
  album: string | null
}

const OURO = '#d8be93'
const COR_FASE: Record<string, string> = {
  agendado: '#b3aca0', sneakpeek: '#e3b7aa', galerias: '#dba27c', selecao: '#e6c98f',
  escolha: '#a9b8c4', selecionadas: '#9fbfb0', edicao: '#c3afd0', entregue: '#9db58b',
}
const ORDEM = ['sneakpeek', 'galerias', 'selecao', 'escolha', 'selecionadas', 'edicao', 'agendado', 'entregue']
const FILTROS = [
  { k: 'todos', t: 'Todos' },
  { k: 'curso', t: 'Em curso' },
  { k: 'agendado', t: 'Por realizar' },
  { k: 'entregue', t: 'Entregues' },
]

const hoje = () => new Date().toISOString().slice(0, 10)
const dias = (iso: string) => Math.round((new Date(iso + 'T12:00:00Z').getTime() - new Date(hoje() + 'T12:00:00Z').getTime()) / 86400000)
const dataPt = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })

function OsMeusCasamentos() {
  const params = useSearchParams()
  const [lista, setLista] = useState<Casamento[] | null>(null)
  const [erro, setErro] = useState('')
  const [filtro, setFiltro] = useState('curso')

  useEffect(() => {
    const id = getFotografoId(params?.get('freelancer'))
    if (!id) { setLista([]); return }
    fetch(`/api/painel-fotografo/casamentos?freelancer=${encodeURIComponent(id)}`)
      .then(r => r.json())
      .then(d => { if (d.error) setErro(d.error); setLista(Array.isArray(d.casamentos) ? d.casamentos : []) })
      .catch(() => { setErro('Não foi possível carregar os casamentos.'); setLista([]) })
  }, [params])

  const contas = useMemo(() => {
    const l = lista ?? []
    return {
      curso: l.filter(c => c.fase !== 'agendado' && c.fase !== 'entregue').length,
      agendado: l.filter(c => c.fase === 'agendado').length,
      entregue: l.filter(c => c.fase === 'entregue').length,
      atrasados: l.filter(c => c.prazo && c.fase !== 'entregue' && dias(c.prazo) < 0).length,
    }
  }, [lista])

  const visiveis = useMemo(() => (lista ?? [])
    .filter(c => filtro === 'todos' || (filtro === 'curso' ? c.fase !== 'agendado' && c.fase !== 'entregue' : c.fase === filtro))
    .sort((a, b) => ORDEM.indexOf(a.fase) - ORDEM.indexOf(b.fase) || (a.prazo ?? a.data).localeCompare(b.prazo ?? b.data)), [lista, filtro])

  return (
    <div className="crm-v ft pf pd">
      <MolduraPainel titulo="Os meus casamentos"
        texto="Sneak peek em 48 horas, galeria online em 7 dias, fotos para seleção em 30 dias e edição 30 dias depois de chegar a seleção dos noivos."
        lado={<NumerosPainel titulo="Os meus números" itens={[
          { l: 'Em curso', v: lista ? contas.curso : '–', cor: OURO },
          { l: 'Atrasados', v: lista ? contas.atrasados : '–', cor: contas.atrasados > 0 ? '#e3a090' : undefined },
          { l: 'Por realizar', v: lista ? contas.agendado : '–' },
          { l: 'Entregues', v: lista ? contas.entregue : '–' },
        ]} />}>
        <nav className="flex flex-wrap gap-2 mb-8">
          {FILTROS.map(f => {
            const on = filtro === f.k
            return (
              <button key={f.k} type="button" onClick={() => setFiltro(f.k)} className={`cv-chip${on ? ' on' : ''}`}>
                {f.t}
              </button>
            )
          })}
        </nav>

        {erro && <p className="text-red-400 text-[14px] mb-6">{erro}</p>}
        {!lista && <p className="text-white/40 text-[14px] tracking-[0.2em] uppercase">A carregar…</p>}
        {lista && visiveis.length === 0 && !erro && (
          <p className="text-white/40 text-[15px]">Sem casamentos neste filtro.</p>
        )}

        <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 360px), 1fr))' }}>
          {visiveis.map(c => {
            const cor = COR_FASE[c.fase] ?? OURO
            const falta = c.prazo && c.fase !== 'entregue' ? dias(c.prazo) : null
            return (
              <article key={c.referencia}
                className="rounded-[22px] border border-white/[0.08] bg-[#111111]/90 p-5 transition-all duration-300 hover:border-[#C9A84C]/45 hover:shadow-[0_0_50px_-20px_rgba(201,168,76,0.6)] hover:-translate-y-1"
                style={{ borderLeft: `2px solid ${cor}` }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold uppercase text-white text-[20px] leading-tight truncate">{c.noivos || c.referencia}</p>
                    <p className="text-[13px] text-white/50 mt-1 truncate">{dataPt(c.data)}{c.local ? ` · ${c.local}` : ''}</p>
                  </div>
                  <span className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] tracking-[0.2em] uppercase"
                    style={{ color: cor, background: cor + '1f', border: `1px solid ${cor}55` }}>
                    {c.faseTitulo}
                  </span>
                </div>

                {falta !== null && (
                  <p className={`mt-4 text-[13px] ${falta < 0 ? 'text-red-400' : falta <= 3 ? 'text-amber-300' : 'text-white/60'}`}>
                    Prazo {dataPt(c.prazo!)} · {falta < 0 ? `${-falta} ${-falta === 1 ? 'dia' : 'dias'} em atraso` : falta === 0 ? 'hoje' : `faltam ${falta} ${falta === 1 ? 'dia' : 'dias'}`}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {c.funcoes.map(f => (
                    <span key={f} className="rounded-full border border-[#C9A84C]/50 bg-[#C9A84C]/10 px-3 py-1 text-[11px] tracking-[0.12em] uppercase text-[#C9A84C]">{f}</span>
                  ))}
                  {c.album && (
                    <span className="rounded-full border border-white/15 px-3 py-1 text-[11px] tracking-[0.12em] uppercase text-white/60">Álbum · {c.album}</span>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </MolduraPainel>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <OsMeusCasamentos />
    </Suspense>
  )
}
