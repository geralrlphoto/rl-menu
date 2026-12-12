// Quantas pessoas um evento precisa e quantas ainda faltam atribuir.
// Mesma conta no Account Manager e no calendário.
const texto = (v: unknown) => (Array.isArray(v) ? v.map(String) : []).join(' ').toUpperCase()

export function faltaEquipa(
  e: { servico_foto?: unknown; servico_video?: unknown; valor_foto?: unknown; valor_video?: unknown },
  nFotografos: number,
  nVideografos: number,
) {
  const sf = texto(e.servico_foto)
  const sv = texto(e.servico_video)
  const precisaFoto = Number(e.valor_foto ?? 0) > 0 || sf.length > 0 ? (/DOIS FOT|2 FOT/.test(sf) ? 2 : 1) : 0
  const precisaVideo = Number(e.valor_video ?? 0) > 0 || sv.length > 0 ? (/DOIS VIDE|2 VIDE/.test(sv) ? 2 : 1) : 0
  const falta: string[] = []
  if (nFotografos < precisaFoto) falta.push(precisaFoto - nFotografos === 1 ? '1 fotógrafo' : `${precisaFoto - nFotografos} fotógrafos`)
  if (nVideografos < precisaVideo) falta.push(precisaVideo - nVideografos === 1 ? '1 videógrafo' : `${precisaVideo - nVideografos} videógrafos`)
  return { precisaFoto, precisaVideo, falta }
}
