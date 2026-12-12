'use client'

// Gráficos das Finanças Gerais: barras em pílula, arcos, linha, pontos e meio anel.
// Feitos à mão (sem recharts) para terem o mesmo ar em todos os separadores.

export const COR_REC = '#d8be93'
export const COR_DESP = '#e3a090'
// Do maior para o mais pequeno nos arcos
export const TONS = ['#d8be93', '#f3ead8', '#e3a090', '#a9824a', '#8f877a']

export const eur = (n: number, dec = 0) =>
  `${n.toLocaleString('pt-PT', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: true })} €`
export const curto = (n: number) =>
  Math.abs(n) >= 1000 ? `${(n / 1000).toLocaleString('pt-PT', { maximumFractionDigits: 1 })}k` : String(Math.round(n))

/* ── Barras em pílula ── */
export type Barra = { l: string; v: number; antes?: number; dica: [nome: string, valor: string][] }

export function Barras({ dados, cor = COR_REC, corNeg = COR_DESP, meta = 0, realce, onClick, nome, inteiros }: {
  dados: Barra[]
  cor?: string
  corNeg?: string
  meta?: number
  realce?: number            // barra acesa (por omissão, a maior)
  onClick?: (i: number) => void
  nome: string
  inteiros?: boolean         // contagens: o eixo não usa meias unidades
}) {
  const valores = dados.flatMap(d => [d.v, d.antes ?? 0])
  const alto = Math.max(1, meta, ...valores), baixo = Math.min(0, ...valores)
  const bruto = Math.max(inteiros ? 1 : 0, (alto - baixo) / 5), casa = 10 ** Math.floor(Math.log10(bruto))
  const passo = (inteiros ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10]).map(x => x * casa).find(x => x >= bruto)!
  const max = Math.ceil(alto / passo) * passo, min = Math.floor(baixo / passo) * passo
  const alt = (v: number) => (v - min) / (max - min) * 100
  const eixo = Array.from({ length: Math.round((max - min) / passo) + 1 }, (_, i) => min + i * passo)
  const acesa = realce ?? dados.reduce((m, d, i) => (d.v > dados[m].v ? i : m), 0)
  const comAntes = dados.some(d => d.antes !== undefined)
  const pilula = (v: number) => ({ bottom: `${alt(Math.min(0, v))}%`, height: `${Math.abs(v) / (max - min) * 100}%` })

  return (
    <div className="fg-barras" role="group" aria-label={nome}>
      <div className="fg-eixo" aria-hidden>{eixo.map(v => <span key={v} style={{ bottom: `${alt(v)}%` }}>{curto(v)}</span>)}</div>
      <ul className={comAntes ? 'duas' : ''}>
        {dados.map((d, i) => (
          <li key={d.l} className={i < dados.length / 3 ? 'esq' : i >= dados.length * 2 / 3 ? 'dir' : ''}>
            <button type="button" onClick={onClick && (() => onClick(i))} aria-label={`${d.l}: ${d.dica.map(x => x.join(' ')).join(', ')}`}>
              <span className="fg-col">
                {comAntes && <span className="fg-trilho">{!!d.antes && <i className="antes" style={pilula(d.antes)} />}</span>}
                <span className="fg-trilho">
                  {d.v !== 0 && <i className={comAntes || i === acesa ? 'acesa' : ''} style={{ ...pilula(d.v), ['--c' as string]: d.v < 0 ? corNeg : cor, animationDelay: `${i * 35}ms` }} />}
                </span>
              </span>
              <small>{d.l}</small>
            </button>
            <div className="fg-dica" aria-hidden>
              <b>{d.l}</b>
              {d.dica.map(([n, v]) => <p key={n}><span>{n}</span>{v}</p>)}
            </div>
          </li>
        ))}
        {min < 0 && <hr style={{ bottom: `calc(24px + (100% - 24px) * ${alt(0) / 100})` }} />}
        {meta > 0 && <hr className="meta" style={{ bottom: `calc(24px + (100% - 24px) * ${alt(meta) / 100})` }} />}
      </ul>
    </div>
  )
}

/* ── Arcos concêntricos com legenda ── */
export function Arcos({ partes, vazio = 'Sem dados ainda.', unidade = 'EUROS', valor = eur, nota }: {
  partes: { l: string; v: number }[]
  vazio?: string
  unidade?: string
  valor?: (n: number) => string
  nota?: (l: string) => string   // aviso a salmão, a seguir ao valor
}) {
  const total = partes.reduce((s, p) => s + p.v, 0)
  if (!total) return <p className="cv-vazio">{vazio}</p>
  // Cabem 5 anéis: o resto junta-se em "Outros"
  const ord = [...partes].filter(p => p.v > 0).sort((a, b) => b.v - a.v)
  const aneis = ord.length > 5
    ? [...ord.slice(0, 4), { l: `Outros (${ord.length - 4})`, v: ord.slice(4).reduce((s, p) => s + p.v, 0) }]
    : ord
  return (
    <div className="fg-arcos">
      <svg viewBox="0 0 200 200" role="img" aria-label={aneis.map(p => `${p.l}: ${valor(p.v)}`).join(', ')}>
        {aneis.map((p, i) => {
          const r = 93 - i * 13, volta = 2 * Math.PI * r
          return (
            <g key={p.l} fill="none" strokeWidth="9" strokeLinecap="round" transform="rotate(135 100 100)">
              <circle cx="100" cy="100" r={r} stroke="rgba(255,255,255,.07)" strokeDasharray={`${volta * .75} ${volta}`} />
              <circle className="fg-arco" cx="100" cy="100" r={r} stroke={TONS[i]} strokeDasharray={`${p.v / total * volta * .75} ${volta}`}
                style={{ ['--v' as string]: volta, filter: `drop-shadow(0 0 4px ${TONS[i]}55)` }}><title>{`${p.l}: ${valor(p.v)}`}</title></circle>
            </g>
          )
        })}
        <text x="100" y="105" textAnchor="middle">{curto(total)}</text>
        <text x="100" y="119" textAnchor="middle" className="u">{unidade}</text>
      </svg>
      <ul>
        {aneis.map((p, i) => (
          <li key={p.l}>
            <span title={p.l}><i style={{ background: TONS[i] }} />{p.l}</span>
            <b>{Math.round(p.v / total * 100)}%<small>{valor(p.v)}</small>{nota?.(p.l) && <small className="mau">{nota(p.l)}</small>}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── Linha (com ou sem mancha por baixo) ── */
export function Linha({ dados, id, cor = COR_REC, mancha, ponto, altura = 64 }: {
  dados: { l: string; v: number }[]; id: string; cor?: string; mancha?: boolean; ponto?: number; altura?: number
}) {
  if (dados.length < 2) return <div style={{ height: altura }} />
  const vs = dados.map(d => d.v), max = Math.max(...vs, 1), min = Math.min(...vs, 0)
  const x = (i: number) => i / (dados.length - 1) * 100
  const y = (v: number) => 94 - (v - min) / (max - min) * 86
  const traco = dados.map((d, i) => {
    if (!i) return `M0 ${y(d.v)}`
    const meio = (x(i - 1) + x(i)) / 2
    return `C${meio} ${y(dados[i - 1].v)} ${meio} ${y(d.v)} ${x(i)} ${y(d.v)}`
  }).join('')
  return (
    <div className="fg-linha" style={{ height: altura }} role="img" aria-label={dados.map(d => `${d.l}: ${eur(d.v)}`).join(', ')}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={cor} stopOpacity=".5" /><stop offset="1" stopColor={cor} stopOpacity=".03" /></linearGradient></defs>
        {mancha && <path d={`${traco}L100 100L0 100Z`} fill={`url(#${id})`} />}
        <path d={traco} fill="none" stroke={cor} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {ponto !== undefined && dados[ponto] && <i style={{ left: `${x(ponto)}%`, top: `${y(dados[ponto].v)}%`, background: cor }} />}
      <div className="fg-zonas">{dados.map((d, i) => <span key={i} title={`${d.l}: ${eur(d.v)}`} />)}</div>
    </div>
  )
}

/* ── Pontos com haste ── */
export function Pontos({ dados, cor = COR_DESP, valor = eur }: { dados: { l: string; v: number }[]; cor?: string; valor?: (n: number) => string }) {
  const max = Math.max(1, ...dados.map(d => d.v))
  const maior = dados.findIndex(d => d.v === max)
  return (
    <ul className="fg-pontos" style={{ ['--c' as string]: cor }}>
      {dados.map((d, i) => (
        <li key={d.l} title={`${d.l}: ${valor(d.v)}`} className={i === maior ? 'max' : ''}>
          <i style={{ height: `${Math.max(3, d.v / max * 100)}%` }}>{i === maior && <em>{d.l} {curto(d.v)}</em>}</i>
        </li>
      ))}
    </ul>
  )
}

/* ── Meio anel com tracinhos ── */
export function MeioAnel({ pct, nota }: { pct: number; nota: string }) {
  const cheio = Math.max(0, Math.min(100, pct))
  return (
    <div className="fg-anel">
      <svg viewBox="0 0 200 108" role="img" aria-label={`${Math.round(pct)}%, ${nota}`}>
        {Array.from({ length: 41 }, (_, i) => {
          const a = Math.PI + i / 40 * Math.PI
          // arredondado: o servidor e o browser dão casas decimais diferentes
          const em = (r: number, f: (x: number) => number) => (100 + r * f(a)).toFixed(2)
          return <line key={i} x1={em(88, Math.cos)} y1={em(88, Math.sin)} x2={em(95, Math.cos)} y2={em(95, Math.sin)}
            stroke={i / 40 * 100 <= cheio ? COR_REC : 'rgba(255,255,255,.16)'} strokeWidth="1.4" />
        })}
        <g fill="none" strokeWidth="13" strokeLinecap="round">
          <path d="M28 100A72 72 0 01172 100" stroke="rgba(255,255,255,.08)" />
          {cheio > 0 && <path d="M28 100A72 72 0 01172 100" stroke={COR_REC} pathLength={100} strokeDasharray={`${cheio} 200`} style={{ filter: 'drop-shadow(0 0 6px rgba(216,190,147,.5))' }} />}
        </g>
        <text x="100" y="88" textAnchor="middle">{Math.round(pct)}%</text>
        <text x="100" y="104" textAnchor="middle" className="u">{nota}</text>
      </svg>
    </div>
  )
}
