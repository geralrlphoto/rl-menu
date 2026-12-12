'use client'

// Gráficos e painéis de leitura do Account Manager

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Arcos, Barras, MeioAnel, Pontos, eur } from '../financas-gerais/[ano]/Graficos'
import { mensagemEditor, prazo, telWa, type Dados, type Editor, type Proj } from './logica'

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
export const quando = (n: number) => n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : `${n} dias`
export const atrasado = (p: { dias: number | null }) => p.dias !== null && p.dias < 0
const mesCurto = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('pt-PT', { month: 'short' }).replace('.', '')

/* Os gráficos são os das Finanças Gerais, para as duas páginas terem o mesmo desenho */
export function Prazos({ titulo, projetos, href }: { titulo: string; projetos: Proj[]; href: string }) {
  const atraso = projetos.filter(atrasado).length
  const semana = projetos.filter(x => x.dias !== null && x.dias >= 0 && x.dias <= 7).length
  const partes = [...new Set(projetos.map(p => p.fase))].map(fase => ({ l: fase, v: projetos.filter(x => x.fase === fase).length }))
  const nota = (fase: string) => {
    const n = projetos.filter(x => x.fase === fase && atrasado(x)).length
    return n ? plural(n, 'atrasado', 'atrasados') : ''
  }
  return (
    <section className="cv-panel">
      <div className="cv-ph fg-ph">
        <div>
          <h2>{titulo}</h2>
          <p><span className={atraso ? 'mau' : ''}>{plural(atraso, 'atrasado', 'atrasados')}</span>, {semana} até 7 dias, {projetos.length - atraso - semana} mais tarde ou sem prazo</p>
        </div>
        <Link href={href} className="am-ver">Abrir</Link>
      </div>
      <Arcos partes={partes} unidade="EM ABERTO" valor={String} nota={nota} vazio="Nada em aberto." />
    </section>
  )
}

export function Leads({ d }: { d: Dados }) {
  const m = d.graficos.meses
  const total = m.reduce((s, x) => s + x.entradas, 0), fechadas = m.reduce((s, x) => s + x.fechadas, 0)
  return (
    <section className="cv-panel">
      <div className="cv-ph fg-ph">
        <div>
          <h2>Leads, 6 meses</h2>
          <p>Fecharam {fechadas} de {total}{total > 0 && ` (${Math.round(fechadas / total * 100)}%)`}.</p>
        </div>
        <p className="am-leg"><span>Entraram</span><span className="ouro">Fecharam</span></p>
        <Link href="/crm/stats" className="am-ver">Estatísticas</Link>
      </div>
      <Barras nome="Leads por mês" inteiros
        dados={m.map(x => ({ l: mesCurto(`${x.mes}-15`), v: x.fechadas, antes: x.entradas, dica: [['Entraram', String(x.entradas)], ['Fecharam', String(x.fechadas)]] }))} />
    </section>
  )
}

export function Objetivos({ d }: { d: Dados }) {
  const ano = Number(d.hoje.slice(0, 4))
  const passou = Math.round((Date.parse(d.hoje) - Date.UTC(ano, 0, 1)) / (Date.UTC(ano + 1, 0, 1) - Date.UTC(ano, 0, 1)) * 100)
  const dias = d.graficos.dias14, soma = (v: typeof dias) => v.reduce((s, x) => s + x.n, 0)
  return (
    <section className="cv-panel">
      <div className="cv-ph fg-ph"><div><h2>Visão geral</h2><p>Já passou {passou}% de {ano}. A faturação soma os valores dos eventos do ano.</p></div></div>
      <div className="fg-quatro">
        {d.objetivos.map(o => {
          const dinheiro = /fatura/i.test(o.id)
          const f = (n: number) => dinheiro ? eur(Math.round(n)) : String(Math.round(n))
          return (
            <div key={o.id} className="cv-tile">
              <p className="cv-tl">{o.label}: {f(o.target)}</p>
              {o.atual === null || !o.target
                ? <p className="am-vazio">Sem dados</p>
                : <MeioAnel pct={o.atual / o.target * 100} nota={o.atual >= o.target ? `cumprido, ${f(o.atual)}` : `vai em ${f(o.atual)}`} />}
            </div>
          )
        })}
        <div className="cv-tile">
          <p className="cv-tl">Leads em 7 dias</p>
          <p className="fg-v"><b>{soma(dias.slice(-7))}</b><small>{soma(dias.slice(0, 7))} nos 7 anteriores</small></p>
          <Pontos cor="#d8be93" valor={String} dados={dias.map(x => ({ l: `${Number(x.dia.slice(8, 10))} ${mesCurto(x.dia)}`, v: x.n }))} />
        </div>
        <div className="cv-tile">
          <p className="cv-tl">Feito em 30 dias</p>
          <ul className="am-feitos">
            <li><b>{d.departamentos.fotografia.entregues.length}</b>entregas de fotografia</li>
            <li><b>{d.departamentos.video.entregues.length}</b>filmes entregues</li>
            <li><b>{d.leads.fechadas.length}</b>leads fechadas</li>
          </ul>
        </div>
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
