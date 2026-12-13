'use client'

import { useState, useEffect, useRef, type FormEvent } from 'react'
import MolduraVidro from '../crm/MolduraVidro'
import { CAPA_GERAL } from '../secao/[id]/menusVidro'
import { Arcos, Barras, MeioAnel, curto, eur } from '../financas-gerais/[ano]/Graficos'
import { METRICAS, type Unidade } from './metricas'
import type { medirAno, Medida } from '@/lib/objetivos'
import '../financas-gerais/[ano]/graficos.css'
import './objetivos.css'

const ALVO = 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01'
const MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

type Objetivo = { id: string; label: string; target: number; ano: number; metrica: string; unidade: Unidade | null; valor_manual: number | null }
type Dados = { ano: number; objetivos: Objetivo[] } & Awaited<ReturnType<typeof medirAno>>

const metricaDe = (id: string) => METRICAS.find(m => m.id === id)
const unidadeDe = (o: Objetivo): Unidade => metricaDe(o.metrica)?.unidade ?? o.unidade ?? 'num'
const fmt = (n: number, u: Unidade) => {
  const v = Math.round(n * (u === 'pct' ? 10 : 1)) / (u === 'pct' ? 10 : 1)
  return u === 'eur' ? eur(v) : `${v.toLocaleString('pt-PT', { useGrouping: true })}${u === 'pct' ? '%' : ''}`
}
const soma = (l: number[]) => l.reduce((s, v) => s + v, 0)
/** Valor da medida desde janeiro até ao mês `ate` (incluído). */
const ateMes = ({ n, d }: Medida, ate = 11) => {
  const x = soma(n.slice(0, ate + 1))
  if (!d) return x
  const y = soma(d.slice(0, ate + 1))
  return y ? x / y : 0
}
const valorDe = (o: Objetivo, d: Dados) => d.medidas[o.metrica] ? ateMes(d.medidas[o.metrica]) : Number(o.valor_manual ?? 0)

/* ── Cartão de um objetivo ─────────────────────────────────────────────────── */
function Cartao({ o, d, onEditar }: { o: Objetivo; d: Dados; onEditar: () => void }) {
  const u = unidadeDe(o), metrica = metricaDe(o.metrica), medida = d.medidas[o.metrica]
  const real = valorDe(o, d), alvo = Number(o.target), falta = alvo - real, pct = real / alvo * 100
  const hoje = new Date(), esteAno = d.ano === hoje.getFullYear()
  const passou = (hoje.getTime() - new Date(d.ano, 0, 1).getTime()) / (new Date(d.ano + 1, 0, 1).getTime() - new Date(d.ano, 0, 1).getTime())
  const soma12 = !!medida && !medida.d   // valores que se vão somando ao longo do ano
  const estado = falta <= 0 ? ['bom', 'Cumprido'] : passou >= 1 ? ['mau', 'Não cumprido']
    : !soma12 || passou <= 0 ? null : pct / 100 >= passou ? ['ouro', 'No ritmo'] : ['mau', 'Atrasado']
  const meses = 12 - hoje.getMonth()

  return (
    <section className="cv-panel ob-cartao">
      <div className="ob-cab">
        <h2>{o.label}</h2>
        <button type="button" className="pv-bt" onClick={onEditar} aria-label={`Editar ${o.label}`}>Editar</button>
      </div>
      <MeioAnel pct={pct} nota="da meta" />
      <div className="ob-num">
        <b>{fmt(real, u)}</b>
        <p>de {fmt(alvo, u)}{falta > 0 && <> · faltam {fmt(falta, u)}</>}</p>
        {estado && <span className={`pv-tag ${estado[0]}`}>{estado[1]}</span>}
      </div>
      <p className="pv-nota ob-sub">
        {o.metrica === 'conversao' && medida.d && <>Fecharam {soma(medida.n) / 100} de {soma(medida.d)} leads. </>}
        {metrica?.nota ?? 'Valor escrito por ti. Atualiza-o em Editar.'}
        {soma12 && !metrica?.agenda && esteAno && falta > 0 && meses > 1 && <> Para lá chegar: {fmt(Math.ceil(falta / meses), u)} por mês até dezembro.</>}
      </p>
    </section>
  )
}

/* ── Criar ou editar ───────────────────────────────────────────────────────── */
function Formulario({ ano, o, onFechar, onMudou }: { ano: number; o: Objetivo | null; onFechar: () => void; onMudou: () => Promise<void> }) {
  const ref = useRef<HTMLDialogElement>(null)
  const vazio = { metrica: '', label: '', target: '', unidade: 'num' as Unidade, valor: '' }
  const [f, setF] = useState(o ? { metrica: o.metrica, label: o.label, target: String(o.target), unidade: o.unidade ?? 'num', valor: String(o.valor_manual ?? '') } : vazio)
  const [aviso, setAviso] = useState<{ t: string; bom?: boolean } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [apagar, setApagar] = useState(false)
  useEffect(() => { ref.current?.showModal() }, [])

  const manual = f.metrica === 'manual', metrica = metricaDe(f.metrica)
  const u = metrica?.unidade ?? f.unidade
  const sinal = u === 'eur' ? ' (€)' : u === 'pct' ? ' (%)' : ''

  async function pedir(url: string, init: RequestInit) {
    setOcupado(true); setAviso(null)
    try {
      const r = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...init })
      if (!r.ok) throw new Error((await r.json().catch(() => null))?.error)
      await onMudou()
      return true
    } catch (e: any) {
      setAviso({ t: e?.message || 'Não foi possível guardar. Tenta outra vez.' })
      return false
    } finally { setOcupado(false) }
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const outro = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'outro'
    const corpo = { id: o?.id, ano, metrica: f.metrica, label: f.label, target: Number(f.target), unidade: f.unidade, valor_manual: Number(f.valor) || 0 }
    if (!await pedir('/api/objetivos', { method: o ? 'PATCH' : 'POST', body: JSON.stringify(corpo) })) return
    if (!outro) return onFechar()
    setAviso({ t: `"${f.label}" guardado. Podes criar o próximo.`, bom: true })
    setF(vazio)
  }

  return (
    <dialog ref={ref} className="ob-modal" onClose={onFechar} aria-labelledby="ob-titulo">
      <form onSubmit={guardar}>
        <h2 id="ob-titulo">{o ? 'Editar objetivo' : `Novo objetivo para ${ano}`}</h2>
        <label><span className="pv-etq">O que queres medir</span>
          <select className="pv-campo" required value={f.metrica} onChange={e => {
            const nova = e.target.value
            // o nome segue a escolha enquanto não for escrito à mão
            setF(x => ({ ...x, metrica: nova, label: !x.label || x.label === metricaDe(x.metrica)?.nome ? metricaDe(nova)?.nome ?? '' : x.label }))
          }}>
            <option value="" disabled>Escolhe</option>
            <optgroup label="A app conta sozinha">{METRICAS.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}</optgroup>
            <optgroup label="Outro"><option value="manual">Outro, escrevo eu o valor</option></optgroup>
          </select>
          {metrica && <small className="pv-nota">{metrica.nota}</small>}
        </label>
        <label><span className="pv-etq">Nome</span>
          <input className="pv-campo" required maxLength={80} value={f.label} placeholder={manual ? 'Ex.: Seguidores no Instagram' : ''} onChange={e => setF({ ...f, label: e.target.value })} />
        </label>
        <div className={manual ? 'ob-tres' : ''}>
          <label><span className="pv-etq">Meta{sinal}</span>
            <input className="pv-campo" required type="number" inputMode="decimal" min="0.01" step="any" value={f.target} onChange={e => setF({ ...f, target: e.target.value })} />
          </label>
          {manual && <>
            <label><span className="pv-etq">Já vai em{sinal}</span>
              <input className="pv-campo" type="number" inputMode="decimal" step="any" value={f.valor} placeholder="0" onChange={e => setF({ ...f, valor: e.target.value })} />
            </label>
            <label><span className="pv-etq">Conta-se em</span>
              <select className="pv-campo" value={f.unidade} onChange={e => setF({ ...f, unidade: e.target.value as Unidade })}>
                <option value="num">Número</option><option value="eur">Euros</option><option value="pct">Percentagem</option>
              </select>
            </label>
          </>}
        </div>
        {aviso && <p role="status" className={`pv-nota ${aviso.bom ? 'bom' : 'mau'}`}>{aviso.t}</p>}
        <div className="pv-bts ob-acoes">
          <button type="submit" value="fechar" className="cv-btn ouro" disabled={ocupado}>Guardar</button>
          {!o && <button type="submit" value="outro" className="cv-btn" disabled={ocupado}>Guardar e criar outro</button>}
          <button type="button" className="cv-btn" onClick={onFechar}>Fechar</button>
          {o && <button type="button" className={`pv-bt mal ${apagar ? 'mau' : ''}`} disabled={ocupado} onClick={async () => {
            if (!apagar) return setApagar(true)
            if (await pedir(`/api/objetivos?id=${encodeURIComponent(o.id)}`, { method: 'DELETE' })) onFechar()
          }}>{apagar ? 'Apagar de vez?' : 'Apagar'}</button>}
        </div>
      </form>
    </dialog>
  )
}

/* ── Evolução: do início do ano até cada mês, com a meta a tracejado ───────── */
function Evolucao({ d }: { d: Dados }) {
  const lista = d.objetivos.filter(o => d.medidas[o.metrica])
  const [id, setId] = useState('')
  const o = lista.find(x => x.id === id) ?? lista[0]
  if (!o) return null
  const u = unidadeDe(o), medida = d.medidas[o.metrica], metrica = metricaDe(o.metrica)
  const hoje = new Date()
  const ultimo = metrica?.agenda || d.ano < hoje.getFullYear() ? 11 : d.ano > hoje.getFullYear() ? -1 : hoje.getMonth()
  return (
    <section className="cv-panel">
      <h2>Evolução até à meta</h2>
      <p className="pv-nota">{['leads', 'contratos', 'conversao'].includes(o.metrica) ? 'Pelo mês do casamento, desde janeiro.' : medida.d ? 'Valor desde janeiro até cada mês.' : 'Total somado desde janeiro.'} Tracejado: meta de {fmt(Number(o.target), u)}.{metrica?.agenda && ' Os meses à frente contam o que já está marcado.'}</p>
      <div className="pv-bts ob-escolha">
        {lista.map(x => <button key={x.id} type="button" className={`cv-chip ${x.id === o.id ? 'on' : ''}`} aria-pressed={x.id === o.id} onClick={() => setId(x.id)}>{x.label}</button>)}
      </div>
      <Barras key={o.id} nome={`Evolução de ${o.label}`} meta={Number(o.target)} inteiros={u === 'num'} realce={Math.max(0, ultimo)}
        dados={MES.map((l, i) => {
          const v = i <= ultimo ? ateMes(medida, i) : 0
          const doMes = medida.d ? (medida.d[i] ? medida.n[i] / medida.d[i] : 0) : medida.n[i]
          return { l, v, dica: i <= ultimo ? [['No mês', fmt(doMes, u)], ['Até aqui', fmt(v, u)], ['Da meta', `${Math.round(v / Number(o.target) * 100)}%`]] : [['Ainda por vir', '']] }
        })} />
    </section>
  )
}

/* ── O negócio ─────────────────────────────────────────────────────────────── */
function Progresso({ nome, pct, nota }: { nome: string; pct: number; nota: string }) {
  return (
    <div className="ob-linha">
      <p><b>{nome}</b><span>{pct}%</span></p>
      <div className="pv-barra"><i style={{ width: `${pct}%` }} /></div>
      <small>{nota}</small>
    </div>
  )
}

function Negocio({ d }: { d: Dados }) {
  const { medidas: m, negocio: g } = d
  const pct = (a: number, b: number) => b ? Math.round(a / b * 100) : 0
  const anos = [d.ano, d.ano + 1, d.ano + 2].map(a => ({ a, ...(g.anos[a] ?? { n: 0, valor: 0 }) }))
  const origens = Object.entries(g.origens).sort((a, b) => b[1].leads - a[1].leads)
  return (
    <>
      <h2 className="cv-h2 ob-h2">O negócio em {d.ano}</h2>
      <div className="ob-dois">
        <section className="cv-panel">
          <h2>Dinheiro recebido por mês</h2>
          <p className="pv-nota">Pagamentos dos noivos: {eur(Math.round(soma(m.recebido.n)))} no ano.</p>
          <Barras nome="Dinheiro recebido por mês" dados={MES.map((l, i) => ({ l, v: m.recebido.n[i], dica: [['Recebido', eur(Math.round(m.recebido.n[i]))]] }))} />
        </section>
        <section className="cv-panel">
          <h2>Leads por mês</h2>
          <p className="pv-nota">Pela data em que entraram. Cinza: entraram. Dourado: dessas, quantas já fecharam.</p>
          <Barras nome="Leads por mês" inteiros dados={MES.map((l, i) => ({ l, v: g.leadsFechadas[i], antes: g.leadsEntradas[i], dica: [['Entraram', String(g.leadsEntradas[i])], ['Fecharam', String(g.leadsFechadas[i])]] }))} />
        </section>
        <section className="cv-panel">
          <h2>De onde vêm os clientes</h2>
          <p className="pv-nota">Percentagem de leads entradas no ano que fecharam, por origem.</p>
          {origens.length ? origens.map(([nome, o]) => (
            <Progresso key={nome} nome={nome} pct={pct(o.fechadas, o.leads)} nota={`${o.fechadas} de ${o.leads} ${o.leads === 1 ? 'lead' : 'leads'}`} />
          )) : <p className="cv-vazio">Ainda não há leads neste ano.</p>}
        </section>
        <section className="cv-panel">
          <h2>Casamentos já marcados</h2>
          <p className="pv-nota">Este ano e os dois seguintes, com a receita prevista.</p>
          <Barras nome="Casamentos marcados por ano" inteiros realce={0} dados={anos.map(x => ({ l: String(x.a), v: x.n, dica: [['Casamentos', String(x.n)], ['Receita', eur(Math.round(x.valor))]] }))} />
          <ul className="ob-anos">{anos.map(x => <li key={x.a}><b>{x.n}</b>{curto(x.valor)} €</li>)}</ul>
        </section>
        <section className="cv-panel">
          <h2>Recebido por fase</h2>
          <Arcos vazio="Ainda não há pagamentos neste ano." partes={Object.entries(g.fases).map(([l, v]) => ({ l, v }))} />
        </section>
        <section className="cv-panel">
          <h2>Entregas</h2>
          <Progresso nome="Vídeos" pct={pct(g.videos.feitos, g.videos.total)} nota={`${g.videos.feitos} de ${g.videos.total} eventos de ${d.ano} com vídeo`} />
          <Progresso nome="Álbuns" pct={pct(g.albuns.feitos, g.albuns.total)} nota={`${g.albuns.feitos} de ${g.albuns.total} álbuns registados, de todos os anos`} />
        </section>
      </div>
    </>
  )
}

/* ── Página ────────────────────────────────────────────────────────────────── */
export default function ObjetivosPage() {
  const [ano, setAno] = useState(() => new Date().getFullYear())
  const [d, setD] = useState<Dados | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [form, setForm] = useState<Objetivo | 'novo' | null>(null)
  const pedido = useRef(0)

  async function carregar(a: number) {
    const n = ++pedido.current
    setFalhou(false)
    try {
      const r = await fetch(`/api/objetivos?ano=${a}`)
      if (!r.ok) throw new Error()
      const j = await r.json()
      if (n === pedido.current) setD(j)
    } catch { if (n === pedido.current) setFalhou(true) }
  }
  useEffect(() => { setD(null); carregar(ano) }, [ano])

  const atual = new Date().getFullYear()
  const anos = Array.from({ length: atual + 2 - 2026 }, (_, i) => 2026 + i)
  const novo = <button type="button" className="cv-btn ouro" onClick={() => setForm('novo')}>Novo objetivo</button>

  return (
    <MolduraVidro classe="ob" ativo="/objetivos" rail={[...CAPA_GERAL.rail, ['/objetivos', 'Objetivos', ALVO]]} fundo={CAPA_GERAL.fundo}
      icone={ALVO} titulo={`Objetivos ${ano}`} sub="As metas do ano e onde estamos"
      acoes={<>
        <nav className="cv-anos" aria-label="Ano">{anos.map(a => <button key={a} type="button" className={a === ano ? 'on' : ''} aria-pressed={a === ano} onClick={() => setAno(a)}>{a}</button>)}</nav>
        {novo}
      </>}>
      {falhou ? (
        <p className="cv-panel cv-vazio">Não foi possível carregar os objetivos. Atualiza a página.</p>
      ) : !d ? (
        <p className="cv-panel cv-vazio">A carregar…</p>
      ) : (
        <>
          {d.objetivos.length ? (
            <div className="ob-metas">{d.objetivos.map(o => <Cartao key={o.id} o={o} d={d} onEditar={() => setForm(o)} />)}</div>
          ) : (
            <div className="cv-panel ob-vazio"><p>Ainda não há objetivos para {ano}.</p>{novo}</div>
          )}
          <Evolucao d={d} />
          <Negocio d={d} />
        </>
      )}
      {form && <Formulario key={form === 'novo' ? 'novo' : form.id} ano={ano} o={form === 'novo' ? null : form} onFechar={() => setForm(null)} onMudou={() => carregar(ano)} />}
    </MolduraVidro>
  )
}
