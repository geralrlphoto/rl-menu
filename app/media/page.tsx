import { createClient } from '@supabase/supabase-js'
import PainelMedia, { type Projeto, type LeadPainel } from '@/app/media/_components/PainelMedia'
import { montarEventos, lerData, hojeLisboa, chaveDia } from '@/app/media/_lib/eventos'
import { contasPagamento } from '@/app/portal-media/_data/contasPagamento'

export const dynamic = 'force-dynamic'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Secções da tabela media_sections que já têm lugar fixo no painel
const SECOES_FIXAS = ['CRM', 'Recursos Humanos', 'Finanças', 'Portal Cliente']

export default async function MediaDashboard() {
  const hoje = hojeLisboa()
  const mesIni = new Date(hoje.getFullYear(), hoje.getMonth(), 1)
  const mesFim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1)

  const [{ data: sections }, { data: todasLeads }, { data: linhas }, { data: movimentos }] = await Promise.all([
    supabase.from('media_sections').select('id, name').order('order_index'),
    supabase.from('media_leads')
      .select('id, nome, empresa, estado, email, telefone, website, instagram, ramo, reuniao_data, reuniao_hora, created_at, updated_at')
      .order('created_at', { ascending: false }).limit(300),
    // Só os campos precisos do JSON (poupar egress); portais de teste não contam
    supabase.from('media_portais')
      .select('ref, nome:dados->>nome, status:dados->>status, filmagem:dados->>dataFilmagem, entrega:dados->>dataEntrega, enviado:dados->>portalEnviadoEm, fases:dados->fases, pagamentos:dados->pagamentos, registos:dados->registosPagamento')
      .or('dados->>teste.is.null,dados->>teste.neq.true'),
    supabase.from('media_despesas').select('tipo, valor').gte('data', chaveDia(mesIni)).lt('data', chaveDia(mesFim)),
  ])

  // A lead «Modelo» é a maquete do portal da reunião, não é um contacto
  const leads = ((todasLeads ?? []) as LeadPainel[]).filter(l => l.estado !== 'Modelo')
  const portais = (linhas ?? []) as any[]
  const eventos = montarEventos(portais, leads.filter(l => l.reuniao_data))

  // Dinheiro: mesma conta do portal do cliente e da página Finanças
  const lista = (v: any): any[] => Array.isArray(v) ? v : []
  const noMes = (v: string) => { const d = lerData(v); return !!d && d >= mesIni && d < mesFim }
  const soma = (xs: any[]) => xs.reduce((s, x) => s + (Number(x.valor) || 0), 0)
  let porReceber = 0, recebido = 0
  const atrasos: { nome: string; descricao: string; valor: number }[] = []
  const projetos: Projeto[] = []
  for (const p of portais) {
    const pagamentos = lista(p.pagamentos), registos = lista(p.registos), fases = lista(p.fases)
    const contas = contasPagamento({ pagamentos, registosPagamento: registos })
    porReceber += contas.emFalta
    recebido += soma((registos.length ? registos : pagamentos.filter(x => x.estado === 'pago')).filter(x => noMes(x.data)))
    for (const x of pagamentos) {
      const d = lerData(x.data)
      if (x.estado === 'em_atraso' || (x.estado === 'pendente' && d && d < hoje)) {
        atrasos.push({ nome: p.nome || p.ref, descricao: x.descricao || 'Pagamento', valor: Number(x.valor) || 0 })
      }
    }
    if ((p.status || '').toLowerCase().includes('conclu')) continue
    const atual = fases.find(f => f.estado === 'em_curso') ?? fases.find(f => f.estado === 'pendente')
    projetos.push({
      ref: p.ref, nome: p.nome || p.ref, fase: atual?.nome ?? null,
      feitas: fases.filter(f => f.estado === 'concluido').length, total: fases.length,
      valor: contas.total, pago: contas.pago, enviado: !!p.enviado, filmagem: p.filmagem || null, entrega: p.entrega || null,
    })
  }
  const movs = lista(movimentos)
  recebido += soma(movs.filter(m => m.tipo === 'receita'))
  const gasto = soma(movs.filter(m => m.tipo !== 'receita'))

  return (
    <PainelMedia
      hoje={hoje} leads={leads} projetos={projetos} eventos={eventos}
      dinheiro={{ porReceber, recebido, gasto, atrasos }}
      extras={(sections ?? []).filter(s => !SECOES_FIXAS.includes(s.name)).map(s => ({ nome: s.name as string, href: `/media/secao/${s.id}` }))}
    />
  )
}
