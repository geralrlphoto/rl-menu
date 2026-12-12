import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAdmin } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

// Gestão › Staff: quem tem falado com os noivos no chat do Atendimento (últimos 90 dias)
// e que conversas estão à espera de resposta (a última mensagem é dos noivos).
// Só as colunas precisas, sem o texto das mensagens.
export async function GET(req: NextRequest) {
  const b = exigeAdmin(req); if (b) return b
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const { data, error } = await sb.from('noivos_chat').select('referencia, autor, staff_id, criado_em')
    .gte('criado_em', new Date(Date.now() - 90 * 864e5).toISOString()).order('id', { ascending: false }).limit(1000)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const porPessoa: Record<string, number> = {}
  // Por casal: as mensagens dos noivos enviadas depois da última resposta da RL
  const conversas = new Map<string, { fechada: boolean; desde: string; n: number }>()
  for (const m of data ?? []) {                       // da mais recente para a mais antiga
    if (m.staff_id) porPessoa[m.staff_id] = (porPessoa[m.staff_id] ?? 0) + 1
    const c = conversas.get(m.referencia) ?? { fechada: false, desde: '', n: 0 }
    conversas.set(m.referencia, c)
    if (c.fechada) continue
    if (m.autor === 'staff') c.fechada = true
    else { c.desde = m.criado_em; c.n++ }
  }
  const espera = [...conversas].filter(([, c]) => c.n > 0)

  const refs = espera.map(([r]) => r)
  const { data: evs } = refs.length
    ? await sb.from('eventos_2026').select('id, referencia, cliente').in('referencia', refs)
    : { data: [] as { id: string; referencia: string; cliente: string | null }[] }
  const porResponder = espera.map(([referencia, c]) => {
    const ev = (evs ?? []).find(e => e.referencia === referencia)
    return {
      nomes: ev?.cliente ?? referencia, desde: c.desde, mensagens: c.n,
      url: ev ? `/eventos-2026/${ev.id}?abrir=comunicacao` : `/eventos-2026?ref=${encodeURIComponent(referencia)}`,
    }
  }).sort((a, z) => a.desde.localeCompare(z.desde))
  return NextResponse.json({ porPessoa, porResponder })
}
