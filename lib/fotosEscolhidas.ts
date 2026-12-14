// Os noivos escrevem os nomes das fotos ("JR-545, JR-557; AD_0346…"), não quantidades.
// Devolve uma chave por foto, sem repetidas: "AJ_0661", "AJ-661" e "AJ 661" são a mesma;
// "Vicente-2003-2" é outra foto.
export function fotosEscolhidas(texto: string | null | undefined): string[] {
  const chaves = new Set<string>()
  for (const m of String(texto ?? '').matchAll(/([a-z]*)\s*[-_]*\s*(\d+)((?:[-_]\d(?!\d))?)/gi)) {
    const n = m[2].replace(/^0+/, '')
    if (n) chaves.add(m[1].toLowerCase() + n + m[3].replace('_', '-'))
  }
  return [...chaves]
}
