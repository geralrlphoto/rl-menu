'use client'

import { useState } from 'react'

// Relatório crítico de uma reunião com noivos (tabela crm_analises_reuniao).
// Usado na ficha do CRM (/crm/[id]) e no painel /crm/analises.

export type Recorte = {
  titulo: string; quem?: string; inicio?: string; fim?: string; frase: string
  porque?: string; uso?: string; gancho?: string; autorizacao?: boolean; ficheiro?: string
}
export type Ponto = { titulo: string; detalhe?: string; momento?: string; categoria?: string; gravidade?: 'alta' | 'média' | 'baixa' }
// Quem falou mais, em % das palavras (analise_reunioes/medir_fala.py)
export type TempoFala = {
  rui: number; casal: number
  pessoas?: { nome: string; pct: number }[]
  blocos?: { min: number; rui: number }[]
  leitura?: string
}
export type Analise = {
  id: string
  contact_id: string
  data_reuniao: string | null
  duracao_min: number | null
  nota: number | null
  veredicto: string | null
  resumo: string | null
  perfil: Record<string, string>
  scores: Record<string, number>
  pontos_fortes: Ponto[]
  pontos_fracos: Ponto[]
  melhorar: Ponto[]
  proximos_passos: string[]
  follow_up?: string | null
  recortes?: Recorte[]
  tempo_fala?: TempoFala | null
  created_at: string
}

export const ANALISE_COLS =
  'id,contact_id,data_reuniao,duracao_min,nota,veredicto,resumo,perfil,scores,pontos_fortes,pontos_fracos,melhorar,proximos_passos,follow_up,recortes,tempo_fala,created_at'

export const DIMENSOES: { key: string; label: string }[] = [
  { key: 'rapport', label: 'Ligação' },
  { key: 'descoberta', label: 'Descoberta' },
  { key: 'apresentacao', label: 'Apresentação' },
  { key: 'objecoes', label: 'Objeções' },
  { key: 'fecho', label: 'Fecho' },
]

const PERFIL_LABELS: Record<string, string> = {
  casal: 'O casal', evento: 'Evento', valores: 'O que valorizam', orcamento: 'Orçamento', concorrencia: 'Concorrência',
}

export function corNota(n: number | null | undefined) {
  if (n == null) return '#6b7280'
  if (n >= 7.5) return '#4ade80'
  if (n >= 5) return '#facc15'
  return '#f87171'
}

export function fmtData(d: string | null) {
  if (!d) return '—'
  const [y, m, dd] = d.split('-')
  return `${dd}/${m}/${y}`
}

export function NotaAnel({ nota, size = 64 }: { nota: number | null; size?: number }) {
  const r = (size - 8) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(10, nota ?? 0)) / 10
  const cor = corNota(nota)
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="4" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={cor} strokeWidth="4" fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset .8s ease' }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-light text-white" style={{ fontSize: size * 0.28 }}>
        {nota != null ? Number(nota).toLocaleString('pt-PT', { maximumFractionDigits: 1 }) : '—'}
      </span>
    </div>
  )
}

function Barras({ scores }: { scores: Record<string, number> }) {
  return (
    <div className="flex flex-col gap-2.5">
      {DIMENSOES.map(d => {
        const v = scores?.[d.key]
        return (
          <div key={d.key} className="flex items-center gap-3">
            <span className="w-24 text-[10px] tracking-[0.2em] uppercase text-white/40 shrink-0">{d.label}</span>
            <div className="flex-1 h-1.5 rounded-full bg-white/8 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${(v ?? 0) * 10}%`, background: corNota(v), transition: 'width .8s ease' }} />
            </div>
            <span className="w-6 text-right text-xs text-white/70">{v ?? '—'}</span>
          </div>
        )
      })}
    </div>
  )
}

function QuemFalou({ t }: { t: TempoFala }) {
  const linhas = [{ nome: 'Rui', pct: t.rui }, ...(t.pessoas?.length ? t.pessoas : [{ nome: 'Casal', pct: t.casal }])]
  return (
    <div className="border-t border-white/8 pt-4 flex flex-col gap-4">
      <p className="text-[10px] tracking-[0.3em] uppercase text-white/35">Quem falou mais</p>
      <div className="grid md:grid-cols-2 gap-5">
        <div className="flex flex-col gap-2.5">
          {linhas.map((l, i) => (
            <div key={l.nome} className="flex items-center gap-3">
              <span className="w-24 text-xs text-white/60 shrink-0 truncate">{l.nome}</span>
              <div className="flex-1 h-1.5 rounded-full bg-white/8 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${l.pct}%`, background: i ? 'rgba(255,255,255,.45)' : '#d8be93' }} />
              </div>
              <span className="w-10 text-right text-xs text-white/70">{l.pct}%</span>
            </div>
          ))}
        </div>
        {!!t.blocos?.length && (
          <div>
            <div className="flex gap-1 h-16">
              {t.blocos.map(b => (
                <div key={b.min} title={`A partir do minuto ${b.min}: Rui ${b.rui}%, casal ${100 - b.rui}%`} className="flex-1 flex flex-col justify-end rounded bg-white/10 overflow-hidden">
                  <div style={{ height: `${b.rui}%`, background: '#d8be93' }} />
                </div>
              ))}
            </div>
            <div className="flex gap-1 mt-1">
              {t.blocos.map(b => <span key={b.min} className="flex-1 text-center text-[10px] text-white/40">{b.min}</span>)}
            </div>
            <p className="text-[11px] text-white/40 mt-1">A tua parte da conversa a cada 5 minutos</p>
          </div>
        )}
      </div>
      {t.leitura && <p className="text-[13px] leading-relaxed text-white/60">{t.leitura}</p>}
    </div>
  )
}

const GRAV: Record<string, string> = {
  alta: 'bg-red-500/15 text-red-300 border-red-500/30',
  'média': 'bg-yellow-500/15 text-yellow-200 border-yellow-500/30',
  baixa: 'bg-white/5 text-white/50 border-white/15',
}

function ListaPontos({ itens, tipo }: { itens: Ponto[]; tipo: 'forte' | 'fraco' | 'melhorar' }) {
  const [aberto, setAberto] = useState<number | null>(null)
  const cor = tipo === 'forte' ? 'text-green-400' : tipo === 'fraco' ? 'text-red-400' : 'text-gold'
  const simbolo = tipo === 'forte' ? '+' : tipo === 'fraco' ? '−' : '→'
  if (!itens?.length) return <p className="text-sm text-white/30">Nada registado.</p>
  return (
    <ul className="flex flex-col gap-2">
      {itens.map((p, i) => (
        <li key={i}>
          <button onClick={() => setAberto(aberto === i ? null : i)}
            className="w-full text-left bg-white/[0.03] hover:bg-white/[0.06] border border-white/8 rounded-xl px-4 py-3 transition-colors">
            <div className="flex items-start gap-3">
              <span className={`${cor} text-lg leading-5 shrink-0`}>{simbolo}</span>
              <span className="flex-1 text-sm text-white/90">{p.titulo}</span>
              {p.gravidade && <span className={`text-[9px] tracking-[0.15em] uppercase px-2 py-0.5 rounded-full border shrink-0 ${GRAV[p.gravidade] ?? GRAV.baixa}`}>{p.gravidade}</span>}
              {p.momento && <span className="text-[10px] font-mono text-white/30 shrink-0 mt-0.5">{p.momento}</span>}
            </div>
            {aberto === i && p.detalhe && (
              <p className="mt-2 ml-7 text-[13px] leading-relaxed text-white/55">{p.detalhe}</p>
            )}
          </button>
        </li>
      ))}
    </ul>
  )
}

function BotaoCopiar({ texto, label }: { texto: string; label: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button onClick={async () => { await navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 1500) }}
      className="text-[9px] tracking-[0.2em] uppercase px-2.5 py-1 rounded-lg border border-white/15 text-white/50 hover:text-gold hover:border-gold/50 transition-colors shrink-0">
      {ok ? 'Copiado' : label}
    </button>
  )
}

function ListaRecortes({ itens }: { itens?: Recorte[] }) {
  if (!itens?.length) return <p className="text-sm text-white/30">Sem recortes para esta reunião.</p>
  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[12px] text-white/40 leading-relaxed">
        Frases e momentos para as redes sociais. Os que mostram os noivos só se publicam com a autorização deles.
      </p>
      {itens.map((r, i) => (
        <div key={i} className="bg-white/[0.03] border border-white/8 rounded-xl px-4 py-3 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-gold/70 font-mono text-xs">{String(i + 1).padStart(2, '0')}</span>
            <span className="flex-1 min-w-0 text-sm text-white/90">{r.titulo}</span>
            {r.quem && <span className="text-[10px] text-white/40">{r.quem}</span>}
            {(r.inicio || r.fim) && <span className="text-[10px] font-mono text-white/30">{r.inicio}{r.fim ? `–${r.fim}` : ''}</span>}
            <span className={`text-[9px] tracking-[0.15em] uppercase px-2 py-0.5 rounded-full border ${r.autorizacao ? 'bg-yellow-500/15 text-yellow-200 border-yellow-500/30' : 'bg-green-500/10 text-green-300 border-green-500/25'}`}>
              {r.autorizacao ? 'Pedir autorização' : 'Pode publicar'}
            </span>
          </div>
          <p className="font-cormorant italic text-white/85 text-lg leading-snug">“{r.frase}”</p>
          {r.gancho && <p className="text-[13px] text-white/70"><span className="text-[10px] tracking-[0.2em] uppercase text-gold/70 mr-2">Gancho</span>{r.gancho}</p>}
          {r.uso && <p className="text-[13px] text-white/55"><span className="text-[10px] tracking-[0.2em] uppercase text-white/35 mr-2">Uso</span>{r.uso}</p>}
          {r.porque && <p className="text-[13px] leading-relaxed text-white/45">{r.porque}</p>}
          {r.ficheiro && (
            <div className="flex items-center gap-2 pt-1">
              <span className="flex-1 min-w-0 truncate text-[11px] font-mono text-white/30" title={r.ficheiro}>{r.ficheiro}</span>
              <BotaoCopiar texto={r.ficheiro} label="Copiar caminho" />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

const TABS = [
  { key: 'fracos', label: 'Pontos fracos' },
  { key: 'fortes', label: 'Pontos fortes' },
  { key: 'melhorar', label: 'A melhorar' },
  { key: 'recortes', label: 'Recortes' },
  { key: 'perfil', label: 'Perfil do casal' },
] as const

export default function RelatorioReuniao({ a }: { a: Analise }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('fracos')
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row gap-5 sm:items-center">
        <NotaAnel nota={a.nota} size={84} />
        <div className="flex-1 min-w-0">
          <p className="text-[10px] tracking-[0.3em] uppercase text-white/35">
            Reunião {fmtData(a.data_reuniao)}{a.duracao_min ? ` · ${a.duracao_min} min` : ''}
          </p>
          {a.veredicto && <p className="font-cormorant italic text-white/85 text-lg sm:text-xl leading-snug mt-1">{a.veredicto}</p>}
        </div>
      </div>

      <div className="grid md:grid-cols-[1fr_280px] gap-5">
        {a.resumo && <p className="text-sm leading-relaxed text-white/60">{a.resumo}</p>}
        <Barras scores={a.scores} />
      </div>

      {a.tempo_fala && <QuemFalou t={a.tempo_fala} />}

      <div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {TABS.map(t => {
            const n = t.key === 'fracos' ? a.pontos_fracos?.length : t.key === 'fortes' ? a.pontos_fortes?.length : t.key === 'melhorar' ? a.melhorar?.length : t.key === 'recortes' ? (a.recortes?.length || null) : null
            return (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`text-[10px] tracking-[0.2em] uppercase px-3 py-1.5 rounded-lg border transition-all ${tab === t.key ? 'border-gold/60 text-gold bg-gold/10' : 'border-white/10 text-white/40 hover:text-white/70'}`}>
                {t.label}{n != null ? ` · ${n}` : ''}
              </button>
            )
          })}
        </div>
        {tab === 'fracos' && <ListaPontos itens={a.pontos_fracos} tipo="fraco" />}
        {tab === 'fortes' && <ListaPontos itens={a.pontos_fortes} tipo="forte" />}
        {tab === 'melhorar' && <ListaPontos itens={a.melhorar} tipo="melhorar" />}
        {tab === 'recortes' && <ListaRecortes itens={a.recortes} />}
        {tab === 'perfil' && (
          <dl className="grid sm:grid-cols-2 gap-3">
            {Object.entries(a.perfil || {}).map(([k, v]) => (
              <div key={k} className="bg-white/[0.03] border border-white/8 rounded-xl px-4 py-3">
                <dt className="text-[10px] tracking-[0.25em] uppercase text-gold/70 mb-1">{PERFIL_LABELS[k] ?? k}</dt>
                <dd className="text-[13px] leading-relaxed text-white/70">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {a.follow_up && (
        <div className="border-t border-white/8 pt-4">
          <div className="flex items-center gap-3 mb-2">
            <p className="flex-1 text-[10px] tracking-[0.3em] uppercase text-white/35">Follow-up · por enviar</p>
            <BotaoCopiar texto={a.follow_up} label="Copiar mensagem" />
          </div>
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-white/70 bg-white/[0.03] border border-white/8 rounded-xl px-4 py-3">{a.follow_up}</p>
        </div>
      )}

      {a.proximos_passos?.length > 0 && (
        <div className="border-t border-white/8 pt-4">
          <p className="text-[10px] tracking-[0.3em] uppercase text-white/35 mb-2">Próximos passos</p>
          <ol className="flex flex-col gap-1.5">
            {a.proximos_passos.map((p, i) => (
              <li key={i} className="flex gap-3 text-sm text-white/70">
                <span className="text-gold/70 font-mono text-xs mt-0.5">{String(i + 1).padStart(2, '0')}</span>{p}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
