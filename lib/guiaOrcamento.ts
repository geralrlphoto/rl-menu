// Guia de orçamento dentro do portal dos noivos (public/guia-orcamento, página
// /portal-cliente/guia-orcamento). Desde 2026-12-16 em todos os casamentos de 2027
// (referência CAS_…_27_RL, incluindo os portais que forem criados) e no portal de teste.
// Para abrir outro ano, juntá-lo a ANOS.
const PORTAIS = ['CAS_148_26_RL']
const ANOS = ['27']

export function temGuiaOrcamento(ref: string | null | undefined): boolean {
  const r = String(ref ?? '').trim().toUpperCase()
  const ano = r.match(/^CAS_\d+_0?(\d{2})_RL$/)?.[1]
  return PORTAIS.includes(r) || (!!ano && ANOS.includes(ano))
}
