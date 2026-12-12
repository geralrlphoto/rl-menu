'use client'

import { useMemo, useState } from 'react'
import { Arcos, Barras } from '../../financas-gerais/[ano]/Graficos'

export type Anuncio = {
  id: string
  nome: string
  plataforma: string
  publicacao_url: string | null
  formato: string | null
  objetivo: string
  publico: string | null
  estado: string
  inicio: string | null
  fim: string | null
  orcamento_diario: number | null
  orcamento_total: number | null
  gasto: number
  visualizacoes: number
  alcance: number | null
  resultados: number
  notas: string | null
  atualizado_em: string
}

/* O "resultado" de cada anúncio depende do objetivo escolhido na Meta. */
const OBJETIVOS: Record<string, { label: string; resultado: string; um: string }> = {
  mensagens: { label: 'Mensagens', resultado: 'conversas', um: 'conversa' },
  perfil:    { label: 'Visitas ao perfil', resultado: 'visitas ao perfil', um: 'visita ao perfil' },
  site:      { label: 'Visitas ao site', resultado: 'visitas ao site', um: 'visita ao site' },
  mistura:   { label: 'Mistura de ações', resultado: 'resultados', um: 'resultado' },
}

const ESTADOS: Record<string, { label: string; cor: string }> = {
  revisao:   { label: 'Em revisão', cor: '#e0bd6a' },
  ativo:     { label: 'Ativo', cor: '#a6cfa0' },
  suspenso:  { label: 'Suspenso', cor: '#e3a090' },
  concluido: { label: 'Concluído', cor: 'rgba(243,237,226,.62)' },
}

const eur = (n: number) => n.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })
const num = (n: number) => n.toLocaleString('pt-PT')
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
function data(d: string | null) {
  if (!d) return null
  const [a, m, dia] = d.split('-').map(Number)
  return `${dia} ${MESES[m - 1]} ${a}`
}
function custoPor(a: { gasto: number; resultados: number }) {
  if (a.resultados <= 0) return null
  const c = a.gasto / a.resultados
  return c > 0 && c < 0.005 ? 'menos de 0,01 €' : eur(c)
}

const VAZIO = {
  nome: '', publicacao_url: '', formato: 'reel', objetivo: 'mensagens', publico: '', estado: 'ativo',
  inicio: '', fim: '', orcamento_diario: '', orcamento_total: '', gasto: '', visualizacoes: '', alcance: '', resultados: '', notas: '',
}
type Form = typeof VAZIO

function paraForm(a: Anuncio): Form {
  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v))
  return {
    nome: a.nome, publicacao_url: s(a.publicacao_url), formato: s(a.formato), objetivo: a.objetivo, publico: s(a.publico),
    estado: a.estado, inicio: s(a.inicio), fim: s(a.fim), orcamento_diario: s(a.orcamento_diario), orcamento_total: s(a.orcamento_total),
    gasto: s(a.gasto), visualizacoes: s(a.visualizacoes), alcance: s(a.alcance), resultados: s(a.resultados), notas: s(a.notas),
  }
}

// Ainda marcado como ativo, mas a data de fim já passou
const terminou = (a: Anuncio, hoje: string) => (a.estado === 'ativo' || a.estado === 'revisao') && !!a.fim && a.fim < hoje

export default function AnunciosClient({ inicial, hoje }: { inicial: Anuncio[]; hoje: string }) {
  const [anuncios, setAnuncios] = useState(inicial)
  const [aEditar, setAEditar] = useState<string | 'novo' | null>(null)
  const [form, setForm] = useState<Form>(VAZIO)
  const [aGuardar, setAGuardar] = useState(false)
  const [erro, setErro] = useState('')

  const totais = useMemo(() => {
    const gasto = anuncios.reduce((s, a) => s + Number(a.gasto || 0), 0)
    const visualizacoes = anuncios.reduce((s, a) => s + (a.visualizacoes || 0), 0)
    const ativos = anuncios.filter(a => (a.estado === 'ativo' || a.estado === 'revisao') && !terminou(a, hoje)).length
    const porObjetivo = Object.keys(OBJETIVOS).map(k => {
      const lista = anuncios.filter(a => a.objetivo === k)
      return {
        k, n: lista.length,
        gasto: lista.reduce((s, a) => s + Number(a.gasto || 0), 0),
        resultados: lista.reduce((s, a) => s + (a.resultados || 0), 0),
        visualizacoes: lista.reduce((s, a) => s + (a.visualizacoes || 0), 0),
      }
    }).filter(o => o.n > 0)
    return { gasto, visualizacoes, ativos, porObjetivo }
  }, [anuncios, hoje])

  // os últimos 8, do mais antigo para o mais recente
  const ultimos = [...anuncios].filter(a => a.inicio || a.fim).sort((a, b) => (a.inicio ?? a.fim)!.localeCompare((b.inicio ?? b.fim)!)).slice(-8)
  const dia = (a: Anuncio) => (a.inicio ?? a.fim)!.split('-').reverse().join('/').replace('/20', '/')

  function abrir(a: Anuncio | 'novo') {
    setErro('')
    if (a === 'novo') { setForm(VAZIO); setAEditar('novo') }
    else { setForm(paraForm(a)); setAEditar(a.id) }
  }

  async function guardar() {
    if (!form.nome.trim()) { setErro('Escreve o nome do anúncio'); return }
    setAGuardar(true); setErro('')
    const novo = aEditar === 'novo'
    const r = await fetch('/api/social-anuncios', {
      method: novo ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(novo ? form : { ...form, id: aEditar }),
    }).then(r => r.json()).catch(() => ({ ok: false, error: 'Sem ligação' }))
    setAGuardar(false)
    if (!r.ok) { setErro(r.error || 'Não foi possível guardar'); return }
    setAnuncios(lista => novo ? [r.anuncio, ...lista] : lista.map(a => a.id === r.anuncio.id ? r.anuncio : a))
    setAEditar(null)
  }

  async function apagar(id: string) {
    if (!window.confirm('Apagar este anúncio do registo? Não apaga nada no Instagram.')) return
    const r = await fetch(`/api/social-anuncios?id=${id}`, { method: 'DELETE' }).then(r => r.json()).catch(() => ({ ok: false }))
    if (r.ok) { setAnuncios(lista => lista.filter(a => a.id !== id)); setAEditar(null) }
  }

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <>
      <header className="cv-top">
        <div className="cv-brand">
          <span className="cv-logo">↗</span>
          <div>
            <h1>Anúncios</h1>
            <p>Instagram · <b>Facebook</b></p>
          </div>
        </div>
        <div className="cv-sp" />
        <button type="button" className="cv-btn ouro" onClick={() => aEditar === 'novo' ? setAEditar(null) : abrir('novo')}>{aEditar === 'novo' ? 'Fechar' : 'Novo anúncio'}</button>
      </header>

      {aEditar === 'novo' && (
        <section className="cv-panel an-bloco">
          <h2 className="cv-h2">Novo anúncio</h2>
          <Formulario form={form} set={set} guardar={guardar} cancelar={() => setAEditar(null)} aGuardar={aGuardar} erro={erro} />
        </section>
      )}

      <section className="cv-panel an-bloco cv-tiles">
        {[
          { l: 'Total investido', v: eur(totais.gasto) },
          { l: 'Visualizações pagas', v: num(totais.visualizacoes) },
          { l: 'Anúncios', v: String(anuncios.length) },
          { l: 'A correr agora', v: String(totais.ativos), destaque: totais.ativos > 0 },
        ].map(c => (
          <div key={c.l} className="cv-tile"><p className="cv-tl">{c.l}</p><p className={`cv-tv ${c.destaque ? 'ouro' : ''}`}>{c.v}</p></div>
        ))}
      </section>

      {ultimos.length > 0 && (
        <div className="fg-topo">
          <section className="cv-panel">
            <div className="cv-ph fg-ph"><div><h2>Gasto em cada anúncio</h2><p>Pela data de início. Clica numa barra para veres o anúncio.</p></div></div>
            <Barras nome="Gasto em cada anúncio" dados={ultimos.map(a => ({
              l: dia(a), v: Number(a.gasto) || 0,
              dica: [['Gasto', eur(Number(a.gasto) || 0)], ['Visualizações', num(a.visualizacoes)], ['Resultados', num(a.resultados)]],
            }))} onClick={i => document.getElementById(`an-${ultimos[i].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })} />
          </section>
          <section className="cv-panel">
            <div className="cv-ph fg-ph"><div><h2>Onde foi o dinheiro</h2><p>Gasto por objetivo</p></div></div>
            <div className="an-centro"><Arcos partes={totais.porObjetivo.map(o => ({ l: OBJETIVOS[o.k].label, v: o.gasto }))} /></div>
          </section>
        </div>
      )}

      {totais.porObjetivo.length > 0 && (
        <section className="cv-panel an-bloco">
          <h2 className="cv-h2">O que cada tipo de anúncio trouxe</h2>
          <div className="an-obj">
            {totais.porObjetivo.map(o => {
              const zero = o.resultados === 0 && o.gasto > 0
              return (
                <div key={o.k} className={`cv-tile ${zero ? 'zero' : ''}`}>
                  <p className="cv-tl">{OBJETIVOS[o.k].label} · {o.n} {o.n === 1 ? 'anúncio' : 'anúncios'}</p>
                  <p className="cv-tv">{num(o.resultados)} <small>{o.resultados === 1 ? OBJETIVOS[o.k].um : OBJETIVOS[o.k].resultado}</small></p>
                  <p className={`an-custo ${zero ? 'neg' : ''}`}>{o.resultados > 0 ? `${custoPor(o)} por ${OBJETIVOS[o.k].um}` : zero ? 'Gastou e não trouxe resultados' : 'Ainda sem dados'}</p>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <h2 className="cv-h2 an-titulo">Todos os anúncios</h2>
      {anuncios.length === 0 && <p className="cv-panel cv-vazio">Ainda não há anúncios registados.</p>}
      <div className="an-lista">
        {anuncios.map(a => {
          const est = ESTADOS[a.estado] ?? ESTADOS.concluido
          const obj = OBJETIVOS[a.objetivo] ?? OBJETIVOS.mistura
          const periodo = [data(a.inicio), data(a.fim)].filter(Boolean).join(' a ')
          const gasto = Number(a.gasto) || 0, total = Number(a.orcamento_total) || 0
          const editar = aEditar === a.id
          return (
            <article key={a.id} id={`an-${a.id}`} className={`cv-panel an-item ${editar ? 'aberto' : ''}`}>
              <div className="an-cab">
                <div>
                  <p className="an-est"><span style={{ color: est.cor }}><i />{est.label}</span>{obj.label}{a.formato ? ` · ${a.formato}` : ''}</p>
                  <h3>{a.publicacao_url ? <a href={a.publicacao_url} target="_blank" rel="noreferrer">{a.nome} ↗</a> : a.nome}</h3>
                  <p className="an-sub">{[periodo, a.publico, a.orcamento_diario ? `${eur(Number(a.orcamento_diario))} por dia` : null].filter(Boolean).join(' · ')}</p>
                </div>
                <button type="button" className={`cv-chip ${editar ? 'on' : ''}`} onClick={() => editar ? setAEditar(null) : abrir(a)}>{editar ? 'Fechar' : 'Atualizar números'}</button>
              </div>
              {terminou(a, hoje) && <p className="an-aviso">A data de fim já passou. Confirma os números finais e muda o estado para Concluído.</p>}

              <div className="an-nums">
                <div className="cv-tile">
                  <p className="cv-tl">Gasto</p><p className="cv-tv">{eur(gasto)}{total > 0 && <small> de {eur(total)}</small>}</p>
                  {total > 0 && <div className="cv-bar"><i style={{ width: `${Math.min(100, gasto / total * 100)}%` }} /></div>}
                </div>
                <div className="cv-tile"><p className="cv-tl">Visualizações</p><p className="cv-tv">{num(a.visualizacoes)}</p></div>
                <div className="cv-tile"><p className="cv-tl an-mai">{obj.resultado}</p><p className={`cv-tv ${a.resultados === 0 && gasto > 0 ? 'neg' : ''}`}>{num(a.resultados)}</p></div>
                <div className="cv-tile"><p className="cv-tl">Custo por {obj.um}</p><p className="cv-tv">{custoPor({ gasto, resultados: a.resultados }) ?? <small>Sem resultados</small>}</p></div>
              </div>
              {a.notas && <p className="an-notas">{a.notas}</p>}

              {editar && <Formulario form={form} set={set} guardar={guardar} cancelar={() => setAEditar(null)} aGuardar={aGuardar} erro={erro} apagar={() => apagar(a.id)} />}
            </article>
          )
        })}
      </div>

      <p className="an-rodape">
        Os números copiam-se das Ferramentas para anúncios do Instagram (Painel profissional › Ferramentas para anúncios › Ver estatísticas).
      </p>
    </>
  )
}

const CAMPO = 'an-campo'

function Formulario({ form, set, guardar, cancelar, aGuardar, erro, apagar }: {
  form: Form
  set: (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void
  guardar: () => void; cancelar: () => void; aGuardar: boolean; erro: string; apagar?: () => void
}) {
  const r = (l: string, el: React.ReactNode, largo = false) => (
    <label className={largo ? 'largo' : ''}>
      <span>{l}</span>{el}
    </label>
  )
  return (
    <div className="an-form">
      <div className="an-campos">
        {r('Nome', <input className={CAMPO} value={form.nome} onChange={set('nome')} placeholder="Ex.: Reel do casal X" />, true)}
        {r('Objetivo', <select className={CAMPO} value={form.objetivo} onChange={set('objetivo')}>
          {Object.entries(OBJETIVOS).map(([k, o]) => <option key={k} value={k}>{o.label}</option>)}</select>)}
        {r('Estado', <select className={CAMPO} value={form.estado} onChange={set('estado')}>
          {Object.entries(ESTADOS).map(([k, e]) => <option key={k} value={k}>{e.label}</option>)}</select>)}
        {r('Formato', <select className={CAMPO} value={form.formato} onChange={set('formato')}>
          <option value="">Sem formato</option><option value="reel">Reel</option><option value="carrossel">Carrossel</option><option value="foto">Foto</option></select>)}
        {r('Link da publicação', <input className={CAMPO} value={form.publicacao_url} onChange={set('publicacao_url')} placeholder="https://www.instagram.com/p/..." />)}
        {r('Início', <input type="date" className={CAMPO} value={form.inicio} onChange={set('inicio')} />)}
        {r('Fim', <input type="date" className={CAMPO} value={form.fim} onChange={set('fim')} />)}
        {r('€ por dia', <input inputMode="decimal" className={CAMPO} value={form.orcamento_diario} onChange={set('orcamento_diario')} />)}
        {r('Orçamento total €', <input inputMode="decimal" className={CAMPO} value={form.orcamento_total} onChange={set('orcamento_total')} />)}
        {r('Gasto €', <input inputMode="decimal" className={CAMPO} value={form.gasto} onChange={set('gasto')} />)}
        {r('Visualizações', <input inputMode="numeric" className={CAMPO} value={form.visualizacoes} onChange={set('visualizacoes')} />)}
        {r('Alcance', <input inputMode="numeric" className={CAMPO} value={form.alcance} onChange={set('alcance')} />)}
        {r('Resultados', <input inputMode="numeric" className={CAMPO} value={form.resultados} onChange={set('resultados')} placeholder="conversas / visitas" />)}
        {r('Público', <input className={CAMPO} value={form.publico} onChange={set('publico')} />, true)}
        {r('Notas', <textarea rows={2} className={CAMPO} value={form.notas} onChange={set('notas')} />, true)}
      </div>
      {erro && <p className="an-erro" role="alert">{erro}</p>}
      <div className="an-botoes">
        <button type="button" onClick={guardar} disabled={aGuardar} className="cv-btn ouro">{aGuardar ? 'A guardar…' : 'Guardar'}</button>
        <button type="button" onClick={cancelar} className="cv-btn">Cancelar</button>
        {apagar && <button type="button" onClick={apagar} className="an-apagar">Apagar do registo</button>}
      </div>
    </div>
  )
}
