'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseAdmin'
import FunilFluxo from './FunilFluxo'
import { parseOrcamento } from '@/lib/crm'
import '../crm-vidro.css'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'

type Contact = {
  id: string
  status: string
  como_chegou: string
  lead_prioridade: string
  tipo_evento: string
  orcamento: string
  servicos: string
  data_entrada: string
  data_casamento: string
  data_fecho: string
  status_updated_at: string
  motivo_nao_fechou: string | null
  valor_proposto: number | null
  valor_fechado: number | null
}

type Historico = { contact_id: string; status_de: string | null; status_para: string | null; created_at: string }

// Cores no tom do portal: dourados, salva (fechou) e rosa (não fechou)
const STATUS_COLORS: Record<string, string> = {
  'Fechou': '#9db58b', 'Negociação': '#e6c98f', 'Follow Up 1': '#d8be93', 'Follow Up 2': '#c4a26e', 'Follow Up 3': '#a9864f', 'Por Contactar': '#efe2c8',
  'Contactado': '#b9a888', 'Reunião Agendada': '#e0b78a', 'NÃO FECHOU': '#d8a59b',
  'Agendar Reunião': '#cfa978', 'Sem resposta': '#8b7d6b', 'Encerrado': '#6b604f',
  'Cancelado': '#9c6b5e', 'Iniciar': 'rgba(243,237,226,.25)',
}
const STATUS_ORDEM = ['Por Contactar','Iniciar','Contactado','Agendar Reunião','Reunião Agendada','Negociação','Follow Up 1','Follow Up 2','Follow Up 3']
const MOTIVO_COLORS = ['#d8a59b','#e0b78a','#d8be93','#c4a26e','#b9a888','#a9864f','#8b7d6b']
const PRIO_COLORS: Record<string, string> = { 'Alta': '#d8a59b', 'Médio': '#d8be93', 'Baixa': '#9db58b', 'QUENTE': '#efe2c8', 'MORNA': '#c4a26e', 'FRIA': '#8b7d6b', 'Não def.': '#6b604f' }
const COR_LEADS = 'rgba(243,237,226,.26)'
const COR_FECHOS = '#d8be93'
const MONTH_LABELS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']

const clean = (v: string) => (v || '').replace(/[\[\]"]/g, '').trim() || 'Não indicado'
// Valor de uma lead: o valor fechado, senão o proposto, senão a leitura do orçamento (a mesma do quadro do CRM)
const valorDe = (c: Contact) => Number(c.valor_fechado) > 0 ? Number(c.valor_fechado) : Number(c.valor_proposto) > 0 ? Number(c.valor_proposto) : parseOrcamento(c.orcamento)

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="cv-dica-graf">
      <p className="cv-dg-t">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2 text-sm">
          <span className="w-2 h-2 rounded-full" style={{ background: p.fill || p.color }} />
          <span className="text-white/70">{p.name}:</span>
          <span className="text-white font-semibold">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

function PieTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="cv-dica-graf">
      <p className="text-white font-semibold">{payload[0].name}</p>
      <p className="text-[#d8be93]">{payload[0].value}</p>
    </div>
  )
}

function TabelaTaxa({ titulo, linhas, corTaxa }: { titulo: string; linhas: { name: string; leads: number; fechos: number; taxa: number }[]; corTaxa: (t: number) => string }) {
  return (
    <div className="cv-tabela-scroll">
      <table className="cv-tabela">
        <thead><tr><th>{titulo}</th><th>Leads</th><th>Fechos</th><th>Taxa</th></tr></thead>
        <tbody>
          {linhas.map(row => (
            <tr key={row.name}>
              <td className="cv-nome">{row.name}</td>
              <td>{row.leads}</td>
              <td className="cv-ok">{row.fechos || '—'}</td>
              <td><b className={corTaxa(row.taxa)}>{row.taxa > 0 ? `${row.taxa}%` : '—'}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Barra da esquerda (a mesma família do /crm)
const RAIL: [string, string, string][] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/crm', 'CRM', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/crm/nova', 'Nova Lead', 'M12 5v14M5 12h14'],
  ['/crm/follow-up', 'Follow Up', 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z'],
  ['/crm/stats', 'Estatísticas', 'M4 20h16M7 16V10M12 16V5M17 16v-4'],
  ['/crm/portais', 'Portais', 'M4 5a1 1 0 011-1h5v7H4V5zM14 4h5a1 1 0 011 1v4h-6V4zM14 13h6v6a1 1 0 01-1 1h-5v-7zM4 15h6v5H5a1 1 0 01-1-1v-4z'],
  ['/crm/analises', 'Análise Reuniões', 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6'],
  ['/crm/nps', 'NPS', 'M12 17.3l-5.5 3.2 1.5-6.2L3 10.1l6.4-.5L12 3.7l2.6 5.9 6.4.5-5 4.2 1.5 6.2z'],
]
function RailStats() {
  return (
    <nav className="cv-rail" aria-label="Atalhos do CRM">
      {RAIL.map(([href, tip, d], i) => [
        <Link key={href} href={href} data-tip={tip} className={href === '/crm/stats' ? 'on' : ''}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
        </Link>,
        i === 0 ? <span key="sep" className="cv-rail-sep" /> : null,
      ])}
    </nav>
  )
}

export default function StatsPage() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [yearFilter, setYearFilter] = useState('Todos')

  const [historico, setHistorico] = useState<Historico[]>([])

  useEffect(() => {
    supabase.from('crm_contacts')
      .select('id,status,como_chegou,lead_prioridade,tipo_evento,orcamento,servicos,data_entrada,data_casamento,data_fecho,status_updated_at,motivo_nao_fechou,valor_proposto,valor_fechado')
      .then(({ data }) => { setContacts(data ?? []); setLoading(false) })
    supabase.from('crm_status_history')
      .select('contact_id,status_de,status_para,created_at')
      .is('evento', null)
      .order('created_at', { ascending: true })
      .limit(5000)
      .then(({ data }) => setHistorico(data ?? []))
  }, [])

  if (loading) return (
    <main className="crm-v">
      <div className="cv-fundo" aria-hidden />
      <div className="cv-loading" style={{ position: 'relative', paddingTop: '40vh' }}>A carregar…</div>
    </main>
  )

  const allYears = Array.from(new Set(contacts.map(c => c.data_entrada?.slice(0,4)).filter(Boolean))).sort()
  const years = ['Todos', ...allYears]
  const all = yearFilter === 'Todos' ? contacts : contacts.filter(c => c.data_entrada?.startsWith(yearFilter))

  /* ── KPIs ── */
  const total = all.length
  const fechados = all.filter(c => c.status === 'Fechou')
  const taxaFecho = total > 0 ? Math.round((fechados.length / total) * 100) : 0
  const valorFechado = fechados.reduce((s, c) => s + valorDe(c), 0)
  const fechadosComOrc = fechados.filter(c => valorDe(c) > 0)
  const valorMedio = fechadosComOrc.length > 0 ? valorFechado / fechadosComOrc.length : 0
  const CLOSED_S = ['Fechou','NÃO FECHOU','Encerrado','Cancelado','Sem resposta']
  const pipelineAtivo = all.filter(c => !CLOSED_S.includes(c.status)).reduce((s, c) => s + valorDe(c), 0)

  // Tempo médio até fecho (dias)
  const temposFecho = fechados
    .filter(c => c.data_fecho && c.data_entrada)
    .map(c => Math.round((new Date(c.data_fecho).getTime() - new Date(c.data_entrada).getTime()) / 86400000))
    .filter(d => d >= 0)
  const tempoMedio = temposFecho.length > 0 ? Math.round(temposFecho.reduce((a, b) => a + b, 0) / temposFecho.length) : null

  /* ── Leads & Fechos por Mês (entrada + fecho real) ── */
  const monthlyMap: Record<string, { leads: number; fechos: number; valor: number }> = {}
  all.forEach(c => {
    if (!c.data_entrada) return
    const key = c.data_entrada.slice(0, 7)
    if (!monthlyMap[key]) monthlyMap[key] = { leads: 0, fechos: 0, valor: 0 }
    monthlyMap[key].leads++
  })
  fechados.forEach(c => {
    // Usa data_fecho real se existir; fallback para status_updated_at; último recurso data_entrada
    const dateStr = c.data_fecho || c.status_updated_at || c.data_entrada
    if (!dateStr) return
    const key = dateStr.slice(0, 7)
    if (!monthlyMap[key]) monthlyMap[key] = { leads: 0, fechos: 0, valor: 0 }
    monthlyMap[key].fechos++
    monthlyMap[key].valor += valorDe(c)
  })
  const monthlyData = Object.entries(monthlyMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => {
      const [yr, mo] = key.split('-')
      return { key, label: `${MONTH_LABELS[parseInt(mo)-1]} ${yr.slice(2)}`, ...v, taxa: v.leads > 0 ? Math.round((v.fechos/v.leads)*100) : 0 }
    })

  /* ── Casamentos por mês (data_casamento dos fechados) ── */
  const weddingMonthMap: Record<string, number> = {}
  fechados.forEach(c => {
    if (!c.data_casamento) return
    const mo = parseInt(c.data_casamento.slice(5,7)) - 1
    if (isNaN(mo)) return
    const label = MONTH_LABELS[mo]
    weddingMonthMap[label] = (weddingMonthMap[label] || 0) + 1
  })
  const weddingMonthData = MONTH_LABELS
    .map(m => ({ name: m, casamentos: weddingMonthMap[m] || 0 }))
    .filter(d => d.casamentos > 0)

  /* ── Lead time médio (meses entre entrada e casamento) ── */
  const leadTimes = fechados
    .filter(c => c.data_casamento && c.data_entrada)
    .map(c => {
      const entrada = new Date(c.data_entrada)
      const casamento = new Date(c.data_casamento)
      return Math.round((casamento.getTime() - entrada.getTime()) / (1000*60*60*24*30))
    })
    .filter(m => m > 0)
  const leadTimeMedio = leadTimes.length > 0 ? Math.round(leadTimes.reduce((a,b) => a+b,0) / leadTimes.length) : null

  /* ── Serviços ── */
  const servicosMap: Record<string, { leads: number; fechos: number }> = {}
  all.forEach(c => {
    const raw = (c.servicos || '').replace(/[\[\]"]/g, '').trim()
    const items = raw ? raw.split(',').map(s => s.trim()).filter(Boolean) : ['Não indicado']
    items.forEach(s => {
      if (!servicosMap[s]) servicosMap[s] = { leads: 0, fechos: 0 }
      servicosMap[s].leads++
      if (c.status === 'Fechou') servicosMap[s].fechos++
    })
  })
  const servicosData = Object.entries(servicosMap)
    .sort((a, b) => b[1].leads - a[1].leads)
    .map(([name, v]) => ({ name, leads: v.leads, fechos: v.fechos, taxa: v.leads > 0 ? Math.round((v.fechos/v.leads)*100) : 0 }))

  /* ── Como Chegou ── */
  const comoMap: Record<string, { leads: number; fechos: number }> = {}
  all.forEach(c => {
    const k = clean(c.como_chegou)
    if (!comoMap[k]) comoMap[k] = { leads: 0, fechos: 0 }
    comoMap[k].leads++
    if (c.status === 'Fechou') comoMap[k].fechos++
  })
  const comoData = Object.entries(comoMap)
    .sort((a, b) => b[1].leads - a[1].leads)
    .map(([name, v]) => ({ name, leads: v.leads, fechos: v.fechos, taxa: v.leads > 0 ? Math.round((v.fechos/v.leads)*100) : 0 }))

  /* ── Status + Prioridade ── */
  const statusMap: Record<string, number> = {}
  all.forEach(c => { const k = c.status || 'Sem status'; statusMap[k] = (statusMap[k]||0)+1 })
  const statusData = Object.entries(statusMap).sort((a,b) => b[1]-a[1]).map(([name, value]) => ({ name, value }))

  const prioMap: Record<string, number> = {}
  all.forEach(c => { const k = c.lead_prioridade || 'Não def.'; prioMap[k] = (prioMap[k]||0)+1 })
  const prioData = Object.entries(prioMap).map(([name, value]) => ({ name, value }))

  /* ── Motivos de não fechar ── */
  const naoFecharam = all.filter(c => c.status === 'NÃO FECHOU')
  const motivoMap: Record<string, number> = {}
  naoFecharam.forEach(c => {
    const k = (c.motivo_nao_fechou || 'Sem motivo').replace(/^Outro: .*/, 'Outro')
    motivoMap[k] = (motivoMap[k] || 0) + 1
  })
  const motivoData = Object.entries(motivoMap).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }))

  /* ── Histórico: onde se perdem e tempo médio em cada passo ── */
  const idsAno = new Set(all.map(c => c.id))
  const hist = historico.filter(h => idsAno.has(h.contact_id))
  const perdidasMap: Record<string, number> = {}
  hist.forEach(h => {
    if (h.status_para === 'NÃO FECHOU' && h.status_de) perdidasMap[h.status_de] = (perdidasMap[h.status_de] || 0) + 1
  })
  const perdidasData = Object.entries(perdidasMap).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }))

  const passoDias: Record<string, number[]> = {}
  const porContacto: Record<string, Historico[]> = {}
  hist.forEach(h => { (porContacto[h.contact_id] ||= []).push(h) })
  Object.values(porContacto).forEach(lista => {
    for (let i = 1; i < lista.length; i++) {
      const passo = lista[i].status_de
      if (!passo) continue
      const dias = (new Date(lista[i].created_at).getTime() - new Date(lista[i - 1].created_at).getTime()) / 86400000
      ;(passoDias[passo] ||= []).push(dias)
    }
  })
  const passoData = STATUS_ORDEM
    .filter(s => passoDias[s]?.length)
    .map(s => ({ name: s, dias: Math.round((passoDias[s].reduce((a, b) => a + b, 0) / passoDias[s].length) * 10) / 10, n: passoDias[s].length }))

  const eur = (n: number) => n > 0 ? Math.round(n).toLocaleString('pt-PT') + ' €' : '—'
  const corTaxa = (t: number) => t >= 50 ? 'cv-ok' : t >= 25 ? 'cv-ouro' : 'cv-fraco'
  const eixo = { fill: 'rgba(243,237,226,.45)', fontSize: 10, fontFamily: 'RL Montserrat' }
  const eixo2 = { fill: 'rgba(243,237,226,.3)', fontSize: 10, fontFamily: 'RL Montserrat' }
  const legenda = (v: string) => <span style={{ color: 'rgba(243,237,226,.6)', fontSize: 11 }}>{v}</span>
  const KPIS = [
    { l: 'Total leads', v: String(total) },
    { l: 'Fecharam', v: String(fechados.length), c: 'cv-ok' },
    { l: 'Taxa de fecho', v: `${taxaFecho}%`, barra: taxaFecho },
    { l: 'Valor fechado', v: eur(valorFechado), c: 'cv-ouro' },
    { l: 'Valor médio', v: eur(valorMedio), s: fechadosComOrc.length > 0 ? `${fechadosComOrc.length} contratos` : undefined },
    { l: 'Pipeline ativo', v: eur(pipelineAtivo), c: 'cv-ouro' },
  ]

  return (
    <main className="crm-v">
      <div className="cv-fundo" aria-hidden />
      <RailStats />

      <div className="cv-wrap">
        {/* ── TOPO ── */}
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>Estatísticas</h1>
              <p>CRM · <b>{total} leads analisadas</b></p>
            </div>
          </div>
          <div className="cv-anos" role="group" aria-label="Ano de entrada">
            {years.map(y => (
              <button key={y} onClick={() => setYearFilter(y)} className={yearFilter === y ? 'on' : ''}>{y === 'Todos' ? 'Todos os anos' : y}</button>
            ))}
          </div>
          <div className="cv-sp" />
          <Link href="/crm" className="cv-btn">‹ CRM</Link>
          <div className="cv-user"><span>RM</span><div><b>Rui M.</b><small>RL Photo.Video</small></div></div>
        </header>

        {/* ── KPIS ── */}
        <section className="cv-panel cv-bloco">
          <div className="cv-ph"><h2>Visão geral</h2><span className="cv-sub">{yearFilter === 'Todos' ? 'Todas as leads' : `Leads que entraram em ${yearFilter}`}</span></div>
          <div className="cv-kpis">
            {KPIS.map(k => (
              <div key={k.l} className="cv-tile">
                <p className="cv-tl">{k.l}</p>
                <p className={`cv-tv ${k.c ?? ''}`}>{k.v}</p>
                {k.barra !== undefined && <div className="cv-bar"><i style={{ width: `${k.barra}%` }} /></div>}
                {k.s && <p className="cv-ts">{k.s}</p>}
              </div>
            ))}
          </div>
          {/* ── MÉTRICAS SECUNDÁRIAS ── */}
          {(tempoMedio !== null || leadTimeMedio !== null) && (
            <div className="cv-duo">
              {tempoMedio !== null && (
                <div className="cv-tile cv-linha">
                  <b>{tempoMedio}<small>d</small></b>
                  <span><em>Tempo médio até fecho</em><small>dias entre entrada e fecho</small></span>
                </div>
              )}
              {leadTimeMedio !== null && (
                <div className="cv-tile cv-linha">
                  <b>{leadTimeMedio}<small>m</small></b>
                  <span><em>Lead time médio</em><small>meses antes do casamento que reservam</small></span>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ── FLUXO DA LEAD (portal com calendário primeiro) ── */}
        <FunilFluxo />

        {/* ── LEADS & FECHOS POR MÊS + DETALHE MENSAL ── */}
        {monthlyData.length > 0 && (
          <div className="cv-duas">
            <section className="cv-panel cv-bloco">
              <div className="cv-ph"><h2>Leads e fechos por mês</h2><span className="cv-leg"><i className="l" />Leads<i className="f" />Fechos</span></div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={monthlyData} margin={{ left: -14, right: 6, bottom: 24 }}>
                  <XAxis dataKey="label" tick={eixo} axisLine={false} tickLine={false} angle={-30} textAnchor="end" interval={0} />
                  <YAxis tick={eixo2} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(216,190,147,.06)' }} />
                  <Bar dataKey="leads" name="Leads" fill={COR_LEADS} radius={[5, 5, 0, 0]} />
                  <Bar dataKey="fechos" name="Fechos" fill={COR_FECHOS} radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </section>
            <section className="cv-panel cv-bloco">
              <div className="cv-ph"><h2>Detalhe mensal</h2></div>
              <div className="cv-tabela-scroll">
                <table className="cv-tabela">
                  <thead><tr><th>Mês</th><th>Leads</th><th>Fechados</th><th>Taxa</th><th>Valor €</th></tr></thead>
                  <tbody>
                    {[...monthlyData].reverse().map(row => (
                      <tr key={row.key}>
                        <td>{row.label}</td>
                        <td>{row.leads}</td>
                        <td className="cv-ok">{row.fechos || '—'}</td>
                        <td><b className={corTaxa(row.taxa)}>{row.taxa > 0 ? `${row.taxa}%` : '—'}</b></td>
                        <td className="cv-ouro">{eur(row.valor)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr><td>Total</td><td>{total}</td><td className="cv-ok">{fechados.length}</td><td className="cv-ok">{taxaFecho}%</td><td className="cv-ouro">{eur(valorFechado)}</td></tr>
                  </tfoot>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ── SERVIÇOS ── */}
        {servicosData.length > 0 && (
          <section className="cv-panel cv-bloco">
            <div className="cv-ph"><h2>Serviços</h2><span className="cv-leg"><i className="l" />Leads<i className="f" />Fechos</span></div>
            <div className="cv-duas cv-dentro">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={servicosData.slice(0, 8)} layout="vertical" margin={{ left: 0, right: 16 }}>
                  <XAxis type="number" tick={eixo2} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={eixo} axisLine={false} tickLine={false} width={130} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(216,190,147,.06)' }} />
                  <Bar dataKey="leads" name="Leads" fill={COR_LEADS} radius={[0, 5, 5, 0]} />
                  <Bar dataKey="fechos" name="Fechos" fill={COR_FECHOS} radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <TabelaTaxa titulo="Serviço" linhas={servicosData} corTaxa={corTaxa} />
            </div>
          </section>
        )}

        {/* ── CASAMENTOS POR MÊS DO ANO + FONTE DE LEADS ── */}
        <div className="cv-duas">
          {weddingMonthData.length > 0 && (
            <section className="cv-panel cv-bloco">
              <div className="cv-ph"><h2>Casamentos por mês do ano</h2></div>
              <p className="cv-nota">Baseado nos casamentos fechados: mostra os meses mais populares</p>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={weddingMonthData} margin={{ left: -14, right: 6 }}>
                  <XAxis dataKey="name" tick={eixo} axisLine={false} tickLine={false} />
                  <YAxis tick={eixo2} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(216,190,147,.06)' }} />
                  <Bar dataKey="casamentos" name="Casamentos" fill="url(#cvBarraOuro)" radius={[6, 6, 0, 0]} />
                  <defs><linearGradient id="cvBarraOuro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#efe2c8" /><stop offset="1" stopColor="#9c7c47" /></linearGradient></defs>
                </BarChart>
              </ResponsiveContainer>
            </section>
          )}
          {comoData.length > 0 && (
            <section className="cv-panel cv-bloco">
              <div className="cv-ph"><h2>Fonte de leads</h2><span className="cv-leg"><i className="l" />Leads<i className="f" />Fechos</span></div>
              <ResponsiveContainer width="100%" height={Math.max(200, comoData.length * 34)}>
                <BarChart data={comoData} layout="vertical" margin={{ left: 0, right: 16 }}>
                  <XAxis type="number" tick={eixo2} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={eixo} axisLine={false} tickLine={false} width={110} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(216,190,147,.06)' }} />
                  <Bar dataKey="leads" name="Leads" fill={COR_LEADS} radius={[0, 5, 5, 0]} />
                  <Bar dataKey="fechos" name="Fechos" fill={COR_FECHOS} radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <TabelaTaxa titulo="Fonte" linhas={comoData} corTaxa={corTaxa} />
            </section>
          )}
        </div>

        {/* ── PORQUE NÃO FECHAM + ONDE SE PERDEM ── */}
        <div className="cv-duas">
          <section className="cv-panel cv-bloco">
            <div className="cv-ph"><h2>Porque não fecham</h2><span className="cv-sub">{naoFecharam.length} leads com Não Fechou</span></div>
            {motivoData.length > 0 ? (
              <div className="cv-motivos">
                {motivoData.map((m, i) => (
                  <div key={m.name}>
                    <div className="cv-motivo-l"><span>{m.name}</span><b>{m.value} · {Math.round((m.value / naoFecharam.length) * 100)}%</b></div>
                    <div className="cv-bar g"><i style={{ width: `${(m.value / naoFecharam.length) * 100}%`, background: m.name === 'Sem motivo' ? '#6b604f' : MOTIVO_COLORS[i % MOTIVO_COLORS.length] }} /></div>
                  </div>
                ))}
              </div>
            ) : <p className="cv-vazio">Sem dados</p>}
          </section>
          <section className="cv-panel cv-bloco">
            <div className="cv-ph"><h2>Onde se perdem</h2></div>
            <p className="cv-nota">Último passo antes de Não Fechou. Dados desde 17 set 2026</p>
            {perdidasData.length > 0 ? (
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={perdidasData} layout="vertical" margin={{ left: 0, right: 16 }}>
                  <XAxis type="number" tick={eixo2} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={eixo} axisLine={false} tickLine={false} width={120} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(216,190,147,.06)' }} />
                  <Bar dataKey="value" name="Perdidas" radius={[0, 5, 5, 0]}>
                    {perdidasData.map((d, i) => <Cell key={i} fill={STATUS_COLORS[d.name] ?? '#6b604f'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="cv-vazio">Ainda sem dados. Vai encher à medida que mudas status no CRM.</p>}
          </section>
        </div>

        {/* ── TEMPO MÉDIO EM CADA PASSO ── */}
        <section className="cv-panel cv-bloco">
          <div className="cv-ph"><h2>Tempo médio em cada passo</h2></div>
          <p className="cv-nota">Dias que uma lead fica em cada status antes de mudar. Dados desde 17 set 2026</p>
          {passoData.length > 0 ? (
            <div className="cv-passos">
              {passoData.map(p => (
                <div key={p.name} className="cv-tile">
                  <p className="cv-tl cv-ponto"><i style={{ background: STATUS_COLORS[p.name] ?? '#6b604f' }} />{p.name}</p>
                  <p className="cv-tv">{p.dias}<small> dias</small></p>
                  <p className="cv-ts">{p.n} {p.n === 1 ? 'passagem' : 'passagens'}</p>
                </div>
              ))}
            </div>
          ) : <p className="cv-vazio">Ainda sem dados. Vai encher à medida que mudas status no CRM.</p>}
        </section>

        {/* ── STATUS + PRIORIDADE ── */}
        <div className="cv-duas">
          <section className="cv-panel cv-bloco">
            <div className="cv-ph"><h2>Distribuição por status</h2></div>
            <ResponsiveContainer width="100%" height={290}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="45%" outerRadius={95} innerRadius={58} paddingAngle={2} stroke="none">
                  {statusData.map((entry, i) => <Cell key={i} fill={STATUS_COLORS[entry.name] ?? '#6b604f'} />)}
                </Pie>
                <Tooltip content={<PieTooltip />} />
                <Legend formatter={legenda} iconType="circle" iconSize={8} />
              </PieChart>
            </ResponsiveContainer>
          </section>
          <section className="cv-panel cv-bloco">
            <div className="cv-ph"><h2>Lead prioridade</h2></div>
            <ResponsiveContainer width="100%" height={290}>
              <PieChart>
                <Pie data={prioData} dataKey="value" nameKey="name" cx="50%" cy="45%" outerRadius={95} innerRadius={58} paddingAngle={3} stroke="none">
                  {prioData.map((entry, i) => <Cell key={i} fill={PRIO_COLORS[entry.name] ?? '#6b604f'} />)}
                </Pie>
                <Tooltip content={<PieTooltip />} />
                <Legend formatter={legenda} iconType="circle" iconSize={8} />
              </PieChart>
            </ResponsiveContainer>
          </section>
        </div>
      </div>
    </main>
  )
}
