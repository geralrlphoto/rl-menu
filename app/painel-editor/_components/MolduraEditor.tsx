'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import RailCrm, { type ItemRail } from '@/app/crm/RailCrm'
import '@/app/crm/crm-vidro.css'
import '../subpaginas.css'
import { getEditorId } from '../_data/freelancer-profile'
import { NotificationBell } from './NotificationBell'
import { MessagesBell } from './MessagesBell'

// Barra da esquerda, comum ao dashboard e às sub-páginas do painel
export const RAIL_EDITOR: ItemRail[] = [
  ['/painel-editor', 'Dashboard', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/painel-editor/novos-projetos', 'Projetos', 'M3 7h12v10H3zM15 11l6-3.5v9L15 13'],
  ['/painel-editor/pagamentos', 'Pagamentos', 'M17 6.5A6.5 6.5 0 1017 17.5M4 10.5h9M4 13.5h9'],
  ['/painel-editor/tarefas', 'Tarefas', 'M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M11 6.5h9M11 13.5h9M11 19h6'],
  ['/painel-editor/calendario', 'Calendário', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
  ['/painel-editor/workflow', 'Workflow', 'M4 4h6v5H4zM14 15h6v5h-6zM7 9v4a2 2 0 002 2h5'],
  ['/painel-editor/musicas', 'Biblioteca', 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z'],
  ['/painel-editor/dados-pessoais', 'Dados Pessoais', 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5'],
  ['/painel-editor/guia', 'Guia do Portal', 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 113.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17h.01'],
]

export type NumeroEditor = { l: string; v: string | number; cor?: string; ativo?: boolean; onClick?: () => void }

/**
 * Fundo, barra, topo e capa das sub-páginas do painel do editor.
 * Vive dentro de `<main className="crm-v ft ed ed-sub">`; os modais ficam fora
 * desta moldura para abrirem por cima da barra.
 */
export function MolduraEditor({ ativo, titulo, texto, acoes, numeros, children }: {
  ativo: string
  titulo: string
  texto: string
  acoes?: React.ReactNode
  numeros?: NumeroEditor[]
  children: React.ReactNode
}) {
  const [id, setId] = useState<string | null>(null)
  const [membro, setMembro] = useState<{ nome: string; foto: string } | null>(null)

  useEffect(() => {
    const editor = getEditorId()
    setId(editor)
    if (!editor) return
    let cancelado = false
    fetch(`/api/painel-editor/perfil?freelancer=${editor}`)
      .then(r => r.json())
      .then(d => {
        const primeiro = String(d?.base?.nome ?? '').trim().split(' ')[0]
        if (cancelado || !primeiro) return
        setMembro({
          nome: primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase(),
          foto: d?.base?.foto_url || d?.perfil?.foto || '',
        })
      })
      .catch(() => {})
    return () => { cancelado = true }
  }, [])

  const sufixo = id ? `?freelancer=${id}` : ''

  return (
    <>
      <div className="ft-fundo" aria-hidden />
      <RailCrm ativo={ativo + sufixo} itens={RAIL_EDITOR.map(([href, nome, d]): ItemRail => [href + sufixo, nome, d])} />

      <div className="cv-wrap">
        <header className="cv-top">
          <Link href={`/painel-editor${sufixo}`} className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>Painel do Editor</h1>
              <p>RL Photo.Video · <b>Editor de Vídeo</b></p>
            </div>
          </Link>
          <div className="cv-sp" />
          <div className="ed-sinos">
            <NotificationBell />
            <MessagesBell />
          </div>
          {membro && (
            <div className="cv-user">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span>{membro.foto ? <img src={membro.foto} alt="" /> : membro.nome.charAt(0)}</span>
              <div><b>{membro.nome}</b><small>Editor de Vídeo</small></div>
            </div>
          )}
        </header>

        <section className="ed-capa">
          <div>
            <Link href={`/painel-editor${sufixo}`} className="ed-voltar">‹ O meu painel</Link>
            <h2>{titulo}</h2>
            <p>{texto}</p>
          </div>
          {acoes && <div className="ed-acoes">{acoes}</div>}
        </section>

        {numeros && (
          <div className="ft-kpis" style={{ ['--n' as string]: numeros.length }}>
            {numeros.map(n => {
              const dentro = <><span className="cv-ponto"><i style={{ background: n.cor ?? '#d8be93' }} />{n.l}</span><b style={{ color: String(n.v) === '0' ? undefined : n.cor ?? '#d8be93' }}>{n.v}</b></>
              return n.onClick
                ? <button key={n.l} type="button" onClick={n.onClick} className={`cv-panel ft-kpi ${n.ativo ? 'on' : ''}`}>{dentro}</button>
                : <div key={n.l} className="cv-panel ft-kpi fixo">{dentro}</div>
            })}
          </div>
        )}

        {children}
      </div>
    </>
  )
}
