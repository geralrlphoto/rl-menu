'use client'

/* ============================================================
   Calendário da Comunicação (/social-media).
   Junta num só sítio tudo o que há para publicar:
   · Instagram (reels, carrosséis, fotos) do _data/plano.ts, com a conta onde sai
   · as stories de cada post (mesmo dia) e as stories fixas da semana
   · as stories do podcast «Antes do Sim» (_data/podcast.ts, conta da RL)
   · o vídeo do mês do «12 Meses 12 Vídeos» (data da publicação ou a 2.ª quarta-feira)
   Clicar num item abre a pré-visualização: imagens, legenda (copiar), guião e notas.
   ============================================================ */

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { sugerirMusica, type Sugestao } from './musicaSugerida'
import { POSTS, STORIES, STORIES_FICHEIROS, contaDe, type Post } from '../instagram/_data/plano'
import { GUIOES, type Guiao } from '../12-meses-12-videos/_data/guioes'
import { PODCAST_STORIES } from '../instagram/_data/podcast'
import { STORIES_RL } from '../instagram/_data/stories-rl'

type Tipo = 'reel' | 'carrossel' | 'foto' | 'story' | 'story-fixa' | 'video-mes' | 'newsletter' | 'blog'

/** Itens que vêm do Supabase (newsletter e blog). `data` nula = ainda sem dia. */
export type Extra = {
  id: string; tipo: 'newsletter' | 'blog'; data: string | null; titulo: string
  estado: 'publicado' | 'pronto' | 'por fazer'; texto: string; href: string; categoria?: string
  /** blog: id do artigo, se já está aprovado pelo Rui e o texto completo (só rascunhos com data) */
  artigoId?: string; aprovado?: boolean; corpo?: string; storyImg?: string
}

type Item = {
  id: string
  data: string            // AAAA-MM-DD
  tipo: Tipo
  titulo: string
  conta?: 'pessoal' | 'colab' | 'empresa'
  estado: 'publicado' | 'pronto' | 'por fazer'
  imagens: string[]
  comVideo?: boolean      // já tem o vídeo de 15 s com música feito (1.º ficheiro)
  post?: Post
  guiaoMes?: Guiao
  texto?: string          // stories: o que fazer
  aproximada?: boolean
  href?: string
  artigoId?: string; aprovado?: boolean; corpo?: string
  /** stories do podcast: aprovação do Rui (tabela social_aprovacoes) e o que eu agendei */
  aprovavel?: boolean; agendadoPara?: string; musica?: string
  /** decisão do Rui no calendário: aprovado, ou não aprovado com as alterações que quer */
  decisao?: 'aprovado' | 'recusado'; alteracoes?: string; alteracoesFeitas?: string; resposta?: string
}

/** Aprovações de itens que não vivem na BD (stories do podcast), por item_id. */
export type Aprovacao = { item_id: string; approved_at: string; agendado_para: string | null; musica: string | null; decisao?: 'aprovado' | 'recusado'; alteracoes?: string | null; alteracoes_feitas_em?: string | null; notas?: string | null }

const TIPO: Record<Tipo, { nome: string; cor: string }> = {
  reel: { nome: 'Reel', cor: '#d8be93' },
  carrossel: { nome: 'Carrossel', cor: '#a3bfdb' },
  foto: { nome: 'Foto', cor: '#c9b3dc' },
  story: { nome: 'Story', cor: '#e3a090' },
  'story-fixa': { nome: 'Story fixa', cor: '#e3a090' },
  'video-mes': { nome: 'Vídeo do mês', cor: '#9fcdb4' },
  newsletter: { nome: 'Newsletter', cor: '#e0bd6a' },
  blog: { nome: 'Blog', cor: '#a9cdd2' },
}
const CONTA = { pessoal: 'Marca pessoal', colab: 'Colab (pessoal + RL)', empresa: 'Marca RL' } as const
// Cor por marca: verde = marca pessoal, dourado = RL, os dois = colab (sai nas duas contas)
const VERDE = '#8fc79b', OURO_M = '#d8be93'
const contaDoItem = (it: { conta?: Item['conta'] }) => it.conta ?? 'empresa'
function estiloMarca(conta: NonNullable<Item['conta']>, fraco = false): React.CSSProperties {
  const a = fraco ? '0' : '.11'
  if (conta === 'pessoal') return { borderLeft: `3px solid ${VERDE}`, background: `rgba(143,199,155,${a})` }
  if (conta === 'empresa') return { borderLeft: `3px solid ${OURO_M}`, background: `rgba(216,190,147,${a})` }
  return { borderLeft: `3px solid ${VERDE}`, borderRight: `3px solid ${OURO_M}`, background: fraco ? 'transparent' : 'linear-gradient(90deg, rgba(143,199,155,.11), rgba(216,190,147,.11))' }
}
const corMarca = (conta: NonNullable<Item['conta']>) => conta === 'pessoal' ? VERDE : conta === 'empresa' ? OURO_M : '#ffffff'
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const DIA_SEMANA: Record<string, number> = { Segunda: 1, Terça: 2, Quarta: 3, Quinta: 4, Sexta: 5, Sábado: 6, Domingo: 0 }

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const deIso = (s: string) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d) }

// Data do vídeo do mês: «20 de dezembro» se a publicação o disser, senão a 2.ª quarta-feira (regra do plano).
function dataVideoMes(g: Guiao): { data: string; aproximada: boolean } {
  const m = MESES.indexOf(g.mes.toLowerCase())
  const exata = g.publicacao?.match(/(\d{1,2}) de (\p{L}+)/u)
  if (exata && MESES.includes(exata[2].toLowerCase())) {
    return { data: iso(new Date(g.ano, MESES.indexOf(exata[2].toLowerCase()), Number(exata[1]))), aproximada: false }
  }
  const d = new Date(g.ano, m, 1)
  while (d.getDay() !== 3) d.setDate(d.getDate() + 1)
  d.setDate(d.getDate() + 7)
  return { data: iso(d), aproximada: true }
}

function itensFixos(): Item[] {
  const out: Item[] = []
  for (const p of POSTS) {
    out.push({
      id: `p-${p.data}-${p.titulo}`, data: p.data, tipo: p.tipo, titulo: p.titulo, conta: contaDe(p),
      estado: p.publicado ? 'publicado' : p.pronto ? 'pronto' : 'por fazer', imagens: p.ficheiros ?? [], post: p,
    })
    if (p.stories) {
      out.push({
        id: `s-${p.data}-${p.titulo}`, data: p.data, tipo: 'story', titulo: `Stories de «${p.titulo}»`, conta: contaDe(p),
        estado: p.publicado ? 'publicado' : (p.storiesFicheiros?.length ? 'pronto' : 'por fazer'),
        imagens: p.storiesFicheiros ?? [], texto: p.stories, post: p,
      })
    }
  }
  for (const s of PODCAST_STORIES) {
    out.push({ id: `pc-${s.data}`, data: s.data, tipo: 'story', titulo: s.titulo, conta: 'empresa',
      estado: s.publicado ? 'publicado' : 'pronto', imagens: [s.ficheiro], texto: s.texto, aprovavel: !s.publicado })
  }
  for (const s of STORIES_RL) {
    out.push({ id: s.id, data: s.data, tipo: 'story', titulo: s.titulo, conta: 'empresa',
      estado: s.publicado ? 'publicado' : 'pronto', imagens: [s.ficheiro], texto: s.texto, aprovavel: !s.publicado })
  }
  for (const g of GUIOES) {
    const { data, aproximada } = dataVideoMes(g)
    out.push({
      id: `v-${g.n}`, data, tipo: 'video-mes', titulo: g.titulo, estado: g.estado === 'publicado' ? 'publicado' : g.estado === 'editado' ? 'pronto' : 'por fazer',
      imagens: [], guiaoMes: g, aproximada,
    })
  }
  return out
}

// Stories fixas da semana (segunda, quarta, sexta…) só para o mês à vista
function storiesFixas(ano: number, mes: number): Item[] {
  const out: Item[] = []
  const d = new Date(ano, mes, 1)
  while (d.getMonth() === mes) {
    for (const [dia, texto] of STORIES) {
      if (DIA_SEMANA[dia] === d.getDay()) {
        out.push({ id: `f-${iso(d)}-${dia}`, data: iso(d), tipo: 'story-fixa', titulo: `Story de ${dia.toLowerCase()}`, conta: 'pessoal', estado: STORIES_FICHEIROS[dia]?.length ? 'pronto' : 'por fazer', imagens: STORIES_FICHEIROS[dia] ?? [], texto })
      }
    }
    d.setDate(d.getDate() + 1)
  }
  return out
}

function Copiar({ texto, rotulo = 'Copiar legenda' }: { texto: string; rotulo?: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(texto) } catch {} setOk(true); setTimeout(() => setOk(false), 2000) }}
      className="rounded-full border px-4 py-1.5 text-[10.5px] font-semibold tracking-[0.18em] uppercase transition-colors"
      style={ok ? { borderColor: 'rgba(166,207,160,.6)', color: '#a6cfa0' } : { borderColor: 'rgba(216,190,147,.5)', color: '#d8be93' }}>
      {ok ? 'Copiado ✓' : rotulo}
    </button>
  )
}

function Chip({ it, onClick, fase, apagado }: { it: Item; onClick: () => void; fase?: Fase; apagado?: boolean }) {
  const t = TIPO[it.tipo]
  const fixa = it.tipo === 'story-fixa'
  return (
    <button type="button" onClick={onClick} title={`${t.nome}: ${it.titulo}`}
      className={`w-full text-left rounded-md px-1.5 py-1 text-[11px] leading-tight truncate transition-all hover:bg-white/10 ${apagado ? 'opacity-15' : fixa ? 'opacity-55' : ''}`}
      style={{ ...estiloMarca(contaDoItem(it), fixa || !!it.post?.sugestao), ...(it.post?.sugestao ? { outline: '1px dashed rgba(255,255,255,.35)', outlineOffset: '-1px' } : {}) }}>
      <span className="font-semibold" style={{ color: corMarca(contaDoItem(it)) }}>{it.post?.sugestao ? `Sugestão · ${t.nome}` : t.nome}</span>
      {fase && (!fixa || it.imagens.length > 0) && <span className="float-right mt-[3px] w-2 h-2 rounded-full" style={{ background: COR_FASE[fase] }} title={FASES.find(f => f.k === fase)!.nome} />}
      {it.estado === 'publicado' && <span className="ml-1 text-white">✓</span>}
      {it.decisao === 'aprovado' && it.estado !== 'publicado' && <span className="ml-1 rounded bg-[#a6cfa0]/20 px-1 text-[9px] font-semibold uppercase tracking-wider text-[#a6cfa0]">Aprovado</span>}
      {it.decisao === 'recusado' && <span className={`ml-1 rounded px-1 text-[9px] font-semibold uppercase tracking-wider ${it.alteracoesFeitas ? 'bg-[#a3bfdb]/20 text-[#a3bfdb]' : 'bg-[#e3a090]/20 text-[#e3a090]'}`}>{it.alteracoesFeitas ? 'Alterado' : 'Alterar'}</span>}
      <span className="block truncate text-white/70">{(it.comVideo || it.imagens[0]?.endsWith('.mp4')) && <span className="mr-1 rounded bg-white/15 px-1 text-[9px] font-semibold uppercase tracking-wider text-white">Vídeo</span>}{it.titulo}</span>
    </button>
  )
}

// ── Onde está cada item: por fazer → por agendar → agendado → publicado ──────
type Fase = 'fazer' | 'agendar' | 'agendado' | 'publicado'
const FASES: { k: Fase; nome: string; cor: string; dica: string }[] = [
  { k: 'fazer', nome: 'Por fazer', cor: '#8a8580', dica: 'Ainda sem imagens ou vídeo' },
  { k: 'agendar', nome: 'Por agendar', cor: '#d8be93', dica: 'Feito, falta agendar' },
  { k: 'agendado', nome: 'Agendado', cor: '#a3bfdb', dica: 'Já está no Instagram para sair' },
  { k: 'publicado', nome: 'Publicado', cor: '#a6cfa0', dica: 'Já saiu' },
]
const COR_FASE = Object.fromEntries(FASES.map(f => [f.k, f.cor])) as Record<Fase, string>
function faseDe(it: Item, marcado?: 'agendado' | 'publicado'): Fase {
  if (it.estado === 'publicado' || marcado === 'publicado') return 'publicado'
  if (marcado === 'agendado' || it.agendadoPara) return 'agendado'
  return it.estado === 'pronto' ? 'agendar' : 'fazer'
}

// Painel no topo: quanto há em cada fase no mês e o que vem a seguir
// Caixa «Para aprovar»: tudo o que já está feito e ainda não tem a decisão do Rui (ou que alterei depois de ele pedir).
function ParaAprovar({ itens, hoje, abrir, marcados }: { itens: Item[]; hoje: string; abrir: (it: Item) => void; marcados: Record<string, 'agendado' | 'publicado'> }) {
  const lista = itens.filter(i => i.tipo !== 'story-fixa' && i.tipo !== 'blog' && i.tipo !== 'newsletter' && i.data >= hoje && faseDe(i, marcados[i.id]) === 'agendar'
    && (i.decisao !== 'aprovado') && (i.decisao !== 'recusado' || !!i.alteracoesFeitas)).sort((a, b) => a.data.localeCompare(b.data))
  const espera = itens.filter(i => i.decisao === 'recusado' && !i.alteracoesFeitas).length
  const [todos, setTodos] = useState(false)
  if (!lista.length && !espera) return null
  const ver = todos ? lista : lista.slice(0, 12)
  const fmt = (d: string) => { const x = new Date(d + 'T12:00:00'); return `${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][x.getDay()]} ${x.getDate()}/${x.getMonth() + 1}` }
  return (
    <div className="cv-panel sm-bloco">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="sm-h3">Para aprovar <span>{lista.length}</span></h3>
          <p className="sm-sub">{lista.length === 1 ? 'Feito e à espera da tua decisão.' : 'Feitos e à espera da tua decisão.'}</p>
        </div>
        {espera > 0 && <p className="text-[12.5px] text-[#e3a090]">{espera} com alterações pedidas: diz-me «rever alterações»</p>}
      </div>
      {lista.length > 0 && (
        <div className="mt-4 grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {ver.map(it => {
            const f = it.imagens[0]; const vid = f && /\.(mp4|mov|webm)$/i.test(f)
            return (
              <button key={it.id} type="button" onClick={() => abrir(it)} className="group text-left rounded-[18px] border border-white/[0.07] bg-white/[0.035] overflow-hidden hover:border-[#d8be93]/60 transition-colors">
                <div className="relative aspect-[4/5] bg-black overflow-hidden">
                  {f && (vid ? <video src={`${f}#t=0.8`} preload="metadata" muted playsInline className="w-full h-full object-cover" />
                    : <img src={f} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform" />)}
                  {vid && <span className="absolute top-2 left-2 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">Vídeo</span>}
                  {it.alteracoesFeitas && <span className="absolute top-2 right-2 rounded bg-[#a3bfdb] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#0b1220]">Alterado</span>}
                </div>
                <div className="p-2.5">
                  <p className="text-[10px] uppercase tracking-[0.14em]" style={{ color: corMarca(contaDoItem(it)) }}>{fmt(it.data)} · {TIPO[it.tipo].nome}</p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-white/85 line-clamp-2">{it.titulo}</p>
                </div>
              </button>
            )
          })}
        </div>
      )}
      {lista.length > 12 && <button type="button" onClick={() => setTodos(v => !v)} className="cv-chip mt-3">{todos ? 'Ver menos' : `Ver as ${lista.length}`}</button>}
    </div>
  )
}

// Caixa «Para reutilizar»: stories já feitas que não foram aprovadas ou cujo dia passou sem saírem.
// Escolher um dia novo volta a pô-las no calendário (tabela social_datas).
function ParaReutilizar({ itens, hoje, abrir, marcados, mudarDia, marcar }: { itens: Item[]; hoje: string; abrir: (it: Item) => void; marcados: Record<string, 'agendado' | 'publicado'>
  mudarDia: (id: string, data: string) => Promise<boolean>; marcar: (id: string, e: 'agendado' | 'publicado' | null) => Promise<void> }) {
  const [dias, setDias] = useState<Record<string, string>>({})
  const [aGuardar, setAGuardar] = useState('')
  const [msg, setMsg] = useState('')
  const naoAprovada = (i: Item) => i.decisao === 'recusado' && !i.alteracoesFeitas
  const lista = itens.filter(i => i.tipo === 'story' && i.imagens.length > 0 && faseDe(i, marcados[i.id]) === 'agendar' && (i.data < hoje || naoAprovada(i)))
    .sort((a, b) => b.data.localeCompare(a.data))
  if (!lista.length && !msg) return null
  const dm = (d: string) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`
  const reutilizar = async (it: Item) => {
    const d = dias[it.id]
    if (!d || d < hoje) { setMsg('Escolhe um dia a partir de hoje.'); return }
    setAGuardar(it.id); setMsg('')
    setMsg(await mudarDia(it.id, d) ? `«${it.titulo}» passou para ${dm(d)}.` : 'Não consegui guardar o dia novo. Tenta outra vez.')
    setAGuardar('')
  }
  return (
    <div className="cv-panel sm-bloco">
      <h3 className="sm-h3">Para reutilizar <span>{lista.length}</span></h3>
      <p className="sm-sub">Stories já feitas que não saíram. Escolhe um dia novo e voltam ao calendário.</p>
      {msg && <p role="status" className="mt-2 text-[13px] text-[#d8be93]">{msg}</p>}
      <div className="mt-4 grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {lista.map(it => {
          const f = it.imagens[0]; const vid = /\.(mp4|mov|webm)$/i.test(f)
          return (
            <div key={it.id} className="flex flex-col rounded-[18px] border border-white/[0.07] bg-white/[0.035] overflow-hidden">
              <button type="button" onClick={() => abrir(it)} className="text-left">
                <div className="relative aspect-[4/5] bg-black overflow-hidden">
                  {vid ? <video src={`${f}#t=8`} preload="metadata" muted playsInline className="w-full h-full object-cover" />
                    : <img src={f} alt="" loading="lazy" className="w-full h-full object-cover" />}
                  {vid && <span className="absolute top-2 left-2 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">Vídeo</span>}
                </div>
                <div className="px-2.5 pt-2.5">
                  <p className="text-[12px]" style={{ color: corMarca(contaDoItem(it)) }}>{CONTA[contaDoItem(it)]}</p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-white/85 line-clamp-2">{it.titulo}</p>
                  <p className="mt-1 text-[12px] text-white/50">{naoAprovada(it) ? 'Não aprovada' : `Era para ${dm(it.data)}${it.decisao === 'aprovado' ? ', aprovada' : ''}`}</p>
                </div>
              </button>
              <div className="mt-auto flex flex-col gap-2 p-2.5">
                <input type="date" min={hoje} value={dias[it.id] ?? ''} onChange={e => setDias(x => ({ ...x, [it.id]: e.target.value }))} aria-label={`Dia novo para ${it.titulo}`}
                  className="w-full min-w-0 rounded-lg border border-white/15 bg-white/[0.04] px-2 py-1.5 text-[12.5px] text-white [color-scheme:dark]" />
                <button type="button" disabled={!dias[it.id] || aGuardar === it.id} onClick={() => reutilizar(it)} className="rounded-full bg-[#d8be93] px-3 py-1.5 text-[12.5px] font-semibold text-[#17130e] disabled:opacity-35">{aGuardar === it.id ? 'A guardar…' : 'Reutilizar'}</button>
                <button type="button" onClick={() => marcar(it.id, 'publicado')} className="text-[12px] text-white/50 underline underline-offset-4 hover:text-white">Já publiquei</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Painel({ itens, hoje, filtro, setFiltro, abrir, marcados }: { itens: Item[]; hoje: string; filtro: Fase | null; setFiltro: (f: Fase | null) => void; abrir: (it: Item) => void; marcados: Record<string, 'agendado' | 'publicado'> }) {
  const por = (f: Fase) => itens.filter(i => faseDe(i, marcados[i.id]) === f).sort((a, b) => a.data.localeCompare(b.data))
  const total = itens.length || 1
  return (
    <div className="cv-panel sm-bloco">
      <h3 className="sm-h3">Estado do mês</h3>
      <p className="sm-sub">Clica num estado para o veres no calendário.</p>
      <div className="sm-barra" aria-hidden>
        {FASES.filter(f => por(f.k).length).map(f => <i key={f.k} style={{ flexGrow: por(f.k).length, '--c': f.cor } as React.CSSProperties} />)}
      </div>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {FASES.map(f => {
          const lista = por(f.k)
          const ativo = filtro === f.k
          const prox = f.k === 'publicado' ? [...lista].reverse() : lista.filter(i => i.data >= hoje).concat(lista.filter(i => i.data < hoje))
          const atrasados = f.k !== 'publicado' && f.k !== 'agendado' ? lista.filter(i => i.data < hoje).length : 0
          return (
            <div key={f.k} className={`min-w-0 rounded-[18px] border p-4 transition-colors ${ativo ? 'bg-white/[0.08]' : 'bg-white/[0.035] hover:bg-white/[0.06]'}`}
              style={{ borderColor: ativo ? f.cor : 'rgba(255,255,255,.08)' }}>
              <button type="button" aria-pressed={ativo} onClick={() => setFiltro(ativo ? null : f.k)} className="w-full text-left">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-[13px] text-white/75"><i className="w-2 h-2 rounded-full" style={{ background: f.cor }} />{f.nome}</span>
                  <span className="w-7 h-7 rounded-full border border-white/10 grid place-items-center text-[12px] text-white/60">{ativo ? '✕' : '→'}</span>
                </div>
                <p className="mt-2 flex items-center gap-3 text-[34px] leading-none font-semibold text-white tabular-nums">{lista.length}<span className="rounded-full bg-white/[0.06] px-2 py-1 text-[12px] font-medium leading-none" style={{ color: f.cor }}>{Math.round((lista.length / total) * 100)}%</span></p>
                <p className="mt-1 text-[11px] text-white/40">{atrasados ? <span className="text-[#e3a090]">{atrasados} com a data já passada</span> : f.dica}</p>
              </button>
              <div className="mt-3 flex flex-col gap-1 border-t border-white/[0.06] pt-2">
                {prox.slice(0, 4).map(i => (
                  <button key={i.id} type="button" onClick={() => abrir(i)} className="flex items-baseline gap-2 text-left text-[12px] text-white/70 hover:text-white truncate">
                    <span className="shrink-0 tabular-nums text-[11px] text-white/45">{i.data.slice(8)}/{i.data.slice(5, 7)}</span>
                    <span className="truncate">{TIPO[i.tipo].nome} · {i.titulo}</span>
                  </button>
                ))}
                {lista.length > 4 && <span className="text-[11px] text-white/35">+ {lista.length - 4}</span>}
                {!lista.length && <span className="text-[12px] text-white/30">Nada aqui.</span>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Pré-visualização: carrossel 4:5 com setas, story/reel 9:16
function Previa({ it }: { it: Item }) {
  const [i, setI] = useState(0)
  const vertical = it.tipo === 'story' || it.tipo === 'story-fixa' || it.tipo === 'reel'
  const img = it.imagens[i]
  if (!it.imagens.length) {
    const txt = it.post?.gancho || it.texto || it.guiaoMes?.titulo || it.titulo
    return (
      <div className="mx-auto w-full max-w-[260px] rounded-[18px] border border-dashed border-white/15 bg-white/[0.03] flex flex-col items-center justify-center text-center p-5" style={{ aspectRatio: vertical || it.tipo === 'video-mes' ? '9 / 16' : '4 / 5' }}>
        <p className="text-[10px] tracking-[0.25em] uppercase text-white/35 mb-3">Sem imagens ainda</p>
        <p className="text-[14px] text-white/75 leading-snug">{txt}</p>
      </div>
    )
  }
  return (
    <div className="mx-auto w-full" style={{ maxWidth: vertical ? 260 : 380 }}>
      <div className="relative rounded-[14px] overflow-hidden bg-black border border-white/10" style={{ aspectRatio: vertical && it.tipo !== 'reel' ? '9 / 16' : '4 / 5' }}>
        {img.endsWith('.mp4')
          ? <video src={`${img}#t=0.8`} controls playsInline preload="metadata" className="absolute inset-0 w-full h-full object-cover" />
          : <img src={img} alt={`Imagem ${i + 1} de ${it.imagens.length}`} className="absolute inset-0 w-full h-full object-cover" />}
        {it.imagens.length > 1 && <>
          <span className="absolute top-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white/80">{i + 1}/{it.imagens.length}</span>
          {i > 0 && <button type="button" onClick={() => setI(i - 1)} aria-label="Anterior" className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white">‹</button>}
          {i < it.imagens.length - 1 && <button type="button" onClick={() => setI(i + 1)} aria-label="Seguinte" className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white">›</button>}
        </>}
      </div>
      {it.imagens.length > 1 && (
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {it.imagens.map((src, k) => (
            <button key={src} type="button" onClick={() => setI(k)} className={`shrink-0 w-11 rounded overflow-hidden border ${k === i ? 'border-[#d8be93]' : 'border-white/10 opacity-60'}`} style={{ aspectRatio: '4 / 5' }}>
              {src.endsWith('.mp4') ? <video src={`${src}#t=0.8`} muted preload="metadata" className="w-full h-full object-cover" /> : <img src={src} alt="" className="w-full h-full object-cover" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10.5px] font-semibold tracking-[0.25em] uppercase text-[#d8be93]/80 mb-1.5">{titulo}</p>
      <div className="text-[14px] text-white/75 leading-relaxed">{children}</div>
    </div>
  )
}

// Blog: o Rui aprova aqui; depois eu publico no site (Hostinger), faço a story com link e marco como publicado.
function AprovarBlog({ it }: { it: Item }) {
  const [ok, setOk] = useState(!!it.aprovado)
  const [a, setA] = useState(false)
  const mudar = async (aprovar: boolean) => {
    setA(true)
    const r = await fetch(`/api/blog-articles/${it.artigoId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved_at: aprovar ? new Date().toISOString() : null }) }).catch(() => null)
    if (r?.ok) setOk(aprovar)
    setA(false)
  }
  return (
    <Bloco titulo="Aprovação">
      {ok ? <>
        <p className="text-[#a6cfa0]">Aprovado. Eu publico no site no dia marcado e faço a story com o link.</p>
        <button type="button" disabled={a} onClick={() => mudar(false)} className="mt-2 text-[11px] text-white/45 underline underline-offset-4">Anular aprovação</button>
      </> : <>
        <p>Lê o artigo em baixo. Se estiver bem, aprova e eu trato do resto (site, fotos, agendamento e story).</p>
        <button type="button" disabled={a} onClick={() => mudar(true)}
          className="mt-3 rounded-full border border-[#a6cfa0]/60 px-5 py-2 text-[11px] font-semibold tracking-[0.18em] uppercase text-[#a6cfa0] hover:bg-[#a6cfa0]/10 disabled:opacity-50">
          {a ? 'A guardar…' : 'Aprovar artigo'}
        </button>
      </>}
    </Bloco>
  )
}

// Stories do podcast: o Rui aprova aqui; eu agendo no Instagram da RL às 10:00 ou às 15:00, com música a condizer.
// Aprovar / Não aprovar (com as alterações que o Rui quer). Grava em social_aprovacoes.
function Decisao({ it }: { it: Item }) {
  const router = useRouter()
  const [dec, setDec] = useState<'aprovado' | 'recusado' | null>(it.decisao ?? null)
  const [txt, setTxt] = useState(it.alteracoes ?? '')
  const [escrever, setEscrever] = useState(false)
  const [a, setA] = useState(false)
  const [msg, setMsg] = useState('')
  const guardar = async (d: 'aprovado' | 'recusado' | null, alteracoes?: string) => {
    if (d === 'recusado' && !alteracoes?.trim()) { setMsg('Escreve o que queres mudar.'); return }
    setA(true); setMsg('')
    const r = await fetch('/api/social-aprovacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_id: it.id, decisao: d, alteracoes }) }).then(r => r.json()).catch(() => null)
    if (r?.ok) { setDec(d); setEscrever(false); if (d !== 'recusado') setTxt(''); router.refresh() } else setMsg(r?.error ?? 'Não consegui guardar.')
    setA(false)
  }
  const quando = it.agendadoPara ? new Date(it.agendadoPara) : null
  const BT = 'rounded-full px-6 py-2.5 text-[11.5px] font-semibold tracking-[0.18em] uppercase disabled:opacity-40 transition-colors'
  return (
    <div>
      <p className="text-[10.5px] font-semibold tracking-[0.25em] uppercase text-[#d8be93]/80">A tua decisão</p>
      {quando && <p className="mt-2 text-[14px] text-[#a6cfa0]">Agendada para {quando.getDate()} de {MESES[quando.getMonth()]} às {String(quando.getHours()).padStart(2, '0')}:{String(quando.getMinutes()).padStart(2, '0')}{it.musica ? `, com «${it.musica}»` : ''}.</p>}
      {dec === 'aprovado' && !escrever && <p className="mt-2 text-[15px] text-[#a6cfa0]">Aprovado.{it.aprovavel && !quando ? ' Sem música, eu agendo-a no Instagram da RL (10:00 ou 15:00); com música, faço o vídeo e agendas tu.' : ' Pronto para agendar.'}</p>}
      {dec === 'recusado' && !escrever && (
        <div className="mt-2 rounded-xl border border-[#e3a090]/30 bg-[#e3a090]/[0.06] p-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.15em] text-[#e3a090]">{it.alteracoesFeitas ? 'Alterações feitas: vê de novo' : 'Não aprovado: alterações pedidas'}</p>
          <p className="mt-1 whitespace-pre-line text-[14px] text-white/85">{txt}</p>
          {it.resposta && <p className="mt-2 border-t border-white/10 pt-2 whitespace-pre-line text-[13.5px] text-[#a3bfdb]"><b className="font-semibold">Resposta:</b> {it.resposta}</p>}
        </div>
      )}
      {escrever && (
        <div className="mt-3">
          <textarea value={txt} onChange={e => setTxt(e.target.value)} rows={4} autoFocus placeholder="O que queres mudar? Ex.: tira a frase do fim, usa outra foto, o título mais curto…"
            className="w-full rounded-xl border border-white/15 bg-white/[0.04] p-3 text-[14px] text-white placeholder:text-white/30 outline-none focus:border-[#e3a090]/60" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" disabled={a} onClick={() => guardar('recusado', txt)} className={`${BT} bg-[#e3a090] text-[#1a0f0f] hover:bg-[#edb3a5]`}>{a ? 'A guardar…' : 'Enviar alterações'}</button>
            <button type="button" disabled={a} onClick={() => { setEscrever(false); setTxt(it.alteracoes ?? '') }} className={`${BT} border border-white/20 text-white/70`}>Cancelar</button>
          </div>
        </div>
      )}
      {!escrever && (
        <div className="mt-3 flex flex-wrap gap-2">
          {dec !== 'aprovado' && <button type="button" disabled={a} onClick={() => guardar('aprovado')} className={`${BT} bg-[#a6cfa0] text-[#0b1a10] hover:bg-[#b9dcb4]`}>✓ Aprovar</button>}
          <button type="button" disabled={a} onClick={() => setEscrever(true)} className={`${BT} border border-[#e3a090]/60 text-[#e3a090] hover:bg-[#e3a090]/10`}>{dec === 'recusado' ? 'Editar alterações' : '✕ Não aprovar'}</button>
          {dec && <button type="button" disabled={a} onClick={() => guardar(null)} className="px-2 text-[11px] text-white/45 underline underline-offset-4">Limpar decisão</button>}
        </div>
      )}
      {msg && <p className="mt-2 text-[13px] text-[#e3a090]">{msg}</p>}
    </div>
  )
}

// ── Vídeo de 15 s com música (stories que são só imagem) ─────────────────────
// O Rui ouve a música (YouTube), marca onde começa e carrega em «Fazer vídeo».
// O vídeo é feito no PC (story_video/fazer_videos.py) e aparece aqui para descarregar.
type Musica = { id: string; youtube_id: string; titulo: string | null; autor: string | null; livre: boolean | null; nota: string | null }
type PedidoVideo = { item_id: string; musica_id: string | null; inicio_seg: number; duracao_seg?: number | null; estado: string; video_url: string | null; erro: string | null }
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const deMmss = (t: string) => { const p = t.trim().split(':').map(Number); if (p.some(isNaN)) return 0; return p.length === 2 ? p[0] * 60 + p[1] : p[0] }

// Música sugerida (da biblioteca), com «Usar esta» quando há seletor de música.
function SugestaoMusica({ it, usar }: { it: Item; usar?: (s: Sugestao) => void }) {
  const [a, b] = sugerirMusica(it)
  return (
    <div className="rounded-xl border border-[#d8be93]/25 bg-[#d8be93]/[0.05] p-3">
      <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#d8be93]/85">Música sugerida</p>
      {[a, b].map((x, i) => (
        <div key={x.titulo} className={`flex flex-wrap items-start gap-x-3 gap-y-1 ${i ? 'mt-2 pt-2 border-t border-white/5' : 'mt-1.5'}`}>
          <div className="min-w-0 flex-1">
            <p className={`text-[14px] ${i ? 'text-white/70' : 'text-white'}`}>{i ? 'Alternativa: ' : ''}<b className="font-semibold">{x.titulo}</b> <span className="text-white/45">· {x.autor}</span>{x.inicio && <span className="text-[#d8be93]/80"> · a partir de {x.inicio}</span>}</p>
            <p className="text-[12.5px] text-white/50 leading-snug">{x.porque}{!x.inicio && ' Começa no refrão.'}</p>
          </div>
          {usar && <button type="button" onClick={() => usar(x)} className="shrink-0 rounded-full border border-[#d8be93]/50 px-3 py-1 text-[10px] font-semibold tracking-[0.15em] uppercase text-[#d8be93] hover:bg-[#d8be93]/10">Usar esta</button>}
        </div>
      ))}
    </div>
  )
}

function VideoMusica({ it, fonte }: { it: Item; fonte?: string }) {
  const imagem = fonte ?? it.imagens.find(f => !/\.(mp4|mov|webm)$/i.test(f))
  const deVideo = !!imagem && /\.(mp4|mov|webm)$/i.test(imagem)
  const [musicas, setMusicas] = useState<Musica[]>([])
  const [pedido, setPedido] = useState<PedidoVideo | null>(null)
  const [sel, setSel] = useState<string>('')
  const [inicio, setInicio] = useState('0:00')
  const [fim, setFim] = useState('')
  const [durVideo, setDurVideo] = useState(0)
  const [agora, setAgora] = useState(0)
  const [tocar, setTocar] = useState(0)
  const [link, setLink] = useState('')
  const [msg, setMsg] = useState('')
  const [a, setA] = useState(false)
  useEffect(() => {
    fetch('/api/social-musicas').then(r => r.json()).then(j => setMusicas(j.musicas ?? [])).catch(() => {})
    fetch(`/api/social-videos?item_id=${encodeURIComponent(it.id)}`).then(r => r.json()).then(j => {
      if (j.pedido) {
        setPedido(j.pedido); if (j.pedido.musica_id) setSel(j.pedido.musica_id)
        const i0 = Number(j.pedido.inicio_seg) || 0; setInicio(mmss(i0))
        if (Number(j.pedido.duracao_seg) > 0) setFim(mmss(i0 + Number(j.pedido.duracao_seg)))
      }
    }).catch(() => {})
  }, [it.id])
  // tempo atual do leitor do YouTube (mensagens infoDelivery)
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (!String(e.origin).includes('youtube')) return
      try { const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; const t = d?.info?.currentTime; if (typeof t === 'number') setAgora(t) } catch {}
    }
    window.addEventListener('message', f); return () => window.removeEventListener('message', f)
  }, [])
  // duração do vídeo (quando a fonte é um vídeo nosso), para sugerir o fim do intervalo
  useEffect(() => {
    if (!deVideo || !imagem) return
    const v = document.createElement('video'); v.preload = 'metadata'; v.src = imagem
    v.onloadedmetadata = () => setDurVideo(Math.round(v.duration || 0))
  }, [deVideo, imagem])
  if (!imagem) return null
  const usarSugestao = (x: Sugestao) => {
    const achada = musicas.find(y => (y.titulo ?? '').toLowerCase() === x.titulo.toLowerCase())
    if (!achada) { setMsg(`«${x.titulo}» não está na biblioteca: cola o link do YouTube em baixo.`); return }
    setSel(achada.id); setTocar(0); setMsg('')
    if (x.inicio) { setInicio(x.inicio); setFim('') }
  }
  const m = musicas.find(x => x.id === sel)
  const ini = deMmss(inicio)
  const alvo = deVideo ? (durVideo || 15) : 15
  const fimS = fim.trim() ? deMmss(fim) : ini + alvo
  const total = Math.round(fimS - ini)
  const totalOk = total >= 3 && total <= 90
  const juntar = async () => {
    if (!link.trim()) return
    setA(true); setMsg('')
    const r = await fetch('/api/social-musicas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: link }) }).then(r => r.json()).catch(() => null)
    if (r?.ok) { setMusicas(l => [r.musica, ...l.filter(x => x.id !== r.musica.id)]); setSel(r.musica.id); setLink('') } else setMsg(r?.error ?? 'Não consegui juntar a música.')
    setA(false)
  }
  const fazer = async () => {
    if (!m) return
    if (!totalOk) { setMsg('O intervalo tem de ter entre 3 e 90 segundos.'); return }
    setA(true); setMsg('')
    const r = await fetch('/api/social-videos', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_id: it.id, imagem, musica_id: m.id, inicio_seg: ini, duracao_seg: total }) }).then(r => r.json()).catch(() => null)
    if (r?.ok) setPedido(r.pedido); else setMsg(r?.error ?? 'Não consegui guardar o pedido.')
    setA(false)
  }
  const corLivre = (l: boolean | null) => l === true ? 'text-[#a6cfa0] border-[#a6cfa0]/40' : l === false ? 'text-[#e3a090] border-[#e3a090]/40' : 'text-white/45 border-white/15'
  const txtLivre = (l: boolean | null) => l === true ? 'Livre' : l === false ? 'Com direitos' : 'Por verificar'
  return (
    <div className="mt-4">
      <div className="text-[14px] text-white/75 leading-relaxed">
        <div className="mb-4"><SugestaoMusica it={it} usar={usarSugestao} /></div>
        <p>Escolhe a música, ouve, marca onde começa e carrega em <b className="text-white">Fazer vídeo</b>. {deVideo ? 'Marca o início e o fim do intervalo: eu junto esse pedaço de música ao vídeo (os cliques ficam baixinhos por baixo).' : 'Marca o início e o fim do intervalo: eu faço o vídeo com a imagem desta story e esse pedaço de música.'}</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <div>
            <p className="text-[10.5px] tracking-[0.2em] uppercase text-white/40 mb-2">Biblioteca ({musicas.length})</p>
            <div className="max-h-[260px] overflow-y-auto rounded-xl border border-white/10 divide-y divide-white/5">
              {musicas.length === 0 && <p className="p-3 text-[13px] text-white/40">Ainda não há músicas. Cola um link do YouTube em baixo.</p>}
              {musicas.map(x => (
                <button key={x.id} type="button" onClick={() => { setSel(x.id); setTocar(0) }}
                  className={`w-full text-left p-2.5 flex items-start gap-2 ${sel === x.id ? 'bg-[#d8be93]/10' : 'hover:bg-white/[0.04]'}`}>
                  <img src={`https://i.ytimg.com/vi/${x.youtube_id}/default.jpg`} alt="" className="w-12 h-9 rounded object-cover shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-[13px] text-white/85 leading-snug truncate">{x.titulo ?? x.youtube_id}</span>
                    <span className="block text-[11px] text-white/40 truncate">{x.autor}</span>
                  </span>
                  <span className={`ml-auto shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] tracking-[0.12em] uppercase ${corLivre(x.livre)}`}>{txtLivre(x.livre)}</span>
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input value={link} onChange={e => setLink(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') juntar() }} placeholder="Link do YouTube"
                className="min-w-0 flex-1 rounded-full bg-white/[0.04] border border-white/15 px-3 py-1.5 text-[12.5px] text-white placeholder:text-white/30" />
              <button type="button" disabled={a} onClick={juntar} className="rounded-full border border-[#d8be93]/50 px-3 py-1.5 text-[10.5px] font-semibold tracking-[0.15em] uppercase text-[#d8be93] disabled:opacity-50">Juntar</button>
            </div>
          </div>

          <div>
            {m ? <>
              <div className="aspect-video overflow-hidden rounded-xl border border-white/10 bg-black">
                <iframe key={`${m.youtube_id}-${tocar}`} className="w-full h-full" allow="autoplay; encrypted-media"
                  src={`https://www.youtube.com/embed/${m.youtube_id}?enablejsapi=1&rel=0${tocar ? `&autoplay=1&start=${Math.floor(ini)}&end=${Math.ceil(fimS)}` : ''}`}
                  onLoad={e => { const w = (e.target as HTMLIFrameElement).contentWindow; const ping = () => w?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'); ping(); setTimeout(ping, 800) }} />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <p className="text-[9.5px] tracking-[0.2em] uppercase text-white/40">Início</p>
                  <input value={inicio} onChange={e => setInicio(e.target.value)} className="mt-1 w-full bg-transparent text-[20px] text-white outline-none" />
                  <button type="button" onClick={() => setInicio(mmss(agora))} className="mt-1 text-[10.5px] tracking-[0.1em] uppercase text-[#d8be93]/80">Usar {mmss(agora)}</button>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <p className="text-[9.5px] tracking-[0.2em] uppercase text-white/40">Fim</p>
                  <input value={fim.trim() ? fim : mmss(fimS)} onChange={e => setFim(e.target.value)} className="mt-1 w-full bg-transparent text-[20px] text-white outline-none" />
                  <button type="button" onClick={() => setFim(mmss(agora))} className="mt-1 text-[10.5px] tracking-[0.1em] uppercase text-[#d8be93]/80">Usar {mmss(agora)}</button>
                </div>
                <div className={`rounded-xl border p-2.5 ${totalOk ? 'border-[#d8be93]/40 bg-[#d8be93]/[0.06]' : 'border-[#e3a090]/50 bg-[#e3a090]/[0.06]'}`}>
                  <p className="text-[9.5px] tracking-[0.2em] uppercase text-white/40">Total</p>
                  <p className={`mt-1 text-[20px] ${totalOk ? 'text-[#d8be93]' : 'text-[#e3a090]'}`}>{total} s</p>
                  {deVideo && durVideo > 0 && <button type="button" onClick={() => setFim(mmss(ini + durVideo))} className="mt-1 text-[10.5px] tracking-[0.1em] uppercase text-white/55">Igual ao vídeo ({durVideo} s)</button>}
                </div>
              </div>
              {deVideo && durVideo > 0 && totalOk && total !== durVideo && (
                <p className="mt-2 text-[12px] text-white/50">{total < durVideo ? `O vídeo tem ${durVideo} s: a música acaba ${durVideo - total} s antes e desvanece; o resto fica só com os cliques.` : `O vídeo tem ${durVideo} s: corto a música no fim do vídeo.`}</p>
              )}
              <button type="button" onClick={() => setTocar(t => t + 1)} className="mt-2 rounded-full border border-white/20 px-3 py-1 text-[10.5px] tracking-[0.12em] uppercase text-white/70">▶ Ouvir o intervalo ({total} s)</button>
              {m.livre === false && <p className="mt-2 text-[12.5px] text-[#e3a090]/85">Música com direitos comerciais: o Instagram pode silenciar o vídeo ou dar aviso à conta.</p>}
              <button type="button" disabled={a} onClick={fazer}
                className="mt-3 rounded-full border border-[#a6cfa0]/60 px-5 py-2 text-[11px] font-semibold tracking-[0.18em] uppercase text-[#a6cfa0] hover:bg-[#a6cfa0]/10 disabled:opacity-40">
                {a ? 'A guardar…' : pedido ? 'Refazer vídeo' : 'Fazer vídeo'}
              </button>
            </> : <p className="text-[13px] text-white/40">Escolhe uma música da biblioteca para a ouvir aqui.</p>}
          </div>
        </div>

        {msg && <p className="mt-3 text-[13px] text-[#e3a090]">{msg}</p>}
        {pedido && (
          <div className="mt-4 rounded-xl border border-white/10 p-3">
            {pedido.estado === 'feito' && pedido.video_url ? <>
              <p className="text-[#a6cfa0] text-[13px] mb-2">Vídeo pronto.</p>
              <video src={pedido.video_url} controls playsInline className="w-[200px] rounded-lg border border-white/10" />
              <a href={pedido.video_url} download className="mt-2 inline-block text-[12px] text-[#d8be93] underline underline-offset-4">Descarregar o vídeo</a>
            </> : pedido.estado === 'erro' ? <p className="text-[13px] text-[#e3a090]">{pedido.erro || 'Não consegui fazer este vídeo.'}</p>
            : <p className="text-[13px] text-[#d8be93]">Pedido guardado: {musicas.find(x => x.id === pedido.musica_id)?.titulo ?? 'música'} de {mmss(Number(pedido.inicio_seg) || 0)} a {mmss((Number(pedido.inicio_seg) || 0) + (Number(pedido.duracao_seg) || 15))}. Faço o vídeo e ele aparece aqui.</p>}
          </div>
        )}
      </div>
    </div>
  )
}

const CARD = 'rounded-[22px] border border-white/[0.07] bg-white/[0.035] p-5'
const dl = (u: string) => (u.includes('supabase.co/storage') ? `${u}?download=` : u)

// Estado em pílula segmentada: Por fazer · Por agendar · Agendado · Publicado
function Fases({ it, marcado, marcar }: { it: Item; marcado?: 'agendado' | 'publicado'; marcar: (id: string, e: 'agendado' | 'publicado' | null) => Promise<void> }) {
  const [a, setA] = useState(false)
  const atual = faseDe(it, marcado)
  const podeMarcar = it.tipo !== 'story-fixa' || it.imagens.length > 0
  const ir = async (f: Fase) => {
    if (!podeMarcar || a || f === atual) return
    setA(true); await marcar(it.id, f === 'agendado' || f === 'publicado' ? f : null); setA(false)
  }
  return (
    <div className={`flex w-full rounded-full bg-white/[0.05] border border-white/[0.08] p-1 ${a ? 'opacity-60' : ''}`}>
      {FASES.map(f => {
        const on = f.k === atual
        const fixa = (f.k === 'fazer' || f.k === 'agendar') && !on // estas dependem do conteúdo; clicar = voltar atrás
        return (
          <button key={f.k} type="button" disabled={!podeMarcar || (fixa && !marcado)} onClick={() => ir(f.k)}
            className="flex-1 rounded-full px-2 py-2 text-[11px] sm:text-[12px] font-semibold tracking-[0.08em] transition-colors disabled:cursor-default"
            style={on ? { background: f.cor, color: '#17130e' } : { color: 'rgba(255,255,255,.55)' }}>
            {f.nome}
          </button>
        )
      })}
    </div>
  )
}

function Detalhe({ it, fechar, marcado, marcar }: { it: Item; fechar: () => void; marcado?: 'agendado' | 'publicado'; marcar: (id: string, e: 'agendado' | 'publicado' | null) => Promise<void> }) {
  const t = TIPO[it.tipo]
  const p = it.post
  const g = it.guiaoMes
  const data = it.data ? deIso(it.data) : null
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar() }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [fechar])
  const video = it.imagens.find(f => f.endsWith('.mp4'))
  const imagens = it.imagens.filter(f => !f.endsWith('.mp4'))
  const historia = it.tipo === 'story' || it.tipo === 'story-fixa'
  // vídeo feito por nós (ficheiro em /public) sem música: também se pode escolher a música aqui
  const videoBase = it.imagens.find(f => /\.mp4$/i.test(f) && f.startsWith('/'))
  const fonteMusica = historia && imagens.length > 0 ? imagens[0] : videoBase
  const podeVideoMusica = it.estado !== 'publicado' && !!fonteMusica && (fonteMusica !== videoBase || !marcado)
  const fase = faseDe(it, marcado)
  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-black/70 backdrop-blur-sm" onClick={fechar}>
      <aside className="sm-gaveta h-full w-full max-w-[980px] overflow-y-auto bg-[#17130e] border-l border-white/10 p-5 sm:p-8" onClick={e => e.stopPropagation()}>
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] tracking-[0.2em] uppercase text-white/45">
              {data ? `${DIAS[(data.getDay() + 6) % 7]} ${data.getDate()} de ${MESES[data.getMonth()]}${it.aproximada ? ' (data prevista)' : ''}` : 'Sem dia marcado'}
            </p>
            <h3 className="mt-2 text-[28px] sm:text-[30px] font-semibold leading-[1.15] text-white">{it.titulo}</h3>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full px-3 py-1 text-[11px] font-semibold tracking-[0.15em] uppercase" style={{ color: t.cor, border: `1px solid ${t.cor}66` }}>{t.nome}</span>
              <span className="rounded-full px-3 py-1 text-[11px] tracking-[0.15em] uppercase" style={{ color: corMarca(contaDoItem(it)), border: `1px solid ${corMarca(contaDoItem(it))}66` }}>{CONTA[contaDoItem(it)]}</span>
              {p?.apareces && it.tipo === 'reel' && <span className="text-[12px] text-white/45">{p.apareces === 'não' ? 'não apareces' : p.apareces} · {p.duracao}</span>}
              {p?.sugestao && <span className="rounded-full border border-dashed border-white/30 px-3 py-1 text-[11px] tracking-[0.15em] uppercase text-white/70">Sugestão por aprovar</span>}
            </div>
          </div>
          <button type="button" onClick={fechar} aria-label="Fechar" className="shrink-0 w-11 h-11 rounded-full border border-white/15 text-white/70 hover:text-white">✕</button>
        </div>

        {it.data && <div className="mt-5"><Fases it={it} marcado={marcado} marcar={marcar} /></div>}
        {it.tipo !== 'blog' && it.tipo !== 'newsletter' && it.estado !== 'publicado' && marcado !== 'publicado' && (
          <div className={`mt-4 ${CARD}`}><Decisao key={`dc-${it.id}`} it={it} /></div>
        )}

        {/* Destaque: o ficheiro para publicar */}
        <div className={`mt-5 ${CARD} grid gap-6 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] items-start`}>
          <Previa key={it.id} it={it} />
          <div className="flex flex-col gap-4">
            {video ? (
              <div className="rounded-[18px] border border-[#a6cfa0]/35 bg-[#a6cfa0]/[0.07] p-5">
                <p className="text-[10.5px] font-semibold tracking-[0.25em] uppercase text-[#a6cfa0]">Vídeo pronto para publicar</p>
                <p className="mt-2 text-[22px] font-semibold text-white leading-tight">{it.comVideo ? `Story em vídeo com música${it.musica ? ` («${it.musica}»)` : ''}` : 'Vídeo final'}</p>
                <p className="mt-1 text-[13px] text-white/55">Descarrega, agenda no Instagram{it.conta === 'empresa' ? ' da RL' : ''} e marca «Agendado» em cima.</p>
                <a href={dl(video)} download className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#a6cfa0] px-6 py-3 text-[12px] font-bold tracking-[0.18em] uppercase text-[#17130e] hover:brightness-110">↓ Descarregar vídeo</a>
              </div>
            ) : imagens.length > 0 ? (
              <div className="rounded-[18px] border border-[#d8be93]/30 bg-[#d8be93]/[0.06] p-5">
                <p className="text-[10.5px] font-semibold tracking-[0.25em] uppercase text-[#d8be93]">{imagens.length > 1 ? `${imagens.length} imagens prontas` : 'Imagem pronta'}</p>
                <p className="mt-1 text-[13px] text-white/55">{historia ? 'Podes publicar só a imagem ou fazer um vídeo com música em baixo.' : 'Descarrega e agenda no Instagram.'}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {imagens.map((f, k) => <a key={f} href={dl(f)} download className="inline-flex items-center gap-2 rounded-full bg-[#d8be93] px-5 py-2.5 text-[11px] font-bold tracking-[0.16em] uppercase text-[#17130e] hover:brightness-110">↓ {imagens.length > 1 ? `Imagem ${k + 1}` : 'Descarregar imagem'}</a>)}
                </div>
              </div>
            ) : (
              <div className="rounded-[18px] border border-dashed border-white/15 p-5">
                <p className="text-[10.5px] font-semibold tracking-[0.25em] uppercase text-white/45">Ainda por fazer</p>
                <p className="mt-1 text-[13px] text-white/55">Sem imagem nem vídeo. Pede-me «faz este» e eu preparo-o.</p>
              </div>
            )}
            {fase === 'agendado' && it.agendadoPara && <p className="text-[13px] text-[#a3bfdb]">Agendado para {new Date(it.agendadoPara).toLocaleString('pt-PT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.</p>}
            {it.texto && <Bloco titulo={it.tipo === 'story-fixa' ? 'O que publicar' : it.tipo === 'newsletter' ? 'Introdução' : it.tipo === 'blog' ? 'Resumo' : 'Nas stories'}><p className="whitespace-pre-line">{it.texto}</p></Bloco>}
            {p && it.tipo !== 'story' && p.legenda && (
              <Bloco titulo="Legenda">
                <p className="whitespace-pre-line">{p.legenda}</p>
                <div className="mt-2"><Copiar texto={p.legenda} /></div>
              </Bloco>
            )}
          </div>
        </div>

        {/* Aprovações */}
        {it.tipo === 'blog' && it.artigoId && it.estado !== 'publicado' && (
          <div className={`mt-4 ${CARD}`}><AprovarBlog it={it} /></div>
        )}

        {/* Plano do post */}
        {p && it.tipo !== 'story' && (p.gancho || p.cta || p.guiao?.length > 0 || p.visual || p.nota) && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {(p.gancho || p.cta) && <div className={`${CARD} flex flex-col gap-4`}>
              {p.gancho && <Bloco titulo="Gancho">{p.gancho}</Bloco>}
              {p.cta && <Bloco titulo="Chamada à ação">{p.cta}</Bloco>}
            </div>}
            {p.guiao?.length > 0 && <div className={CARD}>
              <Bloco titulo={p.serie === 'Conversa' ? 'Perguntas para responder (à tua maneira)' : p.tipo === 'carrossel' ? 'Slides' : 'Guião'}>
                <ol className="list-decimal pl-5 space-y-1">{p.guiao.map((l, k) => <li key={k}>{l}</li>)}</ol>
              </Bloco>
            </div>}
            {p.visual && <div className={CARD}><Bloco titulo="Visual">{p.visual}</Bloco></div>}
            {p.nota && <div className={CARD}><Bloco titulo="Nota">{p.nota}</Bloco></div>}
          </div>
        )}
        {g && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className={CARD}><Bloco titulo="Notas de gravação">{g.nota}</Bloco></div>
            <div className={CARD}><Bloco titulo="Teleponto"><div className="space-y-2">{g.teleponto.map((par, k) => <p key={k}>{par.label && <b className="text-white">{par.label} </b>}{par.text}</p>)}</div></Bloco></div>
          </div>
        )}

        {/* Música sugerida para o que se publica com música no Instagram (quando não há o seletor em baixo) */}
        {!podeVideoMusica && (it.tipo === 'reel' || it.tipo === 'story' || it.tipo === 'carrossel' || it.tipo === 'foto') && it.estado !== 'publicado' && (
          <div className="mt-4"><SugestaoMusica it={it} /></div>
        )}

        {/* Vídeo com música (fechado se o vídeo já está feito) */}
        {podeVideoMusica && (
          <details className={`mt-4 ${CARD} group`} open={!it.comVideo || fonteMusica === videoBase}>
            <summary className="cursor-pointer list-none flex items-center justify-between">
              <span className="text-[10.5px] font-semibold tracking-[0.25em] uppercase text-[#d8be93]/80">{fonteMusica === videoBase && !(historia && imagens.length) ? 'Escolher a música do vídeo' : it.comVideo ? 'Refazer o vídeo com outra música' : 'Fazer vídeo de 15 s com música'}</span>
              <span className="w-8 h-8 rounded-full border border-white/10 grid place-items-center text-white/60 group-open:rotate-90 transition-transform">→</span>
            </summary>
            <VideoMusica key={`vm-${it.id}`} it={it} fonte={fonteMusica} />
          </details>
        )}

        {it.tipo === 'blog' && it.corpo && (
          <div className={`mt-4 ${CARD}`}><Bloco titulo="Artigo completo"><div className="space-y-3">{it.corpo.split(/\n+/).filter(l => l.trim()).map((l, k) => /^\*\*.+\*\*$/.test(l.trim()) ? <p key={k} className="pt-2 font-semibold text-[#d8be93]">{l.trim().slice(2, -2)}</p> : <p key={k}>{l.replace(/\*\*/g, '')}</p>)}</div></Bloco></div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {p?.publicado && <a href={p.publicado.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#a6cfa0]/40 px-4 py-2 text-[12px] text-[#a6cfa0]">Ver no Instagram ↗ · {p.publicado.gostos} gostos · {p.publicado.comentarios} coment.</a>}
          {(p || it.tipo === 'story-fixa') && <Link href="/social-media/instagram" className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-white/70 hover:text-[#d8be93]">Abrir no plano do Instagram →</Link>}
          {it.href && <Link href={it.href} className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-white/70 hover:text-[#d8be93]">{it.tipo === 'newsletter' ? 'Abrir a newsletter →' : 'Abrir no blog →'}</Link>}
          {g && <Link href="/social-media/12-meses-12-videos" className="rounded-full border border-white/15 px-4 py-2 text-[12px] text-white/70 hover:text-[#d8be93]">Abrir nos guiões →</Link>}
        </div>
      </aside>
    </div>
  )
}

export default function CalendarioComunicacao({ extras = [], aprovacoes = [], estados = {}, videos = {}, datas = {} }: { extras?: Extra[]; aprovacoes?: Aprovacao[]; estados?: Record<string, 'agendado' | 'publicado'>; videos?: Record<string, string>; datas?: Record<string, string> }) {
  const [marcados, setMarcados] = useState(estados)
  const [filtro, setFiltro] = useState<Fase | null>(null)
  const [novasDatas, setNovasDatas] = useState(datas)
  const mudarDia = async (id: string, data: string) => {
    const r = await fetch('/api/social-datas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item_id: id, data }) }).then(r => r.json()).catch(() => null)
    if (r?.ok) setNovasDatas(m => ({ ...m, [id]: data }))
    return !!r?.ok
  }
  const marcar = async (id: string, e: 'agendado' | 'publicado' | null) => {
    const r = await fetch('/api/social-estado', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item_id: id, estado: e }) }).catch(() => null)
    if (!r?.ok) return
    setMarcados(m => { const n = { ...m }; if (e) n[id] = e; else delete n[id]; return n })
  }
  const [hoje, setHoje] = useState<string>('')
  const [ano, setAno] = useState(2026)
  const [mes, setMes] = useState(11)
  const [aberto, setAberto] = useState<Item | null>(null)
  const [verFixas, setVerFixas] = useState(true)

  useEffect(() => { const d = new Date(); setHoje(iso(d)); setAno(d.getFullYear()); setMes(d.getMonth()) }, [])

  const fixos = useMemo(() => [
    ...itensFixos().map(orig => {
      const it: Item = novasDatas[orig.id] ? { ...orig, data: novasDatas[orig.id] } : orig
      const ap = aprovacoes.find(x => x.item_id === it.id)
      const v = videos[it.id]
      const it2: Item = v ? { ...it, imagens: [v, ...it.imagens], comVideo: true } : it
      if (!ap) return it2
      const dec = { decisao: ap.decisao ?? 'aprovado', alteracoes: ap.alteracoes ?? undefined, alteracoesFeitas: ap.alteracoes_feitas_em ?? undefined, resposta: ap.notas ?? undefined } as const
      return it.aprovavel && dec.decisao === 'aprovado'
        ? { ...it2, ...dec, aprovado: true, agendadoPara: ap.agendado_para ?? undefined, musica: ap.musica ?? undefined }
        : { ...it2, ...dec }
    }),
    ...extras.filter(e => e.data).map(e => ({ ...e, data: e.data as string, imagens: [] as string[] })),
    ...extras.filter(e => e.tipo === 'blog' && e.data && (e.estado !== 'publicado' || e.storyImg)).map((e): Item => ({
      id: `sb-${e.id}`, data: e.data as string, tipo: 'story', titulo: `Story · link para «${e.titulo}»`, conta: 'empresa',
      estado: e.storyImg ? 'pronto' : 'por fazer', imagens: e.storyImg ? [e.storyImg] : [],
      texto: e.storyImg && e.href.startsWith('http')
        ? `Story na conta da RL. Pôr o autocolante de LINK por baixo do título, com este endereço:
${e.href}`
        : 'Story na conta da RL com o autocolante de LINK para o artigo do blog. Faço-a eu quando publicar o artigo no site (a imagem e o link aparecem aqui).',
    })),
  ], [extras, aprovacoes, videos, novasDatas])
  const semData = extras.filter(e => !e.data)
  const porDia = useMemo(() => {
    const m = new Map<string, Item[]>()
    const todos = [...fixos, ...(verFixas ? storiesFixas(ano, mes) : [])]
    const ordem: Tipo[] = ['reel', 'carrossel', 'foto', 'video-mes', 'newsletter', 'blog', 'story', 'story-fixa']
    for (const it of todos) { const a = m.get(it.data) ?? []; a.push(it); m.set(it.data, a) }
    for (const a of m.values()) a.sort((x, y) => ordem.indexOf(x.tipo) - ordem.indexOf(y.tipo))
    return m
  }, [fixos, ano, mes, verFixas])

  // grelha: semanas de segunda a domingo
  const celulas = useMemo(() => {
    const ini = new Date(ano, mes, 1)
    const desloc = (ini.getDay() + 6) % 7
    const out: (Date | null)[] = Array(desloc).fill(null)
    const d = new Date(ano, mes, 1)
    while (d.getMonth() === mes) { out.push(new Date(d)); d.setDate(d.getDate() + 1) }
    while (out.length % 7) out.push(null)
    return out
  }, [ano, mes])

  const mudar = (n: number) => { const d = new Date(ano, mes + n, 1); setAno(d.getFullYear()); setMes(d.getMonth()) }
  const doMes = [...porDia.entries()].filter(([k]) => k.startsWith(`${ano}-${String(mes + 1).padStart(2, '0')}`))
  // painel: tudo o que é para publicar; das stories fixas só as que já têm imagem (as outras fazes no dia)
  const doMesItens = [
    ...doMes.flatMap(([, a]) => a).filter(i => i.tipo !== 'story-fixa' && !i.post?.sugestao),
    ...storiesFixas(ano, mes).filter(i => i.imagens.length),
  ]
  const contagem = (t: Tipo[]) => doMes.reduce((n, [, a]) => n + a.filter(i => t.includes(i.tipo)).length, 0)

  return (
    <section className="sm-cal">
      {hoje && <ParaAprovar itens={[...fixos]} hoje={hoje} abrir={setAberto} marcados={marcados} />}

      {hoje && <ParaReutilizar itens={fixos} hoje={hoje} abrir={setAberto} marcados={marcados} mudarDia={mudarDia} marcar={marcar} />}

      {hoje && <Painel itens={doMesItens} hoje={hoje} filtro={filtro} setFiltro={setFiltro} abrir={setAberto} marcados={marcados} />}

      <div id="calendario" className="cv-panel sm-bloco scroll-mt-4">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="sm-h3">Calendário</h3>
          <p className="sm-sub">
            {contagem(['reel', 'carrossel', 'foto'])} publicações · {contagem(['story'])} stories de posts · {contagem(['video-mes'])} vídeo do mês · {contagem(['newsletter'])} newsletter · {contagem(['blog'])} blog
          </p>
        </div>
        <div className="sm-mes">
          <button type="button" onClick={() => mudar(-1)} aria-label="Mês anterior">‹</button>
          <p>{MESES[mes]} {ano}</p>
          <button type="button" onClick={() => mudar(1)} aria-label="Mês seguinte">›</button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4 text-[12px] text-white/55">
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: VERDE }} />Marca pessoal (@rui_goncalves_rl)</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: OURO_M }} />Marca RL (empresa, newsletter, blog)</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: `linear-gradient(90deg, ${VERDE} 50%, ${OURO_M} 50%)` }} />Colab (sai nas duas)</span>
        {FASES.map(f => <span key={f.k} className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: f.cor }} />{f.nome}</span>)}
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm border border-dashed border-white/50" />Sugestão por aprovar</span>
        <label className="ml-auto inline-flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" checked={verFixas} onChange={e => setVerFixas(e.target.checked)} className="accent-[#d8be93]" />
          Mostrar stories fixas da semana
        </label>
      </div>

      {/* Grelha (ecrãs grandes) */}
      <div className="hidden md:grid grid-cols-7 gap-1.5">
        {DIAS.map(d => <div key={d} className="px-2 pb-1 text-[12px] text-white/55">{d}</div>)}
        {celulas.map((d, k) => {
          if (!d) return <div key={k} />
          const chave = iso(d)
          const itens = porDia.get(chave) ?? []
          const eHoje = chave === hoje
          return (
            <div key={k} className={`min-w-0 min-h-[130px] rounded-[14px] border bg-white/[0.03] p-1.5 flex flex-col gap-1 ${eHoje ? 'border-[#d8be93]/70' : 'border-white/[0.06]'}`}>
              <span className={`text-[12px] px-1 ${eHoje ? 'text-[#d8be93] font-bold' : 'text-white/45'}`}>{d.getDate()}{eHoje ? ' · hoje' : ''}</span>
              {itens.map(it => { const f = faseDe(it, marcados[it.id]); return <Chip key={it.id} it={it} fase={f} apagado={!!filtro && ((it.tipo === 'story-fixa' && !it.imagens.length) || f !== filtro)} onClick={() => setAberto(it)} /> })}
            </div>
          )
        })}
      </div>

      {/* Lista (telemóvel) */}
      <div className="md:hidden flex flex-col gap-2">
        {celulas.filter((d): d is Date => !!d).filter(d => (porDia.get(iso(d)) ?? []).length).map(d => {
          const chave = iso(d)
          return (
            <div key={chave} className={`rounded-[16px] border bg-white/[0.035] p-3 ${chave === hoje ? 'border-[#d8be93]/70' : 'border-white/[0.08]'}`}>
              <p className="text-[12px] tracking-[0.15em] uppercase text-white/50 mb-2">{DIAS[(d.getDay() + 6) % 7]} {d.getDate()}{chave === hoje ? ' · hoje' : ''}</p>
              <div className="flex flex-col gap-1">{(porDia.get(chave) ?? []).map(it => { const f = faseDe(it, marcados[it.id]); return <Chip key={it.id} it={it} fase={f} apagado={!!filtro && ((it.tipo === 'story-fixa' && !it.imagens.length) || f !== filtro)} onClick={() => setAberto(it)} /> })}</div>
            </div>
          )
        })}
        {!doMes.length && <p className="text-white/45 text-[14px]">Nada marcado para este mês.</p>}
      </div>
      </div>

      {semData.length > 0 && (
        <div className="cv-panel sm-bloco">
          <h3 className="sm-h3">Sem dia marcado</h3>
          <p className="sm-sub mb-3">Prontos mas ainda sem dia. Escolhe o dia no blog ou na newsletter.</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {semData.map(e => <Chip key={e.id} it={{ ...e, data: '', imagens: [] }} onClick={() => setAberto({ ...e, data: '', imagens: [] })} />)}
          </div>
        </div>
      )}

      {aberto && <Detalhe it={aberto} fechar={() => setAberto(null)} marcado={marcados[aberto.id]} marcar={marcar} />}
    </section>
  )
}
