// Guia de orçamento dentro do portal dos noivos (public/guia-orcamento, página
// /portal-cliente/guia-orcamento). Desde 2026-12-15 só no portal de teste.
export const PORTAIS_GUIA_ORCAMENTO = ['CAS_148_26_RL']

export function temGuiaOrcamento(ref: string | null | undefined): boolean {
  return PORTAIS_GUIA_ORCAMENTO.includes(String(ref ?? '').trim().toUpperCase())
}
