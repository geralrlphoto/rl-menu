import { NextRequest, NextResponse } from 'next/server'
import { resolveEmailNoiva } from '../_lib/emailNoiva'
import { enviarEmailEntrega } from '@/lib/entregaEmail'
import { exigeAdmin } from '@/lib/api-guard'

// Bilhete por email de um vídeo extra (Ações Vídeo da ficha do evento), com o título do vídeo.
export async function POST(req: NextRequest) {
  const negado = exigeAdmin(req); if (negado) return negado
  const { email_noiva, nome_noiva, nome_noivo, url, referencia, titulo } = await req.json().catch(() => ({}))
  const resolvedEmail = await resolveEmailNoiva(email_noiva, referencia)
  if (!resolvedEmail) {
    return NextResponse.json({ error: 'Email da noiva não encontrado. Preenche o email na ficha do evento.' }, { status: 400 })
  }
  const r = await enviarEmailEntrega('video_extra', { email: resolvedEmail, nome_noiva, nome_noivo, url, referencia, titulo: String(titulo ?? '').trim() || null })
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 500 })
  return NextResponse.json({ ok: true, id: r.id })
}
