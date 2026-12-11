'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseAdmin'
import { DIMENSOES, corNota } from '../analises/RelatorioReuniao'
import RailCrm from '../RailCrm'
import '../crm-vidro.css'

// "O Que Melhorar": plano de melhoria escrito pelo Claude a partir de todas as
// análises de reuniões (tabela crm_planos_melhoria, usa-se a linha mais recente).
// Os números do topo são calculados em direto a partir de crm_analises_reuniao.

type Prioridade = {
  titulo: string; porque: string; evidencia: string; como_fazer: string[]
  diz_assim: string; nao_digas: string; metrica: string
}
type Plano = {
  id: string; created_at: string; baseado_em: number; titulo: string; diagnostico: string; regra_de_ouro: string
  prioridades: Prioridade[]; guiao: { tempo: string; fase: string; objetivo: string; fazer: string }[]
  situacoes: { quando: string; responde: string }[]; o_que_manter: string[]
}
type Linha = { nota: number | null; scores: Record<string, number>; contact_id: string }

function media(ns: number[]) {
  return ns.length ? Math.round((ns.reduce((s, n) => s + n, 0) / ns.length) * 10) / 10 : null
}
const fmt = (n: number | null) => (n == null ? '—' : n.toLocaleString('pt-PT'))

function Titulo({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="cv-ph mv-tit">
      <h2>{children}</h2>
      {sub && <span className="cv-sub">{sub}</span>}
    </div>
  )
}

function CartaoPrioridade({ p, n, aberto, onToggle }: { p: Prioridade; n: number; aberto: boolean; onToggle: () => void }) {
  return (
    <div className={`mv-prio ${aberto ? 'on' : ''}`}>
      <button onClick={onToggle} className="mv-prio-b">
        <span className="mv-n">{String(n).padStart(2, '0')}</span>
        <span className="mv-prio-t">
          <b>{p.titulo}</b>
          {!aberto && <small>{p.porque}</small>}
        </span>
        <span className="cv-sq mv-seta"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" /></svg></span>
      </button>
      {aberto && (
        <div className="mv-prio-c">
          <p className="mv-txt">{p.porque}</p>
          <div className="cv-tile">
            <p className="mv-rot">Nas tuas reuniões</p>
            <p className="mv-txt2">{p.evidencia}</p>
          </div>
          <div>
            <p className="mv-rot ouro">Como proceder</p>
            <ol className="mv-passos">
              {p.como_fazer.map((c, i) => (
                <li key={i}><span>{String(i + 1).padStart(2, '0')}</span>{c}</li>
              ))}
            </ol>
          </div>
          <div className="mv-frases">
            <div className="mv-diz">
              <p className="mv-rot">Diz assim</p>
              <p>{p.diz_assim}</p>
            </div>
            <div className="mv-evita">
              <p className="mv-rot">Evita</p>
              <p>{p.nao_digas}</p>
            </div>
          </div>
          <p className="mv-mede"><span>Mede-te por</span>{p.metrica}</p>
        </div>
      )}
    </div>
  )
}

export default function MelhorarPage() {
  const [plano, setPlano] = useState<Plano | null>(null)
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [estados, setEstados] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [aberta, setAberta] = useState<number | null>(0)
  const [situacao, setSituacao] = useState<number | null>(null)

  useEffect(() => {
    (async () => {
      const [{ data: p }, { data: a }] = await Promise.all([
        supabase.from('crm_planos_melhoria').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('crm_analises_reuniao').select('nota,scores,contact_id'),
      ])
      const lista = (a ?? []) as Linha[]
      const ids = Array.from(new Set(lista.map(l => l.contact_id)))
      if (ids.length) {
        const { data: ls } = await supabase.from('crm_contacts').select('id,status').in('id', ids)
        setEstados(Object.fromEntries((ls ?? []).map(l => [l.id, l.status])))
      }
      setPlano(p as Plano | null)
      setLinhas(lista)
      setLoading(false)
    })()
  }, [])

  if (loading) return (
    <main className="crm-v">
      <div className="cv-fundo" aria-hidden />
      <div className="cv-loading" style={{ position: 'relative', paddingTop: '40vh' }}>A preparar o plano…</div>
    </main>
  )

  const notaMedia = media(linhas.map(l => Number(l.nota)).filter(n => !isNaN(n)))
  const medias = DIMENSOES.map(d => ({ ...d, v: media(linhas.map(l => l.scores?.[d.key]).filter((n): n is number => typeof n === 'number')) }))
  const ordenadas = medias.filter(d => d.v != null).sort((x, y) => (x.v ?? 0) - (y.v ?? 0))
  const pior = ordenadas[0], melhor = ordenadas[ordenadas.length - 1]
  const encerradas = linhas.filter(l => estados[l.contact_id] === 'Fechou' || ['NÃO FECHOU', 'Encerrado', 'Cancelado', 'Sem resposta'].includes(estados[l.contact_id]))
  const fecharam = encerradas.filter(l => estados[l.contact_id] === 'Fechou').length
  const taxa = encerradas.length ? Math.round((fecharam / encerradas.length) * 100) : null
  const novas = plano ? linhas.length - plano.baseado_em : 0
  const corMedia = notaMedia != null && notaMedia >= 7.5 ? 'cv-ok' : notaMedia != null && notaMedia >= 5 ? 'cv-ouro' : 'mv-mau'

  return (
    <main className="crm-v">
      <div className="cv-fundo" aria-hidden />
      <RailCrm ativo="/crm/melhorar" />

      <div className="cv-wrap mv">
        {/* ── TOPO ── */}
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>O que melhorar</h1>
              <p>Plano de vendas{plano ? <> · <b>baseado em {plano.baseado_em} {plano.baseado_em === 1 ? 'reunião' : 'reuniões'}</b> · atualizado a {new Date(plano.created_at).toLocaleDateString('pt-PT')}</> : null}</p>
            </div>
          </div>
          <div className="cv-sp" />
          <Link href="/crm/analises" className="cv-btn">‹ Análises</Link>
          <div className="cv-user"><span>RM</span><div><b>Rui M.</b><small>RL Photo.Video</small></div></div>
        </header>

        {plano && novas > 0 && (
          <p className="mv-aviso"><i />Há {novas} {novas === 1 ? 'análise nova' : 'análises novas'} desde este plano. Pede ao Claude para atualizar o plano de melhoria.</p>
        )}

        {/* ── CAPA: título do plano + números ── */}
        <section className="cv-panel cv-bloco mv-capa">
          <p className="mv-kicker">RL Photo.Video · Plano de vendas</p>
          <h2 className="mv-titulo">{plano?.titulo ?? 'Ainda não há plano. Analisa algumas reuniões primeiro.'}</h2>
          {linhas.length > 0 && (
            <div className="mv-kpis">
              <div className="cv-tile">
                <p className="cv-tl">Nota média</p>
                <p className={`cv-tv ${corMedia}`}>{fmt(notaMedia)}<small> /10</small></p>
                <div className="cv-bar"><i style={{ width: `${(notaMedia ?? 0) * 10}%` }} /></div>
              </div>
              <div className="cv-tile">
                <p className="cv-tl">Taxa de fecho</p>
                <p className="cv-tv cv-ouro">{taxa != null ? `${taxa}%` : '—'}</p>
                <p className="cv-ts">{fecharam} de {encerradas.length} reuniões analisadas</p>
              </div>
              <div className="cv-tile">
                <p className="cv-tl">Ponto forte</p>
                <p className="cv-tv cv-ok mv-pal">{melhor?.label ?? '—'}</p>
                <p className="cv-ts">{melhor ? `média ${fmt(melhor.v)}` : ''}</p>
              </div>
              <div className="cv-tile">
                <p className="cv-tl">A trabalhar</p>
                <p className="cv-tv mv-mau mv-pal">{pior?.label ?? '—'}</p>
                <p className="cv-ts">{pior ? `média ${fmt(pior.v)}` : ''}</p>
              </div>
            </div>
          )}
        </section>

        {plano && (<>
          {/* Regra de ouro */}
          <section className="cv-panel cv-bloco mv-ouro">
            <p className="mv-rot ouro">Regra de ouro</p>
            <p className="mv-regra">{plano.regra_de_ouro}</p>
          </section>

          {/* Diagnóstico + 5 áreas */}
          <div className="mv-diag">
            <section className="cv-panel cv-bloco">
              <Titulo>Diagnóstico</Titulo>
              <p className="mv-txt">{plano.diagnostico}</p>
            </section>
            <section className="cv-panel cv-bloco">
              <Titulo sub="Média de todas as reuniões">As 5 áreas</Titulo>
              <div className="mv-areas">
                {medias.map(d => (
                  <div key={d.key}>
                    <span>{d.label}</span>
                    <div className="cv-bar g"><i style={{ width: `${(d.v ?? 0) * 10}%`, background: corNota(d.v), transition: 'width .8s ease' }} /></div>
                    <b>{fmt(d.v)}</b>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Prioridades */}
          <section className="cv-panel cv-bloco">
            <Titulo sub="Por ordem de impacto nas vendas. Abre cada uma para ver como proceder.">As tuas prioridades</Titulo>
            <div className="mv-lista">
              {plano.prioridades.map((p, i) => (
                <CartaoPrioridade key={i} p={p} n={i + 1} aberto={aberta === i} onToggle={() => setAberta(aberta === i ? null : i)} />
              ))}
            </div>
          </section>

          <>
            {/* Guião */}
            <section className="cv-panel cv-bloco">
              <Titulo sub="A estrutura que deves seguir em cada reunião de 60 minutos">Guião da reunião ideal</Titulo>
              <ol className="mv-guiao">
                {plano.guiao.map((g, i) => (
                  <li key={i}>
                    <i />
                    <div className="mv-g-h">
                      <span>{g.tempo}</span>
                      <b>{g.fase}</b>
                      <em>{g.objetivo}</em>
                    </div>
                    <p>{g.fazer}</p>
                  </li>
                ))}
              </ol>
            </section>

            {/* Situações difíceis */}
            <section className="cv-panel cv-bloco">
              <Titulo sub="Clica numa frase para ver como responder">Quando ouvires…</Titulo>
              <div className="mv-sits">
                {plano.situacoes.map((s, i) => (
                  <button key={i} onClick={() => setSituacao(situacao === i ? null : i)} className={`mv-sit ${situacao === i ? 'on' : ''}`}>
                    <b>{s.quando}</b>
                    {situacao === i && <p>{s.responde}</p>}
                  </button>
                ))}
              </div>
            </section>
          </>

          {/* O que manter */}
          <section className="cv-panel cv-bloco">
            <Titulo sub="Já funciona: não mudes">O que manter</Titulo>
            <ul className="mv-manter">
              {plano.o_que_manter.map((m, i) => (
                <li key={i}><span>+</span>{m}</li>
              ))}
            </ul>
          </section>
        </>)}
      </div>
    </main>
  )
}
