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
 *
 * Despesas = equipa (fotógrafo, videógrafo, editor) + despesas das fotografias
 * (portes de envio e impressão, guardadas no portal: settings.valor_portes_fotos
 * e settings.valor_impressao_fotos).
 * Lucro = Valor líquido do evento + Fotos vendidas − Portes − Impressão.
 * O líquido já tem a equipa descontada (Vídeo + Extras − equipa). É a mesma conta
 * que /financas-gerais faz por evento, para os dois sítios darem o mesmo número.
 */
export default function VendasFotosLucro({ eventoId, referencia, liquido, despesas, despesasFotos, onDespesasFotos }: {
  eventoId: string
  referencia: string
  liquido: number
  despesas: { fotografo: number; videografo: number; editorVideo: number }
  despesasFotos: { portes: number; impressao: number }
  onDespesasFotos: (d: { portes?: number; impressao?: number }) => void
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

  // Grava no portal (mesmo sítio que os valores da equipa)
  const guardar = (campo: 'valor_portes_fotos' | 'valor_impressao_fotos', valor: number) => {
    if (!referencia) return
    fetch('/api/portais', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referencia, updates: { settings: { [campo]: valor } } }),
    }).catch(() => {})
  }

  const totalEquipa = despesas.fotografo + despesas.videografo + despesas.editorVideo
  const totalFotosDesp = despesasFotos.portes + despesasFotos.impressao
  const totalDespesa = totalEquipa + totalFotosDesp
  const vendasValor = v?.valor ?? 0
  const lucro = liquido + vendasValor - totalFotosDesp

  const linhas: [string, number][] = [
    ['Fotógrafo', despesas.fotografo],
    ['Videógrafo', despesas.videografo],
    ['Editor de vídeo', despesas.editorVideo],
    ['Portes de envio', despesasFotos.portes],
    ['Impressão das fotos', despesasFotos.impressao],
  ]

  const linkEncomendas = v && v.encomendas > 0
    ? `/galeria-convidados?pedidos=${encodeURIComponent(v.lista.map(o => o.pedido).join(','))}`
    : null

  const inputCls = 'bg-white/5 border border-white/10 hover:border-gold/30 focus:border-gold/40 rounded-lg px-3 py-1.5 text-sm text-white/80 focus:outline-none w-full'

  return (
    <div className="pt-2 border-t border-white/[0.05] flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] tracking-[0.35em] text-gold uppercase">Fotografias vendidas e lucro</h3>
        {linkEncomendas && (
          <a href={linkEncomendas} className="print:hidden text-[10px] tracking-[0.2em] uppercase text-gold/80 hover:text-gold border border-gold/30 hover:border-gold/60 rounded-full px-3 py-1 transition-colors">
            Ver encomendas ›
          </a>
        )}
      </div>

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
            <button onClick={() => setAberto(a => !a)} className="block text-[10px] text-white/30 hover:text-gold transition-colors">
              {aberto ? 'Esconder lista' : 'Mostrar lista aqui'}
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

      {/* Despesas das fotografias vendidas */}
      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-[10px] tracking-[0.3em] text-white/25 uppercase">Portes de envio</span>
          <div className="flex items-center gap-1.5">
            <input type="number" min={0} step="0.01" value={despesasFotos.portes}
              onChange={ev => onDespesasFotos({ portes: Number(ev.target.value) })}
              onBlur={ev => guardar('valor_portes_fotos', Number(ev.target.value) || 0)}
              className={inputCls} />
            <span className="text-white/40 text-sm shrink-0">€</span>
          </div>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] tracking-[0.3em] text-white/25 uppercase">Impressão das fotos</span>
          <div className="flex items-center gap-1.5">
            <input type="number" min={0} step="0.01" value={despesasFotos.impressao}
              onChange={ev => onDespesasFotos({ impressao: Number(ev.target.value) })}
              onBlur={ev => guardar('valor_impressao_fotos', Number(ev.target.value) || 0)}
              className={inputCls} />
            <span className="text-white/40 text-sm shrink-0">€</span>
          </div>
        </label>
      </div>

      <div className="flex items-center justify-between px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl">
        <div>
          <span className="text-xs tracking-widest text-red-400/60 uppercase block">Total de despesa</span>
          <span className="text-[10px] text-white/20">(Fotógrafo + Videógrafo + Editor + Portes + Impressão)</span>
        </div>
        <span className="text-red-400 font-bold text-lg">{eur(totalDespesa)}</span>
      </div>

      <div className="flex items-center justify-between px-4 py-3 bg-green-500/10 border border-green-500/20 rounded-xl">
        <div>
          <span className="text-xs tracking-widest text-green-400/60 uppercase block">Total de lucro</span>
          <span className="text-[10px] text-white/20">(Valor líquido + Fotos vendidas − Portes − Impressão) · igual às Finanças</span>
        </div>
        <span className={`font-bold text-xl ${lucro >= 0 ? 'text-green-400' : 'text-red-400'}`}>{v || erro ? eur(lucro) : '…'}</span>
      </div>
    </div>
  )
}
