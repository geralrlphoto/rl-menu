'use client'

import { useEffect, useState } from 'react'

type Vendas = {
  encomendas: number
  fotos: number
  valor: number
  lista: { pedido: string; nome: string; formato: string; fotos: number; valor: number; estado: string }[]
}

const eur = (n: number) => `${n.toLocaleString('pt-PT', { maximumFractionDigits: 2 })} €`

/**
 * Financeiro da ficha: fotografias vendidas aos convidados + despesas do
 * casamento, e por baixo o total de despesa e o total de lucro.
 * Lucro = Vídeo + Extras + Fotos vendidas − Despesas do casamento, a mesma conta
 * que /financas-gerais faz (receita do evento = valor líquido, mais a linha
 * "FOTOS CONVIDADOS"), para os dois sítios darem o mesmo número.
 * `totalServico` = Vídeo + Extras (o valor da fotografia não entra, como no líquido).
 */
export default function VendasFotosLucro({ eventoId, totalServico, despesas }: {
  eventoId: string
  totalServico: number
  despesas: { fotografo: number; videografo: number; editorVideo: number }
}) {
  const [v, setV] = useState<Vendas | null>(null)
  const [erro, setErro] = useState(false)
  const [aberto, setAberto] = useState(false)

  useEffect(() => {
    let vivo = true
    fetch(`/api/evento-vendas-fotos?id=${encodeURIComponent(eventoId)}`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => { if (vivo) setV(d) })
      .catch(() => { if (vivo) setErro(true) })
    return () => { vivo = false }
  }, [eventoId])

  const totalDespesa = despesas.fotografo + despesas.videografo + despesas.editorVideo
  const vendasValor = v?.valor ?? 0
  const lucro = totalServico + vendasValor - totalDespesa

  const linhas: [string, number][] = [
    ['Fotógrafo', despesas.fotografo],
    ['Videógrafo', despesas.videografo],
    ['Editor de vídeo', despesas.editorVideo],
  ]

  return (
    <div className="pt-2 border-t border-white/[0.05] flex flex-col gap-3">
      <h3 className="text-[10px] tracking-[0.35em] text-gold uppercase">Fotografias vendidas e lucro</h3>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <span className="text-[10px] tracking-[0.3em] text-white/30 uppercase block">Fotos vendidas</span>
          <span className="text-white/90 font-bold text-lg">{v ? v.fotos.toLocaleString('pt-PT') : erro ? '—' : '…'}</span>
          {v && <span className="text-[10px] text-white/25 block">{v.encomendas} encomenda(s)</span>}
        </div>
        <div className="rounded-xl border border-gold/20 bg-gold/[0.05] px-4 py-3">
          <span className="text-[10px] tracking-[0.3em] text-white/30 uppercase block">Valor das fotos vendidas</span>
          <span className="text-gold font-bold text-lg">{v ? eur(v.valor) : erro ? '—' : '…'}</span>
          {v && v.encomendas > 0 && (
            <button onClick={() => setAberto(a => !a)} className="text-[10px] text-white/30 hover:text-gold transition-colors">
              {aberto ? 'Esconder encomendas' : 'Ver encomendas'}
            </button>
          )}
        </div>
        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.05] px-4 py-3">
          <span className="text-[10px] tracking-[0.3em] text-white/30 uppercase block">Despesas do casamento</span>
          {linhas.map(([l, val]) => (
            <div key={l} className="flex justify-between text-[11px] text-white/50">
              <span>{l}</span><span>{eur(val)}</span>
            </div>
          ))}
        </div>
      </div>

      {aberto && v && (
        <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-2 text-[11px] text-white/60">
          {v.lista.map(o => (
            <div key={o.pedido} className="flex justify-between py-1 border-b border-white/[0.04] last:border-0">
              <span>{o.pedido} · {o.nome} · {o.formato}</span>
              <span>{o.fotos} foto(s) · {eur(o.valor)}</span>
            </div>
          ))}
        </div>
      )}
      {erro && <span className="text-[10px] text-red-400/70">Não consegui ler as vendas de fotografias.</span>}

      <div className="flex items-center justify-between px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl">
        <div>
          <span className="text-xs tracking-widest text-red-400/60 uppercase block">Total de despesa</span>
          <span className="text-[10px] text-white/20">(Fotógrafo + Videógrafo + Editor de vídeo)</span>
        </div>
        <span className="text-red-400 font-bold text-lg">{eur(totalDespesa)}</span>
      </div>

      <div className="flex items-center justify-between px-4 py-3 bg-green-500/10 border border-green-500/20 rounded-xl">
        <div>
          <span className="text-xs tracking-widest text-green-400/60 uppercase block">Total de lucro</span>
          <span className="text-[10px] text-white/20">(Vídeo + Extras + Fotos vendidas − Despesas) · igual às Finanças</span>
        </div>
        <span className={`font-bold text-xl ${lucro >= 0 ? 'text-green-400' : 'text-red-400'}`}>{v || erro ? eur(lucro) : '…'}</span>
      </div>
    </div>
  )
}
