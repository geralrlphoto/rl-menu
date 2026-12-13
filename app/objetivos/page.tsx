'use client'

import { useState, useEffect, useCallback } from 'react'
import MolduraVidro from '../crm/MolduraVidro'
import { CAPA_GERAL } from '../secao/[id]/menusVidro'
import { Arcos, MeioAnel, eur } from '../financas-gerais/[ano]/Graficos'
import '../financas-gerais/[ano]/graficos.css'
import './objetivos.css'

const ALVO = 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01'

type Objetivo = { id: string; label: string; target: number; ano: number }
type RealData = {
  faturacao:             number
  casamentos:            number
  leads:                 number
  leadsFechadas:         number
  conversao:             number
  valorMedio:            number
  porFase:               Record<string, number>
  videosEntregues:       number
  videosPendentes:       number
  eventosTotal:          number
  albumsEntregues:       number
  albumsPendentes:       number
  albumsTotal:           number
  portaisCount:          number
  casamentosComPagamento: number
}

function fmtN(n: number) { return n.toLocaleString('pt-PT') }

/* ── Config dos sliders ────────────────────────────────────────────────────── */
const SLIDER_CFG: Record<string, { min: number; max: number; step: number }> = {
  faturacao:  { min: 10000, max: 300000, step: 1000 },
  casamentos: { min: 1,     max: 100,    step: 1    },
  leads:      { min: 10,    max: 500,    step: 5    },
}

/* ── Objetivo com meio anel e cursor para mudar a meta ─────────────────────── */
function Meta({ obj, nome, real, euros, sub, onSave }: {
  obj: Objetivo
  nome: string
  real: number
  euros?: boolean
  sub: string
  onSave: (id: string, target: number, label: string) => void
}) {
  const [editing,   setEditing]   = useState(false)
  const [sliderVal, setSliderVal] = useState(obj.target)

  useEffect(() => { setSliderVal(obj.target) }, [obj.target])

  const cfg = SLIDER_CFG[obj.id] ?? { min: 0, max: Math.max(obj.target * 3, 100), step: 1 }
  const fmt = euros ? eur : fmtN
  const falta = obj.target - real
  function handleRelease() { onSave(obj.id, sliderVal, obj.label); setEditing(false) }

  return (
    <section className="cv-panel">
      <div className="ob-cab">
        <h2>{obj.label || nome}</h2>
        <button type="button" onClick={() => { setEditing(e => !e); setSliderVal(obj.target) }} aria-expanded={editing} className="pv-bt">{editing ? 'Cancelar' : 'Mudar meta'}</button>
      </div>
      <MeioAnel pct={obj.target > 0 ? real / obj.target * 100 : 0} nota="da meta" />
      <div className="ob-num">
        <b>{fmt(real)}</b>
        <p>de {fmt(editing ? sliderVal : obj.target)} · {falta > 0 ? <span>faltam {fmt(falta)}</span> : <span className="bom">meta cumprida</span>}</p>
      </div>
      {editing && (
        <div className="ob-mudar">
          <p><span>Nova meta</span><b>{fmt(sliderVal)}</b></p>
          <input type="range" min={cfg.min} max={cfg.max} step={cfg.step} value={sliderVal} aria-label={`Nova meta de ${nome}`}
            onChange={e => setSliderVal(Number(e.target.value))} onMouseUp={handleRelease} onTouchEnd={handleRelease} />
          <small>Fica guardada quando largares o cursor.</small>
        </div>
      )}
      <p className="pv-nota ob-sub">{sub}</p>
    </section>
  )
}

/* ── Entregues e por entregar ──────────────────────────────────────────────── */
function Entrega({ nome, entregues, total }: { nome: string; entregues: number; total: number }) {
  const pct = total > 0 ? Math.round((entregues / total) * 100) : 0
  return (
    <div className="ob-entrega">
      <p><b>{nome}</b><span>{pct}%</span></p>
      <div className="pv-barra"><i style={{ width: `${pct}%` }} /></div>
      <small>{entregues} de {total} {entregues === 1 ? 'entregue' : 'entregues'} · {total - entregues} por entregar</small>
    </div>
  )
}

/* ── Página principal ──────────────────────────────────────────────────────── */
export default function ObjetivosPage() {
  const [objetivos, setObjetivos] = useState<Objetivo[]>([])
  const [real,      setReal]      = useState<RealData | null>(null)
  const [loading,   setLoading]   = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res  = await fetch('/api/objetivos')
      const data = await res.json()
      setObjetivos(data.objetivos ?? [])
      setReal(data.real ?? null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function handleSave(id: string, target: number, label: string) {
    setObjetivos(prev => prev.map(o => o.id === id ? { ...o, target } : o))
    await fetch('/api/objetivos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, target, label, ano: 2026 }),
    })
  }

  function getObj(id: string): Objetivo {
    return objetivos.find(o => o.id === id) ?? { id, label: '', target: 0, ano: 2026 }
  }

  const fase = real?.porFase ?? {}
  const comPag = real?.casamentosComPagamento ?? 0
  const casamentos = (n: number) => `${n} ${n === 1 ? 'casamento' : 'casamentos'}`

  return (
    <MolduraVidro classe="ob" ativo="/objetivos" rail={[...CAPA_GERAL.rail, ['/objetivos', 'Objetivos', ALVO]]} fundo={CAPA_GERAL.fundo}
      icone={ALVO} titulo="Objetivos 2026" sub="As metas do ano e onde estamos">
      {loading ? (
        <p className="cv-panel cv-vazio">A carregar…</p>
      ) : !real ? (
        <p className="cv-panel cv-vazio">Não foi possível carregar os objetivos. Atualiza a página.</p>
      ) : (
        <>
          <div className="ob-metas">
            <Meta nome="Faturação" obj={getObj('faturacao')} real={real.faturacao} euros onSave={handleSave} sub={`${casamentos(comPag)} com pagamentos registados`} />
            <Meta nome="Casamentos" obj={getObj('casamentos')} real={real.casamentos} onSave={handleSave} sub={`${real.portaisCount} portais ativos, ${comPag} com pagamento`} />
            <Meta nome="Leads" obj={getObj('leads')} real={real.leads} onSave={handleSave} sub={`${real.leadsFechadas} fechadas, ${real.conversao}% de conversão`} />
          </div>

          <div className="ob-baixo">
            <section className="cv-panel">
              <h2>Recebido por fase</h2>
              <Arcos vazio="Ainda não há pagamentos registados." partes={[['ADJUDICAÇÃO', 'Adjudicação'], ['REFORÇO', 'Reforço'], ['FINAL', 'Final']].map(([k, l]) => ({ l, v: fase[k] ?? 0 }))} />
            </section>
            <section className="cv-panel">
              <h2>Entregas</h2>
              <Entrega nome="Álbuns" entregues={real.albumsEntregues ?? 0} total={real.albumsTotal ?? 0} />
              <Entrega nome="Vídeos" entregues={real.videosEntregues ?? 0} total={real.eventosTotal ?? 0} />
            </section>
            <section className="cv-panel ob-medio">
              <h2>Valor médio por casamento</h2>
              <b>{eur(real.valorMedio ?? 0)}</b>
              <p className="pv-nota">Calculado com {casamentos(comPag)}.</p>
            </section>
          </div>
        </>
      )}
    </MolduraVidro>
  )
}
