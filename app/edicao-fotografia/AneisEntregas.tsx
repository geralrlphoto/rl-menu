import './aneis-entregas.css'

// Gráfico de anéis da abertura: de todos os casamentos com fotografia já realizados,
// quantos estão entregues, quantos esperam pela seleção dos noivos e quantos faltam
// do nosso lado. Os números vêm contados do servidor (a página só recebe as entregas recentes).
export type ResumoEntregas = { total: number; entregues: number; noivos: number; falta: number }

/** Percentagens inteiras que somam sempre 100 (maiores restos) */
function percentagens(valores: number[], total: number): number[] {
  if (!total) return valores.map(() => 0)
  const exatas = valores.map(v => (v / total) * 100)
  const base = exatas.map(Math.floor)
  const sobra = 100 - base.reduce((a, b) => a + b, 0)
  exatas.map((x, i) => ({ i, r: x - base[i] })).sort((a, b) => b.r - a.r).slice(0, sobra).forEach(({ i }) => { base[i]++ })
  return base
}

export function AneisEntregas({ resumo }: { resumo: ResumoEntregas | null }) {
  const r = resumo ?? { total: 0, entregues: 0, noivos: 0, falta: 0 }
  const pc = percentagens([r.entregues, r.falta, r.noivos], r.total)
  const aneis = [
    { nome: 'Entregue', n: r.entregues, pc: pc[0], cor: '#9db58b', raio: 54 },
    { nome: 'Falta entregar', n: r.falta, pc: pc[1], cor: '#dba27c', raio: 42 },
    { nome: 'À espera dos noivos', n: r.noivos, pc: pc[2], cor: '#f3ede2', raio: 30 },
  ]
  return (
    <section className="cv-panel an" aria-label="Entregas de fotografia">
      <h3>Entregas</h3>
      <p>Fotos editadas, desde janeiro</p>
      <div className="an-corpo">
        <div className="an-graf">
          <svg viewBox="0 0 124 124" aria-hidden>
            {/* começa em cima e enche para a esquerda */}
            <g transform="matrix(0 -1 -1 0 124 124)" fill="none" strokeWidth="8">
              {aneis.map(a => (
                <g key={a.nome}>
                  <circle cx="62" cy="62" r={a.raio} stroke="rgba(243,237,226,.09)" />
                  {a.n > 0 && <circle cx="62" cy="62" r={a.raio} pathLength={100} stroke={a.cor}
                    strokeLinecap={a.pc < 100 ? 'round' : 'butt'} strokeDasharray={`${a.pc} 100`} className="an-arco" />}
                </g>
              ))}
            </g>
          </svg>
          <div><b>{resumo ? r.total : '–'}</b></div>
        </div>
        <ul>
          {aneis.map(a => (
            <li key={a.nome}>
              <span><i style={{ background: a.cor }} />{a.nome}</span>
              <b>{resumo ? `${a.pc}%` : '–'}{resumo && <small>{a.n}</small>}</b>
            </li>
          ))}
        </ul>
      </div>
      <p className="an-pe">{resumo ? `${r.total} casamentos com fotografia já realizados` : 'A carregar…'}</p>
    </section>
  )
}
