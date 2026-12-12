'use client'

// Produção → Departamento de Fotografia › Álbuns.
// Quadro dos álbuns por estado (lib/albumEstado.ts): nomear o editor do álbum,
// rever a maqueta antes dos noivos (Revisão RL), ver os pedidos de alterações,
// marcar entregue, e a ficha do álbum. Substitui a antiga página /albuns-casamento.
// Dados: /api/edicao-fotografia/albuns. Estado: POST na mesma rota.
// Editor do álbum: /api/edicao-fotografia/album. Ficha: PATCH /api/albuns-casamento/[id].

import { Fragment, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { whatsappLink } from '@/lib/crm'
import { JanelaWhatsApp, comNotaAutomatica } from '@/app/components/WhatsAppMembro'
import type { ResumoAlbum } from '@/lib/albumPersonalizado'
import RailCrm from '../../crm/RailCrm'
import { RAIL_FOTOGRAFIA } from '../rail'
import '../../crm/crm-vidro.css'
import './albuns.css'

const OURO = '#d8be93'
type Coluna = 'nomear' | 'claude' | 'edicao' | 'revisao' | 'noivos' | 'alteracoes' | 'aprovado' | 'entregue'
const COLUNAS: { k: Coluna; titulo: string; cor: string; quem: string; texto: string }[] = [
  { k: 'nomear', titulo: 'Por nomear', cor: '#e3a090', quem: 'RL', texto: 'Seleção recebida. Escolhe o editor do álbum: recebe o trabalho no portal e o email.' },
  { k: 'claude', titulo: 'Personalizado pelos noivos', cor: '#d8be93', quem: 'Claude', texto: 'Os noivos montaram o álbum no portal. Indica a pasta das fotos originais e copia o pedido para o Claude. Não é preciso nomear editor.' },
  { k: 'edicao', titulo: 'Em edição', cor: '#dba27c', quem: 'Editor', texto: 'Logo ao nomear. O editor entrega o álbum no portal dele (link). Prazo: 30 dias depois da seleção.' },
  { k: 'revisao', titulo: 'Em revisão', cor: '#e6c98f', quem: 'RL', texto: 'Recebes um email. Vês o álbum do editor, crias o teu link e envias aos noivos, ou pedes alterações ao editor.' },
  { k: 'noivos', titulo: 'Entregue aos noivos', cor: '#a9b8c4', quem: 'Noivos', texto: 'Recebem o email com o teu link e veem-no no portal, com Aprovar ou Pedir alterações.' },
  { k: 'alteracoes', titulo: 'Alterações', cor: '#e3b7aa', quem: 'Editor', texto: 'Os noivos pediram alterações: o editor e tu são avisados. Volta a Em revisão quando o editor reentregar.' },
  { k: 'aprovado', titulo: 'Em elaboração', cor: '#c3afd0', quem: 'RL', texto: 'Os noivos aprovaram: o álbum entra em produção (30 dias). Marca concluído quando seguir.' },
  { k: 'entregue', titulo: 'Concluído', cor: '#9db58b', quem: 'RL', texto: 'Os noivos recebem o aviso no portal e por email.' },
]
const COR = Object.fromEntries(COLUNAS.map(c => [c.k, c.cor])) as Record<Coluna, string>

// Preçário dos álbuns: um cartão por álbum, com uma linha por tamanho (imagem em public/albuns/)
const PRECARIO: { nome: string; img: string; tamanhos: { tamanho: string; folhas: number; preco: number }[] }[] = [
  { nome: 'Luxe Linen', img: '/albuns/luxe-linen-30x30.webp', tamanhos: [
    { tamanho: '25 × 25', folhas: 12, preco: 85 },
    { tamanho: '30 × 30', folhas: 12, preco: 110 },
  ] },
  { nome: 'Rustic', img: '/albuns/rustic.webp', tamanhos: [
    { tamanho: '25 × 25', folhas: 12, preco: 85 },
    { tamanho: '30 × 30', folhas: 12, preco: 110 },
  ] },
]

type Membro = { id: string; nome: string; foto_url: string | null; status: string; contato: string | null }
type Album = {
  id: string; referencia: string; refAlbum: string; refErrada: string | null; nome: string; cliente: string | null; data: string | null; fichaId: string | null
  estado: string; editores: string[]; editorIds: (string | null)[]; numFotos: string | number | null
  entradaFotos: string | null; prazo: string | null; diasPrazo: number | null; fotosAlbum: string | null; temAlbum: boolean | null
  maqueteUrl: string | null; maqueteEnviada: string | null; maqueteEditorUrl: string | null
  alteracao: { paginas_alterar?: string | null; tipos_alteracao?: string[] | null; observacoes?: string | null; foto_url?: string | null; created_at?: string } | null
  historico: { etapa: string; origem: string | null; em: string }[]
  entregueEm: string | null; aprovadoEm: string | null
  ficha: Record<string, string | number>
  personalizado: ResumoAlbum | null
  escolhaAlbum?: Escolha | null
}
type Escolha = { quem: 'noivos' | 'rl'; em: string }
// Resposta dos noivos ao enviar a seleção: quem personaliza o álbum
function EscolhaAlbum({ e }: { e?: Escolha | null }) {
  if (!e) return null
  return <p className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${e.quem === 'noivos' ? 'border-[#d8be93]/35 bg-[#d8be93]/[0.06] text-[#d8be93]' : 'border-white/10 bg-white/[0.04] text-white/65'}`}>
    {e.quem === 'noivos' ? 'Os noivos vão personalizar o álbum no portal' : 'Os noivos deixaram a personalização à RL'} · {fmt(e.em)}</p>
}
type PorNomear = { referencia: string; cliente: string | null; data: string | null; fichaId: string | null; recebida: string | null; numFotos: number | null; fotosAlbum: string | null; temAlbum: boolean | null; tamanho?: string | null; situacao?: string | null; personalizado?: ResumoAlbum | null; escolhaAlbum?: Escolha | null }

const fmt = (iso: string | null) => iso ? new Date(String(iso).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—'
const primeiro = (n: string) => n.trim().split(/\s+/)[0]
const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`
const colunaDe = (a: Album): Coluna =>
  a.personalizado && !a.editores.length && (a.estado === 'NOVO ÁLBUM' || a.estado === 'EM EDIÇÃO') ? 'claude'
  : !a.editores.length && (a.estado === 'NOVO ÁLBUM' || a.estado === 'EM EDIÇÃO') ? 'nomear'
    : a.estado === 'REVISÃO RL' ? 'revisao' : a.estado === 'PARA APROVAÇÃO' ? 'noivos' : a.estado === 'ALTERAÇÕES' ? 'alteracoes'
      : a.estado === 'APROVADO' ? 'aprovado' : a.estado === 'ENTREGUE' ? 'entregue' : 'edicao'

/* As fotos que os noivos escolheram para o álbum: ver e copiar (é isto que vai para o editor) */
function FotosAlbum({ texto, temAlbum }: { texto: string | null; temAlbum?: boolean | null }) {
  const [copiado, setCopiado] = useState(false)
  const lista = String(texto ?? '').split(/[\s,;]+/).filter(x => /\d/.test(x))
  if (!lista.length) return <p className="text-[11px] text-[#e6c98f]/80">{temAlbum === false ? 'Sem álbum na proposta.' : temAlbum ? 'Tem álbum, mas os noivos ainda não escolheram as fotos para o álbum.' : 'Sem lista de fotos para o álbum (proposta sem serviços).'}</p>
  return (
    <details className="group/f rounded-xl border border-white/[0.08] bg-black/25 p-2.5">
      <summary className="cursor-pointer list-none flex items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-white/70">
        <span>Fotos para o álbum · <b style={{ color: OURO }}>{lista.length}</b></span>
        <span className="text-white/40 group-open/f:hidden">Ver</span><span className="text-white/40 hidden group-open/f:inline">Fechar</span>
      </summary>
      <p className="mt-2 text-[11px] text-white/60 font-mono leading-relaxed break-words">{lista.join('; ')}</p>
      <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(lista.join('; ')); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch {} }}
        className="mt-2 text-[10px] font-semibold tracking-[0.15em] uppercase text-white/50 hover:text-white">{copiado ? 'Copiado ✓' : 'Copiar a lista'}</button>
    </details>
  )
}

/* Álbum que os noivos personalizaram no portal: resumo, pasta das fotos e o pedido ao Claude */
function BlocoClaude({ referencia, r, onGuardado }: { referencia: string; r: ResumoAlbum; onGuardado: () => void }) {
  const [pasta, setPasta] = useState(r.pasta ?? '')
  const [aviso, setAviso] = useState<string | null>(null)
  const pedido = `fazer álbum ${referencia}`
  const avisar = (t: string) => { setAviso(t); setTimeout(() => setAviso(a => (a === t ? null : a)), 2500) }
  async function guardarPasta(): Promise<boolean> {
    const res = await fetch('/api/fotos-selecao-album', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: referencia, acao: 'pasta', pasta: pasta.trim() }) }).catch(() => null)
    if (!res?.ok) { avisar('Não foi possível guardar a pasta'); return false }
    onGuardado(); return true
  }
  async function copiar() {
    if (!pasta.trim()) { avisar('Primeiro indica a pasta das fotos originais'); return }
    if (pasta.trim() !== (r.pasta ?? '') && !(await guardarPasta())) return
    try { await navigator.clipboard.writeText(pedido); avisar('Pedido copiado. Cola-o no Claude.') } catch { avisar(`Copia à mão: ${pedido}`) }
  }
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#d8be93]/30 bg-[#d8be93]/[0.05] p-3">
      <p className="text-[11px] text-[#d8be93]">Personalizado pelos noivos{r.enviado ? ` a ${fmt(r.enviado)}` : ''} · feito pelo Claude, sem editor</p>
      <details className="group/r">
        <summary className="cursor-pointer list-none text-[10px] font-semibold tracking-[0.2em] uppercase text-white/55 hover:text-white">
          <span className="group-open/r:hidden">+ Resumo para a produção</span><span className="hidden group-open/r:inline">− Resumo para a produção</span>
        </summary>
        <table className="mt-2 w-full text-[11px]">
          <tbody>
            {[['Gama', r.gama], ['Revestimento', r.revestimento ?? '—'], ['Personalização', r.personalizacao],
              ['Folhas', `${r.folhas.length}${r.extras ? ` (${r.extras} extra · +${r.extras * 15} €)` : ''}`],
              ...r.folhas.map(f => [`Folha ${f.n} · pág. ${f.n * 2 - 1}–${f.n * 2}`, `${f.modelo}${f.fotos.length ? ` · ${f.fotos.join(', ')}` : ''}`])].map(([k, v]) => (
              <tr key={k} className="border-t border-white/[0.06] align-top"><td className="py-1 pr-2 text-white/40 whitespace-nowrap">{k}</td><td className="py-1 text-white/80 break-words">{v}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
      <label className="flex flex-col gap-1">
        <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-white/40">Pasta das fotos originais</span>
        <input value={pasta} onChange={e => setPasta(e.target.value)} placeholder={'ex.: D:\\CASAMENTOS 2026\\Ana e Paulo\\EDITADAS'}
          className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[12px] text-white outline-none focus:border-[#d8be93]/60" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={guardarPasta} className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-white/60 hover:text-white">Guardar pasta</button>
        <button type="button" onClick={copiar} className="rounded-full border border-[#d8be93]/60 bg-[#d8be93]/15 px-3 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#d8be93] hover:bg-[#d8be93]/25">Copiar pedido para o Claude</button>
      </div>
      <code className="text-[11px] text-white/45">{pedido}</code>
      <a href={`/portal-cliente/personalizar-album/index.html?ref=${encodeURIComponent(referencia)}`} target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold text-[#d8be93] hover:underline">▶ Ver o álbum dos noivos</a>
      {aviso && <p className="text-[11px] text-[#e6c98f]/90">{aviso}</p>}
    </div>
  )
}

function FichaAlbum({ a, onFechar, onGuardado }: { a: Album; onFechar: () => void; onGuardado: () => void }) {
  const [f, setF] = useState<Record<string, string | number>>(a.ficha)
  const [aGuardar, setAGuardar] = useState(false)
  const campo = (k: string, label: string, area = false) => (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-white/40">{label}</span>
      {area
        ? <textarea rows={3} value={String(f[k] ?? '')} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[13px] text-white outline-none focus:border-[#d8be93]/60" />
        : <input value={String(f[k] ?? '')} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[13px] text-white outline-none focus:border-[#d8be93]/60" />}
    </label>
  )
  async function guardar() {
    setAGuardar(true)
    const r = await fetch(`/api/albuns-casamento/${a.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) }).catch(() => null)
    setAGuardar(false)
    if (!r?.ok) { alert('Não foi possível guardar a ficha do álbum.'); return }
    onGuardado()
  }
  return (
    <div role="dialog" aria-modal="true" onClick={onFechar} className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div onClick={e => e.stopPropagation()} className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-[22px] border border-[#d8be93]/35 bg-[#0e0e0e] p-6" style={{ borderLeft: `2px solid ${OURO}` }}>
        <p className="text-[11px] font-semibold tracking-[0.3em] uppercase" style={{ color: OURO }}>Ficha do álbum</p>
        <h3 className="mt-1 text-2xl font-semibold">{a.cliente || a.nome}</h3>
        <div className="mt-5 grid sm:grid-cols-2 gap-3">
          {campo('ref_album', 'Referência do álbum')}
          {campo('num_fotografias', 'Nº de fotografias')}
          {campo('design', 'Design')}
          {campo('opcao', 'Opção (sem / com caixa)')}
        </div>
        <div className="mt-3 flex flex-col gap-3">
          {campo('texto_album', 'Texto do álbum', true)}
          {campo('texto_caixa', 'Texto da caixa', true)}
        </div>
        {a.refErrada && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e6c98f]/30 bg-[#e6c98f]/[0.06] px-3 py-2 text-[12px] text-[#e6c98f]/90">
            <span>Este álbum foi criado com a referência “{a.refErrada}”. Ligámo-lo a {a.referencia} pelos nomes.</span>
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={async () => {
            if (!window.confirm(`Apagar o álbum de ${a.cliente || a.nome}? Não dá para desfazer.`)) return
            const r = await fetch(`/api/albuns-casamento/${a.id}`, { method: 'DELETE' }).catch(() => null)
            if (!r?.ok) { alert('Não foi possível apagar.'); return }
            onGuardado()
          }} className="mr-auto rounded-full border border-[#e3a090]/30 px-4 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-[#e3a090]/80 hover:text-[#e3a090]">Apagar álbum</button>
          <button type="button" onClick={onFechar} className="rounded-full border border-white/15 px-4 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-white/55 hover:text-white">Fechar</button>
          <button type="button" disabled={aGuardar} onClick={guardar} className="rounded-full border border-[#9db58b]/50 bg-[#9db58b]/10 px-4 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-[#9db58b] hover:bg-[#9db58b]/20 disabled:opacity-40">{aGuardar ? 'A guardar…' : 'Guardar'}</button>
        </div>
      </div>
    </div>
  )
}

export default function AlbunsPage() {
  const [dados, setDados] = useState<{ albuns: Album[]; porNomear: PorNomear[]; equipa: Membro[] } | null>(null)
  const [erro, setErro] = useState(false)
  const [aGravar, setAGravar] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<Coluna | 'todos'>('todos')
  const [ficha, setFicha] = useState<Album | null>(null)
  const [avisoSem, setAvisoSem] = useState<Album | null>(null)

  const carregar = () => {
    fetch('/api/edicao-fotografia/albuns').then(r => r.json())
      .then(d => { if (d.ok) setDados({ albuns: d.albuns, porNomear: d.porNomear, equipa: d.equipa }); else setErro(true) })
      .catch(() => setErro(true))
  }
  useEffect(carregar, [])

  const nomear = async (ref: string, cliente: string | null, nome: string, atual?: string, fotos?: string | null) => {
    if (!nome || nome === atual) return
    if (!window.confirm(atual ? `Trocar o editor do álbum de ${cliente || ref} de ${atual} para ${nome}?` : `Nomear ${nome} para o álbum de ${cliente || ref}? Recebe o trabalho no portal e o email.`)) return
    setAGravar(ref)
    const r = await fetch('/api/edicao-fotografia/album', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ referencia: ref, editor: nome, fotos: fotos ?? null }) }).catch(() => null)
    const d = r ? await r.json().catch(() => ({})) : {}
    setAGravar(null)
    if (!r?.ok) alert((d as any).error || 'Não foi possível guardar.')
    carregar()
  }
  const [linksNoivos, setLinksNoivos] = useState<Record<string, string>>({})
  const mudar = async (a: Album, estado: string, confirmar: string, pedirNota = false, url?: string) => {
    let nota: string | null = null
    if (pedirNota) {
      nota = window.prompt('O que é preciso alterar na maqueta? (vai para o editor)')?.trim() || null
      if (!nota) return
    } else if (!window.confirm(confirmar)) return
    setAGravar(a.referencia)
    const r = await fetch('/api/edicao-fotografia/albuns', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ referencia: a.refAlbum, estado, nota, url }) }).catch(() => null)
    const d = r ? await r.json().catch(() => ({})) : {}
    setAGravar(null)
    if (!r?.ok) alert((d as any).error || 'Não foi possível guardar.')
    carregar()
  }

  // Editor atrasado com a maqueta ou a produção: WhatsApp direto, com a nota automática
  const responsavel = (a: Album) => (dados?.equipa ?? []).find(m => a.editorIds[0] && m.id === a.editorIds[0]) ?? null
  const mensagemAtraso = (a: Album, m: Membro | null) => {
    const nome = m ? primeiro(m.nome).charAt(0).toUpperCase() + primeiro(m.nome).slice(1).toLowerCase() : ''
    const o = a.estado === 'APROVADO' ? 'a elaboração do álbum' : 'a entrega do álbum'
    return comNotaAutomatica(`Olá${nome ? ` ${nome}` : ''}! Tudo bem?\n\n${o.charAt(0).toUpperCase() + o.slice(1)} de ${a.cliente || a.nome} está atrasada ${dias(-(a.diasPrazo ?? 0))}: o prazo era ${fmt(a.prazo)}.\n\nConsegues dar-me uma previsão? Obrigado!\nRui`)
  }
  const avisar = (a: Album) => {
    const m = responsavel(a)
    const link = m ? whatsappLink(m.contato, mensagemAtraso(a, m)) : null
    if (link) window.open(link, '_blank'); else setAvisoSem(a)
  }

  const albuns = dados?.albuns ?? []
  const porColuna = useMemo(() => {
    const m = new Map<Coluna, Album[]>(COLUNAS.map(c => [c.k, []]))
    for (const a of albuns) m.get(colunaDe(a))?.push(a)
    for (const [, l] of m) l.sort((x, y) => (x.diasPrazo ?? 9999) - (y.diasPrazo ?? 9999))
    return m
  }, [albuns])
  const extrasDe = (k: Coluna) => (dados?.porNomear ?? []).filter(p => (k === 'claude' ? !!p.personalizado : k === 'nomear' ? !p.personalizado : false))
  const contar = (k: Coluna) => (porColuna.get(k)?.length ?? 0) + extrasDe(k).length
  const atrasados = albuns.filter(a => a.diasPrazo !== null && a.diasPrazo < 0 && ['edicao', 'alteracoes', 'aprovado'].includes(colunaDe(a))).length
  const nomesEquipa = (dados?.equipa ?? []).map(e => e.nome)
  const select = (valor: string, onChange: (v: string) => void, disabled: boolean) => (
    <select disabled={disabled} value={valor} onChange={e => onChange(e.target.value)}
      className={`w-full rounded-xl border bg-black/40 px-3 py-2 text-sm outline-none focus:border-[#d8be93] ${valor ? 'border-white/10 text-white' : 'border-[#d8be93]/40 text-white/60'}`}>
      <option value="" disabled>{disabled ? 'A guardar…' : 'Nomear editor do álbum…'}</option>
      {valor && !nomesEquipa.includes(valor) && <option value={valor}>{valor}</option>}
      {nomesEquipa.map(n => <option key={n} value={n}>{n}</option>)}
    </select>
  )
  const nomeEquipa = (a: Album) => (dados?.equipa ?? []).find(m => a.editorIds[0] && m.id === a.editorIds[0])?.nome ?? a.editores[0] ?? ''

  return (
    <main className="crm-v ft al">
      <div className="ft-fundo" aria-hidden />
      <RailCrm ativo="/edicao-fotografia/albuns" itens={RAIL_FOTOGRAFIA} />

      <div className="cv-wrap">
        {/* ── TOPO ── */}
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>Álbuns</h1>
              <p>Fotografia · <b>Álbuns</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <Link href="/edicao-fotografia" className="cv-btn ouro">← Fotografia</Link>
          <div className="cv-user"><span>RM</span><div><b>Rui M.</b><small>RL Photo.Video</small></div></div>
        </header>

        <section className="ft-hero">
          <h2>Do editor à RL, da RL aos noivos, tudo automático</h2>
          <p>Quantos álbuns estão em cada passo e quantos já passaram o prazo.</p>
        </section>

        {erro && <p className="ft-erro">Não foi possível carregar os álbuns. Atualiza a página.</p>}

        {/* ── Ponto de situação: carregar num passo filtra o quadro ── */}
        <div className="ft-kpis">
          {[...COLUNAS.filter(c => c.k !== 'entregue').map(c => ({ k: c.k as Coluna | null, label: c.titulo, valor: contar(c.k), cor: c.cor })), { k: null, label: 'Atrasados', valor: atrasados, cor: '#e3a090' }].map(k => (
            <button key={k.label} type="button" className="cv-panel ft-kpi" onClick={() => {
              setFiltro(k.k ?? 'todos')
              document.getElementById('quadro')?.scrollIntoView({ behavior: 'smooth' })
            }}>
              <span className="cv-ponto"><i style={{ background: k.cor }} />{k.label}</span>
              <b style={{ color: k.valor ? k.cor : undefined }}>{dados ? k.valor : '–'}</b>
            </button>
          ))}
        </div>

        {/* ── Preçário ── */}
        <section className="cv-panel cv-bloco">
          <div className="cv-ph"><h2>Álbuns e preços</h2></div>
          <div className="al-precos">
            {PRECARIO.map(p => (
              <div key={p.nome} className="cv-tile al-preco">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt={`Álbum ${p.nome}`} loading="lazy" />
                <div>
                  <h3>{p.nome}</h3>
                  <ul>
                    {p.tamanhos.map(t => (
                      <li key={t.tamanho}>
                        <span><b>{t.tamanho} cm</b><small>{t.folhas} folhas · {t.folhas * 2} páginas</small></span>
                        <em>{t.preco} €</em>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Passos: quem faz o quê ── */}
        <section className="cv-panel cv-bloco">
          <div className="cv-ph"><h2>Os passos do álbum: quem faz o quê</h2></div>
          <p className="cv-nota">O editor do álbum pode ser outra pessoa que não quem editou as fotos. Cada passo avisa sozinho quem tem de agir.</p>
          <ol className="ft-fases">
            {COLUNAS.map((c, i) => (
              <li key={c.k} className="cv-tile">
                <div className="ft-fase-t">
                  <span style={{ color: c.cor, borderColor: c.cor }}>{i + 1}</span>
                  <b>{c.titulo}</b>
                  <em>{c.quem}</em>
                </div>
                <p>{c.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Quadro por estado ── */}
        <section id="quadro" className="ft-quadro">
          <div className="cv-filtros">
            <h2 className="cv-h2">Álbuns por estado</h2>
            <div className="cv-chips">
              {([{ k: 'todos' as const, titulo: 'Todos', cor: OURO }, ...COLUNAS]).map(c => {
                const n = c.k === 'todos' ? albuns.length + (dados?.porNomear.length ?? 0) : contar(c.k)
                return (
                  <button key={c.k} type="button" onClick={() => setFiltro(c.k)} className={`cv-chip ft-chip${filtro === c.k ? ' on' : ''}`}>
                    <i style={{ background: c.cor }} />{c.titulo} <b>{dados ? n : '–'}</b>
                  </button>
                )
              })}
            </div>
          </div>

          <div className={filtro === 'todos' ? 'ft-colunas' : ''}>
            {COLUNAS.filter(c => filtro === 'todos' || c.k === filtro).map(c => {
              const lista = porColuna.get(c.k) ?? []
              const extra = extrasDe(c.k)
              return (
                <div key={c.k} className={`cv-panel ft-col${filtro === 'todos' ? '' : ' larga'}`} style={{ borderTopColor: c.cor }}>
                  <div className="ft-col-h">
                    <i style={{ background: c.cor, boxShadow: `0 0 8px ${c.cor}` }} /><h3>{c.titulo}</h3><span>{lista.length + extra.length}</span>
                  </div>
                  {!dados && <div className="h-28 rounded-[18px] bg-white/[0.03] animate-pulse" />}
                  {dados && !lista.length && !extra.length && <p className="cv-vazio">Nada aqui.</p>}

                  {extra.map((p, i) => {
                    // separador pequeno quando muda o ano do casamento (2026 → 2027 → …)
                    const ano = String(p.data ?? '').slice(0, 4)
                    const anoAntes = i > 0 ? String(extra[i - 1].data ?? '').slice(0, 4) : null
                    return (<Fragment key={p.referencia}>
                    {anoAntes !== null && ano && ano !== anoAntes && (
                      <p className="al-ano">{ano}</p>
                    )}
                    <div className="ft-cartao" style={{ borderLeftColor: c.cor }}>
                      <div>
                        <p className="font-semibold leading-snug">{p.cliente || p.referencia}</p>
                        <p className="text-[11px] text-white/40 mt-0.5">{fmt(p.data)}{p.recebida ? ` · seleção a ${fmt(p.recebida)}` : ''}</p>
                      </div>
                      {(p.tamanho || p.situacao) && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {p.tamanho && <span className="rounded-md border border-[#d8be93]/35 bg-[#d8be93]/[0.08] px-2 py-0.5 text-[11px] font-mono text-[#d8be93]">Álbum {p.tamanho.replace('x', ' × ')}</span>}
                          {p.situacao && <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-white/55">{p.situacao}</span>}
                        </div>
                      )}
                      <EscolhaAlbum e={p.escolhaAlbum} />
                      {p.personalizado
                        ? <BlocoClaude referencia={p.referencia} r={p.personalizado} onGuardado={carregar} />
                        : <>
                          {!p.situacao && <FotosAlbum texto={p.fotosAlbum} temAlbum={p.temAlbum} />}
                          {select('', v => nomear(p.referencia, p.cliente, v, undefined, p.fotosAlbum), aGravar === p.referencia)}
                        </>}
                      {p.fichaId && <Link href={`/eventos-2026/${p.fichaId}`} className="text-[11px] font-semibold tracking-[0.15em] uppercase text-[#d8be93]/80 hover:text-[#d8be93]">Ficha →</Link>}
                    </div>
                    </Fragment>)
                  })}

                  {lista.map(a => {
                    const k = colunaDe(a)
                    const atraso = a.diasPrazo !== null && a.diasPrazo < 0 && ['edicao', 'alteracoes', 'aprovado'].includes(k)
                    return (
                      <div key={a.id} className="ft-cartao" style={{ borderLeftColor: COR[k] }}>
                        <div>
                          <p className="font-semibold leading-snug">{a.cliente || a.nome}</p>
                          <p className="text-[11px] text-white/40 mt-0.5">{fmt(a.data)}</p>
                        </div>
                        {a.prazo && a.diasPrazo !== null && (
                          <p className={`text-[12px] font-semibold tracking-[0.08em] ${a.diasPrazo < 0 ? 'text-[#e3a090]' : a.diasPrazo <= 5 ? 'text-[#e6c98f]' : 'text-white/55'}`}>
                            {k === 'aprovado' ? 'Elaboração' : 'Entrega do editor'} · {a.diasPrazo < 0 ? `atrasada ${dias(-a.diasPrazo)}` : a.diasPrazo === 0 ? 'termina hoje' : `em ${dias(a.diasPrazo)}`} · {fmt(a.prazo)}
                          </p>
                        )}
                        {k === 'noivos' && a.maqueteEnviada && <p className="text-[12px] text-white/55">Entregue aos noivos a {fmt(a.maqueteEnviada)}</p>}
                        {k !== 'entregue' && <EscolhaAlbum e={a.escolhaAlbum} />}
                        {k === 'claude' && a.personalizado && <BlocoClaude referencia={a.referencia} r={a.personalizado} onGuardado={carregar} />}
                        {k !== 'entregue' && k !== 'claude' && <FotosAlbum texto={a.fotosAlbum} temAlbum={a.temAlbum} />}
                        {atraso && (
                          <button type="button" onClick={() => avisar(a)}
                            className="rounded-full border border-[#25D366]/45 bg-[#25D366]/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#25D366] hover:bg-[#25D366]/20">
                            Avisar {responsavel(a) ? primeiro(responsavel(a)!.nome) : 'o editor'} por WhatsApp
                          </button>
                        )}
                        {k !== 'entregue' && k !== 'claude' && (
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-white/40">Editor do álbum</span>
                            {select(nomeEquipa(a), v => nomear(a.refAlbum, a.cliente, v, nomeEquipa(a), a.fotosAlbum), aGravar === a.referencia)}
                          </label>
                        )}
                        {a.maqueteEditorUrl && ['revisao', 'alteracoes'].includes(k) && (
                          <a href={a.maqueteEditorUrl} target="_blank" rel="noopener noreferrer" className="text-[12px] font-semibold text-[#e6c98f] hover:underline">▶ Ver o álbum do editor</a>
                        )}
                        {a.maqueteUrl && ['noivos', 'alteracoes'].includes(k) && (
                          <a href={a.maqueteUrl} target="_blank" rel="noopener noreferrer" className="text-[12px] font-semibold text-[#a9b8c4] hover:underline">▶ Ver o link enviado aos noivos</a>
                        )}
                        {k === 'revisao' && (
                          <div className="flex flex-col gap-2 rounded-xl border border-[#e6c98f]/25 bg-[#e6c98f]/[0.05] p-3">
                            <input type="url" placeholder="O teu link para os noivos" value={linksNoivos[a.id] ?? ''}
                              onChange={e => setLinksNoivos(l => ({ ...l, [a.id]: e.target.value }))}
                              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[12px] text-white outline-none focus:border-[#d8be93]/60" />
                            <button type="button" disabled={aGravar === a.referencia}
                              onClick={() => {
                                const url = (linksNoivos[a.id] ?? '').trim()
                                if (!/^https?:\/\//i.test(url)) { alert('Cola o link do álbum que vais enviar aos noivos (https://…).'); return }
                                mudar(a, 'PARA APROVAÇÃO', `Enviar o álbum a ${a.cliente || a.nome}? Recebem o email com este link e veem-no no portal, com Aprovar ou Pedir alterações.`, false, url)
                              }}
                              className="rounded-full border border-[#9db58b]/50 bg-[#9db58b]/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#9db58b] hover:bg-[#9db58b]/20 disabled:opacity-40">✓ Enviar aos noivos →</button>
                            <button type="button" disabled={aGravar === a.referencia} onClick={() => mudar(a, 'EM EDIÇÃO', '', true)}
                              className="rounded-full border border-[#e6c98f]/40 bg-[#e6c98f]/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#e6c98f] hover:bg-[#e6c98f]/20 disabled:opacity-40">✎ Pedir alterações ao editor</button>
                          </div>
                        )}
                        {k === 'alteracoes' && a.alteracao && (
                          <div className="rounded-xl border border-[#e3b7aa]/25 bg-[#e3b7aa]/[0.05] p-3 text-[12px] text-white/70 flex flex-col gap-1">
                            <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#e3b7aa]">Pedido dos noivos</p>
                            {a.alteracao.paginas_alterar && <p>Páginas: {a.alteracao.paginas_alterar}</p>}
                            {a.alteracao.tipos_alteracao?.length ? <p>O que mudar: {a.alteracao.tipos_alteracao.join(', ')}</p> : null}
                            {a.alteracao.observacoes && <p className="whitespace-pre-line">{a.alteracao.observacoes}</p>}
                            {a.alteracao.foto_url && <a href={a.alteracao.foto_url} target="_blank" rel="noopener noreferrer" className="text-[#a9b8c4] hover:underline">Ver foto de referência</a>}
                          </div>
                        )}
                        {k === 'aprovado' && (
                          <button type="button" disabled={aGravar === a.referencia}
                            onClick={() => mudar(a, 'ENTREGUE', `Marcar o álbum de ${a.cliente || a.nome} como concluído? Os noivos recebem o aviso.`)}
                            className="rounded-full border border-[#9db58b]/50 bg-[#9db58b]/10 px-3 py-2 text-[11px] font-semibold tracking-[0.15em] uppercase text-[#9db58b] hover:bg-[#9db58b]/20 disabled:opacity-40">Marcar concluído →</button>
                        )}
                        {k === 'entregue' && <p className="text-[12px] text-[#9db58b]">✓ Concluído{a.entregueEm ? ` a ${fmt(a.entregueEm)}` : ''}</p>}
                        {a.historico.length > 0 && (
                          <details className="group/h">
                            <summary className="cursor-pointer list-none text-[10px] font-semibold tracking-[0.2em] uppercase text-white/40 hover:text-white/70">
                              <span className="group-open/h:hidden">+ Histórico</span><span className="hidden group-open/h:inline">− Histórico</span>
                            </summary>
                            <ol className="mt-2 ml-1 border-l border-white/10 pl-3 flex flex-col gap-1.5">
                              {a.historico.map((h, i) => (
                                <li key={i} className="text-[11px]"><span className="text-white/80">{h.etapa.replace(/^Álbum: /, '')}</span><span className="text-white/40"> · {h.origem} · {fmt(h.em)}</span></li>
                              ))}
                            </ol>
                          </details>
                        )}
                        <div className="flex gap-3 text-[11px] font-semibold tracking-[0.15em] uppercase">
                          <button type="button" onClick={() => setFicha(a)} className="text-white/60 hover:text-white uppercase tracking-[0.15em]">Ficha do álbum</button>
                          {a.fichaId && <Link href={`/eventos-2026/${a.fichaId}`} className="text-[#d8be93]/80 hover:text-[#d8be93]">Evento →</Link>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {ficha && <FichaAlbum a={ficha} onFechar={() => setFicha(null)} onGuardado={() => { setFicha(null); carregar() }} />}
      <JanelaWhatsApp aberto={!!avisoSem} onFechar={() => setAvisoSem(null)}
        titulo={avisoSem ? `Álbum · ${avisoSem.cliente ?? avisoSem.nome}` : 'Álbum'}
        mensagem={avisoSem ? mensagemAtraso(avisoSem, null) : ''} />
    </main>
  )
}
