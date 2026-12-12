import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { ehAdmin, exigeAdminOuProprio, naoAutorizado } from '@/lib/api-guard'
import { dadosDoPainel } from '@/lib/painelFotografo'

export const dynamic = 'force-dynamic'

// Todos os dados do Painel do Fotógrafo num só pedido. Sem ?freelancer, o admin recebe
// só a lista de fotógrafos, para escolher de quem quer ver o painel.
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('freelancer')
  const admin = ehAdmin(req)
  if (!id && !admin) return naoAutorizado()
  if (id) {
    const barrado = await exigeAdminOuProprio(req, id)
    if (barrado) return barrado
  }
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const [dados, equipa] = await Promise.all([
    id ? dadosDoPainel(sb, id) : null,
    admin ? sb.from('freelancers').select('id, nome').eq('status', 'FOTOGRAFO').order('nome').then(r => r.data ?? []) : [],
  ])
  if (id && !dados && !admin) return NextResponse.json({ error: 'Membro não encontrado.' }, { status: 404 })
  return NextResponse.json({ dados, equipa })
}
