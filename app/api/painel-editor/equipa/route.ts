import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { ehAdmin } from '@/lib/api-guard'

export const dynamic = 'force-dynamic'

// Editores de vídeo, para o admin escolher de quem quer ver o painel.
// Quem não é admin recebe a lista vazia (só vê o seu painel).
export async function GET(req: NextRequest) {
  if (!ehAdmin(req)) return NextResponse.json({ equipa: [] })
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const { data } = await sb.from('freelancers').select('id, nome').eq('status', 'EDITORES').order('nome')
  return NextResponse.json({ equipa: data ?? [] })
}
