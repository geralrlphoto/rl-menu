'use client'

import { useState } from 'react'
import { ehIdExtra } from '@/lib/editoriaisEntregas'

// Botão Senha e entregas do cartão de um editorial: abre uma janela ao centro para mudar a senha e gerir os vídeos
// a entregar: título, formato e link de cada um, acrescentar vídeos novos e remover os que não vão
// existir (gravado em /api/editorial/admin).

type Def = { id: string; nome: string; formato: string }
type Grupo = { parceiro: string; sub: string; itens: Def[] }
type Video = {
  id: string; grupo: string; nome: string; formato: string; link: string; data: string
  extra?: boolean; oculto?: boolean; ordem?: number; padraoNome?: string; padraoFormato?: string
}

const novoId = () => 'extra-' + Math.random().toString(36).slice(2, 10)

export default function EditorialAdminButton({ slug, nome }: { slug: string; nome: string }) {
  const [aberto, setAberto] = useState(false)
  const [grupos, setGrupos] = useState<Grupo[]>([])
  const [videos, setVideos] = useState<Video[]>([])
  const [senha, setSenha] = useState('')
  const [sugerida, setSugerida] = useState('')
  const [estado, setEstado] = useState<'a-carregar' | 'pronto' | 'a-gravar' | 'gravado' | 'erro'>('a-carregar')
  const [msg, setMsg] = useState('')
  const [senhaGravada, setSenhaGravada] = useState('')

  async function abrir() {
    setAberto(true); setEstado('a-carregar'); setMsg(''); setSenha(''); setSenhaGravada('')
    try {
      const r = await fetch(`/api/editorial/admin?slug=${encodeURIComponent(slug)}`)
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Erro ao abrir')
      const gs: Grupo[] = d.grupos ?? []
      const ent: Record<string, any> = d.entregas ?? {}
      const lista: Video[] = gs.flatMap(g => g.itens.map(i => {
        const v = ent[i.id] ?? {}
        return {
          id: i.id, grupo: g.parceiro, nome: v.nome ?? i.nome, formato: v.formato ?? i.formato,
          link: v.link ?? '', data: v.data ?? '', oculto: !!v.oculto, padraoNome: i.nome, padraoFormato: i.formato,
        }
      }))
      const extras: Video[] = Object.entries(ent)
        .filter(([id, v]) => ehIdExtra(id) && v?.extra)
        .map(([id, v]) => ({
          id, grupo: gs.some(g => g.parceiro === v.grupo) ? v.grupo : gs[0]?.parceiro ?? '',
          nome: v.nome ?? '', formato: v.formato ?? '', link: v.link ?? '', data: v.data ?? '', extra: true, ordem: v.ordem ?? 0,
        }))
        .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
      setGrupos(gs); setVideos([...lista, ...extras])
      setSugerida(d.novaSugerida)
      setEstado('pronto')
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Erro'); setEstado('erro') }
  }

  const mudar = (id: string, campos: Partial<Video>) => {
    setVideos(vs => vs.map(v => (v.id === id ? { ...v, ...campos } : v)))
    if (estado === 'gravado') setEstado('pronto')
  }
  const acrescentar = (grupo: string) => {
    setVideos(vs => [...vs, { id: novoId(), grupo, nome: '', formato: '', link: '', data: '', extra: true, ordem: Date.now() }])
    if (estado === 'gravado') setEstado('pronto')
  }
  const remover = (v: Video) => {
    if (v.extra) setVideos(vs => vs.filter(x => x.id !== v.id))
    else mudar(v.id, { oculto: true })
    if (estado === 'gravado') setEstado('pronto')
  }

  async function gravar() {
    setMsg('')
    if (videos.some(v => v.extra && !v.nome.trim())) { setMsg('Dá um título a cada vídeo acrescentado (ou remove-o).'); return }
    setEstado('a-gravar')
    const entregas: Record<string, object> = {}
    for (const v of videos) {
      const link = v.link.trim()
      const base = link ? { link, data: v.data || undefined } : {}
      if (v.extra) {
        entregas[v.id] = { ...base, extra: true, grupo: v.grupo, nome: v.nome.trim(), formato: v.formato.trim(), ordem: v.ordem }
      } else {
        const e: Record<string, unknown> = { ...base }
        if (v.nome.trim() && v.nome.trim() !== v.padraoNome) e.nome = v.nome.trim()
        if (v.formato.trim() !== v.padraoFormato) e.formato = v.formato.trim()
        if (v.oculto) e.oculto = true
        if (Object.keys(e).length) entregas[v.id] = e
      }
    }
    try {
      const r = await fetch('/api/editorial/admin', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, senha: senha.trim() || undefined, entregas }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Erro ao gravar')
      if (senha.trim()) setSenhaGravada(senha.trim().toUpperCase())
      setSenha('')
      setEstado('gravado')
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Erro'); setEstado('pronto') }
  }

  const visiveis = videos.filter(v => !v.oculto)
  const feitas = visiveis.filter(v => v.link.trim()).length

  return (
    <>
      <button type="button" onClick={abrir} className="pc-copiar">Senha e entregas</button>

      {aberto && (
        <div className="pc-fundo" onClick={e => { if (e.target === e.currentTarget) setAberto(false) }}>
          <div className="pc-janela larga" role="dialog" aria-modal="true" aria-label={`Senha e entregas: ${nome}`}>
            <div className="pc-jcab">
              <div><h2>{nome}</h2><p>Senha e entregas</p></div>
              <button type="button" onClick={() => setAberto(false)} aria-label="Fechar">✕</button>
            </div>

            {estado === 'a-carregar' && <p className="pc-espera">A carregar…</p>}
            {estado === 'erro' && <p className="pc-erro">{msg}</p>}

            {(estado === 'pronto' || estado === 'a-gravar' || estado === 'gravado') && (
              <>
                <h3>Senha de acesso</h3>
                <p className="pc-nota">A senha atual não se pode ver. Para a mudar, escreve uma nova ou usa a sugerida. Ao gravar, quem tiver a antiga deixa de entrar.</p>
                <div className="pc-linha" style={{ marginTop: 10 }}>
                  <input value={senha} onChange={e => setSenha(e.target.value.toUpperCase())} aria-label="Nova senha" placeholder="Vazio mantém a atual" className="pc-campo" />
                  <button type="button" onClick={() => setSenha(sugerida)} className="cv-btn">Sugerir</button>
                </div>
                {senhaGravada && <p className="pc-ok">Senha nova gravada: <b>{senhaGravada}</b>. Copia-a agora.</p>}

                <h3>Vídeos a entregar <small>{feitas} de {visiveis.length} entregues</small></h3>
                {grupos.map(g => {
                  const doGrupo = videos.filter(v => v.grupo === g.parceiro)
                  const removidos = doGrupo.filter(v => v.oculto)
                  return (
                    <div key={g.parceiro}>
                      <h4>{g.parceiro} <small>{g.sub}</small></h4>
                      {doGrupo.filter(v => !v.oculto).map(v => (
                        <div key={v.id} className="pc-video">
                          <div className="pc-linha">
                            <input value={v.nome} onChange={e => mudar(v.id, { nome: e.target.value })} placeholder={v.padraoNome ?? 'Título do vídeo'} aria-label="Título do vídeo" className="pc-campo" />
                            <input value={v.formato} onChange={e => mudar(v.id, { formato: e.target.value })} placeholder="Formato" aria-label="Formato" className="pc-campo formato" />
                            <button type="button" onClick={() => remover(v)} aria-label={`Remover ${v.nome || 'vídeo'}`} className="pc-tirar">✕</button>
                          </div>
                          <div className="pc-linha">
                            <input value={v.link} onChange={e => mudar(v.id, { link: e.target.value })} placeholder="Link do Drive, WeTransfer ou Vimeo" aria-label="Link do vídeo" className="pc-campo" />
                            <span className={`pc-estado ${v.link.trim() ? 'ok' : ''}`}>{v.link.trim() ? 'Disponível' : 'Aguardar'}</span>
                          </div>
                        </div>
                      ))}
                      <button type="button" onClick={() => acrescentar(g.parceiro)} className="pc-mais">Adicionar vídeo</button>
                      {removidos.length > 0 && (
                        <p className="pc-removidos">
                          Removidos: {removidos.map((v, k) => (
                            <span key={v.id}>{k > 0 && ', '}{v.nome || v.padraoNome}{' '}
                              <button type="button" onClick={() => mudar(v.id, { oculto: false })}>repor</button>
                            </span>
                          ))}
                        </p>
                      )}
                    </div>
                  )
                })}

                {msg && <p className="pc-erro">{msg}</p>}
                <div className="pc-botoes">
                  <button type="button" onClick={() => setAberto(false)} className="cv-btn">Fechar</button>
                  <button type="button" onClick={gravar} disabled={estado === 'a-gravar'} className="cv-btn ouro">
                    {estado === 'a-gravar' ? 'A gravar…' : estado === 'gravado' ? 'Gravado ✓' : 'Gravar'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
