import { cookies } from 'next/headers'
import BatizadoPageClient from './BatizadoPageClient'

export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ comoNoivos?: string }> }) {
  const { token } = await params
  const cookieStore = await cookies()
  const auth = cookieStore.get('rl_auth')?.value
  // ?comoNoivos=1: o admin vê o portal como os noivos (as visitas continuam a não contar: a API vê a sessão)
  const isAdmin = auth === process.env.AUTH_SECRET && !(await searchParams).comoNoivos
  return <BatizadoPageClient token={token} isAdmin={isAdmin} />
}
