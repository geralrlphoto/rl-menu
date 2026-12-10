'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/* ============================================================
   Account Manager: ponto de situação com o mesmo sistema visual
   da app (/edicao-video, /crm): hero condensado, cartões #111 com
   filete à esquerda, etiquetas douradas. Cada linha tem Tratado /
   Faz tu / Eu faço / Depois; cada escolha grava logo uma linha em
   account_manager_reunioes ("lê a reunião" no Claude Code executa).
   ============================================================ */

type Nivel = 'alto' | 'medio' | 'baixo'
type Prioridade = { titulo: string; detalhe?: string; link?: string; nivel?: Nivel }
type Proj = { cliente: string; data: string; fase: string; dias: number | null; editores: string[]; link: string; alertaOff?: boolean }
type Entregue = { cliente: string; em: string; link: string }
type Lead = { id: string; nome: string; status: string; entrada: string | null; casamento: string | null; proxima: string | null; dias: number | null; valor: number | null; link: string }
type Dados = {
  hoje: string; atualizado: string
  resumo: { alto: number; medio: number; fotosConvidados: number }
  nota: { id: string; created_at: string; resumo: string; prioridades: Prioridade[] } | null
  departamentos: { fotografia: { aFazer: Proj[]; entregues: Entregue[] }; video: { aFazer: Proj[]; entregues: Entregue[] } }
  leads: { novas: Lead[]; porContactar: Lead[]; followUp: Lead[]; fechadas: Lead[]; perdidas: Lead[] }
  fotosConvidados: {
    encomendas: { id: string; pedido: string | null; convidado: string | null; noivos: string | null; estado: string; dias: number; problema: string }[]
    pedidos: { id: string; convidado: string | null; noivos: string | null; status: string; dias: number }[]
  }
  equipas: { cliente: string; data: string; dias: number; falta: string[]; link: string }[]
  whatsapp: { cliente: string; dias: number }[]
  tarefas: { titulo: string; dias: number }[]
  objetivos: { id: string; label: string; target: number; atual: number | null }[]
  editores: Editor[]
  graficos: { meses: { mes: string; entradas: number; fechadas: number }[]; dias14: { dia: string; n: number }[] }
}

type Editor = { nome: string; telefone: string | null; trabalhos: { dept: string; cliente: string; data: string; fase: string; dias: number | null }[] }

function mensagemEditor(e: Editor, hoje: string) {
  const primeiro = e.nome.trim().split(/\s+/)[0]
  const nomeP = primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase()
  const dia = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' })
  const prazoDe = (d: number | null) => {
    if (d === null) return ''
    const iso = new Date(new Date(hoje + 'T12:00:00Z').getTime() + d * 86400000).toISOString()
    return d < 0 ? `, o prazo era ${dia(iso)}` : `, prazo ${dia(iso)}`
  }
  const linhas = e.trabalhos.map((t, i) => `${i + 1}. ${t.cliente}${t.data ? ` (casamento a ${dia(t.data)})` : ''}: ${t.fase}${prazoDe(t.dias)}`)
  return `Olá ${nomeP}, tudo bem?\n\nPonto de situação das edições contigo:\n\n${linhas.join('\n')}\n\nConsegues dizer-me em que ponto está cada um e quando contas entregar?\n\nUm abraço grande,\nRL PhotoVideo\nVisite-nos: www.rlphotovideo.pt`
}
const telWa = (t: string | null) => {
  const d = (t ?? '').replace(/\D/g, '')
  return !d ? null : d.length === 9 ? `351${d}` : d.startsWith('00') ? d.slice(2) : d
}


type Decisao = 'tratado' | 'por_tratar' | 'faz_tu' | 'eu_faco'
type Item = { chave: string; topico: string; titulo: string; detalhe: string; link?: string | null; urgente?: boolean }
type Resposta = { decisao?: Decisao; nota?: string }

function Ditado({ onTexto }: { onTexto: (t: string) => void }) {
  const [ativo, setAtivo] = useState(false)
  const rec = useRef<any>(null)
  const temVoz = typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)
  if (!temVoz) return null
  function alternar() {
    if (ativo) { rec.current?.stop(); return }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    const r = new SR(); r.lang = 'pt-PT'; r.continuous = true; r.interimResults = false
    r.onresult = (ev: any) => { for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) onTexto(ev.results[i][0].transcript.trim()) }
    r.onend = () => setAtivo(false)
    rec.current = r; r.start(); setAtivo(true)
  }
  return (
    <button onClick={alternar} title={ativo ? 'Parar ditado' : 'Ditar'} className={`w-10 h-10 flex-none rounded-full border flex items-center justify-center transition-colors ${ativo ? "border-red-400 text-red-400 animate-pulse" : "border-white/15 text-white/60 hover:border-[#C9A84C]/60 hover:text-white"}`}>
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
    </button>
  )
}

const OURO = '#C9A84C' // dourado RL, o mesmo da app
const VERMELHO = '#ef4444'
const NOME_DECISAO: Record<Decisao, string> = { tratado: 'Tratado', faz_tu: 'Faz tu', eu_faco: 'Eu faço', por_tratar: 'Depois' }
const ORDEM_BOTOES: Decisao[] = ['tratado', 'faz_tu', 'eu_faco', 'por_tratar']

const dataPT = (iso: string | null) => iso ? new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' }) : ''
const dataLonga = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' })
const horaPT = (iso: string) => new Date(iso).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const prazo = (d: number | null) => d === null ? 'sem prazo' : d < 0 ? `atrasado ${-d} d` : d === 0 ? 'prazo hoje' : `faltam ${d} d`

/* Cabeçalho de secção igual ao resto da app */
function Cabecalho({ sobre, titulo, texto, direita }: { sobre: string; titulo: string; texto?: string; direita?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.3em] uppercase" style={{ color: OURO }}>{sobre}</p>
        <h2 className="mt-1 text-3xl sm:text-[34px] font-semibold">{titulo}</h2>
        {texto && <p className="mt-2 text-sm text-white/45">{texto}</p>}
      </div>
      {direita}
    </div>
  )
}

/* Sugestões de ação por tipo de card: cada uma vira uma ordem "Faz tu".
   Mensagens aos noivos/clientes ficam preparadas em whatsapp_sugestoes e só
   seguem depois do Rui aprovar o texto. */
function sugestoes(item: Item): string[] {
  const nome = item.titulo.split(' · ')[0]
  const resto = item.titulo.split(' · ').slice(1).join(' · ')
  const editor = item.detalhe.split(' · ').find(x => /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ ]{4,}$|^[A-Z][a-zà-ú]+ [A-Z]/.test(x) && x !== 'sem editor')
  const t = item.topico
  if (t === 'Fotografia') {
    if (/Seleção dos noivos/i.test(resto)) return [
      `Preparar WhatsApp aos noivos ${nome} a lembrar a seleção das fotos`,
      `Enviar email aos noivos ${nome} com o link da galeria para seleção`,
      `Criar tarefa para eu ligar aos noivos ${nome}`,
    ]
    return [
      editor ? `Pedir ponto de situação ao ${editor} sobre ${nome}` : `Sugerir editor para ${nome}`,
      `Preparar WhatsApp aos noivos ${nome} com o ponto das fotos`,
      `Rever o prazo de ${nome} e dizer-me se está certo`,
    ]
  }
  if (t === 'Vídeo') {
    if (/Por atribuir/i.test(resto)) return [
      `Sugerir o editor mais livre para ${nome}`,
      `Preparar WhatsApp aos noivos ${nome} a dizer que o filme vai entrar em edição`,
    ]
    return [
      editor ? `Pedir ponto de situação ao ${editor} sobre ${nome}` : `Sugerir editor para ${nome}`,
      `Preparar WhatsApp aos noivos ${nome} com o ponto do filme`,
      `Enviar email aos noivos ${nome} com a previsão de entrega`,
    ]
  }
  if (t === 'Leads') {
    if (/follow-up/i.test(item.detalhe)) return [
      `Preparar WhatsApp de follow-up a ${nome}`,
      `Enviar email de follow-up a ${nome}`,
      `Marcar ${nome} como NÃO FECHOU`,
    ]
    return [
      `Preparar primeira mensagem de WhatsApp a ${nome}`,
      `Enviar email de apresentação com o portal a ${nome}`,
      `Marcar ${nome} como NÃO FECHOU`,
    ]
  }
  if (t === 'Fotos dos convidados') return [
    `Preparar WhatsApp ao convidado (${item.titulo}) com o estado da encomenda`,
    `Ver o que falta nesta encomenda e resolver`,
    `Marcar como entregue`,
  ]
  if (t === 'Equipas') return [
    `Sugerir freelancers livres para ${nome}`,
    `Preparar mensagem aos freelancers a pedir disponibilidade para ${nome}`,
  ]
  if (t === 'WhatsApp') return [`Sugerir resposta a ${nome.replace(/ à espera de resposta$/, '')}`, `Arquivar a conversa`]
  if (t === 'Tarefas') return [`Concluir a tarefa "${item.titulo}"`, `Adiar a tarefa "${item.titulo}" uma semana`, `Apagar a tarefa "${item.titulo}"`]
  return [`Preparar as mensagens necessárias para: ${item.titulo}`, `Criar tarefa para: ${item.titulo}`, `Explica-me melhor este ponto`]
}

/* Uma linha: assunto à esquerda, decisão à direita (como o ranking dos editores) */
function Linha({ n, item, r, decidir }: { n: number; item: Item; r: Resposta; decidir: (item: Item, d: Decisao | null, texto?: string) => void }) {
  const [aberta, setAberta] = useState(false)
  const [texto, setTexto] = useState('')
  const feito = !!r.decisao
  const filete = feito ? OURO : item.urgente ? VERMELHO : 'rgba(255,255,255,.15)'
  return (
    <li className={`rounded-[22px] border border-white/[0.08] bg-[#111111]/90 p-4 sm:p-5 transition-opacity ${feito ? 'opacity-55 hover:opacity-100' : ''}`} style={{ borderLeft: `2px solid ${filete}` }}>
      <div className="flex flex-wrap items-center gap-4">
        <span className="w-8 text-[26px] font-thin tabular-nums" style={{ color: feito ? OURO : 'rgba(255,255,255,.35)' }}>{String(n).padStart(2, '0')}</span>
        <div className="min-w-[200px] flex-1">
          <p className="text-lg font-semibold leading-snug">{item.titulo}</p>
          <p className="text-xs text-white/45 mt-0.5">
            {item.detalhe}
            {item.link && <Link href={item.link} className="ml-2 hover:underline" style={{ color: OURO }}>Abrir ›</Link>}
          </p>
          {r.nota && <p className="mt-1.5 text-[12.5px] italic" style={{ color: '#d8be93' }}>Ordem: {r.nota}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button onClick={() => setAberta(v => !v)} title="Sugestões e ordem"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[18px] leading-none transition-colors"
            style={aberta ? { color: '#0b0b0b', background: OURO } : { color: OURO, border: `1px solid ${OURO}66`, background: `${OURO}14` }}>
            {aberta ? '×' : '+'}
          </button>
          {ORDEM_BOTOES.map(b => {
            const on = r.decisao === b
            return (
              <button key={b}
                onClick={() => {
                  if (on) { decidir(item, null); return }
                  if (b === 'faz_tu') { setAberta(v => !v); return }
                  decidir(item, b)
                }}
                className="rounded-full px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase transition-colors"
                style={on
                  ? { color: OURO, background: `${OURO}1f`, border: `1px solid ${OURO}88` }
                  : { color: 'rgba(255,255,255,.6)', border: '1px solid rgba(255,255,255,.12)' }}>
                {NOME_DECISAO[b]}
              </button>
            )
          })}
        </div>
      </div>
      {aberta && !feito && (
        <div className="mt-4 pt-4 border-t border-white/[0.06]">
          <p className="text-[10px] font-semibold tracking-[0.25em] uppercase" style={{ color: OURO }}>Sugestões</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {sugestoes(item).map(s => (
              <button key={s} onClick={() => { decidir(item, 'faz_tu', s); setAberta(false) }}
                className="text-left rounded-[14px] border border-white/[0.1] bg-[#0b0b0b] px-3.5 py-2 text-[13px] text-white/80 hover:text-white hover:border-[#C9A84C]/60 hover:bg-[#C9A84C]/[0.06] transition-colors">
                {s} <span style={{ color: OURO }}>›</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2 items-center">
            <input value={texto} onChange={e => setTexto(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && texto.trim()) { decidir(item, 'faz_tu', texto.trim()); setAberta(false); setTexto('') } }}
              placeholder="Ou dá-me uma ordem direta…"
              className="flex-1 h-10 rounded-full bg-[#0b0b0b] border border-white/[0.12] focus:border-[#C9A84C]/60 outline-none px-4 text-sm text-white placeholder:text-white/30" />
            <Ditado onTexto={t => setTexto(v => v ? `${v} ${t}` : t)} />
            <button disabled={!texto.trim()} onClick={() => { decidir(item, 'faz_tu', texto.trim()); setAberta(false); setTexto('') }}
              className="h-10 rounded-full px-5 text-[12px] font-semibold tracking-[0.15em] uppercase text-[#0b0b0b] disabled:opacity-40" style={{ background: OURO }}>
              Enviar
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

function Secao({ id, sobre, titulo, texto, itens, respostas, decidir, vazio }: {
  id: string; sobre: string; titulo: string; texto?: string; itens: Item[]
  respostas: Record<string, Resposta>; decidir: (item: Item, d: Decisao | null, texto?: string) => void; vazio?: string
}) {
  const [todos, setTodos] = useState(false)
  // Por decidir primeiro (urgentes à frente), decididos no fim
  const ordenados = useMemo(() => [...itens].sort((a, b) =>
    Number(!!respostas[a.chave]?.decisao) - Number(!!respostas[b.chave]?.decisao) || Number(!!b.urgente) - Number(!!a.urgente)), [itens, respostas])
  const porDecidir = itens.filter(i => !respostas[i.chave]?.decisao).length
  const visiveis = todos ? ordenados : ordenados.slice(0, 6)
  return (
    <section id={id} className="scroll-mt-24">
      <Cabecalho sobre={sobre} titulo={titulo} texto={texto} direita={
        <div className="text-right flex-none">
          <p className="text-[34px] font-thin leading-none tabular-nums" style={{ color: porDecidir ? OURO : 'rgba(255,255,255,.35)' }}>{porDecidir}</p>
          <p className="text-[10px] tracking-[0.2em] uppercase text-white/40">por decidir</p>
        </div>
      } />
      {itens.length ? (
        <>
          <ol className="mt-6 flex flex-col gap-3">
            {visiveis.map((i, k) => <Linha key={i.chave} n={k + 1} item={i} r={respostas[i.chave] ?? {}} decidir={decidir} />)}
          </ol>
          {ordenados.length > 6 && (
            <button onClick={() => setTodos(v => !v)} className="mt-4 text-[12px] font-semibold tracking-[0.2em] uppercase text-white/50 hover:text-white">
              {todos ? 'Mostrar menos' : `Ver todos (${ordenados.length})`}
            </button>
          )}
        </>
      ) : (
        <p className="mt-6 rounded-[18px] border border-white/[0.08] bg-[#111111]/85 p-5 text-sm text-white/45">{vazio ?? 'Nada pendente aqui.'}</p>
      )}
    </section>
  )
}

function Editores({ editores, hoje }: { editores: Editor[]; hoje: string }) {
  const chave = `am-editores-${hoje}`
  const [textos, setTextos] = useState<Record<string, string>>({})
  const [enviados, setEnviados] = useState<Record<string, boolean>>({})
  const [aberto, setAberto] = useState<string | null>(null)
  useEffect(() => { try { setEnviados(JSON.parse(localStorage.getItem(chave) ?? '{}')) } catch { /* */ } }, [chave])
  const marcar = (nome: string) => setEnviados(v => { const n = { ...v, [nome]: true }; localStorage.setItem(chave, JSON.stringify(n)); return n })
  return (
    <section id="editores" className="scroll-mt-24">
      <Cabecalho sobre="Fotografia e vídeo" titulo="Pedir ponto aos editores"
        texto="Uma mensagem por editor com os trabalhos dele (os vídeos em revisão ficam de fora). Abre o WhatsApp com o texto pronto." />
      {!editores.length ? (
        <p className="mt-6 rounded-[18px] border border-white/[0.08] bg-[#111111]/85 p-5 text-sm text-white/45">Nenhum editor com trabalhos em aberto.</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {editores.map(e => {
            const texto = textos[e.nome] ?? mensagemEditor(e, hoje)
            const tel = telWa(e.telefone)
            const atrasados = e.trabalhos.filter(t => t.dias !== null && t.dias < 0).length
            const prox = [...e.trabalhos].filter(t => t.dias !== null).sort((a, b) => (a.dias ?? 0) - (b.dias ?? 0))[0]
            return (
              <div key={e.nome} className={`rounded-[22px] border border-white/[0.08] bg-[#111111]/90 p-5 transition-all duration-300 hover:border-[#C9A84C]/45 hover:shadow-[0_0_40px_-18px_rgba(201,168,76,0.6)] ${aberto === e.nome ? 'sm:col-span-2 lg:col-span-3' : ''}`}>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full flex-none border border-[#C9A84C]/40 bg-[#C9A84C]/10 flex items-center justify-center text-lg" style={{ color: OURO }}>{e.nome.charAt(0).toUpperCase()}</div>
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-semibold truncate">{e.nome}</p>
                    <p className="text-xs text-white/45 mt-0.5 truncate">
                      {prox ? <>Próximo prazo: <span className={(prox.dias ?? 0) < 0 ? 'text-red-400' : 'text-white/70'}>{prox.cliente} · {prazo(prox.dias)}</span></> : 'Sem prazos'}
                    </p>
                  </div>
                  <div className="text-right flex-none">
                    <p className="text-[34px] font-thin leading-none tabular-nums" style={{ color: OURO }}>{e.trabalhos.length}</p>
                    <p className="text-[10px] tracking-[0.2em] uppercase text-white/40">em aberto</p>
                    {atrasados > 0 && <p className="text-[10px] tracking-[0.15em] uppercase text-red-400 mt-1">{atrasados} atrasado{atrasados > 1 ? 's' : ''}</p>}
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-white/[0.06] flex items-center gap-2">
                  {tel ? (
                    <a href={`https://wa.me/${tel}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" onClick={() => marcar(e.nome)}
                      className="rounded-full px-4 py-2 text-[11px] font-semibold tracking-[0.18em] uppercase"
                      style={enviados[e.nome] ? { color: OURO, background: `${OURO}1f`, border: `1px solid ${OURO}88` } : { background: OURO, color: '#0b0b0b' }}>
                      {enviados[e.nome] ? 'Pedido hoje ✓' : 'Pedir ponto'}
                    </a>
                  ) : <span className="text-[11px] tracking-[0.15em] uppercase text-amber-300">Sem telefone na ficha</span>}
                  <button onClick={() => setAberto(a => a === e.nome ? null : e.nome)}
                    className="rounded-full px-4 py-2 text-[11px] font-semibold tracking-[0.18em] uppercase text-white/60 border border-white/12 hover:text-white">
                    {aberto === e.nome ? 'Fechar' : 'Ver mensagem'}
                  </button>
                </div>
                {aberto === e.nome && (
                  <textarea value={texto} onChange={ev => setTextos(v => ({ ...v, [e.nome]: ev.target.value }))} rows={Math.min(16, texto.split('\n').length + 1)}
                    className="w-full mt-3 rounded-[16px] bg-[#0b0b0b] border border-white/[0.12] focus:border-[#C9A84C]/60 outline-none px-4 py-3 text-sm text-white/85" />
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default function AccountManagerClient() {
  const [dados, setDados] = useState<Dados | null>(null)
  const [aCarregar, setACarregar] = useState(false)
  const [erro, setErro] = useState('')
  const [respostas, setRespostas] = useState<Record<string, Resposta>>({})
  const [ids, setIds] = useState<Record<string, string>>({})
  const [outros, setOutros] = useState('')
  const [aviso, setAviso] = useState('')
  const [copiado, setCopiado] = useState(false)

  const chaveLocal = dados ? `am-reuniao-${dados.hoje}` : null

  const atualizar = useCallback(async () => {
    setACarregar(true); setErro('')
    try {
      const r = await fetch('/api/account-manager', { cache: 'no-store' })
      const j = await r.json()
      if (!r.ok || !j.ok) throw new Error(j.error ?? 'erro')
      setDados(j)
      try { localStorage.setItem('am-dados', JSON.stringify(j)) } catch { /* cheio */ }
    } catch (e) { setErro(e instanceof Error ? e.message : 'erro') }
    setACarregar(false)
  }, [])
  // Mostra logo os últimos dados guardados no browser e atualiza por trás (a API demora 4 a 15 s)
  useEffect(() => {
    try { const s = localStorage.getItem('am-dados'); if (s) { const v = JSON.parse(s); if (v?.editores && v?.departamentos) setDados(v) } } catch { /* */ }
    atualizar()
  }, [atualizar])

  // As decisões do dia ficam no browser (para se verem ao voltar à página)
  useEffect(() => {
    if (!chaveLocal) return
    try { const s = JSON.parse(localStorage.getItem(chaveLocal) ?? '{}'); setRespostas(s.respostas ?? {}); setIds(s.ids ?? {}) } catch { /* */ }
  }, [chaveLocal])
  useEffect(() => {
    if (chaveLocal) localStorage.setItem(chaveLocal, JSON.stringify({ respostas, ids }))
  }, [chaveLocal, respostas, ids])

  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(''), 5000); return () => clearTimeout(t) }, [aviso])

  const topicos = useMemo(() => {
    if (!dados) return null
    const d = dados
    const proj = (dep: string, p: Proj): Item => ({
      chave: `${dep}:${p.cliente}:${p.fase}`, topico: dep, titulo: `${p.cliente} · ${p.fase}`,
      detalhe: [prazo(p.dias), p.editores.length ? p.editores.join(', ') : 'sem editor', p.alertaOff ? 'alerta desligado' : ''].filter(Boolean).join(' · '),
      link: p.link, urgente: p.dias !== null && p.dias <= 2,
    })
    const lead = (grupo: string, l: Lead): Item => ({
      chave: `Leads:${l.id}`, topico: 'Leads', titulo: `${l.nome} · ${l.status}`,
      detalhe: [grupo, l.dias !== null ? `entrou há ${l.dias} d` : '', l.casamento ? `casa a ${dataPT(l.casamento)}` : '', l.proxima ? `próxima ação ${dataPT(l.proxima)}` : ''].filter(Boolean).join(' · '),
      link: l.link, urgente: l.status === 'Por Contactar',
    })
    const vistas = new Set<string>()
    const leadsItens = [
      ...d.leads.porContactar.map(l => lead('por contactar', l)),
      ...d.leads.followUp.map(l => lead('follow-up', l)),
      ...d.leads.novas.map(l => lead('nova', l)),
    ].filter(i => !vistas.has(i.chave) && vistas.add(i.chave))
    return {
      prioridades: (d.nota?.prioridades ?? []).map((p, i) => ({ chave: `P:${i}:${p.titulo}`, topico: 'Prioridades', titulo: p.titulo, detalhe: p.detalhe ?? '', link: p.link, urgente: p.nivel === 'alto' })),
      fotografia: d.departamentos.fotografia.aFazer.map(p => proj('Fotografia', p)),
      video: d.departamentos.video.aFazer.map(p => proj('Vídeo', p)),
      leads: leadsItens,
      convidados: [
        ...d.fotosConvidados.encomendas.map(e => ({ chave: `FC:${e.id}`, topico: 'Fotos dos convidados', titulo: `${e.convidado ?? 'Convidado'} · ${e.noivos ?? ''}`, detalhe: `${e.problema || e.estado} · há ${e.dias} d${e.pedido ? ` · ${e.pedido}` : ''}`, link: '/fotos-convidados', urgente: e.dias > 21 })),
        ...d.fotosConvidados.pedidos.map(p => ({ chave: `FCP:${p.id}`, topico: 'Fotos dos convidados', titulo: `Pedido de ${p.convidado ?? 'convidado'} · ${p.noivos ?? ''}`, detalhe: `${p.status} há ${p.dias} d`, link: '/fotos-convidados', urgente: p.dias > 14 })),
      ],
      equipas: d.equipas.filter(e => e.falta.length).map(e => ({ chave: `EQ:${e.link}`, topico: 'Equipas', titulo: `${e.cliente} · falta ${e.falta.join(' e ')}`, detalhe: `${dataPT(e.data)} · daqui a ${e.dias} d`, link: e.link, urgente: e.dias <= 21 })),
      tarefas: [
        ...d.whatsapp.map(w => ({ chave: `WA:${w.cliente}`, topico: 'WhatsApp', titulo: `${w.cliente} à espera de resposta`, detalhe: `há ${w.dias} d`, link: '/social-media/whatsapp', urgente: w.dias >= 3 })),
        ...d.tarefas.map(t => ({ chave: `T:${t.titulo}`, topico: 'Tarefas', titulo: t.titulo, detalhe: t.dias < 0 ? `atrasada ${-t.dias} d` : t.dias === 0 ? 'para hoje' : `daqui a ${t.dias} d`, link: '/tarefas', urgente: t.dias < 0 })),
      ],
    } satisfies Record<string, Item[]>
  }, [dados])


  async function gravarLinha(item: { topico: string; titulo: string; link?: string | null }, decisao: Decisao | null, resposta: string, notas = '') {
    const r = await fetch('/api/account-manager/reuniao', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nota_id: dados?.nota?.id ?? null, notas_livres: notas, respostas: item.titulo ? [{ topico: item.topico, titulo: item.titulo, decisao, resposta, link: item.link ?? null }] : [] }),
    })
    const j = await r.json()
    if (!r.ok || !j.ok) throw new Error(j.error ?? 'erro')
    return j.reuniao?.id as string
  }

  // Cada decisão grava logo; carregar outra vez no mesmo botão desfaz (se ainda não li).
  // "Depois" só fica no browser: não me chega como ordem.
  async function decidir(item: Item, decisao: Decisao | null, texto = '') {
    setErro('')
    const antigo = ids[item.chave]
    if (antigo) {
      await fetch(`/api/account-manager/reuniao?id=${antigo}`, { method: 'DELETE' }).catch(() => null)
      setIds(v => { const n = { ...v }; delete n[item.chave]; return n })
    }
    if (!decisao) { setRespostas(v => { const n = { ...v }; delete n[item.chave]; return n }); return }
    setRespostas(v => ({ ...v, [item.chave]: { decisao, nota: texto } }))
    if (decisao === 'por_tratar') return
    try {
      const id = await gravarLinha(item, decisao, texto)
      if (id) setIds(v => ({ ...v, [item.chave]: id }))
      if (decisao === 'faz_tu') setAviso('Ordem enviada. Trato dela às 9h, 13h ou 18h, ou já, se me disseres "lê a reunião".')
    } catch (e) {
      setRespostas(v => { const n = { ...v }; delete n[item.chave]; return n })
      setErro(e instanceof Error ? e.message : 'erro')
    }
  }

  async function enviarOutra() {
    try { await gravarLinha({ topico: 'Outros', titulo: '' }, null, '', outros); setOutros(''); setAviso('Ordem enviada.') }
    catch (e) { setErro(e instanceof Error ? e.message : 'erro') }
  }

  const d = dados
  const todosItens = topicos ? Object.values(topicos).flat() : []
  const decididos = todosItens.filter(i => respostas[i.chave]?.decisao).length
  const atrasados = d ? [...d.departamentos.fotografia.aFazer, ...d.departamentos.video.aFazer].filter(p => p.dias !== null && p.dias < 0).length : 0
  const kpis = [
    { label: 'Fotografia', valor: d?.departamentos.fotografia.aFazer.length ?? 0, cor: OURO, ir: 'fotografia' },
    { label: 'Vídeo', valor: d?.departamentos.video.aFazer.length ?? 0, cor: '#f59e0b', ir: 'video' },
    { label: 'Leads por contactar', valor: d?.leads.porContactar.length ?? 0, cor: '#60a5fa', ir: 'leads' },
    { label: 'Follow-up', valor: d?.leads.followUp.length ?? 0, cor: '#a78bfa', ir: 'leads' },
    { label: 'Atrasados', valor: atrasados, cor: VERMELHO, ir: 'fotografia' },
  ]
  const pill = 'inline-flex items-center gap-2 rounded-full border border-[#C9A84C]/45 bg-[#0e0e0e]/90 px-5 py-2.5 text-[15px] font-semibold text-white shadow-[0_0_28px_-12px_rgba(201,168,76,0.6)] hover:border-[#C9A84C]/80 transition-colors'

  return (
    <>
      {/* ── Hero (igual aos departamentos) ───────────────────────────── */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 60% 70% at 85% 10%, rgba(201,168,76,0.12), transparent 70%)' }} />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-24 pb-12">
          <p className="text-[13px] font-bold tracking-[0.5em] uppercase" style={{ color: OURO }}>Gestão · Account Manager</p>
          <h1 className="mt-3 font-bold uppercase leading-[0.9] text-[52px] sm:text-[88px] lg:text-[110px]">Ponto de situação</h1>
          <div className="mt-5 flex items-center gap-4">
            <span className="w-12 h-px" style={{ background: OURO }} />
            <span className="text-sm tracking-[0.22em] uppercase text-white/60">{d ? dataLonga(d.hoje) : 'Hoje'} · {decididos} de {todosItens.length} decididos</span>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={atualizar} disabled={aCarregar} className={pill}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={aCarregar ? 'animate-spin' : ''}><path d="M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0011.9 2.5L20 14M18.5 9A7 7 0 006.6 6.5L4 10" /></svg>
              {aCarregar ? 'A atualizar…' : 'Atualizar'}
            </button>
            <button onClick={async () => { try { await navigator.clipboard.writeText('ponto de situação') } catch { /* */ } setCopiado(true); setTimeout(() => setCopiado(false), 5000) }} className={pill}>
              {copiado ? 'Copiado: cola no Claude Code' : 'Pedir nova análise ↗'}
            </button>
            <Link href="/social-media/whatsapp" className={pill}>
              WhatsApp por responder
              <span className="rounded-full px-2 text-[12px] tabular-nums" style={{ background: `${OURO}26`, color: OURO }}>{d?.whatsapp.length ?? 0}</span>
            </Link>
          </div>

          <p className="mt-12 text-[11px] font-semibold tracking-[0.3em] uppercase" style={{ color: OURO }}>Em aberto</p>
          <h2 className="mt-1 text-3xl sm:text-[34px] font-semibold">Projetos e leads</h2>
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3">
            {kpis.map(k => (
              <button key={k.label} onClick={() => document.getElementById(k.ir)?.scrollIntoView({ behavior: 'smooth' })}
                className="text-left rounded-[18px] border border-white/[0.08] bg-[#111111]/85 backdrop-blur-md px-4 py-3.5 hover:border-white/20 transition-colors" style={{ borderLeft: `2px solid ${k.cor}` }}>
                <p className="text-[10px] tracking-[0.25em] uppercase text-white/45">{k.label}</p>
                <p className="mt-1 text-[34px] font-thin leading-none tabular-nums" style={{ color: k.valor ? k.cor : 'rgba(255,255,255,.35)' }}>{d ? k.valor : '–'}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 flex flex-col gap-16">
        {erro && <p className="text-red-400 text-sm">Não foi possível carregar ou gravar ({erro}). Tenta outra vez.</p>}
        {!d && <p className="text-sm text-white/45">A preparar o ponto de situação…</p>}

        {d && topicos && <>
          {d.nota?.resumo && (
            <section>
              <Cabecalho sobre="Análise do Account Manager" titulo="O que pesa hoje" texto={`Escrita a ${horaPT(d.nota.created_at)}`} />
              <div className="mt-6 rounded-[22px] border border-white/[0.08] bg-[#111111]/90 p-5 sm:p-6" style={{ borderLeft: `2px solid ${OURO}` }}>
                <p className="text-[15px] leading-relaxed text-white/75 whitespace-pre-line">{d.nota.resumo}</p>
              </div>
            </section>
          )}

          <Secao id="prioridades" sobre="Account Manager" titulo="Prioridades" texto="O que escolhi como mais importante na última análise."
            itens={topicos.prioridades} respostas={respostas} decidir={decidir} vazio="Sem prioridades escritas. Carrega em Pedir nova análise." />
          <Secao id="fotografia" sobre="Departamento" titulo="Fotografia" texto="Projetos em aberto, os mais apertados primeiro."
            itens={topicos.fotografia} respostas={respostas} decidir={decidir} />
          <Secao id="video" sobre="Departamento" titulo="Vídeo" texto="Filmes em curso, os mais apertados primeiro."
            itens={topicos.video} respostas={respostas} decidir={decidir} />
          <Editores editores={d.editores} hoje={d.hoje} />
          <Secao id="leads" sobre="CRM" titulo="Leads" texto="Por contactar, em follow-up e novas desta semana."
            itens={topicos.leads} respostas={respostas} decidir={decidir} />
          <Secao id="convidados" sobre="Encomendas" titulo="Fotos dos convidados" texto="Encomendas e pedidos parados."
            itens={topicos.convidados} respostas={respostas} decidir={decidir} />
          <Secao id="equipas" sobre="Produção" titulo="Equipas por fechar" texto="Eventos sem equipa completa."
            itens={topicos.equipas} respostas={respostas} decidir={decidir} />
          <Secao id="tarefas" sobre="Gestão" titulo="Tarefas e WhatsApp" texto="Tarefas com prazo e clientes à espera de resposta."
            itens={topicos.tarefas} respostas={respostas} decidir={decidir} />

          <section>
            <Cabecalho sobre="Ordens" titulo="Outra ordem" texto="Algo que não está acima. Fica gravado e trato dele na próxima leitura." />
            <div className="mt-6 flex gap-2 items-center">
              <input value={outros} onChange={e => setOutros(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && outros.trim()) enviarOutra() }}
                placeholder="Escreve ou dita a ordem…"
                className="flex-1 h-12 rounded-full bg-[#111111]/90 border border-white/[0.08] focus:border-[#C9A84C]/60 outline-none px-5 text-[15px] text-white placeholder:text-white/30" />
              <Ditado onTexto={t => setOutros(v => v ? `${v} ${t}` : t)} />
              <button disabled={!outros.trim()} onClick={enviarOutra}
                className="h-12 rounded-full px-6 text-[12px] font-semibold tracking-[0.18em] uppercase text-[#0b0b0b] disabled:opacity-40" style={{ background: OURO }}>Enviar</button>
            </div>
          </section>
        </>}
      </div>

      {aviso && (
        <div className="fixed bottom-6 inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
          <p className="rounded-full border border-[#C9A84C]/45 bg-[#0e0e0e]/95 px-5 py-2.5 text-sm text-white shadow-[0_0_28px_-12px_rgba(201,168,76,0.6)]">{aviso}</p>
        </div>
      )}
    </>
  )
}
