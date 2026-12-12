import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { exigeAdminOuProprio } from '@/lib/api-guard'
import { separaMeta } from '@/lib/painelFotografo'

// Concluir uma tarefa no Painel do Fotógrafo, ou marcar os avisos como lidos.
//   { freelancer, id: 'tarefa:<uuid>', resposta }  → tarefa do /tarefas: fica a aguardar a aprovação da RL
//   { freelancer, id: 'aviso:<uuid>', resposta }   → tarefa enviada na ficha do membro: fica concluída
//   { freelancer, lidas: ['<uuid>', …] }           → avisos lidos
export async function POST(req: NextRequest) {
  const { freelancer, id, resposta, lidas } = await req.json().catch(() => ({}))
  if (!freelancer) return NextResponse.json({ error: 'freelancer em falta' }, { status: 400 })
  const barrado = await exigeAdminOuProprio(req, freelancer)
  if (barrado) return barrado
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const falhou = (motivo: string, status = 500) => NextResponse.json({ error: motivo }, { status })

  if (Array.isArray(lidas)) {
    const { error } = await sb.from('freelancer_notificacoes').update({ lida: true }).eq('freelancer_id', freelancer).in('id', lidas.map(String).slice(0, 50))
    return error ? falhou(error.message) : NextResponse.json({ ok: true })
  }

  const [fonte, uuid] = String(id ?? '').split(':')
  const texto = String(resposta ?? '').trim()
  if (!uuid || !texto) return falhou('Escreve uma resposta.', 400)

  if (fonte === 'tarefa') {
    const { data: t } = await sb.from('tarefas').select('assigned_to').eq('id', uuid).maybeSingle()
    const envios: any[] = Array.isArray(t?.assigned_to) ? t!.assigned_to : []
    if (!envios.some(e => e?.freelancer_id === freelancer)) return falhou('Tarefa não encontrada.', 404)
    const agora = new Date().toISOString()
    const { error } = await sb.from('tarefas').update({
      assigned_to: envios.map(e => e?.freelancer_id === freelancer ? { ...e, resposta: texto, respondida_em: agora } : e), updated_at: agora,
    }).eq('id', uuid)
    return error ? falhou(error.message) : NextResponse.json({ ok: true })
  }
  if (fonte === 'aviso') {
    const { data: n } = await sb.from('freelancer_notificacoes').select('mensagem').eq('id', uuid).eq('freelancer_id', freelancer).eq('tipo', 'nova_tarefa_atribuida').maybeSingle()
    if (!n) return falhou('Tarefa não encontrada.', 404)
    const { meta, resto } = separaMeta(n.mensagem ?? '')
    meta.overrides = { ...(meta.overrides ?? {}), status: 'Concluída', completedAt: new Date().toLocaleDateString('pt-PT'), resultado: texto }
    const { error } = await sb.from('freelancer_notificacoes').update({ mensagem: `__META__${JSON.stringify(meta)}__/META__\n${resto}`, lida: true }).eq('id', uuid)
    return error ? falhou(error.message) : NextResponse.json({ ok: true })
  }
  return falhou('Tarefa desconhecida.', 400)
}
