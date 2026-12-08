'use client'

// Estado dos pagamentos do evento, em cartões escuros (bento) para o Registar Pagamento.
// Lê /api/pagamentos-by-ref (só admin ou os próprios noivos; sem sessão não mostra nada).
// As fases seguem a mesma regra da página Pagamentos do portal (PagamentosRL):
// adjudicação 400 €, reforço 80% do resto (até 2 dias antes), final 20%; o pago preenche-as por ordem.

import { useEffect, useState } from 'react'

export type Pag = {
  id: string
  fase_pagamento: string[]
  metodo_pagamento: string[]
  valor_liquidado: number | null
  data_pagamento: string | null
  confirmado?: boolean
  created_at?: string | null
}

const ADJ = 400
export const eur = (n: number) => `${n.toLocaleString('pt-PT', { maximumFractionDigits: 2 })} €`
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const curta = (iso: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso.slice(0, 10) + 'T12:00:00')
  return isNaN(d.getTime()) ? '—' : `${d.getDate()} ${MESES[d.getMonth()]}`
}
const hojeISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date())
const dias = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000)
const menos = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10) }
const nomeFase = (c: string) => ({ 'ADJUDICAÇÃO': 'Adjudicação', 'REFORÇO': 'Reforço', 'FINAL': 'Final' } as Record<string, string>)[c] ?? (c ? c.charAt(0) + c.slice(1).toLowerCase() : 'Pagamento')

export type Estado = ReturnType<typeof calcular>

const FASES_ORDEM = ['ADJUDICAÇÃO', 'REFORÇO', 'FINAL']

function calcular(pagamentos: Pag[], total: number, dataEvento: string) {
  // Sem data de pagamento (registos antigos): usa a data em que foi registado
  pagamentos = pagamentos.map(p => ({ ...p, data_pagamento: p.data_pagamento || (p.created_at ? p.created_at.slice(0, 10) : null) }))
  const porData = (a: Pag, b: Pag) => String(a.data_pagamento).localeCompare(String(b.data_pagamento))
  // Só os confirmados contam como pagos; os por confirmar aparecem à parte
  const confirmados = pagamentos.filter(p => p.confirmado !== false).sort(porData)
  const pendentes = pagamentos.filter(p => p.confirmado === false).sort(porData)
  const pago = confirmados.reduce((s, p) => s + Number(p.valor_liquidado ?? 0), 0)
  const pendente = pendentes.reduce((s, p) => s + Number(p.valor_liquidado ?? 0), 0)
  const falta = Math.max(0, total - pago)
  const pct = total > 0 ? Math.min(100, (pago / total) * 100) : 0
  const pctPendente = total > 0 ? Math.min(100 - pct, (pendente / total) * 100) : 0
  const resto = Math.max(0, total - ADJ)
  const limiteReforco = /^\d{4}-\d{2}-\d{2}$/.test(dataEvento) ? menos(dataEvento, 2) : null
  const fases = [
    { codigo: 'ADJUDICAÇÃO', nome: 'Adjudicação', valor: total > 0 ? ADJ : 0, limite: null as string | null },
    { codigo: 'REFORÇO', nome: 'Reforço', valor: Math.round(resto * 0.8 * 100) / 100, limite: limiteReforco },
    { codigo: 'FINAL', nome: 'Final', valor: Math.round(resto * 0.2 * 100) / 100, limite: null as string | null },
  ]
  const preencher = (valorPago: number) => {
    let acc = 0
    return fases.map(f => {
      const antes = acc; acc += f.valor
      const pagoFase = Math.max(0, Math.min(valorPago, acc) - antes)
      return { ...f, pago: pagoFase, completa: f.valor > 0 && valorPago >= acc - 0.005 }
    })
  }
  const fasesEstado = preencher(pago)

  // Pagamentos sem fase (registos antigos): a fase deduz-se pela ordem,
  // ou seja, pela fase onde esse pagamento começa (o 1.º é a adjudicação)
  const limites: number[] = []; { let acc = 0; for (const f of fases) { acc += f.valor; limites.push(acc) } }
  const faseNaPosicao = (antes: number) => {
    if (total <= 0) return ''
    const i = limites.findIndex(l => antes < l - 0.005)
    return FASES_ORDEM[i === -1 ? FASES_ORDEM.length - 1 : i]
  }
  const comFase = (lst: Pag[], inicio: number) => {
    let acc = inicio
    return lst.map(p => {
      const dada = (p.fase_pagamento ?? []).find(Boolean) ?? ''
      const fase = dada || faseNaPosicao(acc)
      acc += Number(p.valor_liquidado ?? 0)
      return { ...p, fase, faseDeduzida: !dada && !!fase }
    })
  }
  const lista = comFase(confirmados, 0)
  const listaPendentes = comFase(pendentes, pago)

  // O próximo pagamento já conta com o que está por confirmar (para não pagarem duas vezes)
  const fasesPrevistas = preencher(pago + pendente)
  const proximaPrev = fasesPrevistas.find(f => f.valor > 0 && !f.completa) ?? null
  const proxima = proximaPrev
  const valorProxima = proximaPrev ? Math.round(Math.max(0, proximaPrev.valor - proximaPrev.pago) * 100) / 100 : 0

  const ultimo = lista.length ? lista[lista.length - 1] : null
  const hoje = hojeISO()
  const diasUltimo = ultimo?.data_pagamento ? dias(ultimo.data_pagamento.slice(0, 10), hoje) : null
  const diasEvento = /^\d{4}-\d{2}-\d{2}$/.test(dataEvento) ? dias(hoje, dataEvento) : null
  // Dias até ao limite do próximo pagamento (aviso quando faltam menos de 15)
  const diasPrazo = proxima?.limite ? dias(hoje, proxima.limite) : null
  // Prestações de cada fase (o reforço pode ser dividido em várias)
  const nPorFase = (c: string) => lista.filter(p => p.fase === c).length
  return { lista, listaPendentes, pago, pendente, falta, pct, pctPendente, fasesEstado, proxima, valorProxima, ultimo, diasUltimo, diasEvento, diasPrazo, nPorFase, total }
}

/** Lê os pagamentos do evento (incluindo os por confirmar). null = sem acesso ou ainda a carregar. */
export function useEstadoPagamentos(ref: string, total: number, dataEvento: string) {
  const [pagamentos, setPagamentos] = useState<Pag[] | null>(null)
  const [locais, setLocais] = useState<Pag[]>([])
  const [semAcesso, setSemAcesso] = useState(false)
  useEffect(() => {
    if (!ref) { setSemAcesso(true); return }
    fetch(`/api/pagamentos-by-ref?ref=${encodeURIComponent(ref)}&pendentes=1`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => setPagamentos(d.payments ?? []))
      .catch(() => setSemAcesso(true))
  }, [ref])
  const estado = pagamentos ? calcular([...pagamentos, ...locais], total, dataEvento) : null
  /** Junta um pagamento acabado de registar (fica como por confirmar) */
  const adicionarLocal = (p: Omit<Pag, 'id' | 'confirmado' | 'data_pagamento'>) => {
    const id = `novo-${Date.now()}`
    setLocais(l => [...l, { ...p, id, data_pagamento: hojeISO(), confirmado: false }])
    return id
  }
  return { estado, semAcesso, carregado: !!pagamentos || semAcesso, adicionarLocal }
}

/* ─────────── peças visuais ─────────── */

export function Cartao({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <div className={`rp-cartao-bento rp-entra relative rounded-[20px] border border-white/[0.06] p-5 sm:p-6 transition-colors duration-300 hover:border-white/[0.13] ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  )
}

export function Rotulo({ children, ponto, direita }: { children: React.ReactNode; ponto?: boolean; direita?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="flex items-center gap-2.5 text-[11.5px] font-semibold tracking-[0.07em] uppercase text-white/85">
        {ponto && <span className="w-[18px] h-[18px] rounded-full bg-white/[0.08] grid place-items-center"><span className="w-1.5 h-1.5 rounded-full bg-white" /></span>}
        {children}
      </p>
      {direita}
    </div>
  )
}

export function Etiqueta({ children, ouro }: { children: React.ReactNode; ouro?: boolean }) {
  return <span className={`inline-block rounded-[6px] border px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.08em] uppercase ${ouro ? 'bg-[#d8be93]/15 border-[#d8be93]/30 text-[#d8be93]' : 'bg-white/[0.09] border-white/[0.06] text-white/85'}`}>{children}</span>
}

/** Linha de cima: evento · pago/em falta · próximo pagamento */
export function BentoTopo({ noivos, referencia, dataTxt, estado, onUsarProxima }: {
  noivos: string; referencia: string; dataTxt: string
  estado: Estado
  onUsarProxima: (fase: string, valor: number) => void
}) {
  const { pago, falta, pct, lista, listaPendentes, pendente, pctPendente, diasUltimo, diasEvento, diasPrazo, proxima, valorProxima, total, nPorFase } = estado
  const prazoPerto = diasPrazo !== null && diasPrazo < 15 && valorProxima > 0
  const cores = ['#f2f2f2', '#9a9a9a', '#5c5c5c', '#3d3d3d']
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1fr_1.25fr_1.15fr] gap-2.5 sm:gap-3">
      {/* Evento */}
      <Cartao>
        <Rotulo ponto>{referencia || 'Evento'}</Rotulo>
        <p className="rp-serif text-[30px] leading-tight text-white mt-4">{noivos}</p>
        <p className="text-[13px] text-white/55 mt-1">{dataTxt}</p>
        {diasEvento !== null && (
          <div className="flex items-end gap-4 mt-6">
            <div>
              <p className="text-[34px] font-light leading-none tabular-nums text-white">{Math.abs(diasEvento)}</p>
              <p className="text-[12.5px] text-white/55 mt-1.5">{diasEvento >= 0 ? 'dias para o dia' : 'dias desde o dia'}</p>
            </div>
            <span className="text-[34px] font-extralight text-white/20 leading-none pb-5">/</span>
            <div>
              <p className="text-[34px] font-light leading-none tabular-nums text-white">{lista.length}</p>
              <p className="text-[12.5px] text-white/55 mt-1.5">{lista.length === 1 ? 'pagamento' : 'pagamentos'}</p>
            </div>
          </div>
        )}
      </Cartao>

      {/* Pago / em falta */}
      <Cartao delay={70}>
        <Rotulo>Pagamentos confirmados</Rotulo>
        <div className="grid grid-cols-3 gap-3 mt-5">
          {[{ v: `${Math.round(pct)}%`, l: 'Pago' }, { v: eur(pago), l: 'Já pago' }, { v: eur(falta), l: 'Em falta' }].map(x => (
            <div key={x.l} className="min-w-0">
              <p className="text-[clamp(22px,2.4vw,32px)] font-light leading-none tabular-nums text-white truncate">{x.v}</p>
              <p className="text-[12.5px] text-white/55 mt-1.5">{x.l}</p>
            </div>
          ))}
        </div>
        {/* Barra: cada prestação é um segmento; o resto é o que falta */}
        <div className="flex gap-[3px] h-[30px] mt-6" role="img" aria-label={`${Math.round(pct)}% pago`}>
          {total > 0 && lista.map((p, i) => (
            <div key={p.id} title={`${nomeFase(p.fase)} · ${eur(Number(p.valor_liquidado ?? 0))} · ${curta(p.data_pagamento)}`}
              className="fin-barra-rp h-full first:rounded-l-[4px] transition-opacity hover:opacity-80"
              style={{ width: `${(Number(p.valor_liquidado ?? 0) / total) * 100}%`, minWidth: 4, background: cores[Math.min(i, cores.length - 1)], animationDelay: `${i * 80}ms` }} />
          ))}
          {pendente > 0 && (
            <div className="rp-pendente h-full rounded-[3px] fin-barra-rp" title={`Por confirmar: ${eur(pendente)}`}
              style={{ width: `${pctPendente}%`, minWidth: 6, animationDelay: `${lista.length * 80}ms` }} />
          )}
          {falta - pendente > 0.005 && <div className="h-full flex-1 rounded-r-[4px] rp-tracejado" style={{ minWidth: 6 }} title={`Em falta: ${eur(falta)}`} />}
        </div>
        {pendente > 0 && (
          <p className="flex items-center gap-2 text-[12.5px] text-[#d8be93] mt-3">
            <span className="rp-pendente inline-block w-3 h-3 rounded-[3px]" />
            {eur(pendente)} por confirmar ({listaPendentes.length} {listaPendentes.length === 1 ? 'registo' : 'registos'}). Não é preciso registar de novo.
          </p>
        )}
        <p className="text-[11.5px] font-semibold tracking-[0.06em] uppercase text-white/80 mt-5">
          Último pagamento: {diasUltimo === null ? 'nenhum ainda' : diasUltimo === 0 ? 'hoje' : `há ${diasUltimo} ${diasUltimo === 1 ? 'dia' : 'dias'}`}
          {nPorFase('REFORÇO') > 1 && <span className="text-white/40"> · reforço em {nPorFase('REFORÇO')} prestações</span>}
        </p>
      </Cartao>

      {/* Próximo pagamento */}
      <Cartao delay={140} className="md:col-span-2 xl:col-span-1">
        <Rotulo>Próximo pagamento</Rotulo>
        {proxima ? (
          <>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Etiqueta ouro>{proxima.nome}{proxima.pago > 0 ? ' em curso' : ''}</Etiqueta>
              {prazoPerto && (
                <span className={`rp-pulso inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.08em] uppercase ${diasPrazo! < 0 ? 'bg-[#e0796f]/15 text-[#f0a49c] border border-[#e0796f]/35' : 'bg-white text-black'}`}>
                  {diasPrazo! < 0 ? `Prazo passou há ${-diasPrazo!} ${diasPrazo === -1 ? 'dia' : 'dias'}` : diasPrazo === 0 ? 'O prazo é hoje' : `Faltam ${diasPrazo} ${diasPrazo === 1 ? 'dia' : 'dias'} para o prazo`}
                </span>
              )}
            </div>
            <p className="text-[15px] font-medium text-white mt-3">Faltam {eur(valorProxima)} {proxima.nome === 'Reforço' ? 'do reforço' : proxima.nome === 'Final' ? 'do pagamento final' : 'da adjudicação'}</p>
            <ul className="mt-4 space-y-1.5 text-[12.5px] text-white/45 leading-relaxed">
              {proxima.limite && <li>· Até {curta(proxima.limite)} (2 dias antes do dia)</li>}
              {proxima.nome === 'Reforço' && <li>· Pode ser dividido em várias prestações</li>}
              {pendente > 0 && <li>· Já conta com {eur(pendente)} por confirmar</li>}
              <li>· Total do serviço: {eur(total)}</li>
            </ul>
            <button type="button" onClick={() => onUsarProxima(proxima.codigo, valorProxima)}
              className="mt-5 rounded-full border border-[#d8be93]/45 px-4 py-2 text-[11.5px] font-semibold tracking-[0.12em] uppercase text-[#d8be93] hover:bg-[#d8be93]/10 transition-colors">
              Usar estes valores
            </button>
          </>
        ) : (
          <>
            <div className="mt-5"><Etiqueta ouro>{pendente > 0 ? 'Tudo registado' : 'Tudo pago'}</Etiqueta></div>
            <p className="text-[15px] font-medium text-white mt-3">{pendente > 0 ? 'Com os pagamentos por confirmar, o serviço fica liquidado. Obrigado!' : 'O serviço está liquidado. Obrigado!'}</p>
          </>
        )}
      </Cartao>
    </div>
  )
}

/** Fases em barras tracejadas (cheia = fase paga) */
export function CartaoFases({ estado, delay = 0 }: { estado: Estado; delay?: number }) {
  const max = Math.max(1, ...estado.fasesEstado.map(f => f.valor))
  return (
    <Cartao delay={delay}>
      <Rotulo>Fases do pagamento</Rotulo>
      <div className="grid grid-cols-3 gap-4 items-end h-[210px] mt-4">
        {estado.fasesEstado.map((f, i) => {
          const pctFase = f.valor > 0 ? Math.round((f.pago / f.valor) * 100) : 0
          const altura = 30 + (f.valor / max) * 70
          return (
            <div key={f.codigo} className="flex flex-col items-center justify-end h-full">
              <p className="text-[22px] font-light text-white tabular-nums mb-2">{pctFase}%</p>
              <div className="relative w-full max-w-[74px] rounded-[14px] overflow-hidden rp-tracejado rp-sobe-barra" style={{ height: `${altura}%`, animationDelay: `${i * 90}ms` }} title={`${f.nome}: ${eur(f.pago)} de ${eur(f.valor)}`}>
                <div className="absolute inset-x-0 bottom-0 bg-[#ececec] transition-all duration-700" style={{ height: `${pctFase}%` }} />
              </div>
              <p className="text-[12px] text-white/70 mt-2.5">{f.nome}</p>
              <p className="text-[11px] text-white/35 tabular-nums">{eur(f.valor)}</p>
            </div>
          )
        })}
      </div>
    </Cartao>
  )
}

/** Lista das prestações: por confirmar em cima, depois as confirmadas */
export function CartaoPrestacoes({ estado, delay = 0, destaque }: { estado: Estado; delay?: number; destaque?: string }) {
  const linhas = [
    ...[...estado.listaPendentes].reverse().map(p => ({ ...p, porConfirmar: true })),
    ...[...estado.lista].reverse().map(p => ({ ...p, porConfirmar: false })),
  ]
  const metodo = (m?: string) => (m ? ` · ${m === 'MBWAY' ? 'MB WAY' : m.toLowerCase()}` : '')
  return (
    <Cartao delay={delay}>
      <Rotulo>Histórico</Rotulo>
      {linhas.length === 0 ? (
        <p className="text-[13px] text-white/35 mt-4">Ainda não há pagamentos registados.</p>
      ) : (
        <ul className="mt-3 divide-y divide-white/[0.06]">
          {linhas.map(p => (
            <li key={p.id} className={`flex items-center justify-between gap-3 py-2.5 ${p.id === destaque ? 'rp-novo -mx-2 px-2 rounded-[10px]' : ''}`}>
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-[13.5px] text-white/85">
                  {nomeFase(p.fase)}
                  {p.porConfirmar && <span className="rounded-[5px] border border-[#d8be93]/35 bg-[#d8be93]/10 px-1.5 py-px text-[9.5px] font-semibold tracking-[0.08em] uppercase text-[#d8be93]">Por confirmar</span>}
                </span>
                <span className="block text-[11.5px] text-white/35">{curta(p.data_pagamento)}{metodo(p.metodo_pagamento?.[0])}</span>
              </span>
              <span className={`text-[14px] tabular-nums shrink-0 ${p.porConfirmar ? 'text-white/55' : 'text-white'}`}>{eur(Number(p.valor_liquidado ?? 0))}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[11.5px] text-white/30 mt-3 leading-relaxed">Os pagamentos contam como pagos depois de confirmados pela equipa.</p>
    </Cartao>
  )
}
