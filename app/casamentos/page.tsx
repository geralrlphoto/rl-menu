'use client'

// Casamentos: escolha da temporada, em vidro (mesmo sistema do CRM e da Fotografia)

import { useEffect, useState } from 'react'
import Link from 'next/link'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import '../crm/crm-vidro.css'
import './casamentos.css'

// Fotografias locais (public/temporadas), para não gastar tráfego do Supabase
const ANOS = [2025, 2026, 2027, 2028]

const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/casamentos', 'Casamentos', 'M9 20a6 6 0 100-12 6 6 0 000 12zM15 20a6 6 0 100-12 6 6 0 000 12zM10 4h4'],
  ['/calendario', 'Calendário', 'M4 6h16v14H4zM8 3v4M16 3v4M4 11h16'],
  ['/crm', 'CRM', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/portais-clientes', 'Portais', 'M4 5a1 1 0 011-1h5v7H4V5zM14 4h5a1 1 0 011 1v4h-6V4zM14 13h6v6a1 1 0 01-1 1h-5v-7zM4 15h6v5H5a1 1 0 01-1-1v-4z'],
  ['/edicao-fotografia', 'Dep. de Fotografia', 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  ['/edicao-video', 'Dep. de Vídeo', 'M3 7h12v10H3zM15 11l6-3v8l-6-3z'],
]

type Evento = { id: string; notion_id?: string | null; cliente: string; data_evento: string; local: string; tipo_evento: string[] }
type Temporada = { casamentos: number; eventos: number; realizados: number; foto: number; video: number; futuros: Evento[] }

const dia0 = (d: string) => new Date(d.slice(0, 10) + 'T00:00:00')
const euros = (n: number) => `${n.toLocaleString('pt-PT', { maximumFractionDigits: 0, useGrouping: true })} €`
function quando(d: string) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
  const n = Math.round((dia0(d).getTime() - hoje.getTime()) / 86400000)
  return n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : `${n} dias`
}

async function lerAno(ano: number): Promise<Temporada> {
  const r = await fetch(`/api/eventos-supabase?ano=${ano}`)
  if (!r.ok) throw new Error(String(r.status))
  const d = await r.json()
  const eventos: Evento[] = d.events ?? []
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
  const comData = eventos.filter(e => e.data_evento)
  return {
    casamentos: eventos.filter(e => (e.tipo_evento ?? []).includes('CASAMENTO')).length,
    eventos: eventos.length,
    realizados: comData.filter(e => dia0(e.data_evento) < hoje).length,
    foto: d.totais?.foto ?? 0,
    video: d.totais?.video ?? 0,
    futuros: comData.filter(e => dia0(e.data_evento) >= hoje).sort((a, b) => a.data_evento.localeCompare(b.data_evento)),
  }
}

export default function CasamentosPage() {
  const atual = new Date().getFullYear()
  const [temporadas, setTemporadas] = useState<Record<number, Temporada>>({})
  const [falhou, setFalhou] = useState(false)
  const [pronto, setPronto] = useState(false)

  useEffect(() => {
    Promise.all(ANOS.map(ano =>
      lerAno(ano).then(t => setTemporadas(p => ({ ...p, [ano]: t }))).catch(() => setFalhou(true))
    )).then(() => setPronto(true))
  }, [])

  const t = temporadas[atual]
  const todas = Object.values(temporadas)
  const proximos = ANOS.flatMap(a => temporadas[a]?.futuros ?? []).slice(0, 5)
  const total = todas.reduce((s, x) => s + x.casamentos, 0)
  // Faturação = valor de vídeo; a fotografia é cobrada ao cliente mas segue para o fotógrafo
  const faturado = todas.reduce((s, x) => s + x.video, 0)

  return (
    <main className="crm-v ft cs">
      <div className="cs-fundo" aria-hidden />
      <RailCrm ativo="/casamentos" itens={RAIL} />

      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo" aria-hidden>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="9" cy="13" r="5.5" /><circle cx="15" cy="13" r="5.5" /></svg>
            </span>
            <div>
              <h1>Casamentos</h1>
              <p>Clientes · <b>Temporadas</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <Link href="/calendario" className="cv-btn">Calendário</Link>
          <Link href={`/eventos-2026?ano=${atual}`} className="cv-btn ouro">Abrir {atual}</Link>
        </header>

        <section className="ft-hero">
          <h2>Cada temporada, casamento a casamento</h2>
          <p>{pronto && !falhou ? `${total} casamentos em ${ANOS.length} temporadas. ` : ''}Escolhe o ano para abrires os eventos.</p>
        </section>

        {falhou && <p className="ft-erro" role="alert">Não foi possível carregar todas as temporadas. Atualiza a página.</p>}

        <nav className="cs-anos" aria-label="Escolhe a temporada">
          {ANOS.map(ano => {
            const x = temporadas[ano]
            const feito = x?.eventos ? Math.round((x.realizados / x.eventos) * 100) : 0
            return (
              <Link key={ano} href={`/eventos-2026?ano=${ano}`} className={`cs-ano${ano === atual ? ' on' : ''}`}>
                <span className="cs-foto" style={{ backgroundImage: `url(/temporadas/${ano}.webp)` }} aria-hidden />
                <span className="cs-estado">{ano < atual ? 'Terminada' : ano === atual ? 'Em curso' : 'Por vir'}</span>
                <b>{ano}</b>
                <span className="cs-linha"><span>{x ? `${x.casamentos} casamentos` : '—'}</span><span>{x ? `${x.realizados}/${x.eventos} feitos` : ''}</span></span>
                <span className="cv-bar"><i style={{ width: `${feito}%` }} /></span>
              </Link>
            )
          })}
        </nav>

        <div className="ft-duas">
          <section className="cv-panel">
            <div className="cv-ph"><h2>Próximos eventos</h2></div>
            {proximos.length === 0
              ? <p className="cv-vazio">{pronto ? 'Sem eventos marcados.' : 'A carregar…'}</p>
              : proximos.map(e => {
                const d = dia0(e.data_evento)
                const outro = (e.tipo_evento ?? []).includes('CASAMENTO') ? '' : (e.tipo_evento?.[0] ?? '').toLowerCase()
                return (
                  <Link key={e.id} href={`/eventos-2026/${e.notion_id || e.id}`} className="cs-evento">
                    <span className="cs-dia"><b>{d.getDate()}</b><small>{d.toLocaleDateString('pt-PT', { month: 'short' }).replace('.', '')}</small></span>
                    <span className="cs-nome"><b>{e.cliente || 'Sem nome'}</b><small>{[outro, e.local].filter(Boolean).join(' · ') || 'Local por definir'}</small></span>
                    <em>{quando(e.data_evento)}</em>
                  </Link>
                )
              })}
          </section>

          <section className="cv-panel">
            <div className="cv-ph"><h2>Contas de {atual}</h2></div>
            <div className="ft-tempo"><span><b>Faturação em vídeo</b><small>O que fica na RL</small></span><em className="ouro">{t ? euros(t.video) : '—'}</em></div>
            <div className="ft-tempo"><span><b>Cobrado em fotografia</b><small>Segue para o fotógrafo</small></span><em>{t ? euros(t.foto) : '—'}</em></div>
            <div className="ft-tempo"><span><b>Eventos realizados</b><small>Casamentos, batizados e outros</small></span><em>{t ? `${t.realizados}/${t.eventos}` : '—'}</em></div>
            <div className="ft-tempo"><span><b>Vídeo nas {ANOS.length} temporadas</b><small>De {ANOS[0]} a {ANOS[ANOS.length - 1]}</small></span><em>{pronto && !falhou ? euros(faturado) : '—'}</em></div>
          </section>
        </div>
      </div>
    </main>
  )
}
