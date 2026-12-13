'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import Whats from '../../crm/Whats'

type Estado = 'pendente' | 'enviada' | 'arquivada'
type Separador = Estado | 'base'

type Sugestao = {
  id: string
  cliente: string
  telefone: string | null
  referencia: string | null
  mensagem_cliente: string | null
  sugestao: string
  estado: Estado
  created_at: string
  data_mensagem: string | null
  link_ficha: string | null
  enviada_em: string | null
  tema: string | null
  base: boolean
  lead_nova: boolean
  tarefa_prazo: string | null
}

const SEPARADORES: { id: Separador; label: string }[] = [
  { id: 'pendente', label: 'Por enviar' },
  { id: 'enviada', label: 'Enviadas' },
  { id: 'arquivada', label: 'Arquivadas' },
  { id: 'base', label: 'Respostas-base' },
]

/** 912345678 → 351912345678; +351 912… → 351912… */
function numeroWa(tel: string | null): string {
  const d = (tel ?? '').replace(/\D/g, '')
  if (d.length === 9) return `351${d}`
  return d.replace(/^00/, '')
}

function dataCurta(iso: string) {
  return new Date(iso).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}
function diaMes(isoDia: string) {
  const [, m, d] = isoDia.split('-')
  return `${d}/${m}`
}

/** Dias desde a mensagem do cliente (dias de calendário, em Lisboa). */
function diasDesde(iso: string): number {
  const dia = (d: Date) => new Date(d.toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' })).getTime()
  return Math.max(0, Math.round((dia(new Date()) - dia(new Date(iso))) / 86_400_000))
}

function textoEspera(dias: number) {
  if (dias === 0) return 'Escreveu hoje'
  if (dias === 1) return 'À espera desde ontem'
  return `À espera há ${dias} dias`
}

/** Pedaços [ASSIM] que o Claude deixou para o Rui preencher. */
function porPreencher(texto: string): string[] {
  return [...new Set(texto.match(/\[[^\]\n]{1,60}\]/g) ?? [])]
}

export default function WhatsappClient() {
  const [sep, setSep] = useState<Separador>('pendente')
  const [lista, setLista] = useState<Sugestao[] | null>(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  const carregar = useCallback(async () => {
    setLista(null)
    setErro('')
    try {
      const q = sep === 'base' ? 'base=1' : `estado=${sep}`
      const r = await fetch(`/api/whatsapp-sugestoes?${q}`, { cache: 'no-store' })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error ?? 'erro')
      setLista(j.sugestoes)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'erro')
      setLista([])
    }
  }, [sep])

  useEffect(() => { carregar() }, [carregar])
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 6000)
    return () => clearTimeout(t)
  }, [aviso])

  return (
    <div className="pv-pilha">
      <div className="cv-panel wh-barra">
        <div className="pv-bts">
          {SEPARADORES.map(s => (
            <button key={s.id} type="button" onClick={() => setSep(s.id)} aria-pressed={sep === s.id} className={`cv-chip${sep === s.id ? ' on' : ''}`}>
              {s.label}{s.id === 'pendente' && sep === s.id && lista && lista.length > 0 && <b>{lista.length}</b>}
            </button>
          ))}
        </div>
        <button type="button" onClick={carregar} className="pv-bt">Atualizar</button>
        <p className="pv-nota">
          Diz <b>ler mensagens</b> no Claude Code e as respostas aparecem aqui. Com esta janela à esquerda, <b>Abrir no WhatsApp</b> abre a conversa na metade direita do ecrã, já com o texto escrito.
        </p>
      </div>

      {aviso && <p className="cv-panel wh-aviso" role="status">{aviso}</p>}
      {erro && <p className="pv-nota mau" role="alert">Erro: {erro}</p>}
      {lista === null && <p className="cv-panel cv-vazio">A carregar…</p>}
      {lista && lista.length === 0 && !erro && (
        <p className="cv-panel cv-vazio">
          {sep === 'base'
            ? 'Ainda não há respostas-base. Nas Enviadas, carrega em "Guardar como base" nas respostas que se repetem (álbum, prazos, pagamentos…).'
            : sep === 'pendente'
              ? 'Nada por responder.'
              : 'Nada aqui.'}
        </p>
      )}
      {lista?.map(s => <Cartao key={s.id} s={s} vista={sep} onMudou={carregar} onAviso={setAviso} />)}
    </div>
  )
}

function Cartao({ s, vista, onMudou, onAviso }: {
  s: Sugestao; vista: Separador; onMudou: () => void; onAviso: (t: string) => void
}) {
  const [texto, setTexto] = useState(s.sugestao)
  const [telefone, setTelefone] = useState(s.telefone ?? '')
  const [aEditarTel, setAEditarTel] = useState(!s.telefone && vista === 'pendente')
  const [copiado, setCopiado] = useState(false)
  const [aGuardar, setAGuardar] = useState(false)
  // Primeiro clique com [ ] por preencher só avisa; o segundo segue à mesma.
  const [avisado, setAvisado] = useState<'' | 'copiar' | 'abrir'>('')
  const [tema, setTema] = useState(s.tema ?? '')
  const [aGuardarBase, setAGuardarBase] = useState(false)

  const numero = numeroWa(telefone)
  const faltam = porPreencher(texto)
  const dias = diasDesde(s.data_mensagem ?? s.created_at)
  const pendente = s.estado === 'pendente' && vista !== 'base'
  const naBase = vista === 'base'

  useEffect(() => { setAvisado('') }, [texto])

  async function patch(body: Record<string, string | boolean>) {
    setAGuardar(true)
    const r = await fetch('/api/whatsapp-sugestoes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: s.id, ...body }),
    }).then(x => x.json()).catch(() => null)
    setAGuardar(false)
    return r as { ok?: boolean; tarefa_prazo?: string | null } | null
  }

  function guardarTexto() {
    if (!naBase && texto !== s.sugestao) patch({ sugestao: texto })
  }

  function guardarTelefone() {
    if (telefone.trim() !== (s.telefone ?? '')) patch({ telefone })
    if (telefone.trim()) setAEditarTel(false)
  }

  function precisaAviso(accao: 'copiar' | 'abrir') {
    if (faltam.length > 0 && avisado !== accao) { setAvisado(accao); return true }
    return false
  }

  async function copiar() {
    if (precisaAviso('copiar')) return
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1800)
    } catch { /* sem permissão de clipboard */ }
    guardarTexto()
  }

  function abrirWhatsapp() {
    if (precisaAviso('abrir')) return
    guardarTexto()
    // WhatsApp Web numa janela própria na metade direita do ecrã, já na conversa
    // e com o texto escrito. O nome fixo faz com que a mesma janela seja reutilizada.
    const url = `https://web.whatsapp.com/send?${numero ? `phone=${numero}&` : ''}text=${encodeURIComponent(texto)}`
    const sw = window.screen.availWidth
    const sh = window.screen.availHeight
    const left = Math.round(sw / 2)
    const w = window.open(url, 'rl-whatsapp', `popup=yes,left=${left},top=0,width=${sw - left},height=${sh}`)
    if (w) { w.opener = null; w.focus() }
  }

  async function mudarEstado(novo: Estado) {
    const r = await patch({ estado: novo, sugestao: texto })
    if (novo === 'enviada') {
      onAviso(r?.tarefa_prazo
        ? `Enviada. A resposta tem uma promessa: criei uma tarefa para ${diaMes(r.tarefa_prazo)} em Tarefas.`
        : 'Marcada como enviada.')
    }
    onMudou()
  }

  async function alternarBase(valor: boolean) {
    setAGuardarBase(true)
    await patch({ base: valor, tema })
    setAGuardarBase(false)
    onAviso(valor ? `Guardada como resposta-base${tema.trim() ? ` (${tema.trim()})` : ''}.` : 'Retirada das respostas-base.')
    onMudou()
  }

  const corEspera = dias >= 7 ? ' mau' : dias >= 2 ? ' ouro' : ''

  const criarLeadUrl = `/crm/nova?${new URLSearchParams({
    nome: s.cliente, contato: telefone, mensagem: s.mensagem_cliente ?? '',
  }).toString()}`

  return (
    <article className="cv-panel wh-cartao">
      <header>
        <h2>{naBase && s.tema ? s.tema : s.cliente}</h2>
        {s.referencia && !naBase && <span className="pv-tag ouro">{s.referencia}</span>}
        {pendente && <span className={`pv-tag wh-dir${corEspera}`}>{textoEspera(dias)}</span>}
        {!pendente && !naBase && (
          <span className="wh-dir wh-data">{s.estado === 'enviada' && s.enviada_em ? `Enviada ${dataCurta(s.enviada_em)}` : dataCurta(s.created_at)}</span>
        )}
        {naBase && <span className="wh-dir wh-data">Base, de {s.cliente}</span>}
      </header>

      {!naBase && (
        <div className="pv-bts wh-dados">
          {aEditarTel ? (
            <input
              type="tel"
              value={telefone}
              onChange={e => setTelefone(e.target.value)}
              onBlur={guardarTelefone}
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
              placeholder="Falta o número, ex.: 912 345 678"
              aria-label="Número do cliente"
              className="pv-campo"
            />
          ) : (
            <button type="button" onClick={() => setAEditarTel(true)} className="pv-bt" title="Alterar número">{telefone || 'Sem número'}</button>
          )}
          {s.link_ficha && <Link href={s.link_ficha} target="_blank" className="pv-bt">Ver ficha</Link>}
          {s.lead_nova && !s.link_ficha && <Link href={criarLeadUrl} target="_blank" className="pv-bt ouro">Criar lead</Link>}
          {s.tarefa_prazo && <Link href="/tarefas" target="_blank" className="pv-bt">Tarefa até {diaMes(s.tarefa_prazo)}</Link>}
          {s.data_mensagem && <span className="wh-data">Mensagem de {dataCurta(s.data_mensagem)}</span>}
        </div>
      )}

      <div className={`wh-conversa${s.mensagem_cliente && !naBase ? ' duas' : ''}`}>
        {s.mensagem_cliente && !naBase && (
          <div>
            <p className="pv-etq">O cliente escreveu</p>
            <p className="wh-msg">{s.mensagem_cliente}</p>
          </div>
        )}
        <div>
          <p className="pv-etq">{naBase ? 'Resposta-base' : 'Resposta sugerida'}</p>
          <textarea
            value={texto}
            onChange={e => setTexto(e.target.value)}
            onBlur={guardarTexto}
            readOnly={naBase}
            rows={Math.min(16, Math.max(6, texto.split('\n').length + 3))}
            aria-label={naBase ? 'Resposta-base' : 'Resposta sugerida'}
            className={`pv-campo${faltam.length ? ' falta' : ''}`}
          />
          {faltam.length > 0 && !naBase && <p className="pv-nota mau">Falta preencher: <b>{faltam.join(', ')}</b></p>}
        </div>
      </div>

      {avisado && (
        <p className="pv-nota mau" role="alert">
          O texto ainda tem {faltam.join(', ')}. Preenche primeiro, ou carrega outra vez para {avisado === 'copiar' ? 'copiar' : 'abrir'} à mesma.
        </p>
      )}

      <div className="pv-bts wh-acoes">
        {!naBase && <button type="button" onClick={abrirWhatsapp} className="pv-bt wa"><Whats />Abrir no WhatsApp</button>}
        <button type="button" onClick={copiar} className="pv-bt">{copiado ? 'Copiado' : 'Copiar'}</button>
        {pendente && (
          <>
            <button type="button" disabled={aGuardar} onClick={() => mudarEstado('enviada')} className="pv-bt ouro">Marcar enviada</button>
            <button type="button" disabled={aGuardar} onClick={() => mudarEstado('arquivada')} className="pv-bt">Arquivar</button>
          </>
        )}
        {!pendente && !naBase && (
          <button type="button" disabled={aGuardar} onClick={() => mudarEstado('pendente')} className="pv-bt">Voltar a por enviar</button>
        )}
        {!numero && pendente && <span className="wh-data">Sem número: o WhatsApp abre e escolhes o contacto.</span>}
      </div>

      {/* Respostas-base: nas enviadas guarda-se a versão final como modelo para perguntas que se repetem */}
      {(vista === 'enviada' || naBase) && (
        <div className="pv-bts wh-base">
          {s.base ? (
            <button type="button" disabled={aGuardarBase} onClick={() => alternarBase(false)} className="pv-bt">Retirar das respostas-base</button>
          ) : (
            <>
              <input value={tema} onChange={e => setTema(e.target.value)} placeholder="Tema, ex.: Como funciona o álbum" aria-label="Tema da resposta-base" className="pv-campo" />
              <button type="button" disabled={aGuardarBase} onClick={() => alternarBase(true)} className="pv-bt">Guardar como base</button>
            </>
          )}
        </div>
      )}
    </article>
  )
}
