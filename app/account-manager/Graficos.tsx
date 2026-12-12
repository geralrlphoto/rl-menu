'use client'

// Gráficos e painéis de leitura do Account Manager

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { mensagemEditor, prazo, telWa, type Dados, type Editor, type Proj } from './logica'

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
export const quando = (n: number) => n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : `${n} dias`
export const atrasado = (p: { dias: number | null }) => p.dias !== null && p.dias < 0
export const SERIES = [['atraso', 'Atrasado'], ['semana', 'Até 7 dias'], ['depois', 'Mais tarde ou sem prazo']] as const
const euros = (n: number) => `${Math.round(n).toLocaleString('pt-PT', { useGrouping: true })} €`
const mesCurto = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { month: 'short' }).replace('.', '')

export function Prazos({ titulo, projetos, href }: { titulo: string; projetos: Proj[]; href: string }) {
  const fases = [...new Set(projetos.map(p => p.fase))].map(fase => {
    const p = projetos.filter(x => x.fase === fase)
    const atraso = p.filter(atrasado).length
    const semana = p.filter(x => x.dias !== null && x.dias >= 0 && x.dias <= 7).length
    return { fase, n: p.length, atraso, semana, depois: p.length - atraso - semana }
  }).sort((a, b) => b.n - a.n)
  const max = Math.max(1, ...fases.map(f => f.n))
  return (
    <div className="am-prazos">
      <Link href={href}><b>{titulo}</b><span>{projetos.length} em aberto</span></Link>
      {fases.map(f => {
        const texto = `${f.fase}: ${plural(f.atraso, 'atrasado', 'atrasados')}, ${f.semana} até 7 dias, ${f.depois} mais tarde ou sem prazo`
        return (
          <div key={f.fase} className="am-barra" data-tip={texto} tabIndex={0} role="img" aria-label={texto}>
            <span>{f.fase}</span>
            <div><i style={{ width: `${f.n / max * 100}%` }}>{SERIES.map(([k]) => f[k] > 0 && <u key={k} className={k} style={{ flexGrow: f[k] }} />)}</i></div>
            <em>{f.n}{f.atraso > 0 && <small>{f.atraso} atr.</small>}</em>
          </div>
        )
      })}
      {!fases.length && <p className="am-vazio">Nada em aberto.</p>}
    </div>
  )
}

export function Leads({ d }: { d: Dados }) {
  const m = d.graficos.meses, dias = d.graficos.dias14
  const max = Math.max(1, ...m.map(x => x.entradas))
  const soma = (v: number[]) => v.reduce((s, n) => s + n, 0)
  const total = soma(m.map(x => x.entradas)), fechadas = soma(m.map(x => x.fechadas))
  return (
    <section className="cv-panel">
      <div className="cv-ph"><h2>Leads, 6 meses</h2><Link href="/crm/stats" className="am-ver">Estatísticas</Link></div>
      <p className="am-leg"><span className="fechou">Fecharam</span><span className="entrou">Não fecharam ou em aberto</span></p>
      <div className="am-meses">
        {m.map(x => {
          const nome = mesCurto(`${x.mes}-15`)
          const texto = `${nome}: entraram ${x.entradas}, fecharam ${x.fechadas}`
          return (
            <div key={x.mes} data-tip={texto} tabIndex={0} role="img" aria-label={texto}>
              <b>{x.entradas}</b>
              <div style={{ height: `${x.entradas / max * 130}px` }}>
                {x.entradas > x.fechadas && <i style={{ flexGrow: x.entradas - x.fechadas }} />}
                {x.fechadas > 0 && <i className="f" style={{ flexGrow: x.fechadas }} />}
              </div>
              <span>{nome}</span>
            </div>
          )
        })}
      </div>
      <p className="am-pe">
        Fecharam <b>{fechadas} de {total}</b>{total > 0 && ` (${Math.round(fechadas / total * 100)}%)`}.
        {' '}Nos últimos 7 dias entraram <b>{soma(dias.slice(-7).map(x => x.n))}</b>, nos 7 anteriores {soma(dias.slice(0, 7).map(x => x.n))}.
      </p>
    </section>
  )
}

export function Objetivos({ d }: { d: Dados }) {
  const ano = Number(d.hoje.slice(0, 4))
  const passou = Math.round((Date.parse(d.hoje) - Date.UTC(ano, 0, 1)) / (Date.UTC(ano + 1, 0, 1) - Date.UTC(ano, 0, 1)) * 100)
  return (
    <section className="cv-panel">
      <div className="cv-ph"><h2>Objetivos de {ano}</h2></div>
      {d.objetivos.map(o => {
        const pct = o.atual === null || !o.target ? null : Math.round(o.atual / o.target * 100)
        const dinheiro = /fatura/i.test(o.id)
        const f = (n: number) => dinheiro ? euros(n) : String(Math.round(n))
        return (
          <div key={o.id} className="am-obj">
            <p><span>{o.label}</span><b>{pct === null ? 'Sem dados' : `${pct}%`}</b></p>
            <div className="am-trilho" role="img" aria-label={`${o.label}: ${pct === null ? 'sem dados' : `${pct}% do objetivo`}. Já passou ${passou}% do ano.`}>
              <i style={{ width: `${Math.min(100, pct ?? 0)}%` }} /><u style={{ left: `${passou}%` }} />
            </div>
            {o.atual !== null && <small>{f(o.atual)} de {f(o.target)}{dinheiro && ', pela soma dos valores dos eventos do ano'}</small>}
          </div>
        )
      })}
      {d.objetivos.length
        ? <p className="am-pe">O traço claro marca quanto do ano já passou ({passou}%).</p>
        : <p className="am-vazio">Sem objetivos para este ano.</p>}
      <div className="am-feitos">
        <div><b>{d.departamentos.fotografia.entregues.length}</b><span>entregas de fotografia em 30 dias</span></div>
        <div><b>{d.departamentos.video.entregues.length}</b><span>filmes entregues em 30 dias</span></div>
        <div><b>{d.leads.fechadas.length}</b><span>leads fechadas em 30 dias</span></div>
      </div>
    </section>
  )
}

/* Carga de cada editor e pedido de ponto por WhatsApp (envio manual) */
export function Editores({ editores, hoje }: { editores: Editor[]; hoje: string }) {
  const chave = `am-editores-${hoje}`
  const [textos, setTextos] = useState<Record<string, string>>({})
  const [enviados, setEnviados] = useState<Record<string, boolean>>({})
  const [aberto, setAberto] = useState<string | null>(null)
  useEffect(() => { try { setEnviados(JSON.parse(localStorage.getItem(chave) ?? '{}')) } catch { /* */ } }, [chave])
  const marcar = (nome: string) => setEnviados(v => { const n = { ...v, [nome]: true }; localStorage.setItem(chave, JSON.stringify(n)); return n })
  const max = Math.max(1, ...editores.map(e => e.trabalhos.length))
  return (
    <section className="cv-panel">
      <div className="cv-ph"><h2>Editores</h2><span className="cv-sub">trabalhos em aberto, sem os vídeos em revisão</span></div>
      {!editores.length && <p className="am-vazio">Nenhum editor com trabalhos em aberto.</p>}
      {editores.map(e => {
        const texto = textos[e.nome] ?? mensagemEditor(e, hoje)
        const tel = telWa(e.telefone)
        const n = e.trabalhos.length, atr = e.trabalhos.filter(atrasado).length
        const prox = e.trabalhos.filter(t => t.dias !== null).sort((a, b) => a.dias! - b.dias!)[0]
        return (
          <div key={e.nome} className="am-editor">
            <div className="am-editor-n"><b>{e.nome}</b><small>{prox ? `${prox.cliente}, ${prazo(prox.dias)}` : 'Sem prazos'}</small></div>
            <div className="am-editor-b" role="img" aria-label={`${plural(n, 'trabalho', 'trabalhos')}, ${plural(atr, 'atrasado', 'atrasados')}`}>
              <div><i style={{ width: `${n / max * 100}%` }}>{atr > 0 && <u className="atraso" style={{ flexGrow: atr }} />}{n > atr && <u className="semana" style={{ flexGrow: n - atr }} />}</i></div>
              <em>{n}{atr > 0 && <small>{atr} atr.</small>}</em>
            </div>
            <div className="am-editor-a">
              {tel
                ? <a href={`https://wa.me/${tel}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" onClick={() => marcar(e.nome)} className="cv-chip am-pedir">{enviados[e.nome] ? 'Pedido hoje' : 'Pedir ponto'}</a>
                : <small>Sem telefone na ficha</small>}
              <button type="button" className="cv-chip" aria-expanded={aberto === e.nome} onClick={() => setAberto(a => a === e.nome ? null : e.nome)}>{aberto === e.nome ? 'Fechar' : 'Ver mensagem'}</button>
            </div>
            {aberto === e.nome && <textarea aria-label={`Mensagem para ${e.nome}`} value={texto} onChange={ev => setTextos(v => ({ ...v, [e.nome]: ev.target.value }))} rows={Math.min(16, texto.split('\n').length + 1)} />}
          </div>
        )
      })}
    </section>
  )
}

export function Agenda({ d }: { d: Dados }) {
  return (
    <section className="cv-panel">
      <div className="cv-ph"><h2>Próximos eventos</h2><Link href="/calendario" className="am-ver">Calendário</Link></div>
      {d.equipas.slice(0, 6).map(e => (
        <Link key={e.link} href={e.link} className="am-evento">
          <span className="am-dia"><b>{Number(e.data.slice(8, 10))}</b><small>{mesCurto(e.data)}</small></span>
          <span className="am-evento-n">
            <b>{e.cliente}</b>
            <small className={e.falta.length ? 'falta' : ''}>{e.falta.length ? `Falta ${e.falta.join(' e ')}` : [...new Set([...e.fotografos, ...e.videografos])].join(', ') || 'Equipa completa'}</small>
          </span>
          <em>{quando(e.dias)}</em>
        </Link>
      ))}
      {!d.equipas.length && <p className="am-vazio">Sem eventos marcados.</p>}
      {d.rotina.length > 0 && <>
        <h3>A tua rotina de hoje</h3>
        <ul className="am-rotina">{d.rotina.map((b, i) => <li key={i}><span>{b.inicio ?? ''}</span>{b.titulo}</li>)}</ul>
      </>}
    </section>
  )
}
