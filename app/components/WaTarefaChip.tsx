'use client'

import { useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseAdmin'
import { linkPublico } from '@/lib/site-url'
import FollowUpJanela from '@/app/components/FollowUpJanela'
import type { TipoFollow } from '@/lib/followUpOpcoes'
import {
  whatsappLink, mensagemLembreteReuniao, mensagemFollowUp, mensagemFollowUp2, mensagemReuniaoPreparacao,
  mensagemLembreteBriefing, mensagemLembretePreparacao, mensagemPreWedding,
  mensagemLembreteMarcarPreWedding, mensagemVesperaPreWedding, mensagemPedirContrato,
  mensagemFollowUpContacto1, mensagemFollowUpContacto2, EVENTO_FOLLOW_CONTACTO1, EVENTO_FOLLOW_CONTACTO2, mensagemFollowUp3, EVENTO_FOLLOW3,
  EVENTO_LIGAR_ABRIU, EVENTO_LEMBRETE_VESPERA, mensagemVesperaReuniao, EVENTO_PORTAL_REUNIAO, mensagemPortalReuniao,
} from '@/lib/crm'

/* Tarefa de WhatsApp da faixa "Próximos 30 dias" do /photo.
   Quando já é o dia, um clique abre o WhatsApp com a mensagem e regista o
   envio no histórico da lead (o mesmo registo que os botões do /crm usam). */

export type WaTarefa = {
  tipo: 'portal' | 'lembrete' | 'vespera' | 'ligar' | 'follow1' | 'follow2' | 'follow3' | 'contacto1' | 'contacto2' | 'preparacao' | 'lembrete_briefing' | 'lembrete_prep' | 'prewedding' | 'lembrete_marcar_pw' | 'vespera_pw' | 'obrigado' | 'contrato' | 'lembrete_contrato'
  contactId: string    // id da lead no CRM; nos tipos de evento (preparação e lembretes) é o id do evento; em 'obrigado' é o id da tarefa
  nome: string
  contato: string | null
  reuniaoHora: string | null
  dataCasamento: string | null
  batizado?: { crianca: string | null } | null
  local?: string | null       // pré-wedding: local da sessão
  referencia?: string | null  // pré-wedding: link do portal dos noivos (Guia Pré-Wedding)
  atrasoDias: number   // > 0 quando o dia já passou
  futura: boolean      // ainda não é o dia: só informativa
  mensagem?: string    // 'obrigado' e 'portal': texto já escrito (portal sem link: o portal é criado no clique)
  reuniaoData?: string | null // 'portal': dia da reunião
  rotulo?: string      // 'obrigado': rótulo próprio (ex.: Enviar NPS)
  pedidoEm?: string | null   // 'contrato' / 'lembrete_contrato': dia em que o pedido foi enviado
  lembreteEm?: string | null // 'lembrete_contrato': dia em que o lembrete foi enviado
}

const CONFIG = {
  portal: { rotulo: 'Portal da reunião', evento: EVENTO_PORTAL_REUNIAO },
  lembrete: { rotulo: 'Lembrete 1h', evento: 'WhatsApp lembrete 1h enviado' },
  follow1: { rotulo: '1.º Follow up', evento: 'WhatsApp follow-up enviado' },
  follow2: { rotulo: '2.º Follow up', evento: 'WhatsApp 2.º follow-up enviado' },
  follow3: { rotulo: '3.º Follow up', evento: EVENTO_FOLLOW3 },
  vespera: { rotulo: 'Reunião amanhã · lembrete', evento: EVENTO_LEMBRETE_VESPERA },
  ligar: { rotulo: 'Ligar · abriu o portal', evento: EVENTO_LIGAR_ABRIU },
  contacto1: { rotulo: '1.º Follow-up · lead', evento: EVENTO_FOLLOW_CONTACTO1 },
  contacto2: { rotulo: '2.º Follow-up · lead', evento: EVENTO_FOLLOW_CONTACTO2 },
  preparacao: { rotulo: 'Reunião preparação', evento: 'reuniao_preparacao' },
  lembrete_briefing: { rotulo: 'Lembrar briefing', evento: 'lembrete_briefing' },
  lembrete_prep: { rotulo: 'Preparação · lembrete', evento: 'lembrete_preparacao' },
  prewedding: { rotulo: 'Marcar pré-wedding', evento: 'prewedding_link' },
  lembrete_marcar_pw: { rotulo: 'Lembrar pré-wedding', evento: 'lembrete_marcar_prewedding' },
  vespera_pw: { rotulo: 'Pré-wedding amanhã · lembrete', evento: 'lembrete_prewedding' },
  obrigado: { rotulo: 'Agradecer escolha', evento: '' },
  contrato: { rotulo: 'Pedir contrato assinado', evento: 'pedir_contrato' },
  lembrete_contrato: { rotulo: 'Lembrar contrato', evento: 'lembrete_contrato' },
}

/* Follow-ups: carregar abre a janela com as opções de mensagem e o script de telefonema */
const FOLLOW = new Set<WaTarefa['tipo']>(['ligar', 'contacto1', 'contacto2', 'follow1', 'follow2', 'follow3'])

/* Tarefas ligadas ao evento (registo em eventos_whatsapp_envios); as outras são do CRM */
const DO_EVENTO = new Set(['preparacao', 'lembrete_briefing', 'lembrete_prep', 'prewedding', 'lembrete_marcar_pw', 'vespera_pw', 'contrato', 'lembrete_contrato'])

function textoDe(t: WaTarefa): string {
  if (t.tipo === 'obrigado' || t.tipo === 'portal') return t.mensagem ?? ''
  if (t.tipo === 'lembrete') return mensagemLembreteReuniao(t.nome, t.reuniaoHora)
  if (t.tipo === 'follow1') return mensagemFollowUp(t.nome, t.dataCasamento)
  if (t.tipo === 'follow3') return mensagemFollowUp3(t.nome, t.dataCasamento)
  if (t.tipo === 'vespera') return mensagemVesperaReuniao(t.nome, t.reuniaoHora)
  if (t.tipo === 'ligar') return mensagemFollowUpContacto1(t.nome, t.contactId)
  if (t.tipo === 'contacto1') return mensagemFollowUpContacto1(t.nome, t.contactId)
  if (t.tipo === 'contacto2') return mensagemFollowUpContacto2(t.nome, t.contactId)
  if (t.tipo === 'preparacao') return mensagemReuniaoPreparacao(t.nome, t.contactId, t.batizado)
  if (t.tipo === 'lembrete_briefing') return mensagemLembreteBriefing(t.nome, t.contactId, t.batizado)
  if (t.tipo === 'lembrete_prep') return mensagemLembretePreparacao(t.nome, t.reuniaoHora)
  if (t.tipo === 'prewedding') return mensagemPreWedding(t.nome, t.contactId)
  if (t.tipo === 'lembrete_marcar_pw') return mensagemLembreteMarcarPreWedding(t.nome, t.contactId)
  if (t.tipo === 'contrato') return mensagemPedirContrato(t.nome)
  if (t.tipo === 'lembrete_contrato') return mensagemPedirContrato(t.nome, true)
  if (t.tipo === 'vespera_pw') return mensagemVesperaPreWedding(t.nome, t.reuniaoHora, t.local, t.referencia)
  return mensagemFollowUp2(t.nome, t.dataCasamento)
}

export function WaTarefaChip({ t }: { t: WaTarefa }) {
  const [enviado, setEnviado] = useState(false)
  const [janela, setJanela] = useState(false)
  const cfg = CONFIG[t.tipo]
  const rotulo = t.rotulo ? t.rotulo : t.tipo === 'lembrete_prep' && t.reuniaoHora ? `Preparação ${t.reuniaoHora.slice(0, 5)} · lembrete` : cfg.rotulo
  const href = t.futura ? null : whatsappLink(t.contato, textoDe(t))
  const nome = t.nome.trim() || 'Sem nome'

  const corpo = (
    <>
      <p className="text-[8px] tracking-[0.25em] uppercase flex items-center gap-1" style={{ color: enviado ? 'rgba(255,255,255,0.35)' : t.futura ? 'rgba(74,222,128,0.45)' : '#4ade80' }}>
        <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.4 0 .1 5.3.1 11.9c0 2.1.6 4.1 1.6 5.9L0 24l6.3-1.7c1.7.9 3.7 1.4 5.7 1.4 6.6 0 11.9-5.3 11.9-11.9C23.9 5.3 18.6 0 12 0z" /></svg>
        {enviado ? `${rotulo} · Enviado` : rotulo}
        {!enviado && t.atrasoDias > 0 && <span className="text-red-400 normal-case tracking-normal">· {t.atrasoDias}d atraso</span>}
      </p>
      <p className={`text-[11px] leading-tight truncate mt-0.5 ${enviado ? 'text-white/35 line-through' : t.futura ? 'text-white/45' : 'text-white/85 group-hover:text-white'}`}>{nome}</p>
    </>
  )
  const cls = 'group block rounded-lg px-2 py-1.5 border border-dashed transition-all'
  const estilo = { borderColor: t.futura || enviado ? 'rgba(74,222,128,0.15)' : 'rgba(74,222,128,0.4)', background: t.futura || enviado ? 'transparent' : 'rgba(74,222,128,0.05)' }

  // Follow-up: abre a janela, também nos dias futuros, para se poder telefonar antes
  if (FOLLOW.has(t.tipo) && !enviado) {
    const regista = (...eventos: string[]) => {
      setEnviado(true); setJanela(false)
      supabase.from('crm_status_history').insert(eventos.map(evento => ({ contact_id: t.contactId, evento })))
        .then(() => { fetch('/api/revalidate-photo?tag=whatsapp', { method: 'POST' }).catch(() => {}) })
    }
    return (
      <>
        <button type="button" onClick={() => setJanela(true)} className={`${cls} w-full text-left hover:bg-green-500/10`} style={estilo} title="Ver as opções de mensagem e o script de telefonema">{corpo}</button>
        {janela && <FollowUpJanela tipo={t.tipo as TipoFollow} rotulo={rotulo} contactId={t.contactId} nome={t.nome} contato={t.contato} dataCasamento={t.dataCasamento}
          atrasoDias={t.atrasoDias} onEnviar={() => regista(cfg.evento)} onLigou={() => regista(cfg.evento, 'Telefonema de follow-up feito')} onFechar={() => setJanela(false)} />}
      </>
    )
  }

  // Futura, já enviada ou sem telefone: não envia daqui (sem telefone abre a ficha)
  if (enviado || t.futura) return <div className={cls} style={estilo} title={t.futura ? 'Fica disponível neste dia' : undefined}>{corpo}</div>
  // Portal da reunião ainda por criar: cria-o no clique (como o botão do /crm) e só depois abre o WhatsApp
  if (t.tipo === 'portal' && !t.mensagem && whatsappLink(t.contato)) {
    return (
      <button type="button" className={`${cls} w-full text-left hover:bg-green-500/10`} style={estilo} title="Criar o portal da reunião e enviá-lo pelo WhatsApp"
        onClick={async () => {
          const w = window.open('', '_blank')
          const res = await fetch('/api/lead-page/toggle-publish', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: t.contactId, publish: true }),
          }).then(r => r.json()).catch(() => null)
          if (!res?.token) { w?.close(); alert('Não foi possível criar o portal desta lead.'); return }
          const link = whatsappLink(t.contato, mensagemPortalReuniao(t.nome, linkPublico(`/${t.batizado ? 'b' : 'r'}/${res.token}`), t.reuniaoData, t.reuniaoHora))!
          if (w) w.location.href = link; else window.open(link, '_blank')
          setEnviado(true)
          supabase.from('crm_status_history').insert({ contact_id: t.contactId, evento: cfg.evento })
            .then(() => { fetch('/api/revalidate-photo?tag=whatsapp', { method: 'POST' }).catch(() => {}) })
        }}>{corpo}</button>
    )
  }
  const ficha = t.tipo === 'obrigado' ? '/calendario' : DO_EVENTO.has(t.tipo) ? `/eventos-2026/${t.contactId}` : `/crm/${t.contactId}`
  if (!href) return <Link href={ficha} className={cls} style={estilo} title="Sem telefone válido na ficha">{corpo}</Link>

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${cls} hover:bg-green-500/10`} style={estilo}
      title={`Enviar ${rotulo.toLowerCase()} pelo WhatsApp`}
      onClick={() => {
        setEnviado(true)
        // Tarefa do calendário: enviar = concluir
        if (t.tipo === 'obrigado') {
          fetch(`/api/tarefas/${t.contactId}`, {
            method: 'PATCH', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'CONCLUIDA' }),
          }).catch(() => {})
          return
        }
        if (DO_EVENTO.has(t.tipo)) {
          fetch('/api/evento-whatsapp', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ eventoId: t.contactId, evento: cfg.evento }),
          }).catch(() => {})
          return
        }
        supabase.from('crm_status_history').insert({ contact_id: t.contactId, evento: cfg.evento })
          .then(() => { fetch('/api/revalidate-photo?tag=whatsapp', { method: 'POST' }).catch(() => {}) })
      }}>
      {corpo}
    </a>
  )
}
