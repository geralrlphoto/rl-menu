import { createHmac, timingSafeEqual } from 'crypto'
import { createClient } from '@supabase/supabase-js'

// Acesso ao Ticket Fotos/Dia: quem acerta na palavra-passe recebe um cookie assinado,
// e é esse cookie que abre a página e deixa registar pedidos. A assinatura inclui a
// palavra-passe, por isso mudá-la no admin fecha os acessos antigos.
export const COOKIE_TICKET = 'ticket_acesso'
export const COOKIE_TICKET_DIAS = 7
const KEY = 'ticket_password'

/** Palavra-passe guardada ('' = acesso livre). Se a leitura falhar dá erro, nunca acesso livre. */
export async function senhaTicket(): Promise<string> {
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const { data, error } = await sb.from('app_config').select('value').eq('key', KEY).maybeSingle()
  if (error) throw new Error(error.message)
  return String(data?.value ?? '').trim()
}

export function assinaturaTicket(senha: string): string {
  const segredo = process.env.AUTH_SECRET
  if (!segredo) throw new Error('AUTH_SECRET em falta')
  return createHmac('sha256', segredo).update(`ticket:${senha}`).digest('hex')
}

export function cookieTicketValido(valor: string | undefined, senha: string): boolean {
  if (!valor) return false
  const a = Buffer.from(valor), b = Buffer.from(assinaturaTicket(senha))
  return a.length === b.length && timingSafeEqual(a, b)
}
