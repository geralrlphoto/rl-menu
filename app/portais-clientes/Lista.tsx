'use client'

// Lista dos portais: filtros, pesquisa e grupos por mês

import { useState } from 'react'
import AdminPortalLink from './AdminPortalLink'
import CopiarLinkButton from './CopiarLinkButton'

export type Portal = { referencia: string; nome: string; data: string | null; local: string | null; tipo: string | null }

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const FILTROS = { futuros: 'Por acontecer', passados: 'Já realizados', semdata: 'Sem data', todos: 'Todos' } as const
type Filtro = keyof typeof FILTROS

const limpo = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function Lista({ portais, hoje }: { portais: Portal[]; hoje: string }) {
  const [filtro, setFiltro] = useState<Filtro>('futuros')
  const [procura, setProcura] = useState('')

  const grupo: Record<Filtro, Portal[]> = {
    futuros: portais.filter(p => p.data && p.data >= hoje),
    passados: portais.filter(p => p.data && p.data < hoje).reverse(), // os mais recentes primeiro
    semdata: portais.filter(p => !p.data),
    todos: portais,
  }

  // A pesquisa procura em todos os portais, seja qual for o filtro
  const palavras = limpo(procura).split(/\s+/).filter(Boolean)
  const visiveis = palavras.length
    ? portais.filter(p => { const t = limpo(`${p.nome} ${p.referencia} ${p.local ?? ''}`); return palavras.every(x => t.includes(x)) })
    : grupo[filtro]

  const meses = new Map<string, Portal[]>()
  for (const p of visiveis) {
    const nome = p.data ? `${MESES[+p.data.slice(5, 7) - 1]} ${p.data.slice(0, 4)}` : 'Sem data'
    meses.set(nome, [...(meses.get(nome) ?? []), p])
  }

  return (
    <>
      <section className="cv-filtros pc-filtros">
        <div className="cv-chips">
          {(Object.keys(FILTROS) as Filtro[]).map(f => (
            <button key={f} type="button" aria-pressed={!palavras.length && filtro === f} onClick={() => { setFiltro(f); setProcura('') }}
              className={`cv-chip ${!palavras.length && filtro === f ? 'on' : ''}`}>
              {FILTROS[f]} <b>{grupo[f].length}</b>
            </button>
          ))}
        </div>
        <input type="search" value={procura} onChange={e => setProcura(e.target.value)} className="pc-campo"
          aria-label="Procurar portal" placeholder="Procurar nome, referência ou local…" />
      </section>

      {visiveis.length === 0 && <p className="cv-panel cv-vazio">{palavras.length ? 'Nenhum portal encontrado.' : 'Não há portais neste filtro.'}</p>}

      {[...meses].map(([mes, lista]) => (
        <section key={mes}>
          <h2 className="cv-h2 pc-mes">{mes} <small>{lista.length}</small></h2>
          <div className="pc-grelha">
            {lista.map(p => (
              <div key={p.referencia} className="cv-panel pc-cartao">
                <AdminPortalLink referencia={p.referencia} tipoPortal={p.tipo ?? undefined} className="pc-abrir">
                  {p.data && <time dateTime={p.data}>{p.data.slice(8, 10)}</time>}
                  <span>
                    <b>{p.nome || p.referencia}</b>
                    <small>{[p.nome && p.referencia, p.tipo === 'batizado' && 'Batizado', p.local].filter(Boolean).join(' · ')}</small>
                  </span>
                </AdminPortalLink>
                <CopiarLinkButton url={`/portal-${p.tipo === 'batizado' ? 'batizado' : 'cliente'}/ref/${encodeURIComponent(p.referencia)}`} nome={p.nome || p.referencia} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
