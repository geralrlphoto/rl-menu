// Ícones do tempo da página de entrada, desenhados em SVG (sol, lua, nuvem,
// chuva, trovoada, neve e nevoeiro). Recebe o código WMO da Open-Meteo.

const NUVEM = 'M17 46a11 11 0 0 1-1.200-21.900A15.500 15.500 0 0 1 45.600 21 12.600 12.600 0 0 1 47 46Z'
const GOTA = 'M0-5.500C2.600-2 4-.2 4 2a4 4 0 0 1-8 0C-4-.2-2.600-2 0-5.500Z'
const RAIO = 'M3-9-6 2.500h5L-3.500 11 6-1.500H1L5-9Z'
const LUA = 'M39 8A25 25 0 1 0 56 41 21 21 0 0 1 39 8Z'

/* As cores vivem num só sítio; os ícones apontam para aqui */
export function CoresTempo() {
  const g = (id: string, a: string, b: string) => <linearGradient id={id} x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden><defs>
      {g('t-sol', '#ffe08a', '#f39a1f')}{g('t-lua', '#ffeaa0', '#f0b12c')}
      {g('t-nuvem', '#f4f4f4', '#9c9c9f')}{g('t-escura', '#b9b9bd', '#66666b')}
      {g('t-gota', '#5c9dff', '#1b57d6')}{g('t-raio', '#ffc04a', '#f2740d')}
    </defs></svg>
  )
}

export default function IconeTempo({ codigo: c, noite = false, t }: { codigo: number; noite?: boolean; t: number }) {
  const astro = (p: string) => noite
    ? <path d={LUA} fill="url(#t-lua)" transform={p} />
    : <circle cx="32" cy="32" r="20" fill="url(#t-sol)" transform={p} />
  const trovoada = c >= 95, neve = (c >= 71 && c <= 77) || c === 85 || c === 86
  const chuva = (c >= 51 && c <= 67) || (c >= 80 && c <= 82), nevoeiro = c === 45 || c === 48
  const aberto = c === 1 || c === 2 || (c >= 80 && c <= 82)
  if (c === 0) return <svg width={t} height={t} viewBox="0 0 64 64" aria-hidden>{astro('')}</svg>
  const cai = trovoada || neve || chuva || nevoeiro
  return (
    <svg width={t} height={t} viewBox="0 0 64 64" aria-hidden>
      {aberto && astro('translate(24 -1) scale(.6)')}
      <path d={NUVEM} fill={`url(#${trovoada ? 't-escura' : 't-nuvem'})`} transform={cai ? 'translate(0 -6)' : 'translate(0 3)'} />
      {chuva && (c <= 55 ? [32] : [21, 41]).map(x => <path key={x} d={GOTA} fill="url(#t-gota)" transform={`translate(${x} 51) scale(1.25)`} />)}
      {trovoada && <><path d={GOTA} fill="url(#t-gota)" transform="translate(20 51) scale(1.2)" /><path d={RAIO} fill="url(#t-raio)" transform="translate(38 46) scale(1.35)" /></>}
      {neve && [20, 32, 44].map(x => <circle key={x} cx={x} cy={x === 32 ? 56 : 49} r="3.400" fill="#eef4ff" />)}
      {nevoeiro && [48, 56].map(y => <path key={y} d={`M14 ${y}h36`} stroke="#b9b9bd" strokeWidth="4" strokeLinecap="round" />)}
    </svg>
  )
}
