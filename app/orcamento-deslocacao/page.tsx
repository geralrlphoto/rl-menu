'use client'

import { useMemo, useState } from 'react'
import { Moldura, Seccao, Texto, Numero, Observacoes, fmt } from '../_orcamento/Orcamento'

const DEFAULTS = {
  // Cliente
  cliente: '',
  evento: '',
  data: '',
  origem: 'Setúbal',
  destino: '',
  // Deslocação
  kmIda: 0,
  idaVolta: true,
  valorPorKm: 0.50,
  portagens: 0,
  // Equipa
  numPessoas: 2,
  // Refeições
  numRefeicoes: 2,
  valorRefeicao: 12,
  // Horas
  horasViagem: 0,
  valorHoraViagem: 15,
  horasServico: 0,
  valorHoraServico: 30,
  // Dormida
  noites: 0,
  valorNoite: 60,
  // Extras
  observacoes: '',
  // ── Margem de Lucro (slider em €, 5 em 5) ───────────
  margemEuros: 0,             // valor fixo em € a somar ao subtotal
}

type Form = typeof DEFAULTS

export default function OrcamentoDeslocacaoPage() {
  const [f, setF] = useState<Form>(DEFAULTS)

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(prev => ({ ...prev, [k]: v }))

  const totals = useMemo(() => {
    const kmTotal = (Number(f.kmIda) || 0) * (f.idaVolta ? 2 : 1)
    const subKm        = kmTotal * (Number(f.valorPorKm) || 0)
    const subPortagens = Number(f.portagens) || 0
    const subRefeicoes = (Number(f.numPessoas) || 0) * (Number(f.numRefeicoes) || 0) * (Number(f.valorRefeicao) || 0)
    const subViagem    = (Number(f.horasViagem) || 0) * (Number(f.valorHoraViagem) || 0)
    const subServico   = (Number(f.horasServico) || 0) * (Number(f.valorHoraServico) || 0)
    const subDormida   = (Number(f.numPessoas) || 0) * (Number(f.noites) || 0) * (Number(f.valorNoite) || 0)
    const subtotal = subKm + subPortagens + subRefeicoes + subViagem + subServico + subDormida

    // Margem de lucro — valor fixo em € (slider de 5 em 5) somado ao subtotal
    const margemValor = Math.max(0, Number(f.margemEuros) || 0)
    const total       = subtotal + margemValor

    return {
      kmTotal, subKm, subPortagens, subRefeicoes, subViagem, subServico, subDormida,
      subtotal, margemValor, total,
    }
  }, [f])

  const limpar = () => { if (confirm('Limpar todos os campos?')) setF(DEFAULTS) }
  const km = (v: number) => `${v.toLocaleString('pt-PT')} km`

  // Só as parcelas com valor
  const parcelas: Array<[nome: string, conta: string, valor: number]> = [
    ['Quilómetros', `${km(totals.kmTotal)} × ${fmt(f.valorPorKm)}`, totals.subKm],
    ['Portagens', '', totals.subPortagens],
    ['Refeições', `${f.numPessoas} × ${f.numRefeicoes} × ${fmt(f.valorRefeicao)}`, totals.subRefeicoes],
    ['Horas de viagem', `${f.horasViagem} h × ${fmt(f.valorHoraViagem)}`, totals.subViagem],
    ['Horas de serviço', `${f.horasServico} h × ${fmt(f.valorHoraServico)}`, totals.subServico],
    ['Estadia', `${f.numPessoas} × ${f.noites} ${f.noites === 1 ? 'noite' : 'noites'} × ${fmt(f.valorNoite)}`, totals.subDormida],
    ['Margem', 'Não aparece separada no PDF', totals.margemValor],
  ]
  const comValor = parcelas.filter(p => p[2] > 0)

  return (
    <>
      <Moldura ativo="/orcamento-deslocacao" nome="Deslocação" foto="1603638725730-233a04d9dca4"
        titulo="Quanto custa ir até lá" texto="Preenche o que se aplica. O total atualiza logo e o PDF fica pronto para enviar ao cliente."
        total={totals.total} onPdf={() => window.print()} onLimpar={limpar}
        resumo={comValor.length > 0
          ? comValor.map(([nome, conta, valor]) => (
            <div key={nome} className="or-linha"><span>{nome}{conta && <small>{conta}</small>}</span><b>{fmt(valor)}</b></div>
          ))
          : <p className="or-vazio">Ainda sem custos. Começa pelos quilómetros.</p>}>

        <Seccao titulo="Cliente e evento">
          <div className="or-dois texto">
            <Texto nome="Nome do cliente" value={f.cliente} onChange={v => set('cliente', v)} placeholder="Ana e João Silva" />
            <Texto nome="Tipo de evento" value={f.evento} onChange={v => set('evento', v)} placeholder="Casamento, batizado, sessão" />
            <Texto nome="Data do evento" type="date" value={f.data} onChange={v => set('data', v)} />
            <Texto nome="Local do evento" value={f.destino} onChange={v => set('destino', v)} placeholder="Quinta da Granja, Sintra" />
          </div>
        </Seccao>

        <Seccao titulo="Deslocação" nota={totals.kmTotal > 0 ? `${km(totals.kmTotal)} no total` : ''}>
          <div className="or-quatro">
            <Texto nome="Origem" value={f.origem} onChange={v => set('origem', v)} />
            <Numero nome="Distância (só ida)" unidade="km" step={0.1} value={f.kmIda} onChange={v => set('kmIda', v)} />
            <Numero nome="Valor por km" unidade="€" step={0.01} value={f.valorPorKm} onChange={v => set('valorPorKm', v)} />
            <Numero nome="Portagens (total)" unidade="€" step={0.05} value={f.portagens} onChange={v => set('portagens', v)} />
          </div>
          <button type="button" role="checkbox" aria-checked={f.idaVolta} className="or-visto or-so" onClick={() => set('idaVolta', !f.idaVolta)}>
            <i aria-hidden>✓</i>Ida e volta, conta os quilómetros a dobrar
          </button>
        </Seccao>

        <Seccao titulo="Equipa e refeições">
          <div className="or-tres">
            <Numero nome="Pessoas" value={f.numPessoas} onChange={v => set('numPessoas', v)} />
            <Numero nome="Refeições por pessoa" value={f.numRefeicoes} onChange={v => set('numRefeicoes', v)} />
            <Numero nome="Valor por refeição" unidade="€" step={0.5} value={f.valorRefeicao} onChange={v => set('valorRefeicao', v)} />
          </div>
        </Seccao>

        <Seccao titulo="Horas">
          <div className="or-quatro">
            <Numero nome="Horas de viagem" unidade="h" step={0.25} value={f.horasViagem} onChange={v => set('horasViagem', v)} />
            <Numero nome="Valor por hora" unidade="€" value={f.valorHoraViagem} onChange={v => set('valorHoraViagem', v)} />
            <Numero nome="Horas de serviço extra" unidade="h" step={0.25} value={f.horasServico} onChange={v => set('horasServico', v)} />
            <Numero nome="Valor por hora extra" unidade="€" value={f.valorHoraServico} onChange={v => set('valorHoraServico', v)} />
          </div>
        </Seccao>

        <Seccao titulo="Estadia" nota={`para ${f.numPessoas} ${f.numPessoas === 1 ? 'pessoa' : 'pessoas'}`}>
          <div className="or-dois">
            <Numero nome="Noites" value={f.noites} onChange={v => set('noites', v)} />
            <Numero nome="Valor por pessoa e noite" unidade="€" value={f.valorNoite} onChange={v => set('valorNoite', v)} />
          </div>
        </Seccao>

        <Seccao titulo="Margem de lucro" nota={`somada ao custo de ${fmt(totals.subtotal)}`}>
          <div className="or-margem">
            <input type="range" min="0" max="200" step="1" aria-label="Margem de lucro em euros" value={f.margemEuros} onChange={e => set('margemEuros', Number(e.target.value))} />
            <b>{fmt(totals.margemValor)}</b>
          </div>
          <div className="cv-chips">
            {[0, 30, 50, 75].map(v => (
              <button key={v} type="button" aria-pressed={f.margemEuros === v} className={`cv-chip${f.margemEuros === v ? ' on' : ''}`} onClick={() => set('margemEuros', v)}>{v ? `${v} €` : 'Sem margem'}</button>
            ))}
          </div>
        </Seccao>

        <Seccao titulo="Notas">
          <Observacoes value={f.observacoes} onChange={v => set('observacoes', v)} placeholder="Drone incluído, equipamento extra, taxas de entrada" />
        </Seccao>
      </Moldura>

      {/* ─── PDF (só aparece ao imprimir): mesmo padrão do contrato ─── */}
      <div className="print-only px-4 py-12 max-w-6xl mx-auto">
        <div className="max-w-[800px] mx-auto px-10 py-10 text-zinc-900">

          {/* Cabeçalho */}
          <header className="flex items-start justify-between mb-10 pb-6 border-b-2 border-black">
            <div className="flex items-center gap-5">
              <img
                src="/logo-rl-papel.png"
                alt="RL Photo Video"
                width={96} height={96}
                style={{ width: '96px', height: '96px' }}
              />
              <div>
                <h1 className="text-2xl font-black tracking-[0.15em] uppercase">RL PHOTO.VIDEO</h1>
                <p className="text-xs text-zinc-500 mt-1">Fotografia &amp; Vídeo</p>
              </div>
            </div>
            <div className="text-right text-[11px] text-zinc-500 leading-relaxed">
              <p>NIF: 238 076 415</p>
              <p>CAE: 74200</p>
              <p>geral.rlphoto@gmail.com</p>
              <p>+351 916 162 728</p>
            </div>
          </header>

          {/* Título centrado */}
          <div className="text-center mb-10">
            <h2 className="text-xl font-black tracking-[0.25em] uppercase mb-2">Orçamento de Deslocação</h2>
            <p className="text-[11px] text-zinc-400 tracking-widest uppercase">
              {new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' })}
            </p>
            <div className="mt-3 flex items-center justify-center gap-3">
              <div className="h-px w-12 bg-zinc-300" />
              <span className="text-zinc-300 text-sm">◆</span>
              <div className="h-px w-12 bg-zinc-300" />
            </div>
          </div>

          {/* 1. Identificação das Partes */}
          <section className="mb-8">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">
              1. Identificação das Partes
            </h3>
            <div className="space-y-5">
              <div>
                <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase mb-1">Primeira Outorgante (Prestadora)</p>
                <p className="text-sm leading-relaxed">
                  <strong>Liliana Sofia Fernandes Barreto Gonçalves</strong>, a exercer sob a marca <strong>RL Photo — Fotografia &amp; Vídeo</strong>,
                  contribuinte n.º <strong>238 076 415</strong>, CAE <strong>74200</strong> (Atividades Fotográficas/Vídeo),
                  com sede em <strong>Centro Comercial Os Mochos, Loja 124, 2955-185 Pinhal Novo</strong>,
                  e-mail <strong>geral.rlphoto@gmail.com</strong>, telefone <strong>+351 916 162 728</strong>,
                  doravante designada como <strong>PRESTADORA</strong>.
                </p>
              </div>
              {(f.cliente) && (
                <div>
                  <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase mb-1">Segunda Outorgante (Cliente)</p>
                  <p className="text-sm leading-relaxed">
                    <strong>{f.cliente}</strong>, doravante designado como <strong>CLIENTE</strong>.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* 2. Objeto */}
          <section className="mb-8">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">
              2. Objeto do Orçamento
            </h3>
            <p className="text-sm leading-relaxed mb-4">
              O presente orçamento refere-se às despesas de <strong>deslocação, refeições, horas de viagem/serviço e estadia</strong> da equipa da PRESTADORA para a cobertura do seguinte evento:
            </p>
            <div className="bg-zinc-50 rounded-lg p-4 grid grid-cols-2 gap-3 text-sm">
              {f.evento  && <div><span className="text-zinc-400 text-xs block mb-0.5">Tipo de Evento</span><strong>{f.evento}</strong></div>}
              {f.data    && <div><span className="text-zinc-400 text-xs block mb-0.5">Data do Evento</span><strong>{new Date(f.data + 'T12:00:00').toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' })}</strong></div>}
              {f.destino && <div className="col-span-2"><span className="text-zinc-400 text-xs block mb-0.5">Local</span><strong>{f.destino}</strong></div>}
            </div>
          </section>

          {/* 3. Trajeto */}
          <section className="mb-8">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">
              3. Trajeto da Deslocação
            </h3>
            <div className="bg-zinc-50 rounded-lg p-4 grid grid-cols-3 gap-3 text-sm">
              <div>
                <span className="text-zinc-400 text-xs block mb-0.5">Origem</span>
                <strong>{f.origem || '—'}</strong>
              </div>
              <div>
                <span className="text-zinc-400 text-xs block mb-0.5">Destino</span>
                <strong>{f.destino || '—'}</strong>
              </div>
              <div>
                <span className="text-zinc-400 text-xs block mb-0.5">Distância Total</span>
                <strong>{totals.kmTotal.toLocaleString('pt-PT')} km</strong>
                <span className="text-[10px] text-zinc-400 ml-1">{f.idaVolta ? '(ida e volta)' : '(só ida)'}</span>
              </div>
            </div>
          </section>

          {/* 4. Serviços Incluídos */}
          <section className="mb-8">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">
              4. Serviços e Despesas Incluídas
            </h3>
            <ul className="space-y-2.5 text-sm leading-relaxed">
              {totals.subKm > 0 && (
                <li className="flex items-start gap-3">
                  <span className="text-zinc-400 mt-0.5">◆</span>
                  <span>
                    <strong>Deslocação</strong> — {totals.kmTotal.toLocaleString('pt-PT')} km {f.idaVolta ? '(ida e volta)' : '(só ida)'} entre <em>{f.origem}</em> e <em>{f.destino || 'local do evento'}</em>.
                  </span>
                </li>
              )}
              {totals.subPortagens > 0 && (
                <li className="flex items-start gap-3">
                  <span className="text-zinc-400 mt-0.5">◆</span>
                  <span><strong>Portagens</strong> — custos de portagem incluídos no trajeto.</span>
                </li>
              )}
              {totals.subRefeicoes > 0 && (
                <li className="flex items-start gap-3">
                  <span className="text-zinc-400 mt-0.5">◆</span>
                  <span>
                    <strong>Refeições da equipa</strong> — {f.numPessoas} {f.numPessoas === 1 ? 'pessoa' : 'pessoas'},
                    {' '}{f.numRefeicoes} {f.numRefeicoes === 1 ? 'refeição' : 'refeições'} {f.numPessoas > 1 ? 'cada' : ''}.
                  </span>
                </li>
              )}
              {totals.subViagem > 0 && (
                <li className="flex items-start gap-3">
                  <span className="text-zinc-400 mt-0.5">◆</span>
                  <span><strong>Horas de viagem</strong> — {f.horasViagem}h de deslocação.</span>
                </li>
              )}
              {totals.subServico > 0 && (
                <li className="flex items-start gap-3">
                  <span className="text-zinc-400 mt-0.5">◆</span>
                  <span><strong>Horas de serviço extra</strong> — {f.horasServico}h adicionais para além do pacote contratado.</span>
                </li>
              )}
              {totals.subDormida > 0 && (
                <li className="flex items-start gap-3">
                  <span className="text-zinc-400 mt-0.5">◆</span>
                  <span>
                    <strong>Estadia</strong> — alojamento para {f.numPessoas} {f.numPessoas === 1 ? 'pessoa' : 'pessoas'}
                    {' '}durante {f.noites} {f.noites === 1 ? 'noite' : 'noites'}.
                  </span>
                </li>
              )}
            </ul>
          </section>

          {/* 5. Valor */}
          <section className="mb-10">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">
              5. Valor a Liquidar
            </h3>
            <div className="total-box bg-black text-white rounded-lg px-6 py-5 flex items-center justify-between">
              <div>
                <p className="total-label text-[10px] tracking-[0.4em] uppercase mb-1" style={{ color: '#C9A84C' }}>Total da Deslocação</p>
                <p className="total-sub text-[11px] text-zinc-400">Valores em euros, com IVA quando aplicável.</p>
              </div>
              <p className="total-valor text-3xl font-black tracking-tight" style={{ color: '#C9A84C' }}>{fmt(totals.total)}</p>
            </div>
          </section>

          {f.observacoes && (
            <section className="mb-8">
              <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">
                6. Observações
              </h3>
              <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-wrap">{f.observacoes}</p>
            </section>
          )}

          {/* Condições gerais */}
          <section className="mb-10 text-[11px] text-zinc-600 leading-relaxed">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-3 text-zinc-900">
              Condições Gerais
            </h3>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>O presente orçamento é <strong>válido por 30 dias</strong> a partir da data de emissão.</li>
              <li>Valores apresentados em <strong>euros (€)</strong>, com IVA incluído quando aplicável.</li>
              <li>A deslocação inclui a viagem entre a sede da PRESTADORA e o local do evento indicado.</li>
              <li>O pagamento dos custos de deslocação é faturado em <strong>separado</strong> do serviço de fotografia/vídeo.</li>
              <li>Em caso de cancelamento por parte do CLIENTE, podem ser cobrados <strong>custos já incorridos</strong> (portagens, estadias confirmadas, etc.).</li>
              <li>Alterações ao local, data ou número de pessoas implicam recálculo do orçamento.</li>
            </ul>
          </section>

          {/* Local + Data + Assinaturas */}
          <section className="mb-8">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-6">
              Aceitação
            </h3>
            <p className="text-sm text-zinc-600 mb-8">
              Para aceitar o presente orçamento, basta assinar e devolver uma cópia à PRESTADORA, ou confirmar por escrito (email).
            </p>
            <p className="text-sm mb-10">Palmela, {new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' })}.</p>
            <div className="grid grid-cols-2 gap-16">
              <div>
                <div className="border-b border-zinc-400 mb-3 h-12" />
                <p className="text-xs text-zinc-500 text-center">A PRESTADORA</p>
                <p className="text-xs font-bold text-center mt-1">Liliana Sofia F. B. Gonçalves</p>
                <p className="text-[10px] text-zinc-400 text-center">RL PHOTO.VIDEO</p>
              </div>
              <div>
                <div className="border-b border-zinc-400 mb-3 h-12" />
                <p className="text-xs text-zinc-500 text-center">O CLIENTE</p>
                <p className="text-xs font-bold text-center mt-1">{f.cliente || '____________________________'}</p>
              </div>
            </div>
          </section>

          {/* Rodapé */}
          <footer className="pt-5 border-t border-zinc-200 text-center">
            <p className="text-[9px] tracking-[0.45em] uppercase text-zinc-500 mb-1.5"><strong>RL Photo · Video</strong> — Photography &amp; Video</p>
            <p className="text-[9px] text-zinc-400 tracking-wide">Centro Comercial Os Mochos, Loja 124 · 2955-185 Pinhal Novo</p>
            <p className="text-[9px] text-zinc-400 tracking-wide">NIF 238 076 415 · geral.rlphoto@gmail.com · +351 916 162 728</p>
          </footer>
        </div>
      </div>
    </>
  )
}
