import { cookies } from 'next/headers'
import TicketAccess from './TicketAccess'
import { COOKIE_TICKET, cookieTicketValido, senhaTicket } from '@/lib/ticketAcesso'

export const dynamic = 'force-dynamic'

export default async function TicketFotosDiaPage() {
  const c = await cookies()
  const isAdmin = c.get('rl_auth')?.value === process.env.AUTH_SECRET

  // Se não der para ler a palavra-passe, pede-a na mesma: nunca fica acesso livre por engano
  let password = '', comAcesso = isAdmin
  try {
    password = await senhaTicket()
    comAcesso = isAdmin || !password || cookieTicketValido(c.get(COOKIE_TICKET)?.value, password)
  } catch {}

  return <TicketAccess isAdmin={isAdmin} comAcesso={comAcesso} adminPassword={isAdmin ? password : ''} />
}
