'use client'

// Janelas do Staff: editar uma pessoa e ver um email tal como os noivos o recebem.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { EMAILS_NOIVOS } from '@/lib/staff'

export type Pessoa = { id: string; nome: string; funcao: string; foto_url: string | null; emails: string[]; ordem: number; ativo: boolean }
export type Rascunho = Omit<Pessoa, 'id' | 'ordem'> & { id?: string }

export async function gravar(corpo: object, method = 'PATCH') {
  const r = await fetch('/api/staff', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
  if (!r.ok) throw new Error((await r.json().catch(() => null))?.error || 'Não foi possível guardar.')
}

export const Icone = ({ d, t = 18 }: { d: string; t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
)

export function Foto({ p, t }: { p: Pick<Pessoa, 'nome' | 'foto_url'>; t: number }) {
  return (
    <span className="st-foto" style={{ width: t, height: t, fontSize: t * .38 }}>
      {p.foto_url ? <img src={p.foto_url} alt="" /> : (p.nome.trim().charAt(0).toUpperCase() || '+')}
    </span>
  )
}

function Janela({ nome, classe, onFechar, children }: { nome: string; classe: string; onFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const raiz = document.documentElement, antes = raiz.style.overflow
    if (!ref.current?.open) ref.current?.showModal()
    raiz.style.overflow = 'hidden'
    return () => { raiz.style.overflow = antes }
  }, [])
  return (
    <dialog ref={ref} className={`st-janela ${classe}`} aria-label={nome} onClose={onFechar}>
      <header>
        <h2>{nome}</h2>
        <button type="button" className="cv-sq" aria-label="Fechar" onClick={() => ref.current?.close()}><Icone d="M6 6l12 12M18 6L6 18" t={16} /></button>
      </header>
      {children}
    </dialog>
  )
}

export function Editor({ p, todos, onFechar, onGuardado }: { p: Rascunho; todos: Pessoa[]; onFechar: () => void; onGuardado: (aviso: string) => void }) {
  const [r, setR] = useState<Rascunho>(p)
  const [ocupado, setOcupado] = useState('')
  const [erro, setErro] = useState('')
  const [apagar, setApagar] = useState(false)
  const [herdeiro, setHerdeiro] = useState('')
  const outros = todos.filter(t => t.id !== r.id)
  const dono = (chave: string) => outros.find(t => t.ativo && t.emails.includes(chave))
  const mudar = (x: Partial<Rascunho>) => setR(a => ({ ...a, ...x }))
  const trocar = (chaves: string[], por: boolean) => setR(a => ({ ...a, emails: por ? [...new Set([...a.emails, ...chaves])] : a.emails.filter(e => !chaves.includes(e)) }))

  async function carregarFoto(f: File) {
    setOcupado('foto'); setErro('')
    const fd = new FormData(); fd.append('file', f)
    const res = await fetch('/api/upload-image', { method: 'POST', body: fd }).then(x => x.json()).catch(() => null)
    setOcupado('')
    if (res?.url) mudar({ foto_url: res.url }); else setErro(res?.error || 'Não foi possível carregar a fotografia.')
  }
  async function fazer(o: string, f: () => Promise<string>) {
    setOcupado(o); setErro('')
    try { onGuardado(await f()) } catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível guardar.'); setOcupado('') }
  }
  const guardar = () => {
    if (!r.nome.trim()) { setErro('Falta o nome.'); return }
    fazer('guardar', async () => { await gravar(r, r.id ? 'PATCH' : 'POST'); return `${r.nome.trim()}: guardado.` })
  }
  const confirmarApagar = () => fazer('apagar', async () => {
    const h = outros.find(t => t.id === herdeiro)
    if (h) await gravar({ id: h.id, emails: [...new Set([...h.emails, ...p.emails])] })
    const res = await fetch(`/api/staff?id=${r.id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Não foi possível apagar.')
    return h ? `${p.nome}: apagado. Os emails passaram para ${h.nome}.` : `${p.nome}: apagado.`
  })

  return (
    <Janela nome={r.id ? p.nome : 'Nova pessoa'} classe="st-editor" onFechar={onFechar}>
      <div className="st-corpo">
        <div className="st-ficha">
          <div className="st-vista">
            <small>O que os noivos veem</small>
            <Foto p={r} t={104} />
            <b>{r.nome.trim() || 'Nome'}</b>
            <span>{r.funcao.trim() || 'Função'}</span>
          </div>
          <div className="st-fotos">
            <label className="cv-btn">{ocupado === 'foto' ? 'A carregar…' : r.foto_url ? 'Trocar fotografia' : 'Pôr fotografia'}
              <input type="file" accept="image/*" disabled={!!ocupado} onChange={e => { const f = e.target.files?.[0]; if (f) carregarFoto(f); e.target.value = '' }} />
            </label>
            {r.foto_url && <button type="button" className="cv-btn" onClick={() => mudar({ foto_url: null })}>Tirar</button>}
          </div>
          <label className="st-campo">Nome<input value={r.nome} onChange={e => mudar({ nome: e.target.value })} placeholder="Ex.: Rui Lopes" /></label>
          <label className="st-campo">Função<input value={r.funcao} onChange={e => mudar({ funcao: e.target.value })} placeholder="Ex.: Diretor de Fotografia" /></label>
          <label className="st-ativo">
            <input type="checkbox" role="switch" checked={r.ativo} onChange={e => mudar({ ativo: e.target.checked })} />
            <span><b>{r.ativo ? 'Ativo' : 'Em pausa'}</b><small>{r.ativo ? 'Aparece nos emails e pode falar no chat.' : 'Não aparece nos emails nem no chat. Os dados ficam guardados.'}</small></span>
          </label>
        </div>

        <div className="st-emails">
          <h3>Emails de que é responsável <span>{r.emails.length}</span></h3>
          <p>Cada email tem uma só pessoa. Se escolheres um que já é de alguém, passa para aqui.</p>
          {EMAILS_NOIVOS.map(g => {
            const chaves = g.emails.map(e => e.chave), todosMeus = chaves.every(c => r.emails.includes(c))
            return (
              <fieldset key={g.grupo}>
                <legend>{g.grupo}</legend>
                <button type="button" onClick={() => trocar(chaves, !todosMeus)}>{todosMeus ? 'Tirar todos' : 'Escolher todos'}</button>
                {g.emails.map(e => {
                  const meu = r.emails.includes(e.chave), d = dono(e.chave)
                  return (
                    <label key={e.chave}>
                      <input type="checkbox" checked={meu} onChange={() => trocar([e.chave], !meu)} />
                      <span>{e.nome}{d && <small>{meu ? `Passa de ${d.nome}` : d.nome}</small>}</span>
                    </label>
                  )
                })}
              </fieldset>
            )
          })}
        </div>
      </div>

      {erro && <p className="st-erro" role="alert">{erro}</p>}
      {apagar ? (
        <footer className="st-apagar">
          <p>Apagar {p.nome}? Não dá para voltar atrás.</p>
          {p.emails.length > 0 && <label>Os emails ficam com
            <select value={herdeiro} onChange={e => setHerdeiro(e.target.value)}>
              <option value="">Ninguém</option>
              {outros.filter(o => o.ativo).map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
            </select></label>}
          <span className="cv-sp" />
          <button type="button" className="cv-btn" onClick={() => setApagar(false)}>Voltar</button>
          <button type="button" className="cv-btn st-mau" disabled={!!ocupado} onClick={confirmarApagar}>{ocupado === 'apagar' ? 'A apagar…' : 'Apagar'}</button>
        </footer>
      ) : (
        <footer>
          {r.id && <button type="button" className="cv-btn st-mau" onClick={() => setApagar(true)}>Apagar</button>}
          <span className="cv-sp" />
          <button type="button" className="cv-btn ouro" disabled={!!ocupado} onClick={guardar}>{ocupado === 'guardar' ? 'A guardar…' : 'Guardar'}</button>
        </footer>
      )}
    </Janela>
  )
}

// Emails com mais do que um modelo: mostra-se o primeiro que os noivos recebem
const EXEMPLO: Record<string, string> = { tarefa: 'tarefa-nova', filme: 'filme-aguardar', 'fotos-lembrete': 'fotos-lembrete30' }

export function VerEmail({ chave, nome, onFechar }: { chave: string; nome: string; onFechar: () => void }) {
  const [html, setHtml] = useState<string | null>(null)
  const [erro, setErro] = useState(false)
  useEffect(() => {
    let vivo = true
    fetch(`/api/jornada/email?k=${encodeURIComponent(EXEMPLO[chave] ?? chave)}`)
      .then(r => { if (!r.ok) throw new Error(); return r.text() })
      // o cartão da pessoa é pedido de novo, para mostrar já o que acabou de mudar
      .then(h => { if (vivo) setHtml(h.replace(/https?:\/\/[^"]*?(\/api\/staff\/cartao\?email=[^"&]+)/g, `${location.origin}$1&v=${Date.now()}`)) })
      .catch(() => { if (vivo) setErro(true) })
    return () => { vivo = false }
  }, [chave])
  return (
    <Janela nome={nome} classe="st-email" onFechar={onFechar}>
      <p className="st-nota">Exemplo com um casal inventado. Nada é enviado.</p>
      {erro ? <p className="st-erro" role="alert">Não foi possível abrir este email.</p>
        : html ? <iframe title={`Email: ${nome}`} srcDoc={html} sandbox="allow-same-origin" /> : <p className="cv-vazio">A abrir o email…</p>}
    </Janela>
  )
}
