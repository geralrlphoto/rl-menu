'use client'

// Painel do Fotógrafo › Os meus casamentos: os casamentos em que o fotógrafo está na
// equipa, com a fase do Departamento de Fotografia (lib/fotografiaFluxo.ts):
// sneak peek 48 h → galeria online 7 dias → fotos p/ seleção 30 dias → seleção dos
// noivos → edição 30 dias → entregue. As fases mudam no Departamento (RL); aqui só se vê.
// O que falta ao membro fazer vem de lib/etapasFotografo.ts (lib/painelFotografo.ts).
// Design em vidro do Departamento de Fotografia (MolduraPainel).

import { useMemo, useState } from 'react'
import { MolduraPainel, NumerosPainel } from '../_components/MolduraPainel'
import { usePainel, OURO, CORAL, dataPt, textoDias, corTom } from '../_components/DadosPainel'

const COR_FASE: Record<string, string> = {
  agendado: '#b3aca0', sneakpeek: '#e3b7aa', galerias: '#dba27c', selecao: '#e6c98f',
  escolha: '#a9b8c4', selecionadas: '#9fbfb0', edicao: '#c3afd0', entregue: '#9db58b',
}
const ORDEM = ['sneakpeek', 'galerias', 'selecao', 'escolha', 'selecionadas', 'edicao', 'agendado', 'entregue']
const FILTROS = [
  { k: 'todos', t: 'Todos' },
  { k: 'fazer', t: 'Com trabalho meu' },
  { k: 'curso', t: 'Em curso' },
  { k: 'agendado', t: 'Por realizar' },
  { k: 'entregue', t: 'Entregues' },
]

export default function OsMeusCasamentos() {
  const { dados } = usePainel()
  const lista = dados?.casamentos
  const [filtro, setFiltro] = useState('curso')

  const contas = useMemo(() => {
    const l = lista ?? []
    return {
      curso: l.filter(c => c.fase !== 'agendado' && c.fase !== 'entregue').length,
      agendado: l.filter(c => c.fase === 'agendado').length,
      entregue: l.filter(c => c.fase === 'entregue').length,
      fazer: l.filter(c => c.acoes.length).length,
    }
  }, [lista])

  const visiveis = useMemo(() => {
    const prazo = (c: NonNullable<typeof lista>[number]) => c.acoes[0]?.prazo ?? (c.acoes.length ? '0' : '9999')
    return (lista ?? [])
      .filter(c => filtro === 'todos' || (filtro === 'fazer' ? c.acoes.length > 0 : filtro === 'curso' ? c.fase !== 'agendado' && c.fase !== 'entregue' : c.fase === filtro))
      .sort((a, b) => filtro === 'fazer' ? prazo(a).localeCompare(prazo(b)) : ORDEM.indexOf(a.fase) - ORDEM.indexOf(b.fase) || a.data.localeCompare(b.data))
  }, [lista, filtro])

  return (
    <div className="crm-v ft pf pd">
      <MolduraPainel titulo="Os meus casamentos"
        texto="Em que fase está cada casamento e o que falta entregares em cada um."
        lado={lista && <NumerosPainel titulo="Os meus números" itens={[
          { l: 'Com trabalho teu', v: contas.fazer, cor: contas.fazer ? CORAL : undefined },
          { l: 'Em curso', v: contas.curso, cor: OURO },
          { l: 'Por realizar', v: contas.agendado },
          { l: 'Entregues', v: contas.entregue },
        ]} />}>
        {lista && <>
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

        {visiveis.length === 0 && (
          <p className="text-white/40 text-[15px]">Sem casamentos neste filtro.</p>
        )}

        <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 360px), 1fr))' }}>
          {visiveis.map(c => {
            const cor = COR_FASE[c.fase] ?? OURO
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

                {c.acoes.map(a => (
                  <p key={a.tipo} className="pf-acao"><b>{a.texto}</b><small style={{ color: corTom(a.dias) }}>{a.prazo ? `${dataPt(a.prazo)} · ${textoDias(a.dias)}` : 'Sem prazo'}</small></p>
                ))}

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
        </>}
      </MolduraPainel>
    </div>
  )
}
