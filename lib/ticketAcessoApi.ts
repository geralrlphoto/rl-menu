import { NextRequest, NextResponse } from 'next/server'
import { ehAdmin, sessaoMembro } from '@/lib/api-guard'
import { COOKIE_TICKET, cookieTicketValido, senhaTicket } from '@/lib/ticketAcesso'

/** Admin, membro com sessão ou quem entrou com a palavra-passe do ticket. Devolve o erro, ou null quando pode seguir. */
export async function podeUsarTicket(req: NextRequest): Promise<NextResponse | null> {
  if (ehAdmin(req) || await sessaoMembro(req)) return null
  try {
    const senha = await senhaTicket()
    if (!senha || cookieTicketValido(req.cookies.get(COOKIE_TICKET)?.value, senha)) return null
  } catch {
    return NextResponse.json({ ok: false, error: 'Não foi possível confirmar o acesso. Tenta outra vez.' }, { status: 503 })
  }
  return NextResponse.json({ ok: false, error: 'O acesso terminou. Abre a página outra vez e escreve a palavra-passe.' }, { status: 401 })
}
