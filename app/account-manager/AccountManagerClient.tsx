'use client'

/* ============================================================
   Account Manager em vidro (mesmo sistema do CRM):
   1) o que decidir primeiro, ao lado da conversa ACCOUNT MANAGER
   2) gráficos: prazos, leads, objetivos, editores
   3) todos os assuntos, com Faz tu / Tratado / Eu faço / Depois
   Cada escolha grava logo em account_manager_reunioes. A conversa lê,
   executa e escreve a resposta, que volta a aparecer aqui.
   ============================================================ */

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import '../crm/crm-vidro.css'
import './account-manager.css'
import { Agenda, Editores, Leads, Objetivos, Prazos, SERIES, atrasado, plural, quando } from './Graficos'
import FecharDia, { PEDIDO_FECHO } from './FecharDia'
import Melhoramentos from './Melhoramentos'
import { NOME_DECISAO, dataLonga, horaPT, sugestoes, topicosDe, type Dados, type Decisao, type Item, type Ordem, type Proj, type Resposta } from './logica'

// Conversa fixada ACCOUNT MANAGER na app Claude do computador
const CONVERSA = 'claude://claude.ai/epitaxy/local_8a1ac2e4-844e-4f6a-bac1-8b5b4303a025'
const LEITURAS = [9, 13, 18] // horas a que as ordens são lidas
const PEDIDO_PONTO = 'Faz um novo ponto de situação de todos os projetos e atualiza a análise e as prioridades.'

const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/account-manager', 'Account Manager', 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2'],
  ['/crm', 'CRM', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/edicao-fotografia', 'Dep. de Fotografia', 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  ['/edicao-video', 'Dep. de Vídeo', 'M3 7h12v10H3zM15 11l6-3v8l-6-3z'],
  ['/fotos-convidados', 'Fotos dos convidados', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01'],
  ['/social-media/whatsapp', 'WhatsApp', 'M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-4-1z'],
  ['/tarefas', 'Tarefas', 'M5 4h14v16H5zM9 12l2 2 4-4'],
  ['/calendario', 'Calendário', 'M4 6h16v14H4zM8 3v4M16 3v4M4 11h16'],
]

const BOTOES: Decisao[] = ['faz_tu', 'tratado', 'eu_faco', 'por_tratar']
const dosNoivos = (p: Proj) => /seleção dos noivos/i.test(p.fase)
const diaLisboa = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' })
const chaveOrdem = (topico: string | null, titulo: string) => `${topico}|${titulo}`
const semChave = <T,>(v: Record<string, T>, k: string) => { const n = { ...v }; delete n[k]; return n }

function Ditado({ onTexto }: { onTexto: (t: string) => void }) {
  const [ativo, setAtivo] = useState(false)
  const [temVoz, setTemVoz] = useState(false)
  const rec = useRef<any>(null)
  useEffect(() => { setTemVoz('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) }, [])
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
    <button type="button" onClick={alternar} aria-label={ativo ? 'Parar ditado' : 'Ditar'} className={`am-mic${ativo ? ' on' : ''}`}>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
    </button>
  )
}

/* Campo de ordem (texto ou ditado). `enviar` devolve false quando não gravou, e o texto fica. */
function CampoOrdem({ dica, enviar }: { dica: string; enviar: (t: string) => Promise<boolean> | void }) {
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const mandar = async () => {
    const t = texto.trim()
    if (!t || ocupado) return
    setOcupado(true)
    if (await enviar(t) !== false) setTexto('')
    setOcupado(false)
  }
  return (
    <div className="am-campo">
      <input value={texto} onChange={e => setTexto(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') mandar() }} placeholder={dica} aria-label={dica} />
      <Ditado onTexto={t => setTexto(v => v ? `${v} ${t}` : t)} />
      <button type="button" disabled={!texto.trim() || ocupado} onClick={mandar} className="cv-btn ouro">Enviar</button>
    </div>
  )
}

type Decidir = (item: Item, d: Decisao | null, texto?: string) => void

/* Um assunto: o que é, e o que fazer com ele */
function Linha({ item, r, decidir }: { item: Item; r: Resposta; decidir: Decidir }) {
  const [aberta, setAberta] = useState(false)
  const ordenar = (s: string) => { decidir(item, 'faz_tu', s); setAberta(false) }
  return (
    <li className={`am-linha${r.decisao ? ' feita' : item.urgente ? ' urgente' : ''}`}>
      <div className="am-linha-t">
        {item.link ? <Link href={item.link}>{item.titulo}</Link> : <b>{item.titulo}</b>}
        {item.detalhe && <p>{item.detalhe}</p>}
        {r.nota && <p className="am-ordem">Ordem: {r.nota}</p>}
      </div>
      <div className="am-botoes">
        {BOTOES.map(b => {
          const on = r.decisao === b
          return (
            <button key={b} type="button" aria-pressed={on} className={`cv-chip${on ? ' on' : ''}`}
              onClick={() => on ? decidir(item, null) : b === 'faz_tu' ? setAberta(v => !v) : decidir(item, b)}>
              {NOME_DECISAO[b]}
            </button>
          )
        })}
      </div>
      {aberta && r.decisao !== 'faz_tu' && (
        <div className="am-sug">
          {sugestoes(item).map(s => <button key={s} type="button" onClick={() => ordenar(s)}>{s}</button>)}
          <CampoOrdem dica="Ou escreve outra ordem…" enviar={ordenar} />
        </div>
      )}
    </li>
  )
}

function Lista({ itens, respostas, decidir, max, vazio }: { itens: Item[]; respostas: Record<string, Resposta>; decidir: Decidir; max: number; vazio: string }) {
  const [todos, setTodos] = useState(false)
  // Por decidir primeiro (urgentes à frente), decididos no fim
  const ordenados = useMemo(() => [...itens].sort((a, b) =>
    Number(!!respostas[a.chave]?.decisao) - Number(!!respostas[b.chave]?.decisao) || Number(!!b.urgente) - Number(!!a.urgente)), [itens, respostas])
  if (!itens.length) return <p className="am-vazio">{vazio}</p>
  return <>
    <ol className="am-lista">{(todos ? ordenados : ordenados.slice(0, max)).map(i => <Linha key={i.chave} item={i} r={respostas[i.chave] ?? {}} decidir={decidir} />)}</ol>
    {itens.length > max && <button type="button" className="am-mais" onClick={() => setTodos(v => !v)}>{todos ? 'Mostrar menos' : `Ver todos (${itens.length})`}</button>}
  </>
}

/* ── Conversa ACCOUNT MANAGER: as ordens que seguiram e o que voltou ── */
const ESTADO: Record<string, string> = { feito: 'Feito', espera_sim: 'À espera do teu sim', pendente: 'Pendente' }
function Conversa({ dados, ordens, enviar }: { dados: Dados; ordens: Ordem[] | null; enviar: (t: string) => Promise<boolean> }) {
  const porLer = (ordens ?? []).filter(o => !o.lida).length
  const hora = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', hour: '2-digit', hourCycle: 'h23' }).format(new Date()))
  const proxima = LEITURAS.find(x => x > hora)
  const leitura = proxima ? `hoje às ${proxima}h` : `amanhã às ${LEITURAS[0]}h`
  const idade = dados.nota ? Math.round((Date.parse(dados.hoje) - Date.parse(diaLisboa(dados.nota.created_at))) / 86400000) : null
  const pedido = (ordens ?? []).some(o => !o.lida && o.titulo === PEDIDO_PONTO)
  const paragrafos = (dados.nota?.resumo ?? '').split(/\n\s*\n/).filter(Boolean)
  const resposta = paragrafos.find(p => /^Reunião lida/i.test(p))
  const analise = paragrafos.filter(p => !/^Reunião lida/i.test(p)).join('\n\n')
  return (
    <section className="cv-panel am-conversa" aria-labelledby="am-conversa">
      <div className="cv-ph"><h2 id="am-conversa">Falar com o Account Manager</h2></div>
      <p className="am-estado">
        {idade === null ? 'Ainda não há análise escrita.' : <>Última análise: <b className={idade >= 2 ? 'velha' : ''}>{idade === 0 ? 'hoje' : idade === 1 ? 'ontem' : `há ${idade} dias`}</b>.</>}
        {' '}{porLer ? `${plural(porLer, 'ordem', 'ordens')} à espera, leitura ${leitura}.` : `Próxima leitura de ordens ${leitura}.`}
      </p>
      <CampoOrdem dica="Escreve uma ordem…" enviar={enviar} />
      <button type="button" className="cv-btn am-ponto" disabled={pedido || !ordens} onClick={() => enviar(PEDIDO_PONTO)}>{pedido ? 'Ponto de situação pedido' : 'Pedir novo ponto de situação'}</button>

      {analise && <details className="am-analise" open><summary>O que pesa, segundo a última análise</summary><p>{analise}</p></details>}

      <h3>Últimas ordens e respostas</h3>
      {resposta && <p className="am-resposta">{resposta}</p>}
      {!ordens ? <p className="am-vazio">A carregar…</p> : !ordens.length ? <p className="am-vazio">Ainda não deste ordens.</p> : (
        <ul className="am-ordens">
          {ordens.slice(0, 6).map((o, i) => (
            <li key={`${o.id}-${i}`}>
              <span className={`am-tag ${!o.lida ? 'nova' : o.estado ?? 'lida'}`}>{!o.lida ? 'Por ler' : o.estado ? ESTADO[o.estado] ?? 'Lida' : 'Lida'}</span>
              <b>{o.ordem || o.titulo}</b>
              <small>{[o.decisao && o.decisao !== 'faz_tu' ? NOME_DECISAO[o.decisao] : '', o.ordem && !o.ordem.includes(o.titulo) ? o.titulo : '', horaPT(o.em)].filter(Boolean).join(' · ')}</small>
              {o.resultado && <p>{o.resultado}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const AREAS = [
  ['fotografia', 'Fotografia', 'Nenhum projeto de fotografia em aberto.'],
  ['video', 'Vídeo', 'Nenhum filme em curso.'],
  ['leads', 'Leads', 'Nenhuma lead por tratar.'],
  ['convidados', 'Fotos dos convidados', 'Nenhuma encomenda parada.'],
  ['equipas', 'Equipas por fechar', 'Todas as equipas estão fechadas.'],
  ['tarefas', 'Tarefas e WhatsApp', 'Sem tarefas nem mensagens à espera.'],
  ['comunicacao', 'Comunicação', 'Nada à espera da tua aprovação.'],
] as const
type Area = typeof AREAS[number][0]

export default function AccountManagerClient() {
  const [dados, setDados] = useState<Dados | null>(null)
  const [ordens, setOrdens] = useState<Ordem[] | null>(null)
  const [fecho, setFecho] = useState<string | null | undefined>(undefined)
  const [aCarregar, setACarregar] = useState(true)
  const [erro, setErro] = useState('')
  const [locais, setLocais] = useState<Record<string, Resposta>>({})
  const [idsLocais, setIdsLocais] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState('')
  const [area, setArea] = useState<Area | null>(null)

  const chaveLocal = dados ? `am-reuniao-${dados.hoje}` : null

  const lerOrdens = useCallback(async () => {
    try {
      const j = await fetch('/api/account-manager/reuniao', { cache: 'no-store' }).then(r => r.json())
      if (!j.ok) throw new Error()
      setOrdens(j.ordens); setFecho(j.fecho)
    } catch { setErro('Não foi possível ler as ordens. Tenta atualizar.'); setOrdens(o => o ?? []) }
  }, [])
  const atualizar = useCallback(async () => {
    setACarregar(true); setErro('')
    lerOrdens()
    try {
      const r = await fetch('/api/account-manager', { cache: 'no-store' })
      const j = await r.json()
      if (!r.ok || !j.ok) throw new Error(j.error ?? 'erro')
      setDados(j)
      try { localStorage.setItem('am-dados-2', JSON.stringify(j)) } catch { /* cheio */ }
    } catch (e) { setErro(`Não foi possível atualizar (${e instanceof Error ? e.message : 'erro'}). Tenta outra vez.`) }
    setACarregar(false)
  }, [lerOrdens])
  // Mostra logo os últimos dados guardados no browser e atualiza por trás (a API demora 4 a 15 s)
  useEffect(() => {
    try { const s = localStorage.getItem('am-dados-2'); if (s) setDados(JSON.parse(s)) } catch { /* */ }
    atualizar()
  }, [atualizar])

  useEffect(() => {
    if (!chaveLocal) return
    try { const s = JSON.parse(localStorage.getItem(chaveLocal) ?? '{}'); setLocais(s.respostas ?? {}); setIdsLocais(s.ids ?? {}) } catch { /* */ }
  }, [chaveLocal])
  useEffect(() => {
    if (chaveLocal) localStorage.setItem(chaveLocal, JSON.stringify({ respostas: locais, ids: idsLocais }))
  }, [chaveLocal, locais, idsLocais])
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(''), 6000); return () => clearTimeout(t) }, [aviso])

  const topicos = useMemo(() => dados && topicosDe(dados), [dados])
  // Eventos dos próximos 3 dias à cabeça, depois as prioridades da análise (ou os alertas da app, se não houver)
  const primeiro = useMemo<Item[]>(() => {
    if (!dados || !topicos) return []
    const eventos = dados.equipas.filter(e => e.dias <= 3)
    const links = new Set<string | null | undefined>(eventos.map(e => e.link))
    const prioridades: Item[] = topicos.prioridades.length ? topicos.prioridades : dados.urgentes.slice(0, 8).map(u => ({
      chave: `U:${u.area}:${u.titulo}`, topico: u.area === 'CRM' ? 'Leads' : u.area, titulo: u.titulo, detalhe: u.detalhe, link: u.link, urgente: u.nivel === 'alto',
    }))
    return [
      ...eventos.map(e => ({
        chave: `EV:${e.link}`, topico: 'Equipas', titulo: `${quando(e.dias)}: ${e.cliente}`, link: e.link, urgente: true,
        detalhe: [e.local, e.falta.length ? `falta ${e.falta.join(' e ')}` : [...new Set([...e.fotografos, ...e.videografos])].join(', '), topicos.prioridades.find(p => p.link === e.link)?.detalhe].filter(Boolean).join(' · '),
      })),
      ...prioridades.filter(p => !links.has(p.link)),
    ]
  }, [dados, topicos])
  const todos = useMemo(() => topicos ? [...primeiro, ...AREAS.flatMap(([k]): Item[] => topicos[k])] : [], [topicos, primeiro])

  // As decisões de hoje (ou ainda por ler) vêm da base de dados, para se verem em qualquer aparelho
  const { respostas, ids } = useMemo(() => {
    const gravadas = new Map<string, Ordem>()
    for (const o of ordens ?? []) {
      const k = chaveOrdem(o.topico, o.titulo)
      if (o.decisao && o.decisao !== 'por_tratar' && (!o.lida || diaLisboa(o.em) === dados?.hoje) && !gravadas.has(k)) gravadas.set(k, o)
    }
    const respostas = { ...locais }, ids = { ...idsLocais }
    for (const i of todos) {
      const o = gravadas.get(chaveOrdem(i.topico, i.titulo))
      if (o) { respostas[i.chave] = { decisao: o.decisao!, nota: o.ordem }; ids[i.chave] = o.id }
    }
    return { respostas, ids }
  }, [ordens, todos, locais, idsLocais, dados?.hoje])

  async function gravar(corpo: object) {
    const r = await fetch('/api/account-manager/reuniao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nota_id: dados?.nota?.id ?? null, ...corpo }) })
    const j = await r.json()
    if (!r.ok || !j.ok) throw new Error(j.error ?? 'erro')
    return j.reuniao?.id as string
  }

  // Cada decisão grava logo; carregar outra vez no mesmo botão desfaz (se a conversa ainda não a leu).
  // "Depois" só fica no browser: não segue como ordem.
  async function decidir(item: Item, decisao: Decisao | null, texto = '') {
    setErro('')
    const antigo = ids[item.chave]
    if (antigo) {
      if ((ordens ?? []).some(o => o.id === antigo && o.lida)) { setAviso('Esta ordem já foi lida. Para mudar, escreve uma nova ordem.'); return }
      const r = await fetch(`/api/account-manager/reuniao?id=${antigo}`, { method: 'DELETE' }).catch(() => null)
      if (!r?.ok) { setErro('Não foi possível desfazer. Tenta outra vez.'); return }
      setIdsLocais(v => semChave(v, item.chave))
      setOrdens(v => (v ?? []).filter(o => o.id !== antigo))
    }
    if (!decisao) { setLocais(v => semChave(v, item.chave)); return }
    setLocais(v => ({ ...v, [item.chave]: { decisao, nota: texto } }))
    if (decisao === 'por_tratar') return
    try {
      const id = await gravar({ respostas: [{ topico: item.topico, titulo: item.titulo, decisao, resposta: texto, link: item.link ?? null }] })
      if (id) setIdsLocais(v => ({ ...v, [item.chave]: id }))
      if (decisao === 'faz_tu') setAviso('Ordem enviada ao Account Manager.')
      lerOrdens()
    } catch (e) {
      setLocais(v => semChave(v, item.chave))
      setErro(`Não foi possível gravar (${e instanceof Error ? e.message : 'erro'}). Tenta outra vez.`)
    }
  }
  async function enviarOrdem(texto: string) {
    setErro('')
    try { await gravar({ respostas: [], notas_livres: texto }); setAviso('Ordem enviada ao Account Manager.'); lerOrdens(); return true }
    catch (e) { setErro(`Não foi possível enviar (${e instanceof Error ? e.message : 'erro'}). Tenta outra vez.`); return false }
  }

  // Fecha o dia: fica como ordem (lida na próxima leitura) e, no computador, abre a conversa
  // com «fecha o dia» copiado, para tratar logo com o que se falou
  async function fecharDia() {
    setErro('')
    const copiado = await navigator.clipboard?.writeText('fecha o dia').then(() => true, () => false)
    try { await gravar({ respostas: [], notas_livres: PEDIDO_FECHO }) }
    catch (e) { setErro(`Não foi possível fechar o dia (${e instanceof Error ? e.message : 'erro'}). Tenta outra vez.`); return false }
    setFecho(new Date().toISOString())
    lerOrdens()
    if (window.matchMedia('(min-width:641px) and (pointer:fine)').matches) {
      setAviso(copiado ? 'Dia fechado. Na conversa, cola (Ctrl+V) e envia.' : 'Dia fechado. Na conversa, escreve «fecha o dia».')
      window.location.href = CONVERSA
    } else setAviso('Dia fechado. Atualizo na próxima leitura.')
    return true
  }

  const d = dados
  const abrir = (a: Area) => { setArea(a); document.getElementById('assuntos')?.scrollIntoView({ behavior: 'smooth' }) }
  const numeros = (): { nome: string; n: number; sub: string; mau?: boolean; ir: Area }[] => {
    if (!d || !topicos) return []
    const { fotografia, video } = d.departamentos
    const nossos = [...fotografia.aFazer, ...video.aFazer].filter(p => atrasado(p) && !dosNoivos(p) && !p.alertaOff)
    const noivos = fotografia.aFazer.filter(dosNoivos)
    const parados = [...d.fotosConvidados.encomendas, ...d.fotosConvidados.pedidos]
    return [
      { nome: 'Atrasados do nosso lado', n: nossos.length, sub: nossos.length ? nossos.map(p => p.cliente).join(', ') : 'Tudo dentro do prazo', mau: nossos.length > 0, ir: nossos.length && !fotografia.aFazer.includes(nossos[0]) ? 'video' : 'fotografia' },
      { nome: 'À espera dos noivos', n: noivos.length, sub: `${plural(noivos.filter(atrasado).length, 'passou', 'passaram')} o prazo`, ir: 'fotografia' },
      { nome: 'Fotos dos convidados', n: parados.length, sub: parados.length ? `a mais antiga há ${Math.max(...parados.map(x => x.dias))} dias` : 'Nada parado', mau: topicos.convidados.some(i => i.urgente), ir: 'convidados' },
      { nome: 'Leads por contactar', n: d.leads.porContactar.length, sub: `mais ${d.leads.followUp.length} em follow-up`, mau: d.leads.porContactar.length > 0, ir: 'leads' },
      { nome: 'WhatsApp por responder', n: d.whatsapp.length, sub: plural(d.whatsapp.filter(w => w.pronta).length, 'resposta pronta', 'respostas prontas'), ir: 'tarefas' },
      { nome: 'Equipas por fechar', n: topicos.equipas.length, sub: d.equipas[0] ? `próximo evento: ${quando(d.equipas[0].dias).toLowerCase()}` : 'Sem eventos', ir: 'equipas' },
    ]
  }

  return (
    <main className="crm-v ft am">
      <div className="cv-fundo" aria-hidden />
      <RailCrm ativo="/account-manager" itens={RAIL} />
      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo" aria-hidden><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={RAIL[1][2]} /></svg></span>
            <div><h1>Account Manager</h1><p>{d ? <b>{dataLonga(d.hoje)}</b> : 'Ponto de situação'}</p></div>
          </div>
          <div className="cv-sp" />
          <button type="button" onClick={atualizar} disabled={aCarregar} className="cv-btn">{aCarregar ? 'A atualizar…' : 'Atualizar'}</button>
          <FecharDia ultimo={fecho} fechar={fecharDia} />
          <a href={CONVERSA} className="cv-btn ouro am-abrir" title="Abre na app Claude deste computador">Abrir a conversa</a>
        </header>

        {erro && <p className="ft-erro" role="alert">{erro}</p>}
        {!!d?.resumo.fontesEmFalta?.length && <p className="ft-erro">Não foi possível ler: {d.resumo.fontesEmFalta.join(' e ')}. Esses números podem estar a zero.</p>}
        {!d && <p className="cv-loading">{aCarregar ? 'A preparar o ponto de situação' : 'Sem dados'}</p>}

        {d && topicos && <>
          <div className="am-kpis">
            {numeros().map(k => (
              <button key={k.nome} type="button" onClick={() => abrir(k.ir)} className={`cv-panel${k.mau ? ' mau' : ''}`}>
                <span>{k.nome}</span><b>{k.n}</b><small>{k.sub}</small>
              </button>
            ))}
          </div>

          <div className="am-topo">
            <section className="cv-panel am-primeiro" aria-labelledby="am-primeiro">
              <div className="cv-ph"><h2 id="am-primeiro">Decidir primeiro</h2><span className="cv-sub">{todos.filter(i => respostas[i.chave]?.decisao).length} de {todos.length} assuntos decididos</span></div>
              <Lista itens={primeiro} respostas={respostas} decidir={decidir} max={6} vazio="Sem prioridades escritas. Pede um novo ponto de situação." />
            </section>
            <Conversa dados={d} ordens={ordens} enviar={enviarOrdem} />
          </div>

          <Melhoramentos recarregar={aCarregar} />

          <section className="cv-panel am-bloco">
            <div className="cv-ph"><h2>Prazos por fase</h2><p className="am-leg">{SERIES.map(([k, n]) => <span key={k} className={k}>{n}</span>)}</p></div>
            <div className="am-dois">
              <Prazos titulo="Fotografia" projetos={d.departamentos.fotografia.aFazer} href="/edicao-fotografia" />
              <Prazos titulo="Vídeo" projetos={d.departamentos.video.aFazer} href="/edicao-video" />
            </div>
          </section>
          <div className="ft-duas"><Leads d={d} /><Objetivos d={d} /></div>
          <div className="ft-duas"><Editores editores={d.editores} hoje={d.hoje} /><Agenda d={d} /></div>

          <section id="assuntos" className="am-assuntos">
            <h2>Todos os assuntos</h2>
            <div className="am-filtros">
              <button type="button" aria-pressed={!area} className={`cv-chip${!area ? ' on' : ''}`} onClick={() => setArea(null)}>Tudo</button>
              {AREAS.map(([k, nome]) => (
                <button key={k} type="button" aria-pressed={area === k} className={`cv-chip${area === k ? ' on' : ''}`} onClick={() => setArea(k)}>{nome} <b>{topicos[k].filter((i: Item) => !respostas[i.chave]?.decisao).length}</b></button>
              ))}
            </div>
            <div className={area ? '' : 'am-areas'}>
              {AREAS.filter(([k]) => !area || k === area).map(([k, nome, vazio]) => (
                <section key={k} className="cv-panel">
                  <div className="cv-ph"><h2>{nome}</h2></div>
                  <Lista itens={topicos[k]} respostas={respostas} decidir={decidir} max={area ? 12 : 3} vazio={vazio} />
                </section>
              ))}
            </div>
          </section>
          <p className="am-hora">Números calculados a {horaPT(d.atualizado)}.</p>
        </>}
      </div>
      {aviso && <p className="am-aviso" role="status">{aviso}</p>}
    </main>
  )
}
