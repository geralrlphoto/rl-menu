// Os noivos escolheram uma proposta no portal da reunião ("A nossa escolha").
// Cria para hoje a tarefa do calendário "WhatsApp: agradecer <nomes>", com o
// telefone e a mensagem já escrita (o calendário mostra o botão de WhatsApp com ela).
import type { SupabaseClient } from '@supabase/supabase-js'
import { revalidateTag } from 'next/cache'
import { mensagemObrigadoEscolha, nomeNoivos, NOMES_PROPOSTAS_TODAS, ofertaDaProposta } from '@/lib/crm'

const hojeLisboa = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date())
const horaLisboa = () => new Intl.DateTimeFormat('pt-PT', { timeZone: 'Europe/Lisbon', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())

/* Só aceita nomes de proposta conhecidos (o pedido vem de uma página pública) */
export function propostaValida(v: unknown): string | null {
  const n = typeof v === 'string' ? v.trim().toUpperCase() : ''
  return (NOMES_PROPOSTAS_TODAS as readonly string[]).includes(n) ? n : null
}

/* Guarda no CRM uma cópia do pacote que os noivos aceitaram (serviços, valor e extras
   escolhidos). Portal, contrato e prazos leem esta cópia, por isso editar as propostas
   no CRM depois do "sim" não muda o que foi aceite. */
export async function guardarPropostaAceite(sb: SupabaseClient, token: string, nome: string, extras: unknown) {
  const { data: c } = await sb.from('crm_contacts').select('id, page_content').eq('page_token', token).maybeSingle()
  if (!c) return
  const pc = typeof c.page_content === 'string' ? JSON.parse(c.page_content || '{}') : (c.page_content || {})
  const propostas: any[] = pc.propostas || []
  const i = propostas.findIndex((p, k) => (p?.nome || NOMES_PROPOSTAS_TODAS[k] || '').trim().toUpperCase() === nome)
  if (i < 0) return
  const p = propostas[i]
  const pedidos = Array.isArray(extras) ? extras.map(String) : []
  const extrasAceites = ((pc.extras_proposta || []) as { nome: string; valor: string }[]).filter(e => pedidos.includes(e.nome))
  pc.propostaAceite = {
    indice: i,
    nome,
    servicos_foto: p.servicos_foto || [],
    servicos_video: p.servicos_video || [],
    valor: p.valor ?? null,
    extras: extrasAceites,
    oferta: ofertaDaProposta(p, i), // a frase que viram no portal ('' = sem oferta)
    aceite_em: new Date().toISOString(),
  }
  await sb.from('crm_contacts').update({ page_content: pc }).eq('id', c.id)
}

export async function criarTarefaObrigado(sb: SupabaseClient, token: string, batizado: boolean, proposta: string | null) {
  const { data: c } = await sb.from('crm_contacts').select('id, nome, contato').eq('page_token', token).maybeSingle()
  if (!c) return
  const quem = nomeNoivos(c.nome) || 'noivos'
  const titulo = `WhatsApp: agradecer ${quem}`
  const hoje = hojeLisboa()
  // Não duplica se escolherem outra vez no mesmo dia
  const { data: existe } = await sb.from('tarefas').select('id').eq('titulo', titulo).eq('data_prazo', hoje).limit(1)
  if (existe?.length) return
  const descricao = [
    proposta ? `Escolheram a proposta ${proposta}.` : 'Escolheram uma proposta no portal.',
    c.contato ? `Contacto: ${c.contato}` : null,
    'Mensagem:',
    mensagemObrigadoEscolha(c.nome, batizado, c.id),
  ].filter(Boolean).join('\n')
  await sb.from('tarefas').insert({ titulo, descricao, data_prazo: hoje, hora: horaLisboa(), status: 'NOVA', evento_id: null })
  revalidateTag('photo-reunioes-tarefa', { expire: 0 }) // aparece já na faixa do /photo
}
