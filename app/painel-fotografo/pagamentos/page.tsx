'use client'

// Painel do Fotógrafo › Pagamentos: os pagamentos do membro em freelancer_pagamentos.
// Quem os cria é a RL (ficha do membro); aqui o membro só marca como recebido.

import { useState } from 'react'
import { MolduraPainel, NumerosPainel } from '../_components/MolduraPainel'
import { usePainel, hojeISO, dataPt, diasAte, textoDias, euros, Dia, MESES, OURO, VERDE, CORAL } from '../_components/DadosPainel'
import type { PagamentoPainel } from '@/lib/painelFotografo'

const FILTROS = [['todos', 'Todos'], ['receber', 'Por receber'], ['recebidos', 'Recebidos']] as const

export default function Pagamentos() {
  const { dados, recarregar } = usePainel()
  const [filtro, setFiltro] = useState<string>('todos')
  const [confirmar, setConfirmar] = useState<string | null>(null)
  const [erro, setErro] = useState('')
  const lista = dados?.pagamentos ?? [], hoje = hojeISO(), ano = hoje.slice(0, 4)
  const soma = (f: (p: PagamentoPainel) => boolean) => lista.filter(f).reduce((s, p) => s + p.valor, 0)
  const atrasado = (p: PagamentoPainel) => !p.recebido && !!p.prevista && p.prevista < hoje
  const meses = MESES.map((_, i) => soma(p => p.recebido && !!p.pago?.startsWith(`${ano}-${String(i + 1).padStart(2, '0')}`)))
  const maior = Math.max(...meses, 1)
  const visiveis = lista.filter(p => filtro === 'todos' || (filtro === 'recebidos') === p.recebido)
    .sort((a, b) => Number(a.recebido) - Number(b.recebido) || (b.pago ?? b.prevista ?? '').localeCompare(a.pago ?? a.prevista ?? ''))

  async function receber(id: string) {
    if (confirmar !== id) { setConfirmar(id); return }
    setErro(''); setConfirmar(null)
    const r = await fetch('/api/freelancer-pagamentos', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: 'PAGO', data_pago: hoje }) }).catch(() => null)
    if (r?.ok) await recarregar()
    else setErro('Não foi possível marcar como recebido. Tenta outra vez.')
  }

  return (
    <div className="crm-v ft pf pd">
      <MolduraPainel titulo="Pagamentos" texto="O que já recebeste da RL e o que falta receber."
        lado={dados && <NumerosPainel titulo="As minhas contas" itens={[
          { l: 'Por receber', v: euros(soma(p => !p.recebido)), cor: OURO },
          { l: 'Fora do prazo', v: euros(soma(atrasado)), cor: lista.some(atrasado) ? CORAL : undefined },
          { l: 'Recebido este mês', v: euros(soma(p => p.recebido && !!p.pago?.startsWith(hoje.slice(0, 7)))) },
          { l: `Recebido em ${ano}`, v: euros(soma(p => p.recebido && !!p.pago?.startsWith(ano))), cor: VERDE },
        ]} />}>
        {dados && <>
          <nav className="cv-chips pf-filtros">{FILTROS.map(([k, t]) => <button key={k} type="button" className={`cv-chip${filtro === k ? ' on' : ''}`} onClick={() => setFiltro(k)}>{t}</button>)}</nav>
          {erro && <p className="pf-erro" role="alert">{erro}</p>}
          <div className="pf-lado">
            <section className="cv-panel">
              <div className="cv-ph"><h2>Pagamentos</h2><span className="pf-conta">{visiveis.length}</span></div>
              {visiveis.length === 0 ? <p className="pf-vazio">{lista.length ? 'Nenhum pagamento neste filtro.' : 'A RL ainda não registou pagamentos para ti.'}</p> : (
                <div className="pf-lista">
                  {visiveis.map(p => (
                    <article key={p.id} className="pf-linha">
                      <Dia iso={p.recebido ? p.pago : p.prevista} />
                      <span className="pf-nome"><b>{p.casamento ?? p.local ?? p.descricao ?? 'Pagamento'}</b>
                        <small>{[(p.casamento || p.local) && p.descricao, p.casamento && p.local, p.recebido && p.notas].filter(Boolean).join(' · ')}</small></span>
                      <span className="pf-dir"><b>{euros(p.valor)}</b>
                        <small style={{ color: p.recebido ? VERDE : atrasado(p) ? CORAL : undefined }}>{p.recebido ? `Recebido${p.pago ? ` a ${dataPt(p.pago)}` : ''}` : p.prevista ? textoDias(diasAte(p.prevista)) : 'Por receber'}</small></span>
                      {!p.recebido && <button type="button" className={`cv-chip${confirmar === p.id ? ' on' : ''}`} onBlur={() => setConfirmar(null)} onClick={() => receber(p.id)}>{confirmar === p.id ? 'Confirmar' : 'Já recebi'}</button>}
                    </article>
                  ))}
                </div>
              )}
            </section>
            <section className="cv-panel">
              <div className="cv-ph"><h2>Recebido em {ano}</h2></div>
              <div className="pf-barras" role="img" aria-label={MESES.map((m, i) => `${m}: ${euros(meses[i])}`).join(', ')}>
                {meses.map((v, i) => <div key={i} title={`${MESES[i]}: ${euros(v)}`}><span>{v ? euros(v).replace(' €', '') : ''}</span><i style={{ height: `${v / maior * 130}px` }} /><small>{MESES[i][0]}</small></div>)}
              </div>
            </section>
          </div>
        </>}
      </MolduraPainel>
    </div>
  )
}
