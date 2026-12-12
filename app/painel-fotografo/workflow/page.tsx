'use client'

// Painel do Fotógrafo › Workflow: as 6 etapas do fluxo de trabalho (lib/etapasFotografo.ts)
// e em que etapa está cada casamento do membro.

import { useState } from 'react'
import Link from 'next/link'
import { MolduraPainel } from '../_components/MolduraPainel'
import { usePainel, dataPt, textoDias, corTom, portalDe, Dia } from '../_components/DadosPainel'
import { PASSOS_FOTOGRAFO } from '@/lib/etapasFotografo'

export default function Workflow() {
  const { id, dados } = usePainel()
  const [passo, setPasso] = useState<number | null>(null)
  const casamentos = dados?.casamentos ?? []
  const passos = [...PASSOS_FOTOGRAFO.map((p, i) => ({ n: i + 1, titulo: p.titulo as string })), { n: 7, titulo: 'Concluídos' }]
  const visiveis = casamentos.filter(c => passo === null ? c.passo < 7 : c.passo === passo)

  return (
    <div className="crm-v ft pf pd">
      <MolduraPainel titulo="Workflow" texto="As etapas do teu trabalho e onde está cada casamento, da confirmação às fotos editadas."
        acoes={<Link href="/fluxo-trabalho" className="cv-btn">Ver o fluxo de trabalho</Link>}>
        {dados && <>
          <div className="pf-passos">
            {passos.map(p => {
              const n = casamentos.filter(c => c.passo === p.n).length
              return (
                <button key={p.n} type="button" aria-pressed={passo === p.n} className={`cv-panel${passo === p.n ? ' on' : ''}`} onClick={() => setPasso(v => v === p.n ? null : p.n)}>
                  <small>{p.n < 7 ? `Etapa ${p.n}` : 'Fim'}</small><span>{p.titulo}</span><b className={n ? '' : 'zero'}>{n}</b>
                </button>
              )
            })}
          </div>
          <section className="cv-panel">
            <div className="cv-ph"><h2>{passo === null ? 'Em andamento' : passos[passo - 1].titulo}</h2><span className="pf-conta">{visiveis.length}</span></div>
            {visiveis.length === 0 ? <p className="pf-vazio">Nenhum casamento nesta etapa.</p> : (
              <div className="pf-lista">
                {visiveis.map(c => {
                  const a = c.acoes[0]
                  return (
                    <article key={c.referencia} className="pf-linha pf-fluxo">
                      <Dia iso={c.data} />
                      <span className="pf-nome"><b>{c.noivos ?? c.referencia}</b><small>{dataPt(c.data)}{c.local ? ` · ${c.local}` : ''}</small></span>
                      <span className="pf-segs" role="img" aria-label={c.passo < 7 ? `Etapa ${c.passo} de 6` : 'Todas as etapas feitas'}>
                        {PASSOS_FOTOGRAFO.map((p, i) => <i key={p.n} className={i + 1 < c.passo ? 'feito' : i + 1 === c.passo ? 'agora' : ''} />)}
                      </span>
                      <span className="pf-dir"><b>{a?.texto ?? (c.passo === 7 ? 'Nada a fazer' : c.fase === 'agendado' ? 'À espera do dia' : 'À espera dos noivos')}</b>
                        {a?.prazo && <small style={{ color: corTom(a.dias) }}>{textoDias(a.dias)}</small>}</span>
                      {a && <Link href={portalDe(id)} className="cv-chip">Abrir no portal</Link>}
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </>}
      </MolduraPainel>
    </div>
  )
}
