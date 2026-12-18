'use client'
import { useEffect, useState } from 'react'

/* Uma linha das Ações Vídeo (ficha do evento): o link do vídeo, que se pode trocar
   depois de entregue (Editar → Guardar), o botão que o põe no portal (Entregar) e,
   à parte, o envio do bilhete por email aos noivos. Os vídeos extra têm também o
   título editável e o botão Apagar. */

export type VideoExtra = { id: string; titulo: string; url: string; enviada: string | null; bilhete?: string | null }

const dataPt = (d: string) => new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-PT')

export function LinhaVideo({ titulo, onTitulo, url, enviada, bilhete, onGuardarUrl, onEntregar, onRepor, onEnviarBilhete, onApagar }: {
  titulo: string
  /** Só nos vídeos extra: o título é editável */
  onTitulo?: (t: string) => void
  url: string
  enviada: string | null
  bilhete?: string | null
  onGuardarUrl: (url: string) => Promise<void>
  onEntregar: () => Promise<void>
  onRepor: () => Promise<void>
  onEnviarBilhete: () => Promise<boolean>
  onApagar?: () => Promise<void>
}) {
  const [link, setLink] = useState(url)
  const [editar, setEditar] = useState(!enviada)
  const [nome, setNome] = useState(titulo)
  const [aEnviar, setAEnviar] = useState(false)
  const [aviso, setAviso] = useState('')
  useEffect(() => { setLink(url) }, [url])
  useEffect(() => { setNome(titulo) }, [titulo])
  useEffect(() => { setEditar(!enviada) }, [enviada])

  const temLink = link.trim().length > 0
  const mudou = link.trim() !== url.trim()
  const mostra = (t: string) => { setAviso(t); window.setTimeout(() => setAviso(''), 2600) }

  const guardar = async () => {
    await onGuardarUrl(link.trim())
    if (enviada) setEditar(false)
    mostra('Link guardado no portal')
  }
  const enviarBilhete = async () => {
    if (!temLink || aEnviar) return
    if (mudou) await onGuardarUrl(link.trim())
    setAEnviar(true)
    const ok = await onEnviarBilhete()
    setAEnviar(false)
    if (ok) mostra('Bilhete enviado por email')
  }

  const botao = 'h-9 px-4 rounded-xl text-[10px] font-semibold tracking-[0.18em] uppercase border transition-all disabled:opacity-35 disabled:cursor-not-allowed'
  return (
    <div>
      <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
        <div className="min-w-0">
          {onTitulo
            ? <input value={nome} placeholder="Nome do vídeo (ex.: Discursos)"
                onChange={e => setNome(e.target.value)}
                onBlur={() => { if (nome.trim() !== titulo) onTitulo(nome.trim()) }}
                className="bg-transparent border-b border-white/10 focus:border-yellow-400/40 text-sm text-white/80 placeholder-white/25 focus:outline-none py-0.5 w-56" />
            : <p className="text-sm text-white/70">{titulo}</p>}
          <p className="text-xs mt-1 font-mono">
            {enviada ? <span className="text-green-400/70">No portal desde {dataPt(enviada)}</span> : <span className="text-white/25">Pendente</span>}
            {bilhete && <span className="text-white/35"> · bilhete enviado a {dataPt(bilhete)}</span>}
          </p>
          {aviso && <p className="text-[11px] mt-1 text-[#C9A84C]">{aviso}</p>}
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {enviada && (
            <button onClick={onRepor} title="Repor como Pendente"
              className="w-6 h-6 flex items-center justify-center rounded-full border border-white/10 text-white/30 hover:text-white/60 hover:border-white/30 transition-all text-xs">✕</button>
          )}
          {!enviada && (
            <button disabled={!temLink} onClick={async () => { if (mudou) await onGuardarUrl(link.trim()); await onEntregar() }}
              className={`${botao} ${temLink ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30 hover:bg-yellow-500/30' : 'bg-white/[0.03] text-white/25 border-white/10'}`}>
              {temLink ? 'Entregar no portal' : '🔒 Falta o link'}
            </button>
          )}
          {enviada && <span className={`${botao} inline-flex items-center bg-green-500/15 text-green-400 border-green-500/30`}>✓ Entregue</span>}
          <button disabled={!temLink || aEnviar} onClick={enviarBilhete}
            title="Envia aos noivos o bilhete por email com o link deste vídeo"
            className={`${botao} text-[#C9A84C] border-[#C9A84C]/35 hover:bg-[#C9A84C]/10`}>
            {aEnviar ? 'A enviar…' : bilhete ? '✉ Reenviar bilhete' : '✉ Enviar bilhete'}
          </button>
          {onApagar && (
            <button onClick={() => { if (confirm(`Apagar o vídeo "${titulo || 'sem nome'}" do portal?`)) onApagar() }}
              className={`${botao} text-white/35 border-white/10 hover:text-red-300 hover:border-red-400/40`}>Apagar</button>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input type="url" placeholder="Cole aqui o link do vídeo (Vimeo)..." value={link} readOnly={!editar}
          onChange={e => setLink(e.target.value)}
          onBlur={() => { if (editar && !enviada && mudou) onGuardarUrl(link.trim()) }}
          className={`flex-1 bg-white/[0.03] border border-white/10 rounded-lg px-3 py-1.5 text-xs placeholder-white/20 focus:outline-none focus:border-yellow-400/30 transition-colors ${editar ? 'text-white/70' : 'text-white/40 cursor-default'}`} />
        {enviada && !editar && (
          <button onClick={() => setEditar(true)} title="Trocar o vídeo por uma versão nova"
            className="h-8 px-3 rounded-lg border border-white/15 text-[10px] tracking-[0.15em] uppercase text-white/55 hover:text-white hover:border-white/35 transition-all">Editar</button>
        )}
        {enviada && editar && (
          <>
            <button disabled={!temLink || !mudou} onClick={guardar}
              className="h-8 px-3 rounded-lg border border-yellow-500/35 text-[10px] tracking-[0.15em] uppercase text-yellow-400 hover:bg-yellow-500/10 disabled:opacity-35 transition-all">Guardar</button>
            <button onClick={() => { setLink(url); setEditar(false) }}
              className="h-8 px-3 rounded-lg text-[10px] tracking-[0.15em] uppercase text-white/35 hover:text-white/70 transition-all">Cancelar</button>
          </>
        )}
        {!enviada && link && (
          <button onClick={async () => { setLink(''); await onGuardarUrl('') }} className="text-white/20 hover:text-white/50 transition-colors text-xs">✕</button>
        )}
      </div>
    </div>
  )
}
