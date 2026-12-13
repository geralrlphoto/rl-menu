'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import MolduraVidro from '../crm/MolduraVidro'
import { CAPA_GERAL } from '../secao/[id]/menusVidro'
import type { Disco, Pasta } from './tipos'
import './armazenamento.css'

const DISCO = 'M4 5h16v6H4zM4 13h16v6H4zM7.5 8h.01M7.5 16h.01M11 8h5M11 16h5'
const MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO']
const TIPOS = ['fotos', 'RAW', 'vídeos', 'áudio', 'outros'] // pela ordem de Pasta.n

const semAcentos = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const nomeDe = (p: string) => p.slice(p.lastIndexOf('/') + 1)
const paiDe = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '')
const num = (n: number) => n.toLocaleString('pt-PT')

function tamanho(b: number) {
  const u = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  while (b >= 1000 && i < u.length - 1) { b /= 1000; i++ }
  return `${b.toLocaleString('pt-PT', { maximumFractionDigits: b < 10 && i > 0 ? 1 : 0 })} ${u[i]}`
}

// Meses pela ordem do calendário, o resto por ordem alfabética
function ordem(a: string, b: string) {
  const ma = MESES.indexOf(nomeDe(a).toUpperCase()), mb = MESES.indexOf(nomeDe(b).toUpperCase())
  if (ma >= 0 || mb >= 0) return (ma < 0 ? 99 : ma) - (mb < 0 ? 99 : mb)
  return nomeDe(a).localeCompare(nomeDe(b), 'pt', { numeric: true, sensitivity: 'base' })
}

function Contagens({ n }: { n: Pasta['n'] }) {
  const itens = TIPOS.map((nome, k) => ({ nome, v: n[k] })).filter(t => t.v > 0)
  return <span className="ar-cont">{itens.length ? itens.map(t => <span key={t.nome}><b>{num(t.v)}</b> {t.nome}</span>) : 'Vazia'}</span>
}

function Copiar({ texto }: { texto: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button type="button" title={texto} className={`pv-bt ar-copiar${ok ? ' ok' : ''}`}
      onClick={e => { e.stopPropagation(); navigator.clipboard?.writeText(texto).then(() => { setOk(true); setTimeout(() => setOk(false), 1500) }) }}>
      {ok ? 'Copiado' : 'Copiar caminho'}
    </button>
  )
}

const caminhoWindows = (d: Disco, p: string) => `${d.letra}:\\${p.replace(/\//g, '\\')}`
const caminhoLegivel = (p: string) => (p ? p.split('/').join(' › ') : 'Raiz do disco')

/* Repetidos de um disco: pares de pastas com ficheiros iguais e a lista dos ficheiros,
   do que ocupa mais espaço para o que ocupa menos. */
function VistaRepetidos({ d }: { d: Disco }) {
  const r = d.repetidos
  const [verPastas, setVerPastas] = useState(30)
  const [verFich, setVerFich] = useState(50)
  if (!r) return <p className="pv-nota">Os repetidos aparecem depois de o disco ser lido outra vez. Carrega em Atualizar no cartão do disco.</p>
  if (!r.n) return <p className="pv-nota">Não há nada repetido neste disco.</p>
  return (
    <>
      <div className="cv-tiles ar-tres">
        {[['Espaço ocupado por cópias', tamanho(r.bytes)], ['Cópias a mais', num(r.n)], ['Ficheiros repetidos', num(r.grupos)]].map(([l, v]) => (
          <div key={l} className="cv-tile"><p className="cv-tl">{l}</p><p className="pv-v">{v}</p></div>
        ))}
      </div>
      <p className="pv-nota">Conta como repetido um ficheiro com o mesmo nome e o mesmo tamanho exato em mais de uma pasta deste disco (só ficheiros com mais de 100 KB). Confirma sempre antes de apagar.</p>

      <h3>Pastas com ficheiros iguais</h3>
      <ul className="ar-lista">
        {r.pastas.slice(0, verPastas).map(p => (
          <li key={`${p.a}|${p.b}`}>
            <div className="ar-cab">
              <p><b>{num(p.n)}</b> ficheiros iguais · {tamanho(p.bytes)}</p>
              {(p.n === p.ta || p.n === p.tb) && <span className="pv-tag mau">Pasta copiada inteira</span>}
            </div>
            {[{ c: p.a, t: p.ta }, { c: p.b, t: p.tb }].map(x => (
              <div key={x.c} className="ar-cam">
                <p>{caminhoLegivel(x.c)} <small>({num(x.t)} ficheiros)</small></p>
                <Copiar texto={caminhoWindows(d, x.c)} />
              </div>
            ))}
          </li>
        ))}
      </ul>
      {r.pastas.length > verPastas && <button type="button" onClick={() => setVerPastas(v => v + 30)} className="pv-bt">Ver mais pastas ({num(r.pastas.length - verPastas)})</button>}

      <h3>Ficheiros repetidos</h3>
      <ul className="ar-lista">
        {r.ficheiros.slice(0, verFich).map(f => (
          <li key={`${f.n}|${f.b}`}>
            <div className="ar-cab"><p><b>{f.n}</b></p><span>{tamanho(f.b)} · {f.p.length} vezes</span></div>
            {f.p.map(c => (
              <div key={c} className="ar-cam">
                <p>{caminhoLegivel(c)}</p>
                <Copiar texto={caminhoWindows(d, c ? `${c}/${f.n}` : f.n)} />
              </div>
            ))}
          </li>
        ))}
      </ul>
      {r.ficheiros.length > verFich && <button type="button" onClick={() => setVerFich(v => v + 50)} className="pv-bt">Ver mais ficheiros ({num(r.ficheiros.length - verFich)})</button>}
      {r.grupos > r.ficheiros.length && <p className="pv-nota">A lista mostra os {num(r.ficheiros.length)} que ocupam mais espaço.</p>}
    </>
  )
}

/* Casamentos sem backup: junta os eventos de todos os discos cujo conteúdo não existe
   (ou só existe em parte) noutro disco. Fechado por defeito; o resumo fica à vista. */
function SemBackup({ discos }: { discos: Disco[] }) {
  const [aberto, setAberto] = useState(false)
  const [filtro, setFiltro] = useState<'sem' | 'parcial'>('sem')
  const todos = discos.flatMap(d => (d.backups ?? []).map(e => ({ ...e, d })))
  if (!discos.some(d => d.backups)) return null
  const sem = todos.filter(e => e.estado === 'sem')
  const parcial = todos.filter(e => e.estado === 'parcial')
  const lista = (filtro === 'sem' ? sem : parcial).sort((a, b) => a.pct - b.pct || b.b - a.b)
  const calculado = discos.map(d => d.backups_em).filter(Boolean).sort().pop()

  return (
    <section className="cv-panel ar-backup">
      <div className="ar-cab">
        <div>
          <h2 className={`cv-h2${sem.length ? ' mau' : ''}`}>{sem.length ? `${num(sem.length)} ${sem.length === 1 ? 'casamento' : 'casamentos'} sem cópia de segurança` : 'Todos os casamentos têm cópia de segurança'}</h2>
          <p className="pv-nota">
            {[sem.length > 0 && `${tamanho(sem.reduce((s, e) => s + e.b, 0))} só num disco`, parcial.length > 0 && `${num(parcial.length)} com cópia incompleta`, `${num(todos.length - sem.length - parcial.length)} com cópia`].filter(Boolean).join(' · ')}
          </p>
        </div>
        <button type="button" onClick={() => setAberto(a => !a)} aria-expanded={aberto} className="cv-btn">{aberto ? 'Fechar lista' : 'Ver a lista'}</button>
      </div>

      {aberto && (
        <>
          <div className="pv-bts ar-vistas">
            {([['sem', 'Sem cópia', sem.length], ['parcial', 'Cópia incompleta', parcial.length]] as const).map(([k, t, n]) => (
              <button key={k} type="button" onClick={() => setFiltro(k)} aria-pressed={filtro === k} className={`cv-chip${filtro === k ? ' on' : ''}`}>{t}<b>{num(n)}</b></button>
            ))}
          </div>
          <p className="pv-nota">
            Compara o conteúdo de cada casamento (ficheiros com o mesmo nome e tamanho) com todos os outros discos, mesmo os que não estão ligados.
            Sem cópia quer dizer que menos de 5% está noutro disco; incompleta, entre 5% e 94%.{calculado ? ` Calculado a ${quando(calculado)}.` : ''}
          </p>
          <ul className="ar-lista">
            {lista.map(e => {
              const onde = e.onde.filter(o => o.pct > 0)
              return (
                <li key={`${e.d.disco}|${e.p}`}>
                  <div className="ar-cab">
                    <div>
                      <p><b>{nomeDe(e.p)}</b></p>
                      <small>{[e.d.disco, ...paiDe(e.p).split('/').filter(Boolean)].join(' › ')}</small>
                    </div>
                    <div className="pv-bts"><span>{tamanho(e.b)}</span><Copiar texto={caminhoWindows(e.d, e.p)} /></div>
                  </div>
                  <div className="ar-pct">
                    <div className="pv-barra"><i className={e.estado === 'sem' ? 'mau' : ''} style={{ width: `${Math.max(e.pct, 1)}%` }} /></div>
                    <span>{e.pct}% com cópia</span>
                  </div>
                  {onde.length > 0 && <small>Cópia em {onde.map(o => `${o.d} (${o.pct}%)`).join(', ')}</small>}
                </li>
              )
            })}
            {!lista.length && <li>Nada nesta lista.</li>}
          </ul>
        </>
      )}
    </section>
  )
}

const pendente = (d:{ pedido_em?: string | null; atualizado: string }) =>
  !!d.pedido_em && (!d.atualizado || Date.parse(d.pedido_em) > Date.parse(d.atualizado))

const quando = (iso: string) => new Date(iso).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/* Botão Atualizar: deixa o pedido e vai vendo (só com a página à vista, de 20 em 20 s,
   no máximo 15 min) até o robô do PC gravar a lista nova; depois recarrega os dados. */
function BotaoAtualizar({ d }: { d: Disco }) {
  const router = useRouter()
  const [aEspera, setAEspera] = useState(pendente(d))
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!aEspera) return
    const fim = Date.now() + 15 * 60_000
    const id = setInterval(async () => {
      if (document.hidden) return
      if (Date.now() > fim) { clearInterval(id); setAEspera(false); setErro('O robô não respondeu. O PC está ligado?'); return }
      try {
        const r = await fetch('/api/armazenamento', { cache: 'no-store' }).then(x => x.json())
        const x = (r.discos ?? []).find((k: { disco: string }) => k.disco === d.disco)
        if (x && !pendente(x)) { clearInterval(id); setAEspera(false); router.refresh() }
      } catch { /* tenta na volta seguinte */ }
    }, 20_000)
    return () => clearInterval(id)
  }, [aEspera, d.disco, router])

  async function pedir() {
    setErro('')
    const r = await fetch('/api/armazenamento', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ disco: d.disco }) })
    if (r.ok) setAEspera(true)
    else setErro('Não foi possível pedir. Tenta outra vez.')
  }

  return (
    <>
      <button type="button" onClick={pedir} disabled={aEspera} className="pv-bt">{aEspera ? 'A atualizar…' : 'Atualizar'}</button>
      {aEspera && <p className="pv-nota">{d.ligado ? 'O PC lê o disco em 1 a 3 minutos.' : 'Fica à espera que o disco seja ligado ao PC.'}</p>}
      {erro && <p className="pv-nota mau">{erro}</p>}
    </>
  )
}

export default function Armazenamento({ discos: lidos }: { discos: Disco[] | null }) {
  const discos = lidos ?? []
  const [q, setQ] = useState('')
  const [abertas, setAbertas] = useState<Set<string>>(new Set())
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [vista, setVista] = useState<'conteudo' | 'repetidos'>('conteudo')
  const discoEscolhido = discos.find(d => d.disco === escolhido) ?? null

  function escolher(nome: string) {
    const novo = escolhido === nome ? null : nome
    setEscolhido(novo)
    if (novo) setTimeout(() => document.getElementById('conteudo-disco')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  // Filhos de cada pasta, por disco (chave "disco|caminho do pai")
  const filhos = useMemo(() => {
    const m = new Map<string, Pasta[]>()
    for (const d of discos) for (const p of d.pastas) {
      const k = `${d.disco}|${paiDe(p.p)}`
      if (!m.has(k)) m.set(k, [])
      m.get(k)!.push(p)
    }
    m.forEach(l => l.sort((a, b) => ordem(a.p, b.p)))
    return m
  }, [discos])

  const termos = semAcentos(q.trim()).split(/\s+/).filter(Boolean)
  const resultados = useMemo(() => {
    if (!termos.length) return null
    const bate = (p: string) => { const s = semAcentos(p); return termos.every(t => s.includes(t)) }
    const out: { d: Disco; p: string; pasta?: Pasta; b: number }[] = []
    for (const d of discos) {
      // pastas cujo nome tem um dos termos e o caminho tem todos (evita listar tudo o que está dentro)
      for (const p of d.pastas) if (!p.lr && bate(p.p) && termos.some(t => semAcentos(nomeDe(p.p)).includes(t))) out.push({ d, p: p.p, pasta: p, b: p.b })
      for (const f of d.ficheiros) if (bate(f.p) && termos.some(t => semAcentos(nomeDe(f.p)).includes(t))) out.push({ d, p: f.p, b: f.b })
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discos, termos.join(' ')])

  function alternar(k: string) {
    setAbertas(s => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n })
  }

  function linhas(d: Disco, pai: string, nivel: number): React.ReactNode {
    return (filhos.get(`${d.disco}|${pai}`) ?? []).filter(p => !p.lr).map(p => {
      const k = `${d.disco}|${p.p}`
      const temFilhos = (filhos.get(k) ?? []).some(x => !x.lr)
      const aberta = abertas.has(k)
      return (
        <div key={k}>
          <div className="ar-pasta" style={{ paddingLeft: nivel * 22 }}>
            <button type="button" disabled={!temFilhos} onClick={() => alternar(k)} aria-expanded={temFilhos ? aberta : undefined}>
              <i className={temFilhos ? '' : 'sem'} />
              <span><b>{nomeDe(p.p)}</b><Contagens n={p.n} /></span>
            </button>
            <span className="ar-tam">{tamanho(p.b)}</span>
            <Copiar texto={caminhoWindows(d, p.p)} />
          </div>
          {aberta && linhas(d, p.p, nivel + 1)}
        </div>
      )
    })
  }

  return (
    <MolduraVidro classe="ar" ativo="/armazenamento" rail={[...CAPA_GERAL.rail, ['/armazenamento', 'Armazenamento', DISCO]]} fundo="/video/timeline.webp"
      icone={DISCO} titulo="Armazenamento" sub="O que está guardado em cada disco">

      <section className="cv-panel ar-procura">
        <label htmlFor="ar-q" className="cv-h2">Onde está guardado</label>
        <input id="ar-q" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Ex.: Bruna Mauro, outubro, .drp" className="pv-campo" />
        {resultados ? (
          <>
            <p className="pv-nota">{resultados.length ? `${num(resultados.length)} ${resultados.length === 1 ? 'resultado' : 'resultados'}` : 'Nada encontrado. Tenta só um nome ou o mês.'}</p>
            <ul className="ar-lista">
              {resultados.slice(0, 300).map(r => (
                <li key={`${r.d.disco}|${r.p}`}>
                  <div className="ar-cab">
                    <div>
                      <p><b>{nomeDe(r.p)}</b> <span className={`pv-tag${r.pasta ? ' ouro' : ''}`}>{r.pasta ? 'Pasta' : 'Ficheiro'}</span></p>
                      <small>{[r.d.disco, ...(paiDe(r.p).split('/').filter(Boolean))].join(' › ')}</small>
                      {r.pasta && <Contagens n={r.pasta.n} />}
                    </div>
                    <div className="pv-bts"><span>{tamanho(r.b)}</span><Copiar texto={caminhoWindows(r.d, r.p)} /></div>
                  </div>
                </li>
              ))}
            </ul>
            {resultados.length > 300 && <p className="pv-nota">A mostrar os primeiros 300. Escreve mais uma palavra para afinar.</p>}
          </>
        ) : <p className="pv-nota">Escreve o nome dos noivos, a referência, o mês ou o nome de um ficheiro. A procura é feita em todos os discos.</p>}
      </section>

      {lidos === null && <p className="cv-panel cv-vazio mau">Não foi possível carregar os discos. Atualiza a página.</p>}
      {lidos && !discos.length && <p className="cv-panel cv-vazio">Ainda não há discos lidos. Liga um disco ao PC: aparece aqui em poucos minutos, pronto para carregares em Atualizar.</p>}

      <SemBackup discos={discos} />

      {discos.length > 0 && <h2 className="cv-h2 ar-tit">Discos<small>{discos.length}</small></h2>}
      <div className="ar-discos">
        {discos.map(d => {
          const usado = d.tamanho - d.livre
          const pct = d.tamanho ? Math.round((usado / d.tamanho) * 100) : 0
          const raiz = (filhos.get(`${d.disco}|`) ?? [])
          const n = raiz.reduce((a, p) => a.map((v, i) => v + p.n[i]) as Pasta['n'], [0, 0, 0, 0, 0] as Pasta['n'])
          const ativo = escolhido === d.disco
          const s = d.backups?.filter(e => e.estado === 'sem').length
          return (
            <section key={d.disco} className={`cv-panel ar-disco${ativo ? ' on' : ''}`}>
              <div className="ar-cab">
                <div>
                  <h3>{d.disco}</h3>
                  <small>Disco {d.letra} · {d.atualizado ? `lido a ${quando(d.atualizado)}` : 'ainda não lido'}</small>
                </div>
                <span className={`pv-tag${d.ligado ? ' bom' : ''}`}>{d.ligado ? 'Ligado ao PC' : 'Não ligado'}</span>
              </div>
              <div>
                <p className="ar-livre"><b>{tamanho(d.livre)}</b> livres de {tamanho(d.tamanho)}</p>
                <div className="pv-barra"><i className={pct >= 95 ? 'mau' : ''} style={{ width: `${pct}%` }} /></div>
                <small className={pct >= 95 ? 'mau' : ''}>{pct}% usado{pct >= 95 ? ', quase cheio' : ''}</small>
              </div>
              <Contagens n={n} />
              <ul>
                {d.repetidos && <li>{d.repetidos.n ? `${tamanho(d.repetidos.bytes)} em repetidos, ${num(d.repetidos.n)} cópias a mais` : 'Sem repetidos'}</li>}
                {s !== undefined && <li className={s ? 'mau' : ''}>{s ? `${num(s)} ${s === 1 ? 'casamento' : 'casamentos'} sem cópia de segurança` : 'Todos os casamentos com cópia'}</li>}
              </ul>
              <div className="pv-bts">
                <button type="button" onClick={() => escolher(d.disco)} aria-expanded={ativo} className="pv-bt ouro">{ativo ? 'Fechar conteúdo' : 'Ver o conteúdo'}</button>
                <BotaoAtualizar d={d} />
              </div>
            </section>
          )
        })}
      </div>

      {/* Conteúdo do disco escolhido: pastas de topo fechadas, abre-se uma a uma */}
      {discoEscolhido && (
        <section id="conteudo-disco" className="cv-panel ar-conteudo">
          <div className="ar-cab">
            <h2 className="cv-h2">{discoEscolhido.disco}<small>disco {discoEscolhido.letra}</small></h2>
            <button type="button" onClick={() => setEscolhido(null)} className="pv-bt">Fechar</button>
          </div>
          <div className="pv-bts ar-vistas">
            {([
              { k: 'conteudo', t: 'Conteúdo' },
              { k: 'repetidos', t: discoEscolhido.repetidos ? `Repetidos, ${tamanho(discoEscolhido.repetidos.bytes)}` : 'Repetidos' },
            ] as const).map(t => (
              <button key={t.k} type="button" onClick={() => setVista(t.k)} aria-pressed={vista === t.k} className={`cv-chip${vista === t.k ? ' on' : ''}`}>{t.t}</button>
            ))}
          </div>
          {!discoEscolhido.pastas.length
            ? <p className="pv-nota">Este disco ainda não foi lido. Carrega em Atualizar no cartão do disco.</p>
            : vista === 'conteudo'
              ? linhas(discoEscolhido, '', 0)
              : <VistaRepetidos key={discoEscolhido.disco} d={discoEscolhido} />}
        </section>
      )}

      <p className="pv-nota ar-rodape">
        A lista é uma fotografia do disco no momento em que foi lido. Para a pôr em dia, carrega em Atualizar com o disco ligado ao PC (o PC tem de estar ligado). Nada é lido sem carregares no botão: um disco novo ligado ao PC aparece aqui como ainda não lido. Os JPG, RAW e vídeos aparecem só contados em cada pasta.
      </p>
    </MolduraVidro>
  )
}
