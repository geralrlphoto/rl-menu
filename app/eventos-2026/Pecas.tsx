'use client'

// Peças da página dos eventos: tipos e contas, formulário "Novo evento",
// lista de referências e evolução do ticket médio.
import { useEffect, useState } from 'react'

export type Evento = {
  id: string
  notion_id?: string
  referencia: string
  cliente: string
  data_evento: string
  local: string
  tipo_evento: string[]
  tipo_servico: string[]
  servicos_dia?: string[]
  servico_extra: string[]
  status: string
  fotografo: string[]
  videografo: string[]
  editor_fotos?: string | null
  valor_liquido: number | null
  valor_foto: number | null
  valor_real_foto: number | null
  valor_video: number | null
  data_entrega: string | null
  fotos_enviadas: boolean
  sel_fotos_estado:    string | null
  video_estado:        string | null
  fotos_edicao_estado: string | null
  album_estado:        string | null
}

export const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
export const MESES_FULL = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

export function daysUntil(d: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const event = new Date(d + 'T00:00:00')
  return Math.round((event.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

// Muitos nomes estão gravados só em maiúsculas; na lista leem-se melhor assim
export function legivel(t: string | null | undefined): string {
  const s = (t ?? '').trim()
  if (!s || s !== s.toUpperCase()) return s
  return s.toLowerCase().replace(/(^|[\s(+/-])(\p{L})/gu, (_, a, l) => a + l.toUpperCase())
    .replace(/ (E|De|Da|Do|Das|Dos|A) (?=\S)/g, m => m.toLowerCase())
}
export const nomeTipo = (t: string) => t.charAt(0) + t.slice(1).toLowerCase()
export const eur = (n: number) => `${n.toLocaleString('pt-PT', { useGrouping: 'always' } as Intl.NumberFormatOptions)} €`

// Mesma regra da API (/api/eventos-supabase):
// FOTO = valor_real_foto ?? valor_foto · VÍDEO = valor_video ?? valor_liquido
export function valorFoto(e: Evento) {
  return Number(e.valor_real_foto ?? e.valor_foto) || 0
}
export function valorVideo(e: Evento) {
  return Number(e.valor_video ?? e.valor_liquido) || 0
}

// Ticket médio = só o valor do vídeo por evento, só conta eventos com valor
export function valorEvento(e: Evento) {
  return valorVideo(e)
}

export function ticketMedio(evs: Evento[]) {
  const comValor = evs.filter(e => valorEvento(e) > 0)
  return comValor.length ? Math.round(comValor.reduce((s, e) => s + valorEvento(e), 0) / comValor.length) : 0
}

export const TIPOS_EVENTO   = ['CASAMENTO','BATIZADO','ANIVERSÁRIO','SESSÃO FOTO','CORPORATIVO']
const TIPOS_SERVICO  = ['FOTOGRAFIA','VÍDEO','FOTOGRAFIA + VÍDEO']
const SERVICOS_DIA   = [
  'Making Off Noiva',
  'Making Off Noivo',
  'Cerimónia Civil',
  'Cerimónia Igreja',
  'Cocktail',
  'Banquete',
  'Corte do Bolo',
  'Dança dos Noivos',
  'Festa',
  'Sessão Noivos',
  'Foto Lembrança',
  'Sneak Peak',
] as const

type NovoEventoForm = {
  referencia: string; cliente: string; data_evento: string; local: string
  tipo_evento: string[]; tipo_servico: string[]; servicos_dia: string[]
  fotografo: string; videografo: string
  valor_foto: string; valor_video: string; valor_liquido: string
}

export function NovoEvento({ onClose, onCreated, anoFiltro, events }: { onClose: () => void; onCreated: () => void; anoFiltro: number; events: Evento[] }) {
  const anoSufixo = String(anoFiltro).slice(2) // "26" ou "27"
  // Próximo número a seguir ao total de eventos, saltando os que já têm dono
  const [refSugerida] = useState(() => {
    const usados = new Set(events.map(e => e.referencia?.toUpperCase().match(new RegExp(`^CAS_0*(\\d+)_${anoSufixo}_RL$`))?.[1]))
    let n = events.length + 1
    while (usados.has(String(n))) n++
    return `CAS_${String(n).padStart(3, '0')}_${anoSufixo}_RL`
  })

  const [form, setForm] = useState<NovoEventoForm>({
    referencia: refSugerida, cliente: '', data_evento: '', local: '',
    tipo_evento: [], tipo_servico: [], servicos_dia: [],
    fotografo: '', videografo: '',
    valor_foto: '', valor_video: '', valor_liquido: '',
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  function set(k: keyof NovoEventoForm, v: string | string[]) {
    setForm(f => ({ ...f, [k]: v }))
  }
  function toggleArr(k: 'tipo_evento' | 'tipo_servico' | 'servicos_dia', val: string) {
    setForm(f => {
      const arr = f[k] as string[]
      return { ...f, [k]: arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val] }
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.referencia.trim()) { setErr('Referência obrigatória'); return }
    if (!form.data_evento) { setErr('Data do evento obrigatória'); return }
    setSaving(true); setErr('')
    try {
      const body: any = {
        referencia: form.referencia.trim(),
        cliente:    form.cliente.trim(),
        data_evento: form.data_evento,
        local:       form.local.trim(),
        tipo_evento: form.tipo_evento,
        tipo_servico: form.tipo_servico,
        servicos_dia: form.servicos_dia,
        fotografo:  form.fotografo ? [form.fotografo] : [],
        videografo: form.videografo ? [form.videografo] : [],
      }
      if (form.valor_foto)    body.valor_foto    = parseFloat(form.valor_foto)
      if (form.valor_video)   body.valor_video   = parseFloat(form.valor_video)
      if (form.valor_liquido) body.valor_liquido = parseFloat(form.valor_liquido)

      const res = await fetch('/api/eventos-notion', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      }).then(r => r.json())
      if (res.error) { setErr(res.error); return }
      onCreated()
      onClose()
    } finally { setSaving(false) }
  }

  const campo = (k: 'cliente' | 'local' | 'referencia' | 'fotografo' | 'videografo' | 'data_evento' | 'valor_foto' | 'valor_video' | 'valor_liquido', nome: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="ev-campo"><span>{nome}</span><input value={form[k]} onChange={e => set(k, e.target.value)} {...extra} /></label>
  )
  const escolhas = (k: 'tipo_evento' | 'tipo_servico' | 'servicos_dia', titulo: string, opcoes: readonly string[], nota?: string) => (
    <fieldset className="ev-campo">
      <legend>{titulo}</legend>
      {nota && <p>{nota}</p>}
      <div className="cv-chips">
        {opcoes.map(t => (
          <button type="button" key={t} aria-pressed={form[k].includes(t)} onClick={() => toggleArr(k, t)} className={`cv-chip${form[k].includes(t) ? ' on' : ''}`}>
            {t === 'FOTOGRAFIA + VÍDEO' ? 'Fotografia e vídeo' : t === t.toUpperCase() ? nomeTipo(t) : t}
          </button>
        ))}
      </div>
    </fieldset>
  )

  return (
    <div className="ev-veu" onClick={onClose} onKeyDown={e => { if (e.key === 'Escape') onClose() }}>
      <form className="ev-modal" role="dialog" aria-modal="true" aria-label="Novo evento" onSubmit={handleSubmit} onClick={e => e.stopPropagation()}>
        <header>
          <h2 className="cv-h2">Novo evento de {anoFiltro}</h2>
          <button type="button" className="cv-sq" onClick={onClose} aria-label="Fechar">✕</button>
        </header>
        <div className="ev-dois">
          {campo('referencia', 'Referência', { placeholder: refSugerida, autoFocus: true })}
          {campo('data_evento', 'Data do evento', { type: 'date' })}
          {campo('cliente', 'Cliente', { placeholder: 'Nome do cliente' })}
          {campo('local', 'Local', { placeholder: 'Local do evento' })}
        </div>
        {escolhas('tipo_evento', 'Tipo de evento', TIPOS_EVENTO)}
        {escolhas('tipo_servico', 'Serviço', TIPOS_SERVICO)}
        {escolhas('servicos_dia', 'Serviços do dia', SERVICOS_DIA, 'O que vai ser fotografado ou filmado. Aparece na ficha do freelancer.')}
        <div className="ev-dois">
          {campo('fotografo', 'Fotógrafo', { placeholder: 'Nome' })}
          {campo('videografo', 'Videógrafo', { placeholder: 'Nome' })}
        </div>
        <div className="ev-tres">
          {campo('valor_foto', 'Valor foto (€)', { type: 'number', step: 'any', placeholder: '0' })}
          {campo('valor_video', 'Valor vídeo (€)', { type: 'number', step: 'any', placeholder: '0' })}
          {campo('valor_liquido', 'Valor líquido (€)', { type: 'number', step: 'any', placeholder: '0' })}
        </div>
        {err && <p className="ft-erro" role="alert">{err}</p>}
        <footer>
          <button type="button" className="cv-btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="cv-btn ouro" disabled={saving}>{saving ? 'A criar…' : 'Criar evento'}</button>
        </footer>
      </form>
    </div>
  )
}

// ─── Referências: usadas, pendentes e livres ────────────────────────────────
export function Referencias({ events, anoFiltro }: { events: Evento[]; anoFiltro: number }) {
  const [open, setOpen]   = useState(false)
  const [prefix, setPrefix] = useState<'CAS_RL' | 'CAS_KP' | 'BAT_RL' | 'BAT_KP'>('CAS_RL')
  const [copied, setCopied] = useState<string | null>(null)
  const [pendentes, setPendentes] = useState<Map<string, string>>(new Map()) // ref → nota
  const anoSufixo = String(anoFiltro).slice(2) // "26" / "27"

  // Carrega pendentes do Supabase
  useEffect(() => {
    if (!open) return
    fetch('/api/referencias-pendentes')
      .then(r => r.json())
      .then(d => {
        const map = new Map<string, string>()
        ;(d.pendentes ?? []).forEach((p: any) => map.set(p.referencia, p.nota ?? ''))
        setPendentes(map)
      })
      .catch(() => {/* tabela ainda não criada — silencioso */})
  }, [open])

  // Mapa: referência → cliente (para mostrar a quem está atribuída)
  const usedMap = (() => {
    const m = new Map<string, string>()
    events.forEach(e => { if (e.referencia) m.set(e.referencia.toUpperCase(), e.cliente || '—') })
    return m
  })()

  type Estado = 'usada' | 'pendente' | 'livre'

  // Gera lista de referências: 001..max(usadas)+10 (mínimo 30)
  const refsList = (() => {
    const [tipo, suf] = prefix.split('_')
    const filterPrefix = `${tipo}_`
    const filterSuffix = `_${anoSufixo}_${suf}`
    const usedNums = Array.from(usedMap.keys())
      .filter(r => r.startsWith(filterPrefix) && r.endsWith(filterSuffix))
      .map(r => {
        const m = r.match(/^[A-Z]+_(\d+)_/)
        return m ? parseInt(m[1], 10) : NaN
      })
      .filter(n => !isNaN(n))
    const maxNum = usedNums.length > 0 ? Math.max(...usedNums) : 0
    const end = Math.max(maxNum + 10, 30)
    const out: Array<{ ref: string; estado: Estado; label: string }> = []
    for (let n = 1; n <= end; n++) {
      const ref = `${tipo}_${String(n).padStart(3, '0')}_${anoSufixo}_${suf}`
      const cliente = usedMap.get(ref)
      const nota = pendentes.get(ref)
      let estado: Estado = 'livre'
      let label = 'Livre'
      if (cliente) { estado = 'usada'; label = cliente }
      else if (nota !== undefined) { estado = 'pendente'; label = nota || 'Pendente' }
      out.push({ ref, estado, label })
    }
    return out
  })()

  const totalUsadas    = refsList.filter(r => r.estado === 'usada').length
  const totalPendentes = refsList.filter(r => r.estado === 'pendente').length
  const totalLivres    = refsList.filter(r => r.estado === 'livre').length

  async function copiar(ref: string) {
    try {
      await navigator.clipboard.writeText(ref)
      setCopied(ref)
      setTimeout(() => setCopied(null), 1500)
    } catch {/* ignore */}
  }

  async function togglePendente(ref: string, currentEstado: Estado) {
    if (currentEstado === 'usada') return
    if (currentEstado === 'pendente') {
      // Unmark: remove
      const next = new Map(pendentes); next.delete(ref); setPendentes(next)
      await fetch(`/api/referencias-pendentes?ref=${encodeURIComponent(ref)}`, { method: 'DELETE' }).catch(() => {})
    } else {
      // Mark: pede nota opcional
      const nota = window.prompt(`Marcar ${ref} como PENDENTE.\n\nNota opcional (ex.: nome do potencial cliente):`, '')
      if (nota === null) return // cancelou
      const next = new Map(pendentes); next.set(ref, nota.trim()); setPendentes(next)
      await fetch('/api/referencias-pendentes', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referencia: ref, nota: nota.trim() || null }),
      }).catch(() => {})
    }
  }

  return (
    <div className="ev-refs">
      <button type="button" className="cv-btn" aria-expanded={open} onClick={() => setOpen(o => !o)}>Referências <span className="ouro">{totalUsadas}/{refsList.length}</span></button>
      {open && (
        <>
          <div className="ev-fora" onClick={() => setOpen(false)} />
          <div className="ev-refs-p">
            <div className="ev-refs-a">
              {([['CAS_RL', 'Casamento RL'], ['CAS_KP', 'Casamento KP'], ['BAT_RL', 'Batizado RL'], ['BAT_KP', 'Batizado KP']] as const).map(([p, n]) => (
                <button key={p} type="button" aria-pressed={prefix === p} className={prefix === p ? 'on' : ''} onClick={() => setPrefix(p)}>{n}</button>
              ))}
            </div>
            <p className="ev-refs-l"><span><i className="usada" />{totalUsadas} {totalUsadas === 1 ? 'usada' : 'usadas'}</span><span><i className="pendente" />{totalPendentes} {totalPendentes === 1 ? 'pendente' : 'pendentes'}</span><span><i />{totalLivres} livres</span></p>
            <ul>
              {refsList.map(r => (
                <li key={r.ref} className={r.estado}>
                  <button type="button" onClick={() => copiar(r.ref)} title="Copiar a referência">
                    <i className={r.estado} /><b>{r.ref}</b><span>{copied === r.ref ? 'Copiada' : r.estado === 'usada' ? legivel(r.label) : r.label}</span>
                  </button>
                  {r.estado !== 'usada' && (
                    <button type="button" className="ev-pend" onClick={() => togglePendente(r.ref, r.estado)}>{r.estado === 'pendente' ? 'Libertar' : 'Pendente'}</button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}

// ─── Evolução do ticket médio (vídeo), por mês do evento ────────────────────
export function TicketEvolucao({ events, anoFiltro, ticketAno }: { events: Evento[]; anoFiltro: number; ticketAno: number }) {
  const [ticketAnterior, setTicketAnterior] = useState<number | null>(null)

  // Ano anterior só é pedido quando o painel abre
  useEffect(() => {
    fetch(`/api/eventos-supabase?ano=${anoFiltro - 1}`)
      .then(r => r.json())
      .then(d => setTicketAnterior(ticketMedio(d.events ?? [])))
      .catch(() => setTicketAnterior(0))
  }, [anoFiltro])

  let acumSoma = 0, acumN = 0
  const meses = MESES.map((m, i) => {
    const doMes = events.filter(e => e.data_evento && new Date(e.data_evento + 'T00:00:00').getMonth() === i && valorEvento(e) > 0)
    doMes.forEach(e => { acumSoma += valorEvento(e); acumN++ })
    return {
      mes: m,
      n: doMes.length,
      ticket: ticketMedio(doMes),
      acumulado: acumN ? Math.round(acumSoma / acumN) : 0,
    }
  })
  const max = Math.max(...meses.map(m => m.ticket), 1)
  const delta = ticketAnterior ? Math.round(((ticketAno - ticketAnterior) / ticketAnterior) * 100) : null

  return (
    <section className="cv-panel ev-ticket">
      <header>
        <div>
          <h2 className="cv-h2">Evolução do ticket médio</h2>
          <p>Valor médio do vídeo em cada mês. A linha tracejada é a média acumulada no ano.</p>
        </div>
        <dl>
          <div><dt>{anoFiltro - 1}</dt><dd>{ticketAnterior === null ? '…' : ticketAnterior ? eur(ticketAnterior) : 'Sem dados'}</dd></div>
          <div><dt>{anoFiltro}</dt><dd className="ouro">{eur(ticketAno)}</dd></div>
          {delta !== null && <div><dt>Diferença</dt><dd>{delta >= 0 ? '+' : ''}{delta}%</dd></div>}
        </dl>
      </header>
      <div className="ev-barras">
        {meses.map(m => (
          <div key={m.mes} title={m.ticket > 0 ? `${m.mes}: ${eur(m.ticket)} em ${m.n} ${m.n === 1 ? 'evento' : 'eventos'}. Média acumulada: ${eur(m.acumulado)}` : `${m.mes}: sem valores`}>
            <span>
              {m.acumulado > 0 && <u style={{ bottom: `${(m.acumulado / max) * 84}%` }} />}
              {m.ticket > 0 && <em style={{ bottom: `${(m.ticket / max) * 84}%` }}>{m.ticket}</em>}
              <i style={{ height: m.ticket > 0 ? `${(m.ticket / max) * 84}%` : '2px' }} className={m.ticket > 0 ? '' : 'zero'} />
            </span>
            <small>{m.mes}</small>
          </div>
        ))}
      </div>
    </section>
  )
}
