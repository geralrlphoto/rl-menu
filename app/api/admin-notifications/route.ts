import { NextResponse } from 'next/server'
import { revalidateTag, unstable_cache } from 'next/cache'
import { createClient } from '@supabase/supabase-js'
import { eventoPreparacao } from '@/lib/preparacao'
import { faseFoto } from '@/lib/fotografiaFluxo'
import { ENCERRADA_STATUSES, EVENTO_FOLLOW3, FOLLOW3_WA_DIAS, FOLLOW_PARADO_DIAS, FOLLOW_STATUSES, colunaDe, daysSince, fmtDataCurta, followContactoPendente, hojeISO } from '@/lib/crm'

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

const TIPO_LABELS: Record<string, string> = {
  selecao:                  'Seleção de Fotos',
  provas:                   'Fotos Prova',
  editadas:                 'Fotos Editadas',
  album:                    'Maquete Álbum',
  nova_selecao:             'Nova Seleção dos Noivos',
  status_selecao:           'Estado · Seleção de Fotos',
  status_editadas:          'Estado · Fotos Editadas',
  status_album:             'Estado · Maquete Álbum',
  status_provas:            'Estado · Fotos Prova',
  fotos_convidados_email:   'Fotos Convidados · Email Enviado',
  fotos_convidados_ctt:     'Fotos Convidados · CTT Enviado',
  nova_tarefa_atribuida:    'Tarefa enviada entre membros',
  album_aprovado:           'Álbum Aprovado pelos Noivos',
  album_revisao:            'Álbum Entregue pelo Editor',
  album_alteracoes:         'Noivos Pediram Alterações ao Álbum',
  mensagem_noivos:          'Mensagem dos Noivos',
  pagamento:                'Pagamentos',
  pagamento_registado:      'Pagamento Registado',
  blog_subscriber:          'Nova Subscrição do Blog',
  blog_artigo:              'Novo artigo do blog',
  nova_candidatura:         'Nova Candidatura de Recrutamento',
  video_prazo:              'Prazo de Entrega do Vídeo',
  fotos_edicao_prazo:       'Prazo das Fotos Editadas (30 dias)',
  fotos_selecao_prazo:      'Prazo das Fotos p/ Seleção (30 dias)',
  noivos_selecao_falta:     'Noivos em Falta — Escolher Fotos',
  booking_reservado:        'Marcação Reservada pelos Noivos',
  prewedding_alerta:        'Alerta — Marcar Pré-Wedding',
  relatorio_diario_enviado: 'Relatório Diário enviado',
  video_estado_alterado:    'Estado do Vídeo · Editor',
  video_revisao_enviada:    'Vídeo para Revisão · Editor',
  entrega_projeto:          'Entrega do Projeto · Editor',
  crm_acao_atrasada:        'CRM · Próxima Ação Atrasada',
  crm_follow_parado:        'CRM · Follow Up Parado',
  crm_follow_contacto:      'CRM · Follow-up por Enviar',
  crm_follow3:              'CRM · Última Tentativa',
  crm_proposta_vista:       'CRM · Viram a Proposta',
  pedido_reuniao:           'Pedido de Reunião',
  reuniao_marcada:          'Reunião de Preparação Marcada',
  reuniao_publica:          'Reunião Marcada (Link Público)',
  album_personalizado:      'Álbum Personalizado pelos Noivos',
  pedido_fotos_convidado:   'Pedido de Fotos de Convidado por Responder',
}

const TIPO_ICONS: Record<string, string> = {
  selecao:                  '◫',
  provas:                   '◧',
  editadas:                 '✓',
  album:                    '◐',
  nova_selecao:             '★',
  status_selecao:           '◫',
  status_editadas:          '✓',
  status_album:             '◐',
  status_provas:            '◧',
  fotos_convidados_email:   '@',
  fotos_convidados_ctt:     '✉',
  nova_tarefa_atribuida:    '✈',
  album_aprovado:           '✓',
  album_revisao:            '◐',
  album_alteracoes:         '✎',
  mensagem_noivos:          '💬',
  pagamento:                '💳',
  pagamento_registado:      '💶',
  blog_subscriber:          '✉',
  blog_artigo:              '✎',
  nova_candidatura:         '✦',
  video_prazo:              '🎬',
  fotos_edicao_prazo:       '✎',
  fotos_selecao_prazo:      '📷',
  noivos_selecao_falta:     '⏰',
  booking_reservado:        '📅',
  prewedding_alerta:        '💍',
  relatorio_diario_enviado: '🎥',
  video_estado_alterado:    '🎬',
  video_revisao_enviada:    '🎞',
  entrega_projeto:          '📦',
  crm_acao_atrasada:        '⏰',
  crm_follow_parado:        '⚠',
  crm_follow_contacto:      '⚠',
  crm_follow3:              '⚠',
  crm_proposta_vista:       '👁',
  pedido_reuniao:           '📅',
  reuniao_marcada:          '📅',
  reuniao_publica:          '📅',
  album_personalizado:      '📖',
  pedido_fotos_convidado:   '✉',
}

// Soma dias úteis a uma data (igual ao cálculo da ficha do evento).
function addWorkingDays(dateStr: string, days: number): Date {
  const d = new Date(dateStr + 'T00:00:00')
  let count = 0
  while (count < days) {
    d.setDate(d.getDate() + 1)
    const day = d.getDay()
    if (day !== 0 && day !== 6) count++
  }
  return d
}

type Notif = {
  id: string             // único — usado para "marcar como lido"
  tipo: string           // selecao | provas | editadas | album
  tipo_label: string
  tipo_icon: string
  casamento_id: string
  freelancer_id: string
  freelancer_nome: string
  local: string
  data_casamento: string | null
  url: string
  sent_at: string        // ISO timestamp
  // Detalhes adicionais para o modal 'Ver Mais'
  referencia?: string | null
  urls?: {
    selecao?: string | null
    provas?: string | null
    editadas?: string | null
    album?: string | null
  }
  status?: {
    selecao?: string | null
    provas?: string | null
    editadas?: string | null
    album?: string | null
  }
  mensagem?: string | null
  comprovativo_url?: string | null   // pagamento registado pelos noivos
  // Pedido de "outro horário" (reunião de preparação): dados para a janela Aceitar/Indisponível
  pedido?: {
    eventoId: string
    nome: string
    data_evento: string | null
    batizado: boolean
    tel_noiva: string | null
    tel_noivo: string | null
    opcoes: { data: string; hora: string }[]
    mensagem: string | null
    reserva: { data: string; hora: string } | null
  }
}

// Cada cálculo faz mais de 30 consultas à BD, por isso o resultado é partilhado
// por todas as instâncias e separadores durante 5 min (unstable_cache). A 2026-12-12
// o sino, sem esta partilha, deixou a base de dados sem resposta.
// A chave muda a cada janela de 5 min: nunca serve dados antigos depois de uma pausa.
const JANELA_MS = 5 * 60_000
const TAG = 'admin-notifications'
const emCurso = new Map<string, Promise<{ notifications: Notif[] }>>()

function lerNotificacoes() {
  const janela = String(Math.floor(Date.now() / JANELA_MS))
  // Pedidos simultâneos na mesma instância esperam pelo mesmo cálculo
  let p = emCurso.get(janela)
  if (!p) {
    p = unstable_cache(calcularNotificacoes, [TAG, janela], { revalidate: 600, tags: [TAG] })()
      .finally(() => emCurso.delete(janela))
    emCurso.set(janela, p)
  }
  return p
}

export async function GET(req: Request) {
  try {
    // ?fresh=1 salta a cache (ex.: logo depois de responder a um pedido de reunião)
    if (new URL(req.url).searchParams.get('fresh') === '1') {
      const payload = await calcularNotificacoes()
      revalidateTag(TAG, { expire: 0 })
      return NextResponse.json(payload)
    }
    return NextResponse.json(await lerNotificacoes())
  } catch (err: any) {
    // 503 e não lista vazia: o sino mantém o que já mostrava e a falha não fica em cache
    console.warn('[admin-notifications] falhou:', err?.message ?? err)
    return NextResponse.json({ notifications: [], error: 'Notificações indisponíveis' }, { status: 503 })
  }
}

async function calcularNotificacoes(): Promise<{ notifications: Notif[] }> {
  const supabase = db()

  // Buscar casamentos com qualquer url_*_enviado_em preenchido (com tolerância a colunas ausentes)
  // Trazemos também o nome do freelancer via join manual
    // Inclui também as colunas de status + timestamps de alteração
    //   Se alguma coluna não existir, faz fallback ao select sem essas colunas
    let casamentos: any[] | null = null
    let error: any = null
    const cols = 'id, freelancer_id, referencia, local, data_casamento, url_selecao, url_provas, url_editadas, url_album, url_selecao_enviado_em, url_provas_enviado_em, url_editadas_enviado_em, url_album_enviado_em, status_selecao, status_editadas, status_album, status_provas, status_selecao_alterado_em, status_editadas_alterado_em, status_album_alterado_em, status_provas_alterado_em'
    let res: any = await supabase
      .from('freelancer_casamentos')
      .select(cols)
      .order('data_casamento', { ascending: false })
      .limit(200)
    if (res.error) {
      // Fallback: apenas colunas core (sem status/alterado_em)
      res = await supabase
        .from('freelancer_casamentos')
        .select('id, freelancer_id, referencia, local, data_casamento, url_selecao, url_provas, url_editadas, url_album, url_selecao_enviado_em, url_provas_enviado_em, url_editadas_enviado_em, url_album_enviado_em')
        .order('data_casamento', { ascending: false })
        .limit(200)
    }
    casamentos = res.data
    error = res.error

    if (error) throw new Error(`freelancer_casamentos: ${error.message}`)

    // Buscar nomes dos freelancers num único query
    const freelancerIds = Array.from(new Set((casamentos ?? []).map((c: any) => c.freelancer_id).filter(Boolean)))
    let nomesById = new Map<string, string>()
    if (freelancerIds.length > 0) {
      const { data: freelancers } = await supabase
        .from('freelancers')
        .select('id, nome')
        .in('id', freelancerIds)
      nomesById = new Map((freelancers ?? []).map((f: any) => [f.id, f.nome]))
    }

    // Helper para construir o snapshot completo do casamento (urls + status)
    function buildExtras(c: any) {
      return {
        referencia: c.referencia ?? null,
        urls: {
          selecao:  c.url_selecao ?? null,
          provas:   c.url_provas ?? null,
          editadas: c.url_editadas ?? null,
          album:    c.url_album ?? null,
        },
        status: {
          selecao:  c.status_selecao ?? null,
          provas:   c.status_provas ?? null,
          editadas: c.status_editadas ?? null,
          album:    c.status_album ?? null,
        },
      }
    }

    // Expandir para notificações (1 casamento pode gerar até 4 notifs)
    const tipos = ['selecao', 'provas', 'editadas', 'album'] as const
    const notifications: Notif[] = []

    // ── Leitura ÚNICA da tabela `portais` ──
    //    Vários blocos abaixo precisam de (referencia, settings). Antes cada
    //    bloco fazia o seu próprio SELECT à tabela toda (5 leituras iguais por
    //    chamada), o que — com o poll do sino — era a maior fonte de egress do
    //    PostgREST. Lemos uma vez e reutilizamos em todos os blocos.
    let portaisAll: any[] = []
    const { data: portaisData, error: portaisErro } = await supabase
      .from('portais')
      .select('referencia, settings')
      .limit(500)
    if (portaisErro) throw new Error(`portais: ${portaisErro.message}`)
    portaisAll = (portaisData ?? []) as any[]

    for (const c of (casamentos ?? []) as any[]) {
      const extras = buildExtras(c)
      for (const tipo of tipos) {
        const tsField = `url_${tipo}_enviado_em`
        const urlField = `url_${tipo}`
        const sentAt = c[tsField]
        const url = c[urlField]
        if (!sentAt || !url) continue
        notifications.push({
          id: `${c.id}::${tipo}`,
          tipo,
          tipo_label: TIPO_LABELS[tipo],
          tipo_icon: TIPO_ICONS[tipo],
          casamento_id: c.id,
          freelancer_id: c.freelancer_id,
          freelancer_nome: nomesById.get(c.freelancer_id) ?? '—',
          local: c.local ?? '—',
          data_casamento: c.data_casamento,
          url,
          sent_at: sentAt,
          ...extras,
        })
      }
    }

    // ── Notificações de ALTERAÇÃO DE ESTADO (status_*_alterado_em) ──
    // Sempre que o freelancer (ou admin via mesmo PATCH) mexe num status,
    // a coluna status_*_alterado_em é atualizada → criamos uma notif aqui.
    const statusTipos = [
      { col: 'status_selecao_alterado_em',  val: 'status_selecao',  notif_tipo: 'status_selecao'  },
      { col: 'status_editadas_alterado_em', val: 'status_editadas', notif_tipo: 'status_editadas' },
      { col: 'status_album_alterado_em',    val: 'status_album',    notif_tipo: 'status_album'    },
      { col: 'status_provas_alterado_em',   val: 'status_provas',   notif_tipo: 'status_provas'   },
    ]
    for (const c of (casamentos ?? []) as any[]) {
      const extras = buildExtras(c)
      for (const st of statusTipos) {
        const ts = c[st.col]
        const value = c[st.val]
        if (!ts || !value) continue
        notifications.push({
          ...extras,
          id: `${st.notif_tipo}::${c.id}::${ts}`,
          tipo: st.notif_tipo,
          tipo_label: `${TIPO_LABELS[st.notif_tipo]} — ${value}`,
          tipo_icon: TIPO_ICONS[st.notif_tipo],
          casamento_id: c.id,
          freelancer_id: c.freelancer_id,
          freelancer_nome: nomesById.get(c.freelancer_id) ?? '—',
          local: c.local ?? '—',
          data_casamento: c.data_casamento,
          url: `/freelancers/${c.freelancer_id}`,
          sent_at: ts,
        })
      }
    }

    // ── Respostas de atribuição (membro confirmou ou está indisponível) ──
    try {
      const { data: respostas } = await supabase
        .from('freelancer_notificacoes')
        .select('id, freelancer_id, titulo, mensagem, tipo, created_at')
        .in('tipo', ['atribuicao_confirmada', 'atribuicao_indisponivel', 'album_aprovado'])
        .order('created_at', { ascending: false })
        .limit(50)
      const respRecipIds = Array.from(new Set((respostas ?? []).map((n: any) => n.freelancer_id).filter(Boolean)))
      const respNomes = new Map<string, string>(nomesById)
      const respMissing = respRecipIds.filter(id => !respNomes.has(id))
      if (respMissing.length > 0) {
        const { data: fls3 } = await supabase.from('freelancers').select('id, nome').in('id', respMissing)
        for (const f of (fls3 ?? []) as any[]) respNomes.set(f.id, f.nome)
      }
      for (const n of (respostas ?? []) as any[]) {
        const isConf = n.tipo === 'atribuicao_confirmada'
        const isAlbum = n.tipo === 'album_aprovado'
        // Tenta extrair referência, nome dos noivos E data de entrega do META
        let referencia: string | null = null
        let metaNomeNoivos: string | null = null
        let metaDataEntrega: string | null = null
        try {
          const m = (n.mensagem ?? '').match(/__META__(.+?)__\/META__/)
          if (m) {
            const parsed = JSON.parse(m[1])
            referencia = (parsed?.referencia ?? null) as string | null
            metaNomeNoivos = (parsed?.nomeNoivos ?? null) as string | null
            metaDataEntrega = (parsed?.data_prevista_entrega ?? null) as string | null
          }
        } catch { /* keep null */ }
        // Para notifs de álbum: mostra o nome dos NOIVOS como freelancer_nome
        const memberName = respNomes.get(n.freelancer_id) ?? '—'
        const displayName = isAlbum
          ? (metaNomeNoivos ?? memberName)
          : memberName
        // Mensagem detalhada para o modal Ver Mais (mantém META oculto)
        const cleanMensagem = (n.mensagem ?? '').replace(/^__META__.+?__\/META__\n?/s, '').trim()
        notifications.push({
          id: `${n.tipo}::${n.id}`,
          tipo: n.tipo,
          tipo_label: isAlbum
            ? 'Álbum Aprovado pelos Noivos'
            : isConf ? 'Membro confirmou atribuição' : 'Membro marcou-se indisponível',
          tipo_icon: isAlbum ? '✓' : (isConf ? '✓' : '✕'),
          casamento_id: '',
          freelancer_id: n.freelancer_id,
          freelancer_nome: displayName,
          local: (n.titulo ?? '').slice(0, 80),
          data_casamento: isAlbum ? metaDataEntrega : null,
          referencia,
          mensagem: cleanMensagem || undefined,
          url: isAlbum && referencia
            ? `/eventos-2026?ref=${encodeURIComponent(referencia)}`
            : `/freelancers/${n.freelancer_id}?tab=notificacoes`,
          sent_at: n.created_at,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] atribuicao_resposta read failed:', err)
    }

    // ── Tarefas enviadas entre membros (freelancer_notificacoes tipo='nova_tarefa_atribuida') ──
    try {
      const { data: tasksSent } = await supabase
        .from('freelancer_notificacoes')
        .select('id, freelancer_id, titulo, mensagem, created_at')
        .eq('tipo', 'nova_tarefa_atribuida')
        .order('created_at', { ascending: false })
        .limit(50)
      // Map de id → nome para destinatários
      const recipIds = Array.from(new Set((tasksSent ?? []).map((n: any) => n.freelancer_id).filter(Boolean)))
      const moreNomesById = new Map<string, string>(nomesById)
      const missing = recipIds.filter(id => !moreNomesById.has(id))
      if (missing.length > 0) {
        const { data: fls2 } = await supabase.from('freelancers').select('id, nome').in('id', missing)
        for (const f of (fls2 ?? []) as any[]) moreNomesById.set(f.id, f.nome)
      }
      for (const n of (tasksSent ?? []) as any[]) {
        notifications.push({
          id: `nova_tarefa::${n.id}`,
          tipo: 'nova_tarefa_atribuida',
          tipo_label: TIPO_LABELS.nova_tarefa_atribuida,
          tipo_icon: TIPO_ICONS.nova_tarefa_atribuida,
          casamento_id: '',
          freelancer_id: n.freelancer_id,
          freelancer_nome: moreNomesById.get(n.freelancer_id) ?? '—',
          local: (n.titulo ?? '').replace(/^✈ Nova tarefa de /,'').slice(0, 80),
          data_casamento: null,
          url: `/freelancers/${n.freelancer_id}`,
          sent_at: n.created_at,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] nova_tarefa_atribuida read failed:', err)
    }

    // ── Estado do vídeo alterado pelo editor (freelancer_notificacoes tipo='video_estado_alterado') ──
    try {
      const { data: videoChanges } = await supabase
        .from('freelancer_notificacoes')
        .select('id, freelancer_id, titulo, mensagem, created_at')
        .eq('tipo', 'video_estado_alterado')
        .order('created_at', { ascending: false })
        .limit(50)
      const vRecipIds = Array.from(new Set((videoChanges ?? []).map((n: any) => n.freelancer_id).filter(Boolean)))
      const vNomes = new Map<string, string>(nomesById)
      const vMissing = vRecipIds.filter(id => !vNomes.has(id))
      if (vMissing.length > 0) {
        const { data: flsV } = await supabase.from('freelancers').select('id, nome').in('id', vMissing)
        for (const f of (flsV ?? []) as any[]) vNomes.set(f.id, f.nome)
      }
      for (const n of (videoChanges ?? []) as any[]) {
        let meta: any = {}
        const m = String(n.mensagem ?? '').match(/^__META__(.*?)__\/META__/)
        if (m) { try { meta = JSON.parse(m[1]) } catch { meta = {} } }
        notifications.push({
          id: `video_estado::${n.id}`,
          tipo: 'video_estado_alterado',
          tipo_label: TIPO_LABELS.video_estado_alterado,
          tipo_icon: TIPO_ICONS.video_estado_alterado,
          casamento_id: '',
          freelancer_id: n.freelancer_id,
          freelancer_nome: vNomes.get(n.freelancer_id) ?? '—',
          local: meta.local ?? '',
          data_casamento: meta.data_casamento ?? null,
          url: `/painel-editor?freelancer=${n.freelancer_id}`,
          sent_at: n.created_at,
          referencia: meta.referencia ?? null,
          mensagem: `Estado do vídeo: ${meta.video_estado ?? '—'}${meta.stage ? ` (${meta.stage})` : ''}.`,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] video_estado_alterado read failed:', err)
    }

    // ── Vídeo enviado para revisão pelo editor (freelancer_notificacoes tipo='video_revisao_enviada') ──
    try {
      const { data: vrevs } = await supabase
        .from('freelancer_notificacoes')
        .select('id, freelancer_id, titulo, mensagem, created_at')
        .eq('tipo', 'video_revisao_enviada')
        .order('created_at', { ascending: false })
        .limit(50)
      const vrIds = Array.from(new Set((vrevs ?? []).map((n: any) => n.freelancer_id).filter(Boolean)))
      const vrNomes = new Map<string, string>(nomesById)
      const vrMissing = vrIds.filter(id => !vrNomes.has(id))
      if (vrMissing.length > 0) {
        const { data: flsVr } = await supabase.from('freelancers').select('id, nome').in('id', vrMissing)
        for (const f of (flsVr ?? []) as any[]) vrNomes.set(f.id, f.nome)
      }
      for (const n of (vrevs ?? []) as any[]) {
        let meta: any = {}
        const m = String(n.mensagem ?? '').match(/^__META__(.*?)__\/META__/)
        if (m) { try { meta = JSON.parse(m[1]) } catch { meta = {} } }
        notifications.push({
          id: `video_revisao::${n.id}`,
          tipo: 'video_revisao_enviada',
          tipo_label: TIPO_LABELS.video_revisao_enviada,
          tipo_icon: TIPO_ICONS.video_revisao_enviada,
          casamento_id: '',
          freelancer_id: n.freelancer_id,
          freelancer_nome: vrNomes.get(n.freelancer_id) ?? '—',
          local: meta.local ?? meta.noivos ?? '',
          data_casamento: null,
          url: meta.referencia ? `/eventos-2026/${meta.evento_id ?? ''}` : '/freelancers',
          sent_at: n.created_at,
          referencia: meta.referencia ?? null,
          mensagem: 'O editor enviou o vídeo para revisão.',
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] video_revisao_enviada read failed:', err)
    }

    // ── Entrega final do projeto enviada pelo editor (freelancer_notificacoes tipo='entrega_projeto') ──
    try {
      const { data: entregas } = await supabase
        .from('freelancer_notificacoes')
        .select('id, freelancer_id, titulo, mensagem, created_at')
        .eq('tipo', 'entrega_projeto')
        .order('created_at', { ascending: false })
        .limit(50)
      const enIds = Array.from(new Set((entregas ?? []).map((n: any) => n.freelancer_id).filter(Boolean)))
      const enNomes = new Map<string, string>(nomesById)
      const enMissing = enIds.filter(id => !enNomes.has(id))
      if (enMissing.length > 0) {
        const { data: flsEn } = await supabase.from('freelancers').select('id, nome').in('id', enMissing)
        for (const f of (flsEn ?? []) as any[]) enNomes.set(f.id, f.nome)
      }
      for (const n of (entregas ?? []) as any[]) {
        let meta: any = {}
        const m = String(n.mensagem ?? '').match(/^__META__(.*?)__\/META__/)
        if (m) { try { meta = JSON.parse(m[1]) } catch { meta = {} } }
        notifications.push({
          id: `entrega_projeto::${n.id}`,
          tipo: 'entrega_projeto',
          tipo_label: TIPO_LABELS.entrega_projeto,
          tipo_icon: TIPO_ICONS.entrega_projeto,
          casamento_id: '',
          freelancer_id: n.freelancer_id,
          freelancer_nome: enNomes.get(n.freelancer_id) ?? '—',
          local: meta.local ?? meta.noivos ?? '',
          data_casamento: null,
          url: meta.evento_id ? `/eventos-2026/${meta.evento_id}` : '/freelancers',
          sent_at: n.created_at,
          referencia: meta.referencia ?? null,
          mensagem: 'O editor enviou a entrega final do projeto.',
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] entrega_projeto read failed:', err)
    }

    // ── Relatório Diário enviado pela equipa (freelancer_casamentos.relatorio_diario) ──
    try {
      const { data: rels } = await supabase
        .from('freelancer_casamentos')
        .select('id, freelancer_id, local, data_casamento, referencia, relatorio_diario')
        .not('relatorio_diario', 'is', null)
        .limit(200)
      const relRecipIds = Array.from(new Set((rels ?? []).map((r: any) => r.freelancer_id).filter(Boolean)))
      const relNomes = new Map<string, string>(nomesById)
      const relMissing = relRecipIds.filter(id => !relNomes.has(id))
      if (relMissing.length > 0) {
        const { data: flsR } = await supabase.from('freelancers').select('id, nome').in('id', relMissing)
        for (const f of (flsR ?? []) as any[]) relNomes.set(f.id, f.nome)
      }
      for (const r of (rels ?? []) as any[]) {
        const rd = r.relatorio_diario ?? {}
        if (!rd.enviado || !rd.enviadoEm) continue
        notifications.push({
          id: `relatorio_diario::${r.id}`,
          tipo: 'relatorio_diario_enviado',
          tipo_label: TIPO_LABELS.relatorio_diario_enviado,
          tipo_icon: TIPO_ICONS.relatorio_diario_enviado,
          casamento_id: r.id,
          freelancer_id: r.freelancer_id,
          freelancer_nome: relNomes.get(r.freelancer_id) ?? '—',
          local: r.local ?? '—',
          data_casamento: r.data_casamento ?? null,
          url: r.referencia ? `/eventos-2026?ref=${encodeURIComponent(r.referencia)}` : `/freelancers/${r.freelancer_id}`,
          sent_at: rd.enviadoEm,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] relatorio_diario read failed:', err)
    }

    // ── Notificações de NOVA SELEÇÃO DOS NOIVOS (tabela fotos_selecao) ──
    // Sempre que os noivos submetem o formulário Tally, é criada uma row em
    // fotos_selecao. Mostramos no sino do admin para o avisar.
    try {
      const { data: selecoes } = await supabase
        .from('fotos_selecao')
        .select('id, nome_noivos, referencia, date, data_entrada, created_at')
        .order('data_entrada', { ascending: false, nullsFirst: false })
        .limit(50)
      for (const s of (selecoes ?? []) as any[]) {
        const sent = s.data_entrada || s.created_at
        if (!sent) continue
        notifications.push({
          id: `nova_selecao::${s.id}`,
          tipo: 'nova_selecao',
          tipo_label: TIPO_LABELS.nova_selecao,
          tipo_icon: TIPO_ICONS.nova_selecao,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: s.nome_noivos ?? '—',
          local: s.referencia ?? '—',
          data_casamento: s.date ?? null,
          url: `/secao/${s.id}`,
          sent_at: typeof sent === 'string' && sent.length === 10 ? `${sent}T00:00:00.000Z` : sent,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] fotos_selecao read failed:', err)
    }

    // ── ÁLBUM PERSONALIZADO enviado pelos noivos (portais.settings.album_config) ──
    //    Usa a leitura única de `portais` acima (sem nova leitura).
    for (const p of portaisAll) {
      const enviado = p?.settings?.album_config?.enviado
      if (!enviado || !p.referencia) continue
      notifications.push({
        id: `album_personalizado::${p.referencia}::${enviado}`,
        tipo: 'album_personalizado',
        tipo_label: TIPO_LABELS.album_personalizado,
        tipo_icon: TIPO_ICONS.album_personalizado,
        casamento_id: '',
        freelancer_id: '',
        freelancer_nome: p.referencia,
        local: p.referencia,
        data_casamento: null,
        url: `/portal-cliente/personalizar-album/index.html?ref=${encodeURIComponent(p.referencia)}`,
        sent_at: enviado,
      })
    }

    // ── Notificações de ÁLBUNS APROVADOS pelos noivos ──
    //    Cada vez que os noivos clicam 'Aprovar' o álbum, a tabela
    //    albuns_casamento ganha status='APROVADO' e data_aprovacao=<hoje>.
    //    Mostramos no sino para o admin saber.
    try {
      const { data: albunsAprov } = await supabase
        .from('albuns_casamento')
        .select('id, nome, ref_evento, status, data_aprovacao, data_prevista_entrega, num_fotografias, created_at')
        .eq('status', 'APROVADO')
        .order('data_aprovacao', { ascending: false, nullsFirst: false })
        .limit(50)
      for (const a of (albunsAprov ?? []) as any[]) {
        const sent = a.data_aprovacao || a.created_at
        if (!sent) continue
        const sentIso = typeof sent === 'string' && sent.length === 10 ? `${sent}T12:00:00.000Z` : sent
        notifications.push({
          id: `album_aprovado::${a.id}`,
          tipo: 'album_aprovado',
          tipo_label: TIPO_LABELS.album_aprovado,
          tipo_icon: TIPO_ICONS.album_aprovado,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: a.nome ?? '—',
          local: a.ref_evento ?? '—',
          data_casamento: null,
          referencia: a.ref_evento ?? null,
          url: a.ref_evento ? `/eventos-2026?ref=${encodeURIComponent(a.ref_evento)}` : '/eventos-2026',
          sent_at: sentIso,
          mensagem: a.data_prevista_entrega
            ? `Os noivos aprovaram a maquete. Entrega prevista: ${new Date(a.data_prevista_entrega).toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' })}.`
            : 'Os noivos aprovaram a maquete do álbum.',
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] albuns_casamento aprovado read failed:', err)
    }

    // ── ÁLBUNS à espera da RL (Departamento de Fotografia › Álbuns) ──
    //    REVISÃO RL: o editor enviou a maqueta, a RL vê antes dos noivos.
    //    ALTERAÇÕES: os noivos pediram alterações (o editor também é avisado).
    try {
      const { data: albunsPend } = await supabase
        .from('albuns_casamento')
        .select('id, nome, ref_evento, status, created_at')
        .in('status', ['REVISÃO RL', 'ALTERAÇÕES'])
        .limit(50)
      for (const a of (albunsPend ?? []) as any[]) {
        const tipo = a.status === 'REVISÃO RL' ? 'album_revisao' : 'album_alteracoes'
        notifications.push({
          id: `${tipo}::${a.id}`,
          tipo,
          tipo_label: TIPO_LABELS[tipo],
          tipo_icon: TIPO_ICONS[tipo],
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: a.nome ?? '—',
          local: a.ref_evento ?? '—',
          data_casamento: null,
          referencia: a.ref_evento ?? null,
          url: '/edicao-fotografia/albuns',
          sent_at: a.created_at,
          mensagem: a.status === 'REVISÃO RL'
            ? 'O editor entregou o álbum. Revê-o, cria o teu link e envia aos noivos.'
            : 'Os noivos pediram alterações à maqueta. O editor já foi avisado.',
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] albuns pendentes read failed:', err)
    }

    // ── Notificações de FOTOS CONVIDADOS (portais.settings) ──
    //    Dois canais separados: email_enviada (15d) e ctt_enviada (30d).
    try {
      for (const p of portaisAll) {
        const s = p.settings ?? {}
        const canais: Array<{ key: 'fotos_convidados_email' | 'fotos_convidados_ctt'; sent: string | null }> = [
          { key: 'fotos_convidados_email', sent: s.fotos_convidados_email_enviada ?? null },
          { key: 'fotos_convidados_ctt',   sent: s.fotos_convidados_ctt_enviada   ?? null },
        ]
        for (const { key, sent } of canais) {
          if (!sent) continue
          notifications.push({
            id: `${key}::${p.referencia}`,
            tipo: key,
            tipo_label: TIPO_LABELS[key],
            tipo_icon: TIPO_ICONS[key],
            casamento_id: '',
            freelancer_id: '',
            freelancer_nome: p.referencia ?? '—',
            local: p.referencia ?? '—',
            data_casamento: null,
            url: `/eventos-2026?ref=${encodeURIComponent(p.referencia ?? '')}`,
            sent_at: typeof sent === 'string' && sent.length === 10 ? `${sent}T00:00:00.000Z` : sent,
          })
        }
      }
    } catch (err) {
      console.warn('[admin-notifications] portais read failed:', err)
    }

    // ── Mensagens enviadas pelos NOIVOS (portais.settings.noivos_messages) ──
    try {
      for (const p of portaisAll) {
        const s = p.settings ?? {}
        const msgs = Array.isArray(s.noivos_messages) ? s.noivos_messages : []
        for (const m of msgs) {
          if (!m?.id || !m?.ts) continue
          // Pedidos de IBAN (botão Solicitar IBAN do portal) contam como Pagamentos
          const tipoMsg = m.titulo === 'Pedido de IBAN' ? 'pagamento' : 'mensagem_noivos'
          // Já respondido (ex.: IBAN enviado pela ficha) fica assinalado
          const respondido = tipoMsg === 'pagamento' && Array.isArray(m.respostas) && m.respostas.length > 0
          notifications.push({
            id: `mensagem_noivos::${p.referencia}::${m.id}`,
            tipo: tipoMsg,
            tipo_label: respondido ? 'Pagamentos · IBAN enviado ✓' : TIPO_LABELS[tipoMsg],
            tipo_icon: TIPO_ICONS[tipoMsg],
            casamento_id: '',
            freelancer_id: '',
            freelancer_nome: m.nome_noivos ?? p.referencia ?? '—',
            local: p.referencia ?? '—',
            data_casamento: null,
            referencia: p.referencia ?? null,
            url: p.referencia ? `/eventos-2026?ref=${encodeURIComponent(p.referencia)}` : '/eventos-2026',
            sent_at: m.ts,
            mensagem: String(m.mensagem ?? '').slice(0, 800),
          })
        }
      }
      // Pedidos de IBAN abrem a ficha do evento já em Comunicação com os Noivos
      const refsIban = [...new Set(notifications.filter(n => n.tipo === 'pagamento' && n.referencia).map(n => n.referencia as string))]
      if (refsIban.length) {
        const { data: evsIban } = await supabase.from('eventos_2026').select('id, referencia').in('referencia', refsIban)
        for (const n of notifications) {
          if (n.tipo !== 'pagamento') continue
          const ev = (evsIban ?? []).find((e: any) => e.referencia === n.referencia)
          if (ev) n.url = `/eventos-2026/${ev.id}?abrir=comunicacao`
        }
      }
    } catch (err) {
      console.warn('[admin-notifications] noivos_messages read failed:', err)
    }

    // ── Chat do Atendimento: mensagens dos NOIVOS (tabela noivos_chat, últimos 30 dias) ──
    try {
      const { data: chat } = await supabase
        .from('noivos_chat')
        .select('id, referencia, texto, criado_em')
        .eq('autor', 'noivos')
        .gte('criado_em', new Date(Date.now() - 30 * 864e5).toISOString())
        .order('id', { ascending: false })
        .limit(50)
      const refsChat = [...new Set((chat ?? []).map((m: any) => m.referencia as string))]
      const { data: evsChat } = refsChat.length
        ? await supabase.from('eventos_2026').select('id, referencia, cliente').in('referencia', refsChat)
        : { data: [] as any[] }
      for (const m of (chat ?? []) as any[]) {
        const ev = (evsChat ?? []).find((e: any) => e.referencia === m.referencia)
        notifications.push({
          id: `chat_noivos::${m.referencia}::${m.id}`,
          tipo: 'mensagem_noivos',
          tipo_label: 'Chat · Mensagem dos Noivos',
          tipo_icon: TIPO_ICONS.mensagem_noivos,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: ev?.cliente ?? m.referencia,
          local: m.referencia,
          data_casamento: null,
          referencia: m.referencia,
          url: ev ? `/eventos-2026/${ev.id}?abrir=comunicacao` : `/eventos-2026?ref=${encodeURIComponent(m.referencia)}`,
          sent_at: m.criado_em,
          mensagem: String(m.texto ?? '').slice(0, 800),
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] noivos_chat read failed:', err)
    }

    // ── Notificações de SUBSCRIÇÃO AO BLOG ──
    //   Cada vez que alguém subscreve (form do site OU import OU manual no admin)
    //   aparece no sino. Os recém-importados em batch são todos do mesmo dia,
    //   por isso limitamos a últimos 30 dias para não inundar.
    try {
      const { data: subscribers } = await supabase
        .from('blog_subscribers')
        .select('id, email, source, status, created_at')
        .eq('status', 'active')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(50)
      for (const s of (subscribers ?? []) as any[]) {
        if (!s.created_at || !s.email) continue
        // Não mostra os importados em batch (poluem o sino).
        // Mostra os que vêm do site público ou adicionados manualmente.
        const src = String(s.source ?? '').toLowerCase()
        if (src === 'import') continue
        notifications.push({
          id: `blog_subscriber::${s.id}`,
          tipo: 'blog_subscriber',
          tipo_label: TIPO_LABELS.blog_subscriber,
          tipo_icon: TIPO_ICONS.blog_subscriber,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: s.email,
          local: src === 'site' ? 'Formulário do site' : src === 'admin' ? 'Adicionado manualmente' : (s.source ?? '—'),
          data_casamento: null,
          url: '/social-media/blog/subscritores',
          sent_at: s.created_at,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] blog_subscribers read failed:', err)
    }

    // ── Notificações de ARTIGO DO BLOG ESCRITO PELO CLAUDE ──
    //   Temas da fila (blog_temas) que o Claude escreveu nos últimos 14 dias.
    try {
      const { data: escritos } = await supabase
        .from('blog_temas')
        .select('id, tema, escrito_at')
        .eq('status', 'escrito')
        .gte('escrito_at', new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString())
        .order('escrito_at', { ascending: false })
        .limit(20)
      for (const t of (escritos ?? []) as any[]) {
        if (!t.escrito_at) continue
        notifications.push({
          id: `blog_artigo::${t.id}`,
          tipo: 'blog_artigo',
          tipo_label: TIPO_LABELS.blog_artigo,
          tipo_icon: TIPO_ICONS.blog_artigo,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: String(t.tema ?? '').slice(0, 120),
          local: 'Rascunho pronto a copiar',
          data_casamento: null,
          url: '/social-media/blog',
          sent_at: t.escrito_at,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] blog_temas read failed:', err)
    }

    // ── Notificações de NOVA CANDIDATURA (Notion · Novos Freelancers) ──
    //    Cada submissão do formulário público /recrutamento cria uma página na
    //    DB Notion "Novos Freelancers". Mostramos as dos últimos 30 dias no sino.
    //    Isolado em try/catch: se o Notion falhar, o resto do sino não quebra.
    try {
      const NOVOS_DB = '2f3220116d8a8027b435c5b4c0f48948'
      const notionToken = process.env.NOTION_TOKEN
      if (notionToken) {
        const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
        const resNovos = await fetch(`https://api.notion.com/v1/databases/${NOVOS_DB}/query`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${notionToken}`,
            'Notion-Version': '2022-06-28',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            filter: { timestamp: 'created_time', created_time: { on_or_after: cutoff } },
            sorts: [{ timestamp: 'created_time', direction: 'descending' }],
            page_size: 30,
          }),
          cache: 'no-store',
        })
        if (resNovos.ok) {
          const dataNovos = await resNovos.json()
          for (const page of (dataNovos.results ?? []) as any[]) {
            const props = page.properties ?? {}
            const nome   = props['Nome']?.title?.map((t: any) => t.plain_text).join('') || '—'
            const funcao = props['FUNÇÃO']?.select?.name ?? null
            const zona   = props['ZONA DE RESIDÊNCIA']?.select?.name ?? null
            const tel    = props['Telefone']?.phone_number ?? null
            const ig     = props['Instagram']?.url ?? null
            notifications.push({
              id: `nova_candidatura::${page.id}`,
              tipo: 'nova_candidatura',
              tipo_label: TIPO_LABELS.nova_candidatura,
              tipo_icon: TIPO_ICONS.nova_candidatura,
              casamento_id: '',
              freelancer_id: '',
              freelancer_nome: nome,
              local: [funcao, zona].filter(Boolean).join(' · ') || '—',
              data_casamento: null,
              url: '/freelancers/novos',
              sent_at: page.created_time,
              mensagem: [funcao ? `Função: ${funcao}` : '', tel ? `Tel: ${tel}` : '', ig ? `IG: ${ig}` : '']
                .filter(Boolean).join(' · ') || undefined,
            })
          }
        }
      }
    } catch (err) {
      console.warn('[admin-notifications] nova candidatura (Notion) read failed:', err)
    }

    // ── Notificações de PRAZO DE ENTREGA DO VÍDEO (≤ 30 dias) ──
    //    Prazo = data do evento + 180 dias úteis. Alerta quando faltam 30 dias
    //    ou menos (e ainda não está Entregue / S-SERVIÇO).
    try {
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
      for (const tabela of ['eventos_2026', 'eventos_2027']) {
        const { data: eventos } = await supabase
          .from(tabela)
          .select('referencia, cliente, data_evento, video_estado')
          .not('data_evento', 'is', null)
          .limit(500)
        for (const ev of (eventos ?? []) as any[]) {
          const estado = String(ev.video_estado ?? '').trim().toLowerCase()
          if (estado === 'entregue' || estado === 's/serviço' || estado === 's-serviço') continue
          const dataEvento = String(ev.data_evento).slice(0, 10)
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dataEvento)) continue
          const prazo = addWorkingDays(dataEvento, 180); prazo.setHours(0, 0, 0, 0)
          const diasRestantes = Math.ceil((prazo.getTime() - hoje.getTime()) / 86400000)
          if (diasRestantes > 30) continue // ainda não entrou na janela de alerta
          const prazoLabel = prazo.toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' })
          const tagDias = diasRestantes < 0
            ? `${Math.abs(diasRestantes)} dia(s) de atraso`
            : diasRestantes === 0 ? 'Termina hoje'
            : `Faltam ${diasRestantes} dia(s)`
          notifications.push({
            id: `video_prazo::${ev.referencia ?? ev.cliente}`,
            tipo: 'video_prazo',
            tipo_label: TIPO_LABELS.video_prazo,
            tipo_icon: TIPO_ICONS.video_prazo,
            casamento_id: '',
            freelancer_id: '',
            freelancer_nome: ev.cliente ?? ev.referencia ?? '—',
            local: ev.referencia ?? '—',
            data_casamento: null,
            referencia: ev.referencia ?? null,
            url: ev.referencia ? `/eventos-2026?ref=${encodeURIComponent(ev.referencia)}` : '/casamentos',
            // sent_at estável = momento em que o alerta abriu (prazo − 30 dias),
            // para não contar sempre como "novo" e o "Marcar lidas" funcionar.
            sent_at: new Date(prazo.getTime() - 30 * 86400000).toISOString(),
            mensagem: `${tagDias} para a entrega do vídeo (prazo: ${prazoLabel}).`,
          })
        }
      }
    } catch (err) {
      console.warn('[admin-notifications] video prazo read failed:', err)
    }

    // ── PRAZOS DOS 30 DIAS DA FOTOGRAFIA (≤ 7 dias) ──
    //    As mesmas regras do Departamento de Fotografia (lib/fotografiaFluxo.ts):
    //      · Fotos p/ seleção: casamento + 30 dias
    //      · Fotos editadas: seleção recebida (formulário ou marcada à mão) + 30 dias
    //    Alerta quando faltam 7 dias ou menos. Não conta: alerta desligado na ficha,
    //    casamentos retirados do departamento, S/SERVIÇO.
    try {
      const hojeIso = new Date().toISOString().slice(0, 10)
      const { data: evsFoto } = await supabase.from('eventos_2026')
        .select('referencia, cliente, data_evento, tipo_servico, valor_foto, valor_real_foto, sel_fotos_estado, fotos_edicao_estado')
        .gte('data_evento', '2026-01-01').lte('data_evento', hojeIso)
      const comFoto = (evsFoto ?? []).filter((e: any) => {
        const tipos = (Array.isArray(e.tipo_servico) ? e.tipo_servico : [e.tipo_servico]).filter(Boolean).join(' ')
        return e.referencia && (/foto/i.test(tipos) || Number(e.valor_real_foto ?? e.valor_foto) > 0)
          && e.sel_fotos_estado !== 'S/SERVIÇO' && e.fotos_edicao_estado !== 'S/SERVIÇO'
      })
      const refsFoto = comFoto.map((e: any) => e.referencia as string)
      const [{ data: portFoto }, { data: selFoto }, { data: exclFoto }] = refsFoto.length
        ? await Promise.all([
            supabase.from('portais').select('referencia, settings').in('referencia', refsFoto),
            supabase.from('fotos_selecao').select('referencia, data_entrada').in('referencia', refsFoto),
            supabase.from('fotografia_excluidos').select('referencia'),
          ])
        : [{ data: [] }, { data: [] }, { data: [] }] as any[]
      const stPorRef = new Map<string, Record<string, any>>((portFoto ?? []).map((x: any) => [x.referencia, x.settings ?? {}]))
      const entradaPorRef = new Map<string, string>((selFoto ?? []).filter((x: any) => x.data_entrada).map((x: any) => [x.referencia, String(x.data_entrada).slice(0, 10)]))
      const retirados = new Set((exclFoto ?? []).map((x: any) => x.referencia))
      for (const e of comFoto as any[]) {
        if (retirados.has(e.referencia)) continue
        const st: Record<string, any> = stPorRef.get(e.referencia) ?? {}
        if (st.alertas_fotografia_ativos === false) continue
        const { fase, prazo } = faseFoto(e.data_evento, st, entradaPorRef.get(e.referencia) ?? null, e.sel_fotos_estado)
        if ((fase !== 'selecao' && fase !== 'edicao') || !prazo) continue
        if (st[fase === 'selecao' ? 'selecao_alerta_off' : 'fotos_finais_alerta_off']) continue
        const dias = Math.round((new Date(prazo + 'T12:00:00Z').getTime() - new Date(hojeIso + 'T12:00:00Z').getTime()) / 86400000)
        if (dias > 7) continue // ainda não entrou na janela de alerta
        const prazoLabel = new Date(prazo + 'T12:00:00Z').toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })
        const tagDias = dias < 0 ? `${Math.abs(dias)} dia(s) de atraso` : dias === 0 ? 'Termina hoje' : `Faltam ${dias} dia(s)`
        const tipo = fase === 'selecao' ? 'fotos_selecao_prazo' : 'fotos_edicao_prazo'
        notifications.push({
          id: `${tipo}::${e.referencia}`,
          tipo,
          tipo_label: TIPO_LABELS[tipo],
          tipo_icon: TIPO_ICONS[tipo],
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: e.cliente ?? e.referencia,
          local: e.referencia,
          data_casamento: e.data_evento ?? null,
          referencia: e.referencia,
          url: '/edicao-fotografia',
          // sent_at estável = momento em que o alerta abriu (prazo − 7 dias)
          sent_at: new Date(new Date(prazo + 'T09:00:00Z').getTime() - 7 * 86400000).toISOString(),
          mensagem: fase === 'selecao'
            ? `${tagDias} para enviar as fotos para seleção (prazo: ${prazoLabel}).`
            : `${tagDias} para a entrega das fotos editadas (prazo: ${prazoLabel}).`,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] prazos fotografia read failed:', err)
    }

    // ── Notificação: NOIVOS EM FALTA — ESCOLHER FOTOS (30 dias) ──
    //    Quando a Seleção de Fotos é marcada "Entregue", regista-se a data em
    //    settings.sel_fotos_entregue_em. Se passarem 30 dias e os noivos ainda
    //    não tiverem submetido a seleção (sem row em fotos_selecao para a ref e
    //    selecao_fotos_noivos_estado ainda não Concluído/Entregue) → alerta.
    try {
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
      // Referências cuja seleção dos noivos já foi submetida (form Tally → fotos_selecao)
      const { data: selFeitas } = await supabase.from('fotos_selecao').select('referencia')
      const refsSubmetidas = new Set((selFeitas ?? []).map((s: any) => s.referencia).filter(Boolean))
      for (const p of portaisAll) {
        const s = p.settings ?? {}
        const entregueEm = s.sel_fotos_entregue_em
        if (!entregueEm) continue
        if (refsSubmetidas.has(p.referencia)) continue // noivos já escolheram
        const estadoNoivos = String(s.selecao_fotos_noivos_estado ?? '').trim().toLowerCase()
        if (estadoNoivos === 'concluído' || estadoNoivos === 'concluido' || estadoNoivos === 'entregue') continue
        const d = new Date(String(entregueEm).slice(0, 10) + 'T00:00:00'); d.setHours(0, 0, 0, 0)
        if (isNaN(d.getTime())) continue
        const diasDesde = Math.floor((hoje.getTime() - d.getTime()) / 86400000)
        if (diasDesde < 30) continue
        const nomeNoivos = [s.noiva, s.noivo].filter(Boolean).join(' & ') || p.referencia || '—'
        notifications.push({
          id: `noivos_selecao_falta::${p.referencia}`,
          tipo: 'noivos_selecao_falta',
          tipo_label: TIPO_LABELS.noivos_selecao_falta,
          tipo_icon: TIPO_ICONS.noivos_selecao_falta,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: nomeNoivos,
          local: p.referencia ?? '—',
          data_casamento: null,
          referencia: p.referencia ?? null,
          url: p.referencia ? `/eventos-2026?ref=${encodeURIComponent(p.referencia)}` : '/eventos-2026',
          // sent_at estável = momento em que o alerta abriu (entregue + 30 dias).
          sent_at: new Date(d.getTime() + 30 * 86400000).toISOString(),
          mensagem: `Já passaram ${diasDesde} dias desde a entrega da seleção e os noivos ainda não escolheram as fotos.`,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] noivos selecao falta read failed:', err)
    }

    // ── Notificação: MARCAÇÃO RESERVADA PELOS NOIVOS ──
    //    Quando os noivos escolhem um slot no portal, fica gravado em
    //    settings.bookingReservedSlotId + bookingReservedAt. Mostra no sino.
    try {
      const fmtDataBk = (d: string) => {
        try { return new Date(d + 'T12:00:00').toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }) }
        catch { return d }
      }
      for (const p of portaisAll) {
        const s = p.settings ?? {}
        const slotId = s.bookingReservedSlotId
        const at = s.bookingReservedAt
        if (!slotId || !at) continue
        const slot = (Array.isArray(s.bookingSlots) ? s.bookingSlots : []).find((x: any) => x?.id === slotId)
        if (!slot) continue
        const tipoLabel = s.bookingType === 'reuniao' ? 'Reunião' : 'Sessão / Pré-Wedding'
        const nomeNoivos = [s.noiva, s.noivo].filter(Boolean).join(' & ') || p.referencia || '—'
        notifications.push({
          id: `booking_reservado::${p.referencia}::${slotId}`,
          tipo: 'booking_reservado',
          tipo_label: TIPO_LABELS.booking_reservado,
          tipo_icon: TIPO_ICONS.booking_reservado,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: nomeNoivos,
          local: p.referencia ?? '—',
          data_casamento: null,
          referencia: p.referencia ?? null,
          url: p.referencia ? `/eventos-2026?ref=${encodeURIComponent(p.referencia)}` : '/eventos-2026',
          sent_at: at,
          mensagem: `${tipoLabel} reservada: ${fmtDataBk(slot.date)} · ${slot.time}${slot.local ? ' · ' + slot.local : ''}.`,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] booking reservado read failed:', err)
    }

    // ── Alerta: MARCAR PRÉ-WEDDING (≤ 35 dias do evento) ──
    //    Quando o serviço Pré-Wedding está ativo (settings.preWeddingServico)
    //    e ainda não há reserva, alerta a 35 dias ou menos do dia do evento.
    try {
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
      const evDateByRef = new Map<string, { cliente: string | null; data_evento: string | null }>()
      for (const tabela of ['eventos_2026', 'eventos_2027']) {
        const { data: eventos } = await supabase
          .from(tabela)
          .select('referencia, cliente, data_evento')
          .not('data_evento', 'is', null)
          .limit(500)
        for (const ev of (eventos ?? []) as any[]) {
          if (ev.referencia) evDateByRef.set(ev.referencia, { cliente: ev.cliente ?? null, data_evento: ev.data_evento ?? null })
        }
      }
      const fmtDataPw = (d: string) => {
        try { return new Date(d + 'T12:00:00').toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }) }
        catch { return d }
      }
      for (const p of portaisAll) {
        const s = p.settings ?? {}
        if (!s.preWeddingServico) continue        // só se o serviço está ativo
        if (s.bookingReservedSlotId) continue      // já reservado → sem alerta
        const ev = evDateByRef.get(p.referencia)
        if (!ev?.data_evento) continue
        const dataEvento = String(ev.data_evento).slice(0, 10)
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dataEvento)) continue
        const dEvento = new Date(dataEvento + 'T00:00:00'); dEvento.setHours(0, 0, 0, 0)
        const dias = Math.ceil((dEvento.getTime() - hoje.getTime()) / 86400000)
        if (dias > 35 || dias < 0) continue        // só dentro da janela dos 35 dias
        const nomeNoivos = [s.noiva, s.noivo].filter(Boolean).join(' & ') || ev.cliente || p.referencia || '—'
        notifications.push({
          id: `prewedding_alerta::${p.referencia}`,
          tipo: 'prewedding_alerta',
          tipo_label: TIPO_LABELS.prewedding_alerta,
          tipo_icon: TIPO_ICONS.prewedding_alerta,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: nomeNoivos,
          local: p.referencia ?? '—',
          data_casamento: null,
          referencia: p.referencia ?? null,
          url: p.referencia ? `/eventos-2026?ref=${encodeURIComponent(p.referencia)}` : '/eventos-2026',
          // sent_at estável = momento em que o alerta abriu (evento − 35 dias)
          sent_at: new Date(dEvento.getTime() - 35 * 86400000).toISOString(),
          mensagem: `Faltam ${dias} dia(s) para o evento e o pré-wedding ainda não está marcado (evento: ${fmtDataPw(dataEvento)}).`,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] prewedding alerta read failed:', err)
    }

    // ── CRM: próxima ação atrasada e Follow Up parado ──
    //    Ação atrasada = proxima_acao_data < hoje numa lead não encerrada.
    //    Parado = em Follow Up há ≥ FOLLOW_PARADO_DIAS no mesmo passo sem ação agendada.
    try {
      const hojeStr = hojeISO()
      const { data: leads } = await supabase
        .from('crm_contacts')
        .select('id, nome, status, status_updated_at, proxima_acao, proxima_acao_data, page_views, page_last_viewed, reuniao_data, reuniao_pedido')
        .or(`status.is.null,status.not.in.(${ENCERRADA_STATUSES.map(s => `"${s}"`).join(',')})`)
        .limit(1000)
      const ativos = (leads ?? []) as any[]
      const follow = ativos.filter(l => FOLLOW_STATUSES.includes(l.status))
      const ultimaMudanca = new Map<string, string>()
      if (follow.length > 0) {
        const { data: hist } = await supabase
          .from('crm_status_history')
          .select('contact_id, created_at')
          .in('contact_id', follow.map(l => l.id))
          .is('evento', null)
          .order('created_at', { ascending: false })
        for (const h of (hist ?? []) as any[]) if (!ultimaMudanca.has(h.contact_id)) ultimaMudanca.set(h.contact_id, h.created_at)
      }
      // Follow-ups por WhatsApp: precisam dos envios das leads que ainda não marcaram e das que estão em Follow Up
      const semMarcar = ativos.filter(l => colunaDe(l.status) === 'nova' && !l.reuniao_data && !l.reuniao_pedido)
      const envios = new Map<string, Record<string, string>>()
      if (semMarcar.length + follow.length > 0) {
        const { data: hist } = await supabase.from('crm_status_history')
          .select('contact_id, evento, created_at')
          .in('contact_id', [...semMarcar, ...follow].map(l => l.id)).like('evento', 'WhatsApp%')
        for (const h of (hist ?? []) as any[]) envios.set(h.contact_id, { ...(envios.get(h.contact_id) ?? {}), [h.evento]: h.created_at })
      }
      for (const l of ativos) {
        const base = { casamento_id: '', freelancer_id: '', freelancer_nome: l.nome || 'Sem nome', local: l.status || '—', data_casamento: null, url: `/crm/${l.id}` }
        const acaoData = l.proxima_acao_data ? String(l.proxima_acao_data).slice(0, 10) : null
        if (acaoData && acaoData < hojeStr) {
          notifications.push({
            ...base,
            id: `crm_acao_atrasada::${l.id}::${acaoData}`,
            tipo: 'crm_acao_atrasada',
            tipo_label: TIPO_LABELS.crm_acao_atrasada,
            tipo_icon: TIPO_ICONS.crm_acao_atrasada,
            sent_at: new Date(acaoData + 'T09:00:00').toISOString(),
            mensagem: `${l.proxima_acao || 'Próxima ação'} estava marcada para ${fmtDataCurta(acaoData)}.`,
          })
        }
        const contacto = followContactoPendente(l, envios.get(l.id) ?? {})
        if (contacto && contacto.n < 3 && contacto.devido <= hojeStr) {
          notifications.push({
            ...base,
            id: `crm_follow_contacto::${l.id}::${contacto.n}`,
            tipo: 'crm_follow_contacto',
            tipo_label: TIPO_LABELS.crm_follow_contacto,
            tipo_icon: TIPO_ICONS.crm_follow_contacto,
            sent_at: new Date(contacto.devido + 'T09:00:00').toISOString(),
            mensagem: `Ainda não marcaram reunião. Podes enviar o ${contacto.n}.º follow-up pelo WhatsApp.`,
          })
        }
        const env = envios.get(l.id) ?? {}
        const env2 = env['WhatsApp 2.º follow-up enviado']
        if (FOLLOW_STATUSES.includes(l.status) && env2 && !env[EVENTO_FOLLOW3] && !env['WhatsApp fecho enviado'] && daysSince(env2) >= FOLLOW3_WA_DIAS) {
          notifications.push({
            ...base,
            id: `crm_follow3::${l.id}`,
            tipo: 'crm_follow3',
            tipo_label: TIPO_LABELS.crm_follow3,
            tipo_icon: TIPO_ICONS.crm_follow3,
            sent_at: new Date(new Date(env2).getTime() + FOLLOW3_WA_DIAS * 86400000).toISOString(),
            mensagem: 'Sem resposta ao 2.º follow-up. Podes enviar a última tentativa pelo WhatsApp.',
          })
        }
        // Os noivos abriram o portal da proposta nas últimas 48 horas: é o melhor momento para ligar
        if (l.page_last_viewed && Date.now() - new Date(l.page_last_viewed).getTime() < 48 * 3600000) {
          const quando = new Date(l.page_last_viewed)
          notifications.push({
            ...base,
            id: `crm_proposta_vista::${l.id}::${String(l.page_last_viewed).slice(0, 13)}`,
            tipo: 'crm_proposta_vista',
            tipo_label: TIPO_LABELS.crm_proposta_vista,
            tipo_icon: TIPO_ICONS.crm_proposta_vista,
            sent_at: quando.toISOString(),
            mensagem: `Abriram a proposta às ${quando.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Lisbon' })} (${l.page_views ?? 1} ${l.page_views === 1 ? 'visita' : 'visitas'} no total). Bom momento para ligar.`,
          })
        }
        if (FOLLOW_STATUSES.includes(l.status) && !(acaoData && acaoData >= hojeStr)) {
          const desde = ultimaMudanca.get(l.id) || l.status_updated_at
          if (!desde) continue
          const dias = daysSince(desde)
          if (dias < FOLLOW_PARADO_DIAS) continue
          notifications.push({
            ...base,
            id: `crm_follow_parado::${l.id}::${l.status}::${String(desde).slice(0, 10)}`,
            tipo: 'crm_follow_parado',
            tipo_label: TIPO_LABELS.crm_follow_parado,
            tipo_icon: TIPO_ICONS.crm_follow_parado,
            sent_at: new Date(new Date(desde).getTime() + FOLLOW_PARADO_DIAS * 86400000).toISOString(),
            mensagem: `Há ${dias} dias em ${l.status} sem próxima ação agendada.`,
          })
        }
      }
    } catch (err) {
      console.warn('[admin-notifications] crm alertas read failed:', err)
    }

    // ── Pedidos de reunião de preparação ("Outro horário" dos noivos) ──
    //    Ficam em preparacao_eventos.pedido_horario até o admin aceitar ou dizer indisponível.
    try {
      const { data: pedidos } = await supabase
        .from('preparacao_eventos')
        .select('evento_id, pedido_horario, pedido_em, pedido_mensagem')
        .not('pedido_horario', 'is', null)
        .limit(50)
      for (const p of (pedidos ?? []) as any[]) {
        const ev = await eventoPreparacao(p.evento_id)
        if (!ev) continue
        const { data: reserva } = await supabase.from('preparacao_slots').select('data, hora')
          .eq('tipo', 'preparacao').eq('evento_id', ev.id).maybeSingle()
        const opcoes = (p.pedido_horario ?? []) as { data: string; hora: string }[]
        const fmtOp = (o: { data: string; hora: string }) => `${fmtDataCurta(o.data)} às ${o.hora}`
        notifications.push({
          id: `pedido_reuniao::${ev.id}::${p.pedido_em}`,
          tipo: 'pedido_reuniao',
          tipo_label: TIPO_LABELS.pedido_reuniao,
          tipo_icon: TIPO_ICONS.pedido_reuniao,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: ev.nome || ev.cliente || '—',
          local: opcoes.map(fmtOp).join(' ou '),
          data_casamento: ev.data_evento ?? null,
          referencia: ev.referencia ?? null,
          url: `/eventos-2026/${ev.id}`,
          sent_at: p.pedido_em ?? new Date().toISOString(),
          mensagem: p.pedido_mensagem ?? null,
          pedido: {
            eventoId: ev.id, nome: ev.nome || ev.cliente || '', data_evento: ev.data_evento ?? null, batizado: ev.batizado,
            tel_noiva: ev.tel_noiva, tel_noivo: ev.tel_noivo, opcoes, mensagem: p.pedido_mensagem ?? null, reserva: reserva ?? null,
          },
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] pedidos reuniao read failed:', err)
    }

    // ── Pagamentos registados pelos NOIVOS (formulário Registar Pagamento ou Tally), últimos 60 dias ──
    //    Os lançados pelo admin no /financas ficam de fora: não têm comprovativo nem
    //    resposta do Tally e o método vem em "MBWay"/"Transferência" (o formulário grava em maiúsculas).
    try {
      const desde = new Date(Date.now() - 60 * 86400000).toISOString()
      const { data: pags } = await supabase.from('pagamentos_noivos')
        .select('id, created_at, nome_noivos, referencia, valor_liquidado, fase_pagamento, metodo_pagamento, comprovativo_url, tally_response_id')
        .gte('created_at', desde).order('created_at', { ascending: false }).limit(80)
      const METODOS_FORM = ['MBWAY', 'TRANSFERENCIA', 'NUMERÁRIO']
      for (const g of (pags ?? []) as any[]) {
        const metodos: string[] = Array.isArray(g.metodo_pagamento) ? g.metodo_pagamento : []
        const doNoivos = !!g.comprovativo_url || !!g.tally_response_id || metodos.some(x => METODOS_FORM.includes(x))
        if (!doNoivos) continue
        const valor = g.valor_liquidado != null ? `${Number(g.valor_liquidado).toLocaleString('pt-PT', { minimumFractionDigits: 2 })} €` : '—'
        const fase = Array.isArray(g.fase_pagamento) && g.fase_pagamento[0] ? g.fase_pagamento[0] : null
        const metodo = metodos[0] ?? null
        notifications.push({
          id: `pagamento_registado::${g.id}`,
          tipo: 'pagamento_registado',
          tipo_label: TIPO_LABELS.pagamento_registado,
          tipo_icon: TIPO_ICONS.pagamento_registado,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: g.nome_noivos || '—',
          local: [valor, fase, metodo].filter(Boolean).join(' · '),
          data_casamento: null,
          referencia: g.referencia ?? null,
          url: '/financas',
          sent_at: g.created_at,
          mensagem: `Pagamento de ${valor}${fase ? `, fase ${fase}` : ''}${metodo ? `, por ${metodo}` : ''}.`,
          comprovativo_url: g.comprovativo_url ?? null,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] pagamentos registados read failed:', err)
    }

    // ── Reuniões de preparação marcadas pelos noivos no link /preparacao (últimos 60 dias) ──
    try {
      const desde = new Date(Date.now() - 60 * 86400000).toISOString()
      const { data: marcadas } = await supabase.from('preparacao_slots')
        .select('id, data, hora, formato, local, evento_id, reservado_em')
        .neq('tipo', 'prewedding').not('evento_id', 'is', null).gte('reservado_em', desde).limit(60)
      const ids = [...new Set((marcadas ?? []).map((m: any) => m.evento_id))]
      const { data: evs } = ids.length
        ? await supabase.from('eventos_2026').select('id, cliente, referencia, data_evento').in('id', ids)
        : { data: [] as any[] }
      for (const m of (marcadas ?? []) as any[]) {
        const ev = (evs ?? []).find((e: any) => e.id === m.evento_id)
        notifications.push({
          id: `reuniao_marcada::${m.evento_id}::${m.id}`,
          tipo: 'reuniao_marcada',
          tipo_label: TIPO_LABELS.reuniao_marcada,
          tipo_icon: TIPO_ICONS.reuniao_marcada,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: ev?.cliente || '—',
          local: `${fmtDataCurta(m.data)} às ${String(m.hora ?? '').slice(0, 5)}${m.formato ? ` · ${m.formato}` : ''}`,
          data_casamento: ev?.data_evento ?? null,
          referencia: ev?.referencia ?? null,
          url: `/eventos-2026/${m.evento_id}`,
          sent_at: m.reservado_em,
          mensagem: `Reunião de preparação marcada para ${fmtDataCurta(m.data)} às ${String(m.hora ?? '').slice(0, 5)}${m.formato ? ` (${m.formato}${m.local ? `, ${m.local}` : ''})` : ''}.`,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] reunioes marcadas read failed:', err)
    }

    // ── Reuniões marcadas no link público /marcar (quem não é noivo, últimos 60 dias) ──
    try {
      const desde = new Date(Date.now() - 60 * 86400000).toISOString()
      const { data: publicas } = await supabase.from('marcacoes_publicas')
        .select('id, data, hora, nome, contacto, assunto, created_at')
        .gte('created_at', desde).limit(60)
      for (const m of (publicas ?? []) as any[]) {
        notifications.push({
          id: `reuniao_publica::${m.id}`,
          tipo: 'reuniao_publica',
          tipo_label: TIPO_LABELS.reuniao_publica,
          tipo_icon: TIPO_ICONS.reuniao_publica,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: m.nome || '—',
          local: `${fmtDataCurta(m.data)} às ${String(m.hora ?? '').slice(0, 5)} · ${m.contacto}`,
          data_casamento: null,
          referencia: null,
          url: '/calendario',
          sent_at: m.created_at,
          mensagem: `${m.contacto}: ${m.assunto}`,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] reunioes publicas read failed:', err)
    }

    // ── Pedidos de fotos dos convidados (formulário Tally) por responder ──
    // Enquanto estiverem NOVO / EM ANÁLISE ficam no topo do sino (sent_at = agora),
    // para não voltarem a ficar esquecidos na página /fotos-convidados.
    try {
      const { data: pedidosFotos } = await supabase.from('fotos_convidados')
        .select('id, nome_convidado, nome_noivos, tipo_entrega, numero_fotografias, contato, status, created_at')
        .in('status', ['NOVO', 'EM ANALISE', 'EM ANÁLISE']).limit(30)
      const agora = new Date().toISOString()
      for (const p of (pedidosFotos ?? []) as any[]) {
        const dias = Math.floor((Date.now() - new Date(p.created_at).getTime()) / 86400000)
        notifications.push({
          id: `pedido_fotos_convidado::${p.id}`,
          tipo: 'pedido_fotos_convidado',
          tipo_label: TIPO_LABELS.pedido_fotos_convidado,
          tipo_icon: TIPO_ICONS.pedido_fotos_convidado,
          casamento_id: '',
          freelancer_id: '',
          freelancer_nome: p.nome_convidado || '—',
          local: `${p.nome_noivos || '—'} · ${p.status} há ${dias} dias`,
          data_casamento: null,
          referencia: null,
          url: '/fotos-convidados',
          sent_at: agora,
          mensagem: `${p.nome_convidado} (casamento ${p.nome_noivos}) pediu fotos em ${String(p.tipo_entrega || '').replace(/^Formato /i, '').toLowerCase() || '—'}${p.numero_fotografias ? `: ${p.numero_fotografias}` : ' (sem números de fotos)'}. Contacto ${p.contato || '—'}. Pedido feito a ${String(p.created_at).slice(0, 10).split('-').reverse().join('/')}, ainda sem resposta.`,
        })
      }
    } catch (err) {
      console.warn('[admin-notifications] pedidos fotos convidados read failed:', err)
    }

    // Ordenar por sent_at DESC
    notifications.sort((a, b) => (b.sent_at || '').localeCompare(a.sent_at || ''))

    return { notifications: notifications.slice(0, 50) }
}
