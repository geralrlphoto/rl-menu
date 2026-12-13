// O que um objetivo pode medir sozinho, com os dados da app (contas em lib/objetivos.ts).
// agenda: conta pela data do evento, por isso os meses à frente já têm valores.

export type Unidade = 'eur' | 'num' | 'pct'
export type Metrica = { id: string; nome: string; unidade: Unidade; nota: string; agenda?: boolean }

export const METRICAS: Metrica[] = [
  { id: 'faturacao', nome: 'Faturação', unidade: 'eur', agenda: true, nota: 'Receitas dos eventos do ano, iguais às das Finanças.' },
  { id: 'lucro', nome: 'Saldo', unidade: 'eur', agenda: true, nota: 'Receitas menos equipa e despesas, como nas Finanças.' },
  { id: 'recebido', nome: 'Dinheiro recebido', unidade: 'eur', nota: 'Pagamentos dos noivos registados no ano.' },
  { id: 'valor_medio', nome: 'Valor médio por casamento', unidade: 'eur', agenda: true, nota: 'Receita dos casamentos a dividir pelo número de casamentos.' },
  { id: 'fotos', nome: 'Fotografias vendidas a convidados', unidade: 'eur', agenda: true, nota: 'Vendas ligadas aos eventos do ano, sem portes.' },
  { id: 'casamentos', nome: 'Casamentos', unidade: 'num', agenda: true, nota: 'Casamentos marcados com data neste ano.' },
  { id: 'contratos', nome: 'Contratos fechados', unidade: 'num', agenda: true, nota: 'Leads com casamento neste ano que já fecharam.' },
  { id: 'leads', nome: 'Leads recebidas', unidade: 'num', agenda: true, nota: 'Leads com casamento neste ano, mesmo que tenham entrado antes.' },
  { id: 'conversao', nome: 'Taxa de conversão', unidade: 'pct', agenda: true, nota: 'Das leads com casamento neste ano, quantas fecharam.' },
  { id: 'videos', nome: 'Vídeos entregues', unidade: 'num', nota: 'Vídeos dos eventos deste ano já entregues.' },
]
