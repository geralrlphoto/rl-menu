'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/* ============================================================
   Account Manager: reunião por tópicos (estilo vidro sobre verde-salva).
   Cada linha tem botões de decisão (Tratado / Por tratar / Faz tu / Eu faço)
   e uma nota (escrita ou ditada no Chrome). "Gravar reunião" guarda tudo em
   account_manager_reunioes; no Claude Code, "lê a reunião" executa.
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

const MES_CURTO = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

/* Gráfico de faixa tracejada (como o "Salary expectations" da referência):
   linha de cima = leads que entraram, linha de baixo = as que fecharam. */
function GraficoFaixa({ meses }: { meses: { mes: string; entradas: number; fechadas: number }[] }) {
  const W = 520, H = 210, x0 = 70, x1 = 500, yT = 20, yB = 150
  const max = Math.max(1, ...meses.map(m => m.entradas))
  const x = (i: number) => x0 + (i * (x1 - x0)) / Math.max(1, meses.length - 1)
  const y = (v: number) => yB - (v / max) * (yB - yT)
  const cima = meses.map((m, i) => [x(i), y(m.entradas)] as const)
  const baixo = meses.map((m, i) => [x(i), y(m.fechadas)] as const)
  const faixa = `M${cima.map(p => p.join(',')).join(' L')} L${[...baixo].reverse().map(p => p.join(',')).join(' L')} Z`
  const ult = meses[meses.length - 1]
  const conv = ult && ult.entradas ? Math.round((ult.fechadas / ult.entradas) * 100) : 0
  const [ux, uy] = cima[cima.length - 1] ?? [x1, yB]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full mt-4" role="img" aria-label="Leads por mês">
      <defs>
        <pattern id="amTracejado" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(255,255,255,.75)" strokeWidth="1.6" />
        </pattern>
      </defs>
      <text x="0" y={yT + 4} fill="rgba(255,255,255,.65)" fontSize="13">Entradas</text>
      <text x="0" y={(yT + yB) / 2 + 4} fill="rgba(255,255,255,.65)" fontSize="13">Média</text>
      <text x="0" y={yB + 4} fill="rgba(255,255,255,.65)" fontSize="13">Fechos</text>
      <path d={faixa} fill="url(#amTracejado)" stroke="rgba(255,255,255,.9)" strokeWidth="1.4" />
      {[...cima, ...baixo].map(([px, py], i) => <circle key={i} cx={px} cy={py} r="3.2" fill="#fff" />)}
      <line x1={ux} y1={uy} x2={ux} y2={yB + 28} stroke={OURO} strokeWidth="1.6" />
      <circle cx={ux} cy={yB + 30} r="8" fill={OURO} style={{ filter: `drop-shadow(0 0 8px ${OURO})` }} />
      <rect x={ux - 64} y={Math.max(2, uy - 14)} width="52" height="28" rx="14" fill={OURO} />
      <text x={ux - 38} y={Math.max(2, uy - 14) + 19} fill="#0b0b0b" fontSize="14" fontWeight="700" textAnchor="middle">{conv}%</text>
      {meses.map((m, i) => (
        <text key={m.mes} x={x(i)} y={H - 6} fill={i === meses.length - 1 ? OURO : 'rgba(255,255,255,.75)'} fontSize="14" textAnchor="middle">
          {MES_CURTO[Number(m.mes.slice(5, 7)) - 1]}
        </text>
      ))}
    </svg>
  )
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

function PedirEditores({ editores, hoje }: { editores: Editor[]; hoje: string }) {
  const chave = `am-editores-${hoje}`
  const [textos, setTextos] = useState<Record<string, string>>({})
  const [enviados, setEnviados] = useState<Record<string, boolean>>({})
  const [aberto, setAberto] = useState<string | null>(null)
  useEffect(() => { try { setEnviados(JSON.parse(localStorage.getItem(chave) ?? '{}')) } catch { /* */ } }, [chave])
  const marcar = (nome: string) => setEnviados(v => { const n = { ...v, [nome]: true }; localStorage.setItem(chave, JSON.stringify(n)); return n })
  if (!editores.length) return <p className="mt-5 text-white/55 text-[15px]">Nenhum editor com trabalhos em aberto.</p>
  return (
    <div className="mt-5 space-y-2.5">
      {editores.map(e => {
        const texto = textos[e.nome] ?? mensagemEditor(e, hoje)
        const tel = telWa(e.telefone)
        const depts = [...new Set(e.trabalhos.map(t => t.dept))].join(' e ')
        return (
          <div key={e.nome} className="am-linha">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-medium">{e.nome}</p>
                <p className="text-[14px] text-white/60">{e.trabalhos.length} trabalho{e.trabalhos.length > 1 ? 's' : ''} em aberto · {depts}{e.trabalhos.some(t => t.dias !== null && t.dias < 0) ? ' · com atrasos' : ''}</p>
              </div>
              <button onClick={() => setAberto(a => a === e.nome ? null : e.nome)} className="am-nota-btn">{aberto === e.nome ? 'Fechar' : 'Ver mensagem'}</button>
              {tel ? (
                <a href={`https://wa.me/${tel}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" onClick={() => marcar(e.nome)}
                  className="rounded-full px-4 py-2 text-[14px] font-semibold" style={enviados[e.nome] ? { background: 'rgba(255,255,255,.14)', color: '#fff' } : { background: OURO, color: '#0b0b0b' }}>
                  {enviados[e.nome] ? 'Pedido hoje ✓' : 'Pedir no WhatsApp'}
                </a>
              ) : <span className="text-[13px] text-amber-200">Sem telefone na ficha</span>}
            </div>
            {aberto === e.nome && (
              <textarea value={texto} onChange={ev => setTextos(v => ({ ...v, [e.nome]: ev.target.value }))} rows={Math.min(16, texto.split('\n').length + 1)}
                className="w-full mt-3 rounded-[16px] bg-white/[0.08] border border-white/20 focus:border-white/50 outline-none px-3.5 py-2.5 text-[14.5px] text-white" />
            )}
          </div>
        )
      })}
    </div>
  )
}

type Decisao = 'tratado' | 'por_tratar' | 'faz_tu' | 'eu_faco'
type Item = { chave: string; topico: string; titulo: string; detalhe: string; link?: string | null; urgente?: boolean }
type Resposta = { decisao?: Decisao; nota?: string }

const OURO = '#C9A84C' // dourado RL, o mesmo da app
const NOME_DECISAO: Record<Decisao, string> = { tratado: 'Tratado', por_tratar: 'Depois', faz_tu: 'Faz tu', eu_faco: 'Eu faço' }
const BOTOES: { id: Decisao; nome: string }[] = [
  { id: 'tratado', nome: 'Tratado' },
  { id: 'por_tratar', nome: 'Por tratar' },
  { id: 'faz_tu', nome: 'Faz tu' },
  { id: 'eu_faco', nome: 'Eu faço' },
]

const vidro = 'rounded-[28px] border border-white/15 bg-white/[0.06] backdrop-blur-xl shadow-[0_20px_60px_-30px_rgba(0,0,0,0.8)]'
const dataPT = (iso: string | null) => iso ? new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' }) : ''
const horaPT = (iso: string) => new Date(iso).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const prazo = (d: number | null) => d === null ? 'sem prazo' : d < 0 ? `atrasado ${-d} d` : d === 0 ? 'prazo hoje' : `faltam ${d} d`

function Seta({ href }: { href?: string | null }) {
  const c = <span className="am-seta"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
  return href ? <Link href={href} aria-label="Abrir">{c}</Link> : c
}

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
    <button onClick={alternar} title={ativo ? 'Parar ditado' : 'Ditar'} className={`am-mic ${ativo ? 'am-mic-on' : ''}`}>
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
    </button>
  )
}

function Linha({ item, r, mudar }: { item: Item; r: Resposta; mudar: (r: Resposta) => void }) {
  const [abrirNota, setAbrirNota] = useState(!!r.nota)
  return (
    <div className={`am-linha ${r.decisao === 'tratado' ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-3">
        {item.urgente && <span className="mt-2 w-2 h-2 rounded-full shrink-0" style={{ background: OURO, boxShadow: `0 0 10px ${OURO}` }} />}
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-medium text-white leading-snug">{item.titulo}</p>
          {item.detalhe && <p className="text-[14.5px] text-white/65 mt-0.5">{item.detalhe}</p>}
        </div>
        <Seta href={item.link} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5 mt-3">
        <div className="am-segmento">
          {BOTOES.map(b => (
            <button key={b.id} onClick={() => mudar({ ...r, decisao: r.decisao === b.id ? undefined : b.id })}
              className={r.decisao === b.id ? 'am-seg-on' : ''}>{b.nome}</button>
          ))}
        </div>
        <button onClick={() => setAbrirNota(v => !v)} className="am-nota-btn">{r.nota ? 'Ordem dada ✓' : 'Dar ordem'}</button>
      </div>
      {(abrirNota || r.decisao === 'faz_tu') && (
        <div className="flex gap-2 mt-2.5">
          <textarea value={r.nota ?? ''} onChange={e => mudar({ ...r, nota: e.target.value })} rows={2}
            placeholder="A tua ordem: o que queres que eu faça…"
            className="flex-1 rounded-[16px] bg-white/[0.12] border border-white/25 focus:border-white/60 outline-none px-3.5 py-2 text-[15px] text-white placeholder:text-white/40" />
          <Ditado onTexto={t => mudar({ ...r, nota: r.nota ? `${r.nota} ${t}` : t })} />
        </div>
      )}
    </div>
  )
}

function Topico({ id, sobre, titulo, contador, itens, respostas, mudar, children }: {
  id: string; sobre: string; titulo: string; contador?: string; itens: Item[]
  respostas: Record<string, Resposta>; mudar: (k: string, r: Resposta) => void; children?: React.ReactNode
}) {
  const feitos = itens.filter(i => respostas[i.chave]?.decisao).length
  return (
    <section id={id} className={`${vidro} p-6 sm:p-8 scroll-mt-24`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[12px] tracking-[0.25em] uppercase text-white/55">{sobre}</p>
          <h2 className="text-white text-[30px] sm:text-[36px] font-light leading-tight mt-1">{titulo}</h2>
        </div>
        <div className="text-right shrink-0">
          {contador && <p className="text-white text-[40px] font-light leading-none">{contador}</p>}
          {itens.length > 0 && <p className="text-[13px] mt-1" style={{ color: feitos === itens.length ? OURO : 'rgba(255,255,255,.55)' }}>{feitos}/{itens.length} respondidos</p>}
        </div>
      </div>
      {children}
      {itens.length > 0 ? (
        <div className="mt-5 space-y-2.5">
          {itens.map(i => <Linha key={i.chave} item={i} r={respostas[i.chave] ?? {}} mudar={r => mudar(i.chave, r)} />)}
        </div>
      ) : !children && <p className="mt-5 text-white/55 text-[15px]">Nada pendente aqui.</p>}
    </section>
  )
}

function Fita({ titulo, itens }: { titulo: string; itens: { nome: string; sub: string; link?: string }[] }) {
  if (!itens.length) return null
  return (
    <div className="mt-5">
      <p className="text-[12px] tracking-[0.2em] uppercase text-white/50 mb-2">{titulo} ({itens.length})</p>
      <div className="flex flex-wrap gap-2">
        {itens.map((x, i) => {
          const c = <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.14] border border-white/20 px-3.5 py-1.5 text-[14px] text-white">{x.nome}<span className="text-white/55">{x.sub}</span></span>
          return x.link ? <Link key={i} href={x.link} className="hover:opacity-80">{c}</Link> : <span key={i}>{c}</span>
        })}
      </div>
    </div>
  )
}

export default function AccountManagerClient() {
  const [dados, setDados] = useState<Dados | null>(null)
  const [aCarregar, setACarregar] = useState(false)
  const [erro, setErro] = useState('')
  const [respostas, setRespostas] = useState<Record<string, Resposta>>({})
  const [outros, setOutros] = useState('')
  const [filtro, setFiltro] = useState('Tudo')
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
    try { const s = localStorage.getItem('am-dados'); if (s) { const v = JSON.parse(s); if (v?.graficos && v?.editores && v?.departamentos) setDados(v) } } catch { /* */ }
    atualizar()
  }, [atualizar])

  // As decisões do dia ficam guardadas no browser até gravar (não se perdem ao atualizar)
  useEffect(() => {
    if (!chaveLocal) return
    try { const s = JSON.parse(localStorage.getItem(chaveLocal) ?? '{}'); setRespostas(s.respostas ?? {}); setOutros(s.outros ?? '') } catch { /* */ }
  }, [chaveLocal])
  useEffect(() => {
    if (chaveLocal) localStorage.setItem(chaveLocal, JSON.stringify({ respostas, outros }))
  }, [chaveLocal, respostas, outros])

  const mudar = useCallback((k: string, r: Resposta) => { setRespostas(v => ({ ...v, [k]: r })) }, [])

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

  const todos = useMemo(() => topicos ? Object.values(topicos).flat() : [], [topicos])
  const respondidos = todos.filter(i => respostas[i.chave]?.decisao || respostas[i.chave]?.nota?.trim()).length

  // Cada decisão é gravada logo (uma linha em account_manager_reunioes), sem botão Gravar.
  // "Depois" fica só no browser: sai da fila de hoje e não vai para o Claude.
  const [ordem, setOrdem] = useState(false)
  const [textoOrdem, setTextoOrdem] = useState('')
  const [aviso, setAviso] = useState('')
  const [ultima, setUltima] = useState<{ chave: string; titulo: string; decisao: Decisao; id: string | null } | null>(null)

  async function gravarLinha(item: { topico: string; titulo: string; link?: string | null }, decisao: Decisao | null, resposta: string, notas = '') {
    const r = await fetch('/api/account-manager/reuniao', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nota_id: dados?.nota?.id ?? null, notas_livres: notas, respostas: item.titulo ? [{ topico: item.topico, titulo: item.titulo, decisao, resposta, link: item.link ?? null }] : [] }),
    })
    const j = await r.json()
    if (!r.ok || !j.ok) throw new Error(j.error ?? 'erro')
    return j.reuniao?.id as string
  }

  async function decidir(item: Item, decisao: Decisao, texto = '') {
    setRespostas(v => ({ ...v, [item.chave]: { decisao, nota: texto } }))
    setOrdem(false); setTextoOrdem(''); setErro('')
    let id: string | null = null
    if (decisao !== 'por_tratar') {
      try { id = await gravarLinha(item, decisao, texto) }
      catch (e) { setRespostas(v => { const n = { ...v }; delete n[item.chave]; return n }); setErro(e instanceof Error ? e.message : 'erro'); return }
    }
    setUltima({ chave: item.chave, titulo: item.titulo, decisao, id })
    setAviso(decisao === 'faz_tu' ? 'Ordem enviada. Trato dela às 9h, 13h ou 18h, ou já, se me disseres "lê a reunião".' : '')
  }

  async function desfazer() {
    if (!ultima) return
    if (ultima.id) await fetch(`/api/account-manager/reuniao?id=${ultima.id}`, { method: 'DELETE' }).catch(() => null)
    setRespostas(v => { const n = { ...v }; delete n[ultima.chave]; return n })
    setUltima(null); setAviso('')
  }

  async function enviarOutra() {
    try { await gravarLinha({ topico: 'Outros', titulo: '' }, null, '', outros); setOutros(''); setAviso('Ordem enviada.') }
    catch (e) { setErro(e instanceof Error ? e.message : 'erro') }
  }

  const d = dados
  const FILTROS = ['Tudo', 'Prioridades', 'Editores', 'Fotografia', 'Vídeo', 'Leads', 'Convidados', 'Equipas', 'Tarefas']
  const ver = (t: string) => filtro === 'Tudo' || filtro === t

  return (
    <div className="am-fundo min-h-screen text-white" style={{ fontFamily: "'Urbanist', system-ui, sans-serif" }}>
      <div className="max-w-[1480px] mx-auto px-4 sm:px-8 lg:px-10 pt-6 pb-40">

        {/* ── Barra de topo (como a referência: logótipo, pesquisa ao centro, ícones redondos) ── */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Link href="/freelancers" className="am-redondo am-redondo-escuro" aria-label="Voltar">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            </Link>
            <span className="am-logo">RL</span>
            <p className="text-[24px] tracking-[0.08em] font-medium">ACCOUNT MANAGER</p>
          </div>
          <div className="am-pesquisa">
            <label className="am-campo">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
              <select value={filtro} onChange={e => setFiltro(e.target.value)}>
                {FILTROS.map(f => <option key={f} value={f}>{f === 'Tudo' ? 'Todos os tópicos' : f}</option>)}
              </select>
            </label>
            <span className="am-divisor" />
            <label className="am-campo">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              <span className="text-[16px] text-white/85 pr-6">{d ? dataPT(d.hoje) : 'Hoje'}</span>
            </label>
            <button onClick={() => document.getElementById('topicos')?.scrollIntoView({ behavior: 'smooth' })} className="am-procurar">Ver tópicos</button>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/social-media/whatsapp" className="am-redondo relative" title="WhatsApp por responder">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" /></svg>
              {!!d?.whatsapp.length && <span className="am-ponto" />}
            </Link>
            <button onClick={async () => { try { await navigator.clipboard.writeText('ponto de situação') } catch { /* */ } setCopiado(true); setTimeout(() => setCopiado(false), 5000) }}
              className="am-redondo" title={copiado ? 'Copiado: cola no Claude Code' : 'Pedir análise ao Claude'}>
              {copiado
                ? <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke={OURO} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>
                : <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>}
            </button>
            <button onClick={atualizar} disabled={aCarregar} className="am-redondo" title="Atualizar">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={aCarregar ? 'animate-spin' : ''}><path d="M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0011.9 2.5L20 14M18.5 9A7 7 0 006.6 6.5L4 10" /></svg>
            </button>
            <span className="am-contador" title="Tópicos respondidos">
              {respondidos}
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>
            </span>
          </div>
        </div>

        {erro && <p className="mt-6 text-red-100 bg-red-900/30 rounded-xl px-4 py-2">Erro: {erro}</p>}
        {!d && !erro && (
          <div className="mt-24 flex flex-col items-center gap-4 text-white/60">
            <img src="/account-manager/camera.svg" alt="" className="w-28 am-flutua opacity-80" />
            <p className="text-[15px] tracking-[0.3em] uppercase">A preparar a reunião…</p>
          </div>
        )}

        {d && topicos && (() => {
          const nFoto = d.departamentos.fotografia.aFazer.length
          const nVideo = d.departamentos.video.aFazer.length
          const nLeads = d.leads.porContactar.length + d.leads.followUp.length
          const total = Math.max(1, nFoto + nVideo + nLeads)
          const pct = (n: number) => `${Math.round((n / total) * 100)}%`
          const abertos = [...d.departamentos.fotografia.aFazer, ...d.departamentos.video.aFazer].filter(p => p.dias !== null)
          const atrasados = abertos.filter(p => (p.dias ?? 0) < 0).length
          const indice = abertos.length ? (abertos.length - atrasados) / abertos.length : 1
          const dias14 = d.graficos.dias14
          const leads14 = dias14.reduce((s, x) => s + x.n, 0)
          const maxDia = Math.max(1, ...dias14.map(x => x.n))
          return (
            <div className="grid lg:grid-cols-[1.05fr_0.95fr_1fr] gap-6 mt-10 items-stretch">
              {/* coluna esquerda: título + gráfico */}
              <div className="flex flex-col">
                <div className="relative">
                  <h1 className="text-[60px] sm:text-[96px] font-light leading-[0.92] tracking-[-0.01em]">PONTO DE<br />SITUAÇÃO</h1>
                  <span className="am-tag whitespace-nowrap absolute left-[300px] sm:left-[440px] top-3 sm:top-6 hidden sm:inline-block">Account Manager</span>
                </div>
                <div className="am-cartao-escuro p-6 mt-6 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-[24px] font-light">Leads por mês</p>
                    <Seta href="/crm" />
                  </div>
                  <GraficoFaixa meses={d.graficos.meses} />
                </div>
              </div>

              {/* centro: objeto a flutuar */}
              <div className="flex flex-col items-center justify-center min-h-[380px]">
                <div className="am-palco">
                  <img src="/account-manager/camera.svg" alt="" className="am-objeto" />
                </div>
                <div className="am-sombra" />
                <p className="mt-5 text-[13px] tracking-[0.3em] uppercase text-white/75 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: OURO }} /> Passa o rato para acelerar
                </p>
              </div>

              {/* coluna direita: cartões de números */}
              <div className="flex flex-col gap-5">
                <div className={`${vidro} p-6`}>
                  <div className="flex items-center justify-between"><p className="text-[24px] font-light">Projetos em aberto</p><Seta href="/edicao-video" /></div>
                  <div className="grid grid-cols-3 gap-2 mt-5">
                    {[{ n: nFoto, t: 'Fotografia' }, { n: nVideo, t: 'Vídeo' }, { n: nLeads, t: 'Leads' }].map((k, i) => (
                      <div key={k.t} className={i === 2 ? 'text-right' : i === 1 ? 'text-center' : ''}>
                        <p className="am-numero text-[46px]">{k.n}<sup>{pct(k.n)}</sup></p>
                        <p className="text-[14px] mt-1" style={{ color: i === 0 ? OURO : 'rgba(255,255,255,.65)' }}>{k.t}</p>
                      </div>
                    ))}
                  </div>
                  <div className="am-segmento am-segmento-grande mt-5">
                    {['Fotografia', 'Vídeo', 'Leads'].map(t => (
                      <button key={t} onClick={() => { setFiltro(t); setTimeout(() => document.getElementById(t)?.scrollIntoView({ behavior: 'smooth' }), 50) }}
                        className={filtro === t || (filtro === 'Tudo' && t === 'Fotografia') ? 'am-seg-on' : ''}>{t}</button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-5 flex-1">
                  <div className={`${vidro} p-5 flex flex-col`}>
                    <div className="flex items-center justify-between"><p className="text-[22px] font-light">Índice RL</p><Seta /></div>
                    <p className="am-numero text-[48px] mt-3">{indice.toFixed(2).replace('.', ',')}<sup>{atrasados} atras.</sup></p>
                    <div className="mt-auto">
                      <div className="flex justify-between text-[14px] text-white/65"><span>No prazo</span><span>Atrasados</span></div>
                      <div className="am-trilho mt-2"><span style={{ left: `calc(${(1 - indice) * 100}% - 7px)` }} /></div>
                    </div>
                  </div>
                  <div className={`${vidro} p-5 flex flex-col`}>
                    <div className="flex items-center justify-between"><p className="text-[22px] font-light">Leads</p><Seta href="/crm" /></div>
                    <p className="am-numero text-[48px] mt-3">{leads14}<sup>14 dias</sup></p>
                    <div className="am-barras mt-auto">
                      {dias14.map((x, i) => (
                        <span key={x.dia} title={`${x.dia}: ${x.n}`}
                          style={{ height: `${18 + (x.n / maxDia) * 82}%`, background: i === dias14.length - 1 ? OURO : 'rgba(255,255,255,.9)', boxShadow: i === dias14.length - 1 ? `0 0 12px ${OURO}` : 'none' }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })()}

        {d && topicos && (() => {
          // Fila do modo "um de cada vez": só o que pede decisão hoje
          const fila: Item[] = [
            ...topicos.prioridades,
            ...topicos.fotografia.filter(i => { const p = d.departamentos.fotografia.aFazer.find(x => `Fotografia:${x.cliente}:${x.fase}` === i.chave); return p && p.dias !== null && p.dias <= 7 }),
            ...topicos.video.filter(i => { const p = d.departamentos.video.aFazer.find(x => `Vídeo:${x.cliente}:${x.fase}` === i.chave); return p && p.dias !== null && p.dias <= 30 }),
            ...topicos.leads.filter(i => !i.detalhe.startsWith('nova')),
            ...topicos.convidados,
            ...topicos.equipas,
            ...topicos.tarefas.filter(i => !/atrasada (\d+)/.test(i.detalhe) || Number(i.detalhe.match(/atrasada (\d+)/)![1]) <= 30),
          ]
          const GRUPOS: { nome: string; de: (i: Item) => boolean }[] = [
            { nome: 'Tudo', de: () => true },
            { nome: 'Prioridades', de: i => i.topico === 'Prioridades' },
            { nome: 'Fotografia', de: i => i.topico === 'Fotografia' },
            { nome: 'Vídeo', de: i => i.topico === 'Vídeo' },
            { nome: 'Leads', de: i => i.topico === 'Leads' },
            { nome: 'Convidados', de: i => i.topico === 'Fotos dos convidados' },
            { nome: 'Equipas', de: i => i.topico === 'Equipas' },
            { nome: 'Tarefas', de: i => i.topico === 'Tarefas' || i.topico === 'WhatsApp' },
          ]
          const grupo = GRUPOS.find(g => g.nome === filtro) ?? GRUPOS[0]
          const porVer = (g: typeof GRUPOS[number]) => fila.filter(i => g.de(i) && !respostas[i.chave]?.decisao)
          const lista = porVer(grupo)
          const totalGrupo = fila.filter(grupo.de).length
          const atual = lista[0]
          return (
            <section id="topicos" className="mt-12 scroll-mt-6 max-w-[880px] mx-auto">
              {/* tópicos com quantos faltam */}
              <div className="flex flex-wrap justify-center gap-2">
                {GRUPOS.map(g => {
                  const n = porVer(g).length
                  if (g.nome !== 'Tudo' && !fila.some(g.de)) return null
                  return (
                    <button key={g.nome} onClick={() => { setFiltro(g.nome); setOrdem(false) }}
                      className={`am-chip ${filtro === g.nome ? 'am-chip-on' : ''}`}>
                      {g.nome}<span>{n}</span>
                    </button>
                  )
                })}
                <button onClick={() => setFiltro('Editores')} className={`am-chip ${filtro === 'Editores' ? 'am-chip-on' : ''}`}>Editores<span>{d.editores.length}</span></button>
              </div>

              {filtro === 'Editores' ? (
                <div className="am-foco mt-6">
                  <p className="text-[13px] tracking-[0.25em] uppercase text-white/45">Pedir ponto aos editores</p>
                  <PedirEditores editores={d.editores} hoje={d.hoje} />
                </div>
              ) : atual ? (
                <div className="am-foco mt-6" key={atual.chave}>
                  <div className="flex items-center justify-between text-[13px] tracking-[0.2em] uppercase text-white/45">
                    <span>{atual.topico}</span>
                    <span>{totalGrupo - lista.length + 1} de {totalGrupo}</span>
                  </div>
                  <div className="am-progresso mt-3"><span style={{ width: `${((totalGrupo - lista.length) / Math.max(1, totalGrupo)) * 100}%` }} /></div>

                  <h2 className="text-[30px] sm:text-[40px] font-light leading-tight mt-8">{atual.titulo}</h2>
                  {atual.detalhe && <p className="text-[17px] text-white/60 mt-3 leading-relaxed">{atual.detalhe}</p>}
                  {atual.link && <Link href={atual.link} className="inline-block mt-4 text-[15px] text-[#C9A84C] hover:underline">Abrir ficha ›</Link>}

                  {ordem ? (
                    <div className="mt-8">
                      <div className="flex gap-2">
                        <textarea autoFocus value={textoOrdem} onChange={e => setTextoOrdem(e.target.value)} rows={3} placeholder="O que queres que eu faça?"
                          className="flex-1 rounded-[18px] bg-white/[0.06] border border-white/15 focus:border-[#C9A84C]/70 outline-none px-4 py-3 text-[17px] text-white placeholder:text-white/35" />
                        <Ditado onTexto={t => setTextoOrdem(v => v ? `${v} ${t}` : t)} />
                      </div>
                      <div className="flex gap-3 mt-3">
                        <button onClick={() => { setOrdem(false); setTextoOrdem('') }} className="am-botao-sec">Cancelar</button>
                        <button disabled={!textoOrdem.trim()} onClick={() => decidir(atual, 'faz_tu', textoOrdem)} className="am-botao flex-1">Enviar ordem</button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 mt-10">
                      <button onClick={() => decidir(atual, 'tratado')} className="am-botao">Tratado</button>
                      <button onClick={() => setOrdem(true)} className="am-botao-sec">Faz tu…</button>
                      <button onClick={() => decidir(atual, 'eu_faco')} className="am-botao-sec">Eu faço</button>
                      <button onClick={() => decidir(atual, 'por_tratar')} className="am-botao-sec">Depois</button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="am-foco mt-6 text-center py-16">
                  <p className="text-[38px] font-light">Tudo visto</p>
                  <p className="text-white/55 mt-3 text-[16px]">{filtro === 'Tudo' ? 'Não há mais nada para decidir hoje.' : `Não há mais nada em ${filtro}.`}</p>
                  {filtro !== 'Tudo' && <button onClick={() => setFiltro('Tudo')} className="am-botao-sec mt-6">Ver o resto</button>}
                </div>
              )}

              {/* ordem solta + estado */}
              <div className="mt-6 flex gap-2 items-center">
                <input value={outros} onChange={e => setOutros(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && outros.trim()) enviarOutra() }}
                  placeholder="Outra ordem qualquer…" className="flex-1 h-[52px] rounded-full bg-white/[0.05] border border-white/12 focus:border-[#C9A84C]/60 outline-none px-5 text-[16px] text-white placeholder:text-white/35" />
                <Ditado onTexto={t => setOutros(v => v ? `${v} ${t}` : t)} />
                <button disabled={!outros.trim()} onClick={enviarOutra} className="am-botao h-[52px] px-6">Enviar</button>
              </div>
              {aviso && <p className="mt-4 text-center text-[15px] text-[#C9A84C]">{aviso}</p>}
              {ultima && (
                <p className="mt-2 text-center text-[14px] text-white/45">
                  Última: {ultima.titulo} · {NOME_DECISAO[ultima.decisao]} <button onClick={desfazer} className="underline hover:text-white ml-1">desfazer</button>
                </p>
              )}
            </section>
          )
        })()}
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Urbanist:wght@300;400;500;600;700&display=swap');
        .am-fundo { background: #070707; }
        .am-redondo { width: 48px; height: 48px; border-radius: 9999px; display: inline-flex; align-items: center; justify-content: center; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.3); backdrop-filter: blur(12px); transition: background .2s; }
        .am-redondo:hover { background: rgba(255,255,255,.26); }
        .am-pilula { height: 48px; padding: 0 20px; border-radius: 9999px; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.3); backdrop-filter: blur(12px); font-weight: 600; font-size: 15px; }
        .am-busca { display: flex; flex-wrap: wrap; gap: 2px; padding: 5px; border-radius: 9999px; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.3); backdrop-filter: blur(12px); }
        .am-busca button { padding: 8px 15px; border-radius: 9999px; font-size: 14.5px; color: rgba(255,255,255,.85); transition: all .2s; }
        .am-busca button:hover { background: rgba(255,255,255,.12); }
        .am-busca .am-busca-on { background: #fff; color: #0b0b0b; font-weight: 600; }
        .am-tag { border: 1.5px solid ${OURO}; color: ${OURO}; background: rgba(201,168,76,.12); border-radius: 9999px; padding: 6px 18px; font-size: 16px; }
        .am-seta { width: 38px; height: 38px; border-radius: 9999px; display: inline-flex; align-items: center; justify-content: center; background: rgba(255,255,255,.16); border: 1px solid rgba(255,255,255,.25); flex-shrink: 0; transition: all .2s; }
        a:hover > .am-seta { background: #fff; color: #0b0b0b; }
        .am-segmento { display: inline-flex; gap: 2px; padding: 3px; border-radius: 9999px; background: rgba(255,255,255,.9); }
        .am-segmento button { padding: 6px 13px; border-radius: 9999px; font-size: 13.5px; font-weight: 600; color: #1a1a1a; transition: all .2s; }
        .am-segmento button:hover { background: rgba(0,0,0,.06); }
        .am-segmento .am-seg-on, .am-segmento .am-seg-on:hover { background: ${OURO}; color: #0b0b0b; box-shadow: 0 0 18px -4px ${OURO}; }
        .am-segmento-grande { display: flex; width: 100%; padding: 4px; }
        .am-segmento-grande button { flex: 1; padding: 10px; font-size: 15px; }
        .am-nota-btn { padding: 6px 13px; border-radius: 9999px; font-size: 13.5px; color: rgba(255,255,255,.85); border: 1px solid rgba(255,255,255,.3); }
        .am-nota-btn:hover { background: rgba(255,255,255,.12); }
        .am-linha { border-radius: 20px; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.14); padding: 14px 16px; transition: opacity .3s; }
        .am-mic { width: 42px; height: 42px; flex-shrink: 0; border-radius: 9999px; display: inline-flex; align-items: center; justify-content: center; background: rgba(255,255,255,.16); border: 1px solid rgba(255,255,255,.3); }
        .am-mic-on { background: ${OURO}; color: #0b0b0b; animation: amPulso 1.4s infinite; }
        @keyframes amPulso { 0% { box-shadow: 0 0 0 0 rgba(201,168,76,.6) } 100% { box-shadow: 0 0 0 16px rgba(201,168,76,0) } }
        .am-barras { display: flex; align-items: flex-end; justify-content: space-between; gap: 4px; height: 70px; }
        .am-barras span { width: 5px; border-radius: 4px; }
        .am-chip { display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 9999px; font-size: 15px; color: rgba(255,255,255,.7); border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.03); transition: all .2s; }
        .am-chip span { font-size: 12px; min-width: 22px; padding: 1px 7px; border-radius: 9999px; background: rgba(255,255,255,.1); color: rgba(255,255,255,.8); }
        .am-chip:hover { border-color: rgba(201,168,76,.5); color: #fff; }
        .am-chip-on, .am-chip-on:hover { background: ${OURO}; border-color: ${OURO}; color: #0b0b0b; font-weight: 600; }
        .am-chip-on span { background: rgba(0,0,0,.18); color: #0b0b0b; }
        .am-foco { border-radius: 32px; padding: 36px; background: linear-gradient(160deg, rgba(255,255,255,.08), rgba(255,255,255,.02)); border: 1px solid rgba(255,255,255,.12); box-shadow: 0 40px 80px -40px rgba(0,0,0,.9); animation: amEntra .35s ease; }
        @keyframes amEntra { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
        .am-progresso { height: 3px; border-radius: 9999px; background: rgba(255,255,255,.1); overflow: hidden; }
        .am-progresso span { display: block; height: 100%; background: ${OURO}; transition: width .4s ease; }
        .am-botao { height: 64px; border-radius: 20px; background: ${OURO}; color: #0b0b0b; font-weight: 600; font-size: 18px; transition: transform .15s, filter .2s; }
        .am-botao:hover { filter: brightness(1.08); } .am-botao:active { transform: scale(.98); } .am-botao:disabled { opacity: .4; }
        .am-botao-sec { height: 64px; padding: 0 22px; border-radius: 20px; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.14); color: #fff; font-size: 18px; transition: all .15s; }
        .am-botao-sec:hover { border-color: rgba(201,168,76,.6); background: rgba(201,168,76,.08); } .am-botao-sec:active { transform: scale(.98); }
        .am-redondo-escuro { background: #000; border-color: rgba(255,255,255,.12); width: 56px; height: 56px; }
        .am-logo { width: 44px; height: 44px; border-radius: 9999px; background: #fff; color: #111; display: inline-flex; align-items: center; justify-content: center; font-weight: 700; font-size: 15px; letter-spacing: .02em; }
        .am-pesquisa { display: flex; align-items: center; gap: 4px; padding: 5px 5px 5px 18px; border-radius: 9999px; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.22); backdrop-filter: blur(14px); }
        .am-campo { display: flex; align-items: center; gap: 10px; color: rgba(255,255,255,.85); }
        .am-campo select { appearance: none; background: transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='white' stroke-width='2'%3E%3Cpath d='M2 4l4 4 4-4'/%3E%3C/svg%3E") no-repeat right 4px center; padding: 8px 28px 8px 0; font-size: 16px; color: #fff; outline: none; min-width: 190px; cursor: pointer; }
        .am-campo select option { background: #111; }
        .am-divisor { width: 1px; height: 26px; background: rgba(255,255,255,.2); margin: 0 12px; }
        .am-procurar { background: #fff; color: #111; font-weight: 600; font-size: 16px; padding: 11px 30px; border-radius: 9999px; transition: transform .2s; }
        .am-procurar:hover { transform: scale(1.03); }
        .am-ponto { position: absolute; top: 9px; right: 11px; width: 9px; height: 9px; border-radius: 9999px; background: ${OURO}; box-shadow: 0 0 8px ${OURO}; }
        .am-contador { height: 56px; padding: 0 18px; border-radius: 9999px; background: #000; display: inline-flex; align-items: center; gap: 10px; font-size: 20px; font-weight: 600; }
        .am-cartao-escuro { border-radius: 28px; background: linear-gradient(160deg, rgba(255,255,255,.09), rgba(255,255,255,.03)); border: 1px solid rgba(255,255,255,.12); box-shadow: 0 30px 60px -30px rgba(0,0,0,.9); }
        .am-numero { font-weight: 300; line-height: 1; letter-spacing: .04em; }
        .am-numero sup { font-size: 11px; letter-spacing: 0; margin-left: 4px; top: -2.4em; color: rgba(255,255,255,.75); font-weight: 500; }
        .am-trilho { position: relative; height: 16px; border-radius: 9999px; background: rgba(255,255,255,.12); }
        .am-trilho::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 50%; border-radius: 9999px; background: #fff; }
        .am-trilho span { position: absolute; top: 3px; width: 10px; height: 10px; border-radius: 9999px; background: #111; z-index: 1; }
        .am-palco { perspective: 900px; width: 320px; height: 340px; display: flex; align-items: center; justify-content: center; animation: amFlutua 6s ease-in-out infinite; }
        .am-objeto { width: 270px; filter: drop-shadow(0 0 30px rgba(156,122,69,.35)); animation: amRoda 10s ease-in-out infinite; -webkit-mask-image: linear-gradient(90deg, #000 75%, transparent 100%); mask-image: linear-gradient(90deg, #000 75%, transparent 100%); }
        .am-palco:hover .am-objeto { animation-duration: 2.5s; }
        .am-sombra { width: 220px; height: 26px; border-radius: 9999px; background: radial-gradient(ellipse, rgba(0,0,0,.9), transparent 70%); margin-top: -10px; animation: amSombra 6s ease-in-out infinite; }
        .am-flutua { animation: amFlutua 4s ease-in-out infinite; }
        @keyframes amRoda { 0%,100% { transform: rotateY(-28deg) rotateX(6deg) } 50% { transform: rotateY(28deg) rotateX(-4deg) } }
        @keyframes amSombra { 0%,100% { transform: scale(1); opacity: .9 } 50% { transform: scale(.8); opacity: .6 } }
        .am-orbe-wrap { position: relative; width: 280px; height: 280px; display: flex; align-items: center; justify-content: center; animation: amFlutua 6s ease-in-out infinite; }
        .am-orbe { width: 210px; height: 210px; border-radius: 9999px; display: flex; flex-direction: column; align-items: center; justify-content: center;
          background: radial-gradient(circle at 32% 28%, rgba(255,255,255,.55), rgba(255,255,255,.12) 45%, rgba(0,0,0,.4) 100%);
          border: 1px solid rgba(255,255,255,.45); backdrop-filter: blur(16px); box-shadow: inset 0 -20px 40px rgba(0,0,0,.45), 0 40px 70px -30px rgba(0,0,0,.8); }
        .am-anel { position: absolute; inset: 0; border-radius: 9999px; border: 1px solid rgba(255,255,255,.4); }
        .am-anel1 { transform: rotateX(70deg); animation: amGira 9s linear infinite; border-top-color: ${OURO}; }
        .am-anel2 { inset: -18px; transform: rotateY(70deg); animation: amGira2 13s linear infinite; border-left-color: ${OURO}; }
        .am-orbe-wrap:hover .am-anel1 { animation-duration: 2s } .am-orbe-wrap:hover .am-anel2 { animation-duration: 3s }
        @keyframes amGira { from { transform: rotateX(70deg) rotateZ(0) } to { transform: rotateX(70deg) rotateZ(360deg) } }
        @keyframes amGira2 { from { transform: rotateY(70deg) rotateZ(0) } to { transform: rotateY(70deg) rotateZ(360deg) } }
        @keyframes amFlutua { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-14px) } }
      `}</style>
    </div>
  )
}
