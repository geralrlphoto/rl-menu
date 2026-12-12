import { createClient } from '@supabase/supabase-js'
import { MEET_LINK } from '@/lib/crm'
import { faltaEquipa } from '@/lib/equipaEvento'
import CalendarClient, {
  type CalEvent,
  type PreWeddingEvent,
  type ReuniaoEvent,
  type TarefaEvent,
} from './CalendarClient'

export const dynamic = 'force-dynamic'

// Best-effort multi-format parser for jsonb / text / text[] arrays returned by Supabase
function parseArr(v: any): string[] {
  if (Array.isArray(v)) return v.map(String)
  if (typeof v === 'string') {
    const s = v.trim()
    if (!s) return []
    if (s.startsWith('[')) {
      try { const p = JSON.parse(s); return Array.isArray(p) ? p.map(String) : [] } catch { return [s] }
    }
    return s.split(',').map(x => x.trim()).filter(Boolean)
  }
  return []
}

export default async function CalendarioPage() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // ── 1. Wedding events — SUPABASE-ONLY (mesma fonte que /casamentos) ───────
  //
  // The table `eventos_2026` despite the name keeps events from multiple years
  // (the /api/eventos-supabase endpoint just filters by year on top). We load
  // ALL years here so the calendar dropdown shows everything chronologically.
  //
  // We keep `notion_id` as the CalEvent.id (with fallback to row.id when the
  // notion_id is empty) so that tarefas.evento_id and time_blocks.evento_id
  // values created before the switch keep matching.
  //
  // NOTE: Supabase's default row limit is 1000. /casamentos hits the API once
  // per year (so it's automatically chunked), but here we load everything in
  // one shot. We use a paged loop with `range` to be safe against the cap.
  const eventosRaw: any[] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('eventos_2026')
      .select('*')
      .order('data_evento', { ascending: true, nullsFirst: false })
      .range(from, from + PAGE - 1)
    if (error) { console.error('[calendario] eventos_2026 fetch error:', error.message); break }
    if (!data || data.length === 0) break
    eventosRaw.push(...data)
    if (data.length < PAGE) break
  }

  // Equipa atribuída na ficha e respostas dos membros (confirmou / indisponível)
  const [{ data: equipasRaw }, { data: respostasRaw }] = await Promise.all([
    supabase.from('evento_equipa').select('referencia, evento_id, fotografo, videografo'),
    supabase.from('freelancer_casamentos')
      .select('referencia, evento_id, data_casamento, local, data_confirmada, indisponivel, data_confirmada_videografo, indisponivel_videografo, freelancers!inner(nome)')
      .or('data_confirmada.eq.true,indisponivel.eq.true,data_confirmada_videografo.eq.true,indisponivel_videografo.eq.true'),
  ])
  const norm = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  // Respostas antigas não têm referência: casam pelo dia e pelo local (ou por ser o único evento do dia)
  const eventosDoDia = new Map<string, number>()
  for (const e of eventosRaw) if (e.data_evento) eventosDoDia.set(e.data_evento, (eventosDoDia.get(e.data_evento) ?? 0) + 1)
  const eDoEvento = (c: any, e: any) => {
    if (c.referencia) return c.referencia === e.referencia
    if (c.evento_id) return c.evento_id === e.notion_id || c.evento_id === e.id
    if (!c.data_casamento || c.data_casamento !== e.data_evento) return false
    return eventosDoDia.get(e.data_evento) === 1 || (!!c.local && norm(c.local) === norm(e.local))
  }
  const equipaDe = (row: any): CalEvent['equipa'] => {
    const eq = (equipasRaw ?? []).find((q: any) => q.referencia ? q.referencia === row.referencia : !!q.evento_id && q.evento_id === row.notion_id)
    const fotografos = parseArr(eq?.fotografo).filter(n => n.trim())
    const videografos = parseArr(eq?.videografo).filter(n => n.trim())
    const respostas = (respostasRaw ?? []).filter((c: any) => eDoEvento(c, row)) as any[]
    const nomes = (l: any[]) => [...new Set(l.map(c => String(c.freelancers?.nome ?? '').trim()).filter(Boolean))]
    const confirmados = nomes(respostas.filter(c => c.data_confirmada || c.data_confirmada_videografo))
    const indisponiveis = nomes(respostas.filter(c => c.indisponivel || c.indisponivel_videografo))
    const responderam = new Set([...confirmados, ...indisponiveis].map(norm))
    return {
      fotografos, videografos, confirmados, indisponiveis,
      falta: faltaEquipa(row, fotografos.length, videografos.length).falta,
      porConfirmar: [...new Set([...fotografos, ...videografos])].filter(n => !responderam.has(norm(n))),
    }
  }

  const events: CalEvent[] = eventosRaw.map((row: any) => ({
    id:          row.notion_id || row.id,
    referencia:  row.referencia ?? '',
    cliente:     row.cliente ?? '',
    data_evento: row.data_evento ?? null,
    local:       row.local ?? null,
    tipo_evento: parseArr(row.tipo_evento),
    equipa:      equipaDe(row),
  }))

  // ── 2. Pre-wedding reservations ───────────────────────────────────────────
  const { data: portais } = await supabase
    .from('portais')
    .select('referencia, noiva, noivo, settings')

  const preWeddings: PreWeddingEvent[] = []
  for (const portal of portais ?? []) {
    const s = portal.settings ?? {}
    const slots: any[]              = s.preWeddingSlots ?? []
    const reservedId: string | null = s.preWeddingReservedSlotId ?? null
    if (!reservedId) continue
    const slot = slots.find((sl: any) => sl.id === reservedId)
    if (!slot?.date) continue
    const noiva: string = s.noiva ?? portal.noiva ?? ''
    const noivo: string = s.noivo ?? portal.noivo ?? ''
    const nomes = [noiva, noivo].filter(Boolean).join(' & ') || portal.referencia
    preWeddings.push({
      id:          `pw_${portal.referencia}`,
      referencia:  portal.referencia,
      nomes,
      data_evento: slot.date,
      hora:        slot.time ?? null,
      local:       slot.local ?? null,
    })
  }

  // ── 4. CRM Reuniões ───────────────────────────────────────────────────────
  const { data: reunioesRaw } = await supabase
    .from('crm_contacts')
    .select('id, nome, contato, reuniao_data, reuniao_hora, reuniao_tipo, reuniao_link')
    .not('reuniao_data', 'is', null)
    .order('reuniao_data', { ascending: true })

  const reunioes: ReuniaoEvent[] = (reunioesRaw ?? []).map((r: any) => ({
    id:           r.id,
    nome:         r.nome ?? '—',
    contato:      r.contato ?? null,
    reuniao_data: r.reuniao_data,
    reuniao_hora: r.reuniao_hora ?? null,
    reuniao_tipo: r.reuniao_tipo ?? null,
    reuniao_link: r.reuniao_link ?? null,
  }))

  // ── 4a. Reuniões de preparação / pré-wedding marcadas pelos noivos no link ─
  const { data: slotsRaw } = await supabase
    .from('preparacao_slots')
    .select('id, tipo, data, hora, local, formato, evento_id')
    .not('evento_id', 'is', null)
  const idsSlots = [...new Set((slotsRaw ?? []).map((m: any) => m.evento_id))]
  const { data: evsSlots } = idsSlots.length
    ? await supabase.from('eventos_2026').select('id, cliente, referencia').in('id', idsSlots)
    : { data: [] as any[] }
  for (const m of (slotsRaw ?? []) as any[]) {
    const ev = (evsSlots ?? []).find((x: any) => x.id === m.evento_id)
    const pw = m.tipo === 'prewedding'
    reunioes.push({
      id:           `prep-${m.id}`,
      nome:         (ev?.cliente ?? '').trim() || ev?.referencia || 'Noivos',
      reuniao_data: m.data,
      reuniao_hora: m.hora ? String(m.hora).slice(0, 5) : null,
      reuniao_tipo: pw ? 'Pré-wedding' : `Preparação${m.formato ? ' · ' + m.formato : ''}`,
      reuniao_link: pw && m.local ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.local)}` : null,
      origem:       pw ? 'prewedding' : 'preparacao',
      evento_id:    m.evento_id,
    })
  }

  // ── 4a'. Reuniões marcadas no link público /marcar (quem não é noivo) ──────
  const { data: publicasRaw } = await supabase
    .from('marcacoes_publicas')
    .select('id, data, hora, nome, contacto, assunto')
  for (const m of (publicasRaw ?? []) as any[]) {
    reunioes.push({
      id:           `pub-${m.id}`,
      nome:         m.nome,
      contato:      m.contacto,
      reuniao_data: m.data,
      reuniao_hora: m.hora ? String(m.hora).slice(0, 5) : null,
      reuniao_tipo: 'Videochamada',
      reuniao_link: MEET_LINK,
      origem:       'publica',
      assunto:      m.assunto,
    })
  }

  // ── 4b. Tarefas (calendar tasks) ──────────────────────────────────────────
  const { data: tarefasRaw } = await supabase
    .from('tarefas')
    .select('id, titulo, descricao, status, data_prazo, hora, evento_id')
    .not('data_prazo', 'is', null)
    .order('data_prazo', { ascending: true })

  const tarefas: TarefaEvent[] = (tarefasRaw ?? []).map((t: any) => ({
    id:         t.id,
    titulo:     t.titulo ?? '',
    descricao:  t.descricao ?? null,
    status:     (t.status ?? 'NOVA') as TarefaEvent['status'],
    data_prazo: t.data_prazo,
    hora:       t.hora ?? null,
    evento_id:  t.evento_id ?? null,
  }))

  return (
    <CalendarClient
      events={events}
      preWeddings={preWeddings}
      reunioes={reunioes}
      tarefas={tarefas}
    />
  )
}
