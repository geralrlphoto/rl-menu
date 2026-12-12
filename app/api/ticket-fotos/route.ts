import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { buildTicketHtml } from '@/lib/ticket-html'
import { PRECO_FOTO, calcularPortes } from '@/lib/precos-fotos'
import { podeUsarTicket } from '@/lib/ticketAcessoApi'
import { emailValido } from '@/lib/emailSugestao'

const FROM_EMAIL  = process.env.FROM_EMAIL ?? 'RL Photo.Video <geral@rlphotovideo.pt>'
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'geral.rlphoto@gmail.com'

function db() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

async function sendEmail(payload: Record<string, any>) {
  if (!process.env.RESEND_API_KEY) return
  // Timeout curto: o email do comprovativo nunca pode pendurar a confirmação
  // do pedido. Se o Resend demorar, abortamos e seguimos — o pedido já ficou
  // registado na base de dados.
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 8000)
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    })
  } finally {
    clearTimeout(t)
  }
}

// POST: cria um ticket de fotos/dia (sem comprovativo). Guarda em photo_orders
//   (origem='ticket') e envia o pedido ao responsável + admin.
export async function POST(req: NextRequest) {
  const barrado = await podeUsarTicket(req)
  if (barrado) return barrado
  const b = await req.json().catch(() => ({}))
  const nome = (b.nome ?? '').trim(), email = (b.email ?? '').trim(), telefone = (b.telefone ?? '').trim()
  const noivos = (b.noivos ?? '').trim(), data_casamento = (b.data_casamento ?? '').trim()
  const morada = (b.morada ?? '').trim() || null
  const formato = (b.formato || 'digital').toLowerCase() === 'papel' ? 'papel' : 'digital'
  const quantidade = parseInt(b.quantidade, 10) || 0
  const fotografias = (b.fotografias ?? '').trim() || null
  const mensagem = (b.mensagem ?? '').trim() || null
  let responsavel = (b.responsavel ?? '').trim()
  const responsavel_id = (b.responsavel_id ?? '').trim() || null
  let responsavel_email = (b.responsavel_email ?? '').trim()
  const mbway_conta = (b.mbway_conta ?? '').trim()
  const envio_auto = b.envio_auto === true
  const metodo = ['Numerário', 'MBWay', 'Multibanco'].includes(b.metodo_pagamento) ? b.metodo_pagamento : ''

  // ── Validação: todos obrigatórios ──
  if (!responsavel || !mbway_conta || !metodo || !nome || !email || !telefone || !noivos || !data_casamento || !quantidade) {
    return NextResponse.json({ ok: false, error: 'Preenche todos os campos obrigatórios.' }, { status: 400 })
  }
  if (!emailValido(email)) {
    return NextResponse.json({ ok: false, error: 'O email do cliente não está correto.' }, { status: 400 })
  }
  if (formato === 'papel' && !morada) {
    return NextResponse.json({ ok: false, error: 'A morada é obrigatória para entrega em papel.' }, { status: 400 })
  }

  const subtotal = quantidade * PRECO_FOTO
  const portes = calcularPortes(formato, quantidade)
  const total = subtotal + portes

  const supabase = db()
  try {
    // Associa o ticket ao membro que fez a venda (o "responsável"), para que
    // apareça no "Ver Encomendas" do portal dele, filtrado por casamento.
    // O nome e o email vêm sempre da ficha do membro, nunca do browser: assim o
    // comprovativo só segue para o cliente e para alguém da equipa. Se faltar o id
    // (página antiga em cache), procura pelo email e depois pelo nome.
    const { data: fr, error: frErr } = await supabase.from('freelancers').select('id, nome, email')
    if (frErr) throw new Error(frErr.message)
    const igual = (a: unknown, b: string) => !!b && String(a ?? '').trim().toLowerCase() === b.toLowerCase()
    const membro = (fr ?? []).find(f => responsavel_id && f.id === responsavel_id)
      ?? (fr ?? []).find(f => igual(f.email, responsavel_email))
      ?? (fr ?? []).find(f => igual(f.nome, responsavel))
    if (!membro) return NextResponse.json({ ok: false, error: 'Escolhe outra vez o membro responsável.' }, { status: 400 })
    responsavel = membro.nome
    responsavel_email = String(membro.email ?? '').trim()

    const ano = new Date().getFullYear()
    const { data: counter, error: cErr } = await supabase.rpc('next_photo_order_counter', { p_year: ano })
    if (cErr) throw new Error(cErr.message)
    const pedido = `RL-${ano}-${String(counter).padStart(4, '0')}`

    const reg = {
      pedido, nome, email, telefone, noivos, data_casamento, morada, formato,
      quantidade, subtotal, portes, total, mensagem, fotografias,
      responsavel, responsavel_email, mbway_conta, metodo_pagamento: metodo,
      origem: 'ticket', estado: 'Aguardar', comprovativo_url: null,
      // Só faz sentido em digital; o robô só apanha os digitais na mesma.
      envio_auto: envio_auto && formato === 'digital',
      enviado_para_id: membro.id,
      enviado_para_nome: membro.nome,
      enviado_em: new Date().toISOString(),
    }
    const { error: insErr } = await supabase.from('photo_orders').insert(reg)
    if (insErr) throw new Error(insErr.message)

    // O comprovativo por email NÃO pode bloquear nem derrubar a confirmação:
    // o pedido já está gravado. Se o envio falhar/demorar, devolvemos ok na
    // mesma e o comprovativo pode ser reenviado depois a partir da galeria.
    try {
      const html = buildTicketHtml(reg)
      const to: string[] = []
      if (responsavel_email && responsavel_email.includes('@')) to.push(responsavel_email)
      if (email && email.includes('@')) to.push(email)  // cliente que adquiriu
      const recipients = Array.from(new Set(to))
      if (recipients.length) {
        await sendEmail({ from: FROM_EMAIL, to: recipients, reply_to: email || undefined, subject: `Comprovativo de aquisição de fotografias — ${pedido}`, html })
      }
    } catch (mailErr: any) {
      console.error('[ticket-fotos] comprovativo não enviado (pedido registado):', mailErr?.message)
    }

    return NextResponse.json({ ok: true, pedido })
  } catch (err: any) {
    console.error('[ticket-fotos] erro:', err?.message)
    return NextResponse.json({ ok: false, error: err?.message ?? 'Erro ao registar o ticket.' }, { status: 500 })
  }
}
