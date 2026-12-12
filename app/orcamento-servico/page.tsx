'use client'

import { useEffect, useState } from 'react'
import { Moldura, Seccao, Texto, Numero, Observacoes, fmt } from '../_orcamento/Orcamento'

type Historico = {
  id: string
  data: string
  referencia: string
  nomeNoivos: string
  dataCasamento: string
  local: string
  fotoAtivos: string[]
  videoAtivos: string[]
  valorTotal: number
  observacoes: string
  snapshot?: Form
}

const STORAGE_KEY = 'orcamento_servico_historico'

function loadHistorico(): Historico[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] }
}
function saveHistorico(h: Historico[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(h))
}

type ServicoItem = { label: string; ativo: boolean }

const mkItem = (label: string): ServicoItem => ({ label, ativo: false })

const DEFAULTS = {
  referencia: '',
  nomeNoivos: '',
  dataCasamento: '',
  local: '',
  foto: [
    mkItem('Cobertura de Todo o Evento'),
    mkItem('Galerias On-line'),
    mkItem('Apresentação de Fotografias'),
    mkItem('2.º Fotógrafo'),
    mkItem('Álbum 25×25'),
    mkItem('Álbum 30×30'),
    mkItem('Sessão Pré-Wedding'),
    mkItem('Sessão Trash the Dress'),
    mkItem('Galerias Abertas'),
    mkItem('Foto Lembrança'),
    mkItem('Photo Box com 40 Fotos'),
    mkItem('Caixa para Álbum'),
    mkItem('Saco para Álbum'),
    mkItem('Deslocação (Foto)'),
  ],
  video: [
    mkItem('Cobertura de Todo o Evento (Vídeo)'),
    mkItem('1 Videógrafo'),
    mkItem('2 Videógrafos'),
    mkItem('Vídeo até 25 Minutos'),
    mkItem('Qualidade Full HD'),
    mkItem('Qualidade 4K'),
    mkItem('Entrega via Link'),
    mkItem('Sessão Pré-Wedding (Vídeo)'),
    mkItem('Sessão Trash the Dress (Vídeo)'),
    mkItem('Same Day Edit'),
    mkItem('Deslocação (Vídeo)'),
  ],
  valorTotal: 0,
  observacoes: '',
}

type Form = typeof DEFAULTS
export default function OrcamentoServico() {
  const [f, setF] = useState<Form>(DEFAULTS)

  const set = <K extends keyof Form>(k: K, v: Form[K]) =>
    setF(prev => ({ ...prev, [k]: v }))

  const toggle = (tipo: 'foto' | 'video', idx: number) => {
    const arr = [...f[tipo]]
    arr[idx] = { ...arr[idx], ativo: !arr[idx].ativo }
    set(tipo, arr as Form['foto'])
  }

  const [historico, setHistorico] = useState<Historico[]>([])
  useEffect(() => { setHistorico(loadHistorico()) }, [])

  const handlePrint = () => {
    const entrada: Historico = {
      id: Date.now().toString(),
      data: new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      referencia: f.referencia,
      nomeNoivos: f.nomeNoivos,
      dataCasamento: f.dataCasamento,
      local: f.local,
      fotoAtivos: f.foto.filter(i => i.ativo).map(i => i.label),
      videoAtivos: f.video.filter(i => i.ativo).map(i => i.label),
      valorTotal: f.valorTotal,
      observacoes: f.observacoes,
      snapshot: f,
    }
    const novo = [entrada, ...historico]
    setHistorico(novo)
    saveHistorico(novo)
    window.print()
  }

  const abrirHistorico = (h: Historico) => {
    if (!h.snapshot) return
    setF(h.snapshot)
    setTimeout(() => window.print(), 300)
  }

  const removerHistorico = (alvo: Historico) => {
    if (!confirm(`Apagar do histórico o orçamento${alvo.nomeNoivos ? ` de ${alvo.nomeNoivos}` : ''}?`)) return
    const novo = historico.filter(h => h.id !== alvo.id)
    setHistorico(novo)
    saveHistorico(novo)
  }

  const limpar = () => { if (confirm('Limpar todos os campos?')) setF(DEFAULTS) }

  const fotoAtivos = f.foto.filter(i => i.ativo)
  const videoAtivos = f.video.filter(i => i.ativo)
  const quantos = (n: number) => n === 0 ? '' : n === 1 ? '1 escolhido' : `${n} escolhidos`

  return (
    <>
      <Moldura ativo="/orcamento-servico" nome="Serviço" foto="1580707221190-bd94d9087b7f"
        titulo="O que está incluído e por quanto" texto="Escolhe os serviços, escreve o valor total e gera o PDF para enviar aos noivos."
        total={f.valorTotal} onPdf={handlePrint} onLimpar={limpar}
        resumo={
          <>
            {f.nomeNoivos && <div className="or-linha"><span>{f.nomeNoivos}{f.referencia && <small>{f.referencia}</small>}</span></div>}
            {([['Fotografia', fotoAtivos], ['Vídeo', videoAtivos]] as const).map(([nome, lista]) => lista.length > 0 && (
              <div key={nome} className="or-servicos"><b>{nome}</b>{lista.map(i => <p key={i.label}>{i.label}</p>)}</div>
            ))}
            {fotoAtivos.length + videoAtivos.length === 0 && <p className="or-vazio">Ainda sem serviços escolhidos.</p>}
          </>
        }
        depois={historico.length > 0 && (
          <section className="or-hist">
            <h2 className="cv-h2">Orçamentos feitos <small>{historico.length}</small></h2>
            <ul className="cv-panel">
              {historico.map(h => (
                <li key={h.id}>
                  <div>
                    <b>{h.nomeNoivos || h.referencia || 'Sem nome'}</b>
                    <small>{[
                      h.nomeNoivos && h.referencia,
                      h.dataCasamento && `Casamento a ${new Date(h.dataCasamento + 'T12:00:00').toLocaleDateString('pt-PT')}`,
                      h.local, `Feito a ${h.data}`,
                    ].filter(Boolean).join(' · ')}</small>
                  </div>
                  <strong>{fmt(h.valorTotal)}</strong>
                  {h.snapshot && <button type="button" className="cv-btn" onClick={() => abrirHistorico(h)} title="Preenche a página com este orçamento e abre o PDF">Abrir PDF</button>}
                  <button type="button" className="cv-sq" onClick={() => removerHistorico(h)} title="Apagar" aria-label={`Apagar orçamento de ${h.nomeNoivos || 'sem nome'}`}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></svg>
                  </button>
                </li>
              ))}
            </ul>
            <p className="cv-dica" style={{ margin: '12px 4px 0' }}>Esta lista fica guardada só neste computador e neste navegador.</p>
          </section>
        )}>

        <Seccao titulo="Casamento">
          <div className="or-dois texto">
            <Texto nome="Nome dos noivos" value={f.nomeNoivos} onChange={v => set('nomeNoivos', v)} placeholder="Ana e João Silva" />
            <Texto nome="Referência" value={f.referencia} onChange={v => set('referencia', v)} placeholder="CAS_001_26_RL" />
            <Texto nome="Data do casamento" type="date" value={f.dataCasamento} onChange={v => set('dataCasamento', v)} />
            <Texto nome="Local" value={f.local} onChange={v => set('local', v)} placeholder="Quinta da Granja, Sintra" />
          </div>
        </Seccao>

        {([['foto', 'Fotografia', fotoAtivos.length], ['video', 'Vídeo', videoAtivos.length]] as const).map(([tipo, nome, n]) => (
          <Seccao key={tipo} titulo={nome} nota={quantos(n)}>
            <div className="or-vistos">
              {f[tipo].map((item, idx) => (
                <button key={item.label} type="button" role="checkbox" aria-checked={item.ativo} className="or-visto" onClick={() => toggle(tipo, idx)}>
                  <i aria-hidden>✓</i>{item.label}
                </button>
              ))}
            </div>
          </Seccao>
        ))}

        <Seccao titulo="Valor e notas">
          <div className="or-dois texto">
            <div className="or-grande"><Numero nome="Valor total" unidade="€" step={50} value={f.valorTotal} onChange={v => set('valorTotal', v)} /></div>
            <Observacoes value={f.observacoes} onChange={v => set('observacoes', v)} placeholder="Condições ou detalhes a acrescentar" />
          </div>
        </Seccao>
      </Moldura>

      {/* ─── PDF (só aparece ao imprimir) ─── */}
      <div className="print-only px-4 py-12 max-w-6xl mx-auto">
        <div className="max-w-[800px] mx-auto px-10 py-10 text-zinc-900">

          <header className="flex items-start justify-between mb-10 pb-6 border-b-2 border-black">
            <div className="flex items-center gap-5">
              <img
                src="/logo-rl-papel.png"
                alt="RL Photo Video" width={96} height={96}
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

          <div className="text-center mb-10">
            <h2 className="text-xl font-black tracking-[0.25em] uppercase mb-2">Orçamento de Serviço</h2>
            <p className="text-[11px] text-zinc-400 tracking-widest uppercase">
              {new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' })}
            </p>
            <div className="mt-3 flex items-center justify-center gap-3">
              <div className="h-px w-12 bg-zinc-300" />
              <span className="text-zinc-300 text-sm">◆</span>
              <div className="h-px w-12 bg-zinc-300" />
            </div>
          </div>

          {/* 1. Partes */}
          <section className="mb-8">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">1. Identificação das Partes</h3>
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase mb-1">Prestadora</p>
                <p className="text-sm leading-relaxed">
                  <strong>Liliana Sofia Fernandes Barreto Gonçalves</strong>, a exercer sob a marca <strong>RL Photo — Fotografia &amp; Vídeo</strong>,
                  NIF <strong>238 076 415</strong>, CAE <strong>74200</strong>, Centro Comercial Os Mochos, Loja 124, 2955-185 Pinhal Novo.
                </p>
              </div>
              {f.nomeNoivos && (
                <div>
                  <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase mb-1">Clientes (Noivos)</p>
                  <p className="text-sm"><strong>{f.nomeNoivos}</strong></p>
                </div>
              )}
            </div>
          </section>

          {/* 2. Evento */}
          <section className="mb-8">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">2. Dados do Evento</h3>
            <div className="bg-zinc-50 rounded-lg p-4 grid grid-cols-2 gap-3 text-sm">
              {f.referencia && <div><span className="text-zinc-400 text-xs block mb-0.5">Referência</span><strong>{f.referencia}</strong></div>}
              {f.dataCasamento && <div><span className="text-zinc-400 text-xs block mb-0.5">Data</span><strong>{new Date(f.dataCasamento + 'T12:00:00').toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' })}</strong></div>}
              {f.local && <div className="col-span-2"><span className="text-zinc-400 text-xs block mb-0.5">Local</span><strong>{f.local}</strong></div>}
            </div>
          </section>

          {/* 3. Serviços */}
          <section className="mb-8">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">3. Serviços Incluídos</h3>
            <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
              {fotoAtivos.length > 0 && (
                <div className="col-span-2 mb-2">
                  <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase mb-2">Fotografia</p>
                  {fotoAtivos.map(i => (
                    <p key={i.label} className="flex items-center gap-2 mb-1">
                      <span className="text-zinc-300">◆</span> {i.label}
                    </p>
                  ))}
                </div>
              )}
              {videoAtivos.length > 0 && (
                <div className="col-span-2">
                  <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase mb-2 mt-2">Vídeo</p>
                  {videoAtivos.map(i => (
                    <p key={i.label} className="flex items-center gap-2 mb-1">
                      <span className="text-zinc-300">◆</span> {i.label}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 4. Valor */}
          <section className="mb-10">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">4. Valor Total do Serviço</h3>
            <div className="total-box rounded-lg px-6 py-5 flex items-center justify-between"
              style={{ background: '#000' }}>
              <div>
                <p className="total-label text-[10px] tracking-[0.4em] uppercase mb-1" style={{ color: '#C9A84C' }}>Total</p>
                <p className="total-sub text-[11px]" style={{ color: '#888' }}>Valores em euros, com IVA quando aplicável.</p>
              </div>
              <p className="total-valor text-4xl font-black tracking-tight" style={{ color: '#C9A84C' }}>{fmt(f.valorTotal)}</p>
            </div>
          </section>

          {f.observacoes && (
            <section className="mb-8">
              <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-4">5. Observações</h3>
              <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-wrap">{f.observacoes}</p>
            </section>
          )}

          <section className="mb-10 text-[11px] text-zinc-600 leading-relaxed">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-3 text-zinc-900">Condições Gerais</h3>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>O presente orçamento é <strong>válido por 30 dias</strong> a partir da data de emissão.</li>
              <li>Valores apresentados em <strong>euros (€)</strong>, com IVA incluído quando aplicável.</li>
              <li>A confirmação implica a assinatura de contrato e pagamento de sinal.</li>
              <li>Em caso de cancelamento, aplicam-se as cláusulas do contrato de prestação de serviços.</li>
            </ul>
          </section>

          <section className="mb-8">
            <h3 className="text-[10px] font-black tracking-[0.3em] uppercase border-b border-zinc-200 pb-2 mb-6">Aceitação</h3>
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
                <p className="text-xs text-zinc-500 text-center">OS CLIENTES</p>
                <p className="text-xs font-bold text-center mt-1">{f.nomeNoivos || '____________________________'}</p>
              </div>
            </div>
          </section>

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
