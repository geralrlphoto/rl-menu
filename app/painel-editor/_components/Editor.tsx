'use client'

// De quem é o painel. O editor chega sempre com ?freelancer=<o seu id> (middleware);
// o admin escolhe. Sem editor não se mostra painel nenhum: antes apareciam exemplos.

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { getEditorId, rememberEditorId } from '../_data/freelancer-profile'

type Equipa = { id: string; nome: string }[]
const Contexto = createContext<{ id: string | null; equipa: Equipa; escolher: (id: string) => void }>({ id: null, equipa: [], escolher: () => {} })

export function PortaEditor({ children }: { children: ReactNode }) {
  const naUrl = useSearchParams()?.get('freelancer') ?? null
  const pathname = usePathname(), router = useRouter()
  const [id, setId] = useState<string | null | undefined>(undefined)   // undefined = ainda a ver
  const [equipa, setEquipa] = useState<Equipa | null>(null)

  useEffect(() => { setId(getEditorId(naUrl)); rememberEditorId(naUrl) }, [naUrl, pathname])
  useEffect(() => {
    fetch('/api/painel-editor/equipa').then(r => r.json()).then(d => setEquipa(d.equipa ?? [])).catch(() => setEquipa([]))
  }, [])

  const escolher = (novo: string) => { rememberEditorId(novo); router.push(`${pathname}?freelancer=${novo}`) }

  return (
    <Contexto.Provider value={{ id: id ?? null, equipa: equipa ?? [], escolher }}>
      {/* A chave faz cada página recomeçar do zero quando se muda de editor */}
      {id ? <div key={id}>{children}</div> : (
        <main className="crm-v ft ed ed-sub">
          <div className="ft-fundo" aria-hidden />
          <div className="cv-wrap">
            <section className="ed-capa"><div>
              <h2>Painel do Editor</h2>
              <p>{id === undefined || !equipa ? 'A carregar…' : equipa.length ? 'De quem queres ver o painel?' : 'Não foi possível abrir o painel. Entra outra vez pelo portal.'}</p>
            </div></section>
            {id === null && !!equipa?.length && (
              <div className="cv-chips">{equipa.map(e => <button key={e.id} type="button" className="cv-chip" onClick={() => escolher(e.id)}>{e.nome.trim()}</button>)}</div>
            )}
          </div>
        </main>
      )}
    </Contexto.Provider>
  )
}

/** Só para o admin: mudar de editor */
export function TrocarEditor() {
  const { id, equipa, escolher } = useContext(Contexto)
  if (!id || !equipa.length) return null
  return (
    <select className="ed-trocar" aria-label="Ver o painel de" value={id} onChange={e => escolher(e.target.value)}>
      {!equipa.some(e => e.id === id) && <option value={id}>Outro membro</option>}
      {equipa.map(e => <option key={e.id} value={e.id}>{e.nome.trim()}</option>)}
    </select>
  )
}
