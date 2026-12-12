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

/* Arco de circunferência em graus (0 = direita, sentido dos ponteiros) */
const arco = (cx: number, cy: number, r: number, de: number, ate: number) => {
  const p = (g: number) => `${(cx + r * Math.cos(g * Math.PI / 180)).toFixed(2)} ${(cy + r * Math.sin(g * Math.PI / 180)).toFixed(2)}`
  return `M${p(de)}A${r} ${r} 0 ${ate - de > 180 ? 1 : 0} 1 ${p(ate)}`
}

export function Prazos({ titulo, projetos, href }: { titulo: string; projetos: Proj[]; href: string }) {
  const contar = (p: Proj[]) => {
    const atraso = p.filter(atrasado).length
    const semana = p.filter(x => x.dias !== null && x.dias >= 0 && x.dias <= 7).length
    return { n: p.length, atraso, semana, depois: p.length - atraso - semana }
  }
  const fases = [...new Set(projetos.map(p => p.fase))].map(fase => ({ fase, ...contar(projetos.filter(x => x.fase === fase)) })).sort((a, b) => b.n - a.n)
  const max = Math.max(1, ...fases.map(f => f.n))
  const total = contar(projetos)
  return (
    <div className="am-prazos">
      <Link href={href}><b>{titulo}</b><span>Abrir</span></Link>
      <div className="am-aneis">
        <svg viewBox="0 0 160 160" role="img" aria-label={`${titulo}: ${total.n} em aberto, ${SERIES.map(([k, n]) => `${total[k]} ${n.toLowerCase()}`).join(', ')}`}>
          {SERIES.map(([k], i) => {
            const r = 72 - i * 17
            return (
              <g key={k} className={k}>
                <path className="am-fundo" d={arco(80, 80, r, 135, 405)} />
                {total[k] > 0 && <path className="am-valor" d={arco(80, 80, r, 135, 135 + Math.max(1, total[k] / total.n * 270))} />}
              </g>
            )
          })}
          <text x="80" y="90" className="am-centro">{total.n}</text>
        </svg>
        <dl>{SERIES.map(([k, n]) => <div key={k} className={k}><dt>{n}</dt><dd>{total[k]}</dd></div>)}</dl>
      </div>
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
  const passo = Math.max(1, Math.ceil(Math.max(1, ...m.map(x => x.entradas)) / 4))
  const topo = passo * 4
  const maxDia = Math.max(1, ...dias.map(x => x.n))
  const soma = (v: number[]) => v.reduce((s, n) => s + n, 0)
  const total = soma(m.map(x => x.entradas)), fechadas = soma(m.map(x => x.fechadas))
  return (
    <section className="cv-panel">
      <div className="cv-ph"><h2>Leads, 6 meses</h2><Link href="/crm/stats" className="am-ver">Estatísticas</Link></div>
      <p className="am-leg"><span className="fechou">Fecharam</span><span className="entrou">Não fecharam ou em aberto</span></p>
      <div className="am-meses">
        <div className="am-eixo" aria-hidden="true">{[4, 3, 2, 1, 0].map(n => <span key={n}>{n * passo}</span>)}</div>
        {m.map(x => {
          const nome = mesCurto(`${x.mes}-15`)
          const texto = `${nome}: entraram ${x.entradas}, fecharam ${x.fechadas}`
          return (
            <div key={x.mes} className="am-mes" data-tip={texto} tabIndex={0} role="img" aria-label={texto}>
              <div className="am-tubo">
                <div style={{ height: `${x.entradas / topo * 100}%` }}>
                  <b>{x.entradas}</b>
                  {x.entradas > x.fechadas && <i style={{ flexGrow: x.entradas - x.fechadas }} />}
                  {x.fechadas > 0 && <i className="f" style={{ flexGrow: x.fechadas }} />}
                </div>
              </div>
              <span>{nome}</span>
            </div>
          )
        })}
      </div>
      <p className="am-pe">Fecharam <b>{fechadas} de {total}</b>{total > 0 && ` (${Math.round(fechadas / total * 100)}%)`}.</p>
      <div className="am-14">
        <p><span>Entradas por dia, 14 dias</span><small>Últimos 7 dias <b>{soma(dias.slice(-7).map(x => x.n))}</b>, 7 anteriores <b>{soma(dias.slice(0, 7).map(x => x.n))}</b></small></p>
        <div className="am-pinos" role="img" aria-label={`Leads por dia nos últimos 14 dias: ${dias.map(x => x.n).join(', ')}`}>
          {dias.map((x, i) => <i key={i} className={x.n ? 'tem' : ''} style={{ height: `${12 + x.n / maxDia * 88}%` }}>{x.n > 0 && <b>{x.n}</b>}</i>)}
        </div>
      </div>
    </section>
  )
}

export function Objetivos({ d }: { d: Dados }) {
  const ano = Number(d.hoje.slice(0, 4))
  const passou = Math.round((Date.parse(d.hoje) - Date.UTC(ano, 0, 1)) / (Date.UTC(ano + 1, 0, 1) - Date.UTC(ano, 0, 1)) * 100)
  return (
    <section className="cv-panel">
      <div className="cv-ph"><h2>Objetivos de {ano}</h2></div>
      <div className="am-objs">
        {d.objetivos.map(o => {
          const pct = o.atual === null || !o.target ? null : Math.round(o.atual / o.target * 100)
          const cheio = Math.min(100, Math.max(0, pct ?? 0))
          const dinheiro = /fatura/i.test(o.id)
          const f = (n: number) => dinheiro ? euros(n) : String(Math.round(n))
          return (
            <div key={o.id} className="am-obj">
              <p><span>{o.label}</span>{pct !== null && <em className={pct >= passou ? 'bom' : ''}>{pct >= 100 ? 'Cumprido' : pct >= passou ? 'No ritmo' : 'Abaixo do ritmo'}</em>}</p>
              <svg viewBox="0 0 200 116" role="img" aria-label={`${o.label}: ${pct === null ? 'sem dados' : `${pct}% do objetivo`}. Já passou ${passou}% do ano.`}>
                {Array.from({ length: 41 }, (_, i) => (
                  <path key={i} className={`am-tique${pct !== null && i * 2.5 <= cheio ? ' on' : ''}`} d="M4 104h6" transform={`rotate(${i * 4.5} 100 104)`} />
                ))}
                <path className="am-fundo" d={arco(100, 104, 76, 180, 360)} />
                {cheio > 0 && <path className="am-valor" d={arco(100, 104, 76, 180, 180 + cheio * 1.8)} />}
                <path className="am-ano" d="M13 104h22" transform={`rotate(${passou * 1.8} 100 104)`} />
                <text x="100" y="98" className="am-centro">{pct === null ? 'Sem dados' : `${pct}%`}</text>
              </svg>
              {o.atual !== null && <small><b>{f(o.atual)}</b> de {f(o.target)}</small>}
            </div>
          )
        })}
      </div>
      {d.objetivos.length
        ? <p className="am-pe">O traço claro marca quanto do ano já passou ({passou}%). A faturação soma os valores dos eventos do ano.</p>
        : <p className="am-vazio">Sem objetivos para este ano.</p>}
      <div className="am-feitos">
        <div><span>Entregas de fotografia</span><b>{d.departamentos.fotografia.entregues.length}</b><small>em 30 dias</small></div>
        <div><span>Filmes entregues</span><b>{d.departamentos.video.entregues.length}</b><small>em 30 dias</small></div>
        <div><span>Leads fechadas</span><b>{d.leads.fechadas.length}</b><small>em 30 dias</small></div>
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
