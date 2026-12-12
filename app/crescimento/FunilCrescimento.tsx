'use client'

import { useState } from 'react'
import Link from 'next/link'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import '../crm/crm-vidro.css'

/* Funil em gravata-borboleta aplicado à RL PhotoVideo.
   Esquerda: tudo antes do dia (conquistar, fechar e preparar, com o pré-wedding).
   Centro: o dia do casamento, a experiência.
   Direita: depois do dia (entregar, fidelizar, recomendar, embaixadores). */

type Estado = 'feito' | 'parte' | 'falta'
type Fase = {
  n: number
  nome: string
  en: string
  lado: 'esq' | 'dir'
  objetivo: string
  naRL: string[]
  ferramentas: { label: string; href: string }[]
  medir: string[]
  falta?: string[]
  estado: Estado
  // Momentos-chave desta fase: vendas extra (pré-wedding, Trash the Dress) e pedido da NSC
  extras?: { etiqueta: string; marca: string; titulo: string; texto: string; quando: string; link: { label: string; href: string; externo?: boolean } }[]
}

const FASES: Fase[] = [
  {
    n: 1, nome: 'Atrair', en: 'Attract', lado: 'esq', estado: 'feito',
    objetivo: 'Os casais descobrem a RL pela primeira vez.',
    naRL: ['Instagram e blog com casamentos reais', 'Site e filmes no Vimeo', 'Parcerias com quintas: Quinta Lagus Resort e Quinta dos Plátanos', 'Convidados que nos viram a trabalhar'],
    ferramentas: [{ label: 'Comunicação', href: '/social-media' }, { label: 'Redes', href: '/redes' }],
    medir: ['Leads por mês', 'Origem de cada lead (Instagram, site, recomendação, quinta parceira)', 'Leads vindas de cada quinta parceira'],
  },
  {
    n: 2, nome: 'Nutrir', en: 'Nurture', lado: 'esq', estado: 'feito',
    objetivo: 'Ganham confiança antes de pedirem orçamento.',
    naRL: ['Newsletter com histórias e dicas', 'Portefólio, filmes e testemunhos', 'Resposta rápida e próxima no primeiro contacto'],
    ferramentas: [{ label: 'Newsletter', href: '/newsletter-admin' }, { label: 'Comunicação', href: '/social-media' }],
    medir: ['Subscritores da newsletter', 'Taxa de abertura', 'Tempo até à primeira resposta'],
  },
  {
    n: 3, nome: 'Converter', en: 'Convert', lado: 'esq', estado: 'feito',
    objetivo: 'Pedem orçamento, reunimos e enviamos a proposta.',
    naRL: ['Briefing da nova lead', 'Reunião (Meet ou presencial)', 'Proposta no portal da lead', 'Follow up por WhatsApp aos 3 e 8 dias'],
    ferramentas: [{ label: 'CRM', href: '/crm' }, { label: 'Follow Up', href: '/crm/follow-up' }, { label: 'Briefing nova lead', href: '/nova-lead' }],
    medir: ['Leads → reunião', 'Reunião → proposta', 'Motivos de "não fechou"'],
  },
  {
    n: 4, nome: 'Fechar', en: 'Engage', lado: 'esq', estado: 'feito',
    objetivo: 'Assinam o contrato e pagam o sinal.',
    naRL: ['Dados para contrato CPS', 'Plano de pagamentos', 'Boas-vindas e acesso ao portal dos noivos'],
    ferramentas: [{ label: 'Contrato CPS', href: '/contrato-cps' }, { label: 'Pagamentos', href: '/financas' }],
    medir: ['Proposta → contrato (%)', 'Dias entre a lead e o contrato'],
  },
  {
    n: 5, nome: 'Preparar', en: 'Adopter', lado: 'esq', estado: 'feito',
    objetivo: 'Preparamos o grande dia com os noivos e vendemos o extra.',
    naRL: ['Portal dos noivos com as 11 sub-páginas', 'Proposta de pré-wedding 60 dias antes do casamento', 'Briefing pré-casamento e reunião de preparação', 'Pré-wedding (quando o compram)'],
    ferramentas: [{ label: 'Portais', href: '/portais-clientes' }, { label: 'Casamentos', href: '/casamentos' }],
    medir: ['Casais que compram o pré-wedding depois da proposta (%)', 'Briefings preenchidos', 'Reuniões de preparação marcadas'],
    extras: [{
      etiqueta: 'Venda extra', marca: '+ extra',
      titulo: 'Pré-wedding aos 60 dias',
      quando: '60 dias antes do casamento',
      texto: 'Os noivos já confiam em nós e o casamento está perto: é o melhor momento para um extra. Sai uma mensagem com a página de pré-wedding do site para fecharem mais um serviço. Liga-se na ficha de cada evento (Proposta de Pré-Wedding) e sai sozinha.',
      link: { label: 'Página de pré-wedding do site', href: 'https://rlphotovideo.pt/pre-wedding-entrada', externo: true },
    }],
  },
  {
    n: 6, nome: 'Entregar', en: 'Adopter', lado: 'dir', estado: 'parte',
    objetivo: 'Recebem tudo a tempo e com a qualidade que esperavam.',
    naRL: ['Galeria online em 7 dias', 'Fotos para seleção em 30 dias', 'Álbum e filme', 'Estado das Entregas sempre visível no portal'],
    ferramentas: [{ label: 'Fotografia', href: '/edicao-fotografia' }, { label: 'Álbuns', href: '/edicao-fotografia/albuns' }, { label: 'Casamentos', href: '/casamentos' }],
    medir: ['Entregas dentro do prazo (%)', 'Dias até à galeria e ao filme', 'NSC: nota média e % de casais com 4 ou 5 estrelas'],
    falta: ['Pedido automático da NSC depois da última entrega'],
    extras: [{
      etiqueta: 'Pedir a NSC', marca: '★ NSC',
      titulo: 'Nota de Satisfação do Cliente',
      quando: 'Depois da última entrega (filme ou álbum)',
      texto: 'É quando os noivos já viveram tudo, do primeiro contacto à última entrega. Enviamos o link da Área SAT do portal (1 a 5 estrelas e um comentário). Quem dá 4 ou 5 estrelas segue logo para o pedido de review no Google (fase 08 · Recomendar). Quem dá menos, ligamos para perceber o que falhou.',
      link: { label: 'Portais · Área SAT', href: '/portais-clientes' },
    }],
  },
  {
    n: 7, nome: 'Fidelizar', en: 'Loyalist', lado: 'dir', estado: 'parte',
    objetivo: 'Voltam a escolher-nos para os momentos seguintes.',
    naRL: ['Trash the Dress no 1.º aniversário de casamento', 'Batizados dos filhos', 'Sessões de família e aniversários'],
    ferramentas: [{ label: 'Orçamento Serviço', href: '/orcamento-servico' }, { label: 'Batizados', href: '/portal-batizado' }, { label: 'CRM', href: '/crm' }],
    medir: ['Casais que compram o Trash the Dress (%)', 'Clientes que voltam (batizado, família)'],
    falta: ['Proposta de Trash the Dress enviada no 1.º aniversário de casamento', 'Convite a antigos noivos para batizado ou sessão de família'],
    extras: [{
      etiqueta: 'Venda extra', marca: '+ extra',
      titulo: 'Trash the Dress',
      quando: '1.º aniversário de casamento',
      texto: 'Depois de todas as entregas, quando fazem um ano de casados, enviamos a proposta da sessão Trash the Dress (fotografia e vídeo): uma forma de celebrar o aniversário e voltar a vestir o vestido. É também o momento de nos lembrarem para o que vem a seguir (batizado, família). A sessão é marcada durante a semana, como diz o contrato.',
      link: { label: 'Orçamento Serviço', href: '/orcamento-servico' },
    }],
  },
  {
    n: 8, nome: 'Recomendar', en: 'Advocate', lado: 'dir', estado: 'parte',
    objetivo: 'Ficam tão satisfeitos que falam de nós.',
    naRL: ['Área de satisfação no portal (DAR SATISFAÇÃO)', 'Filme e álbum partilhados com a família'],
    ferramentas: [{ label: 'Portais · Satisfação', href: '/portais-clientes' }],
    medir: ['NSC (nota média e % de 4 ou 5 estrelas)', 'Número de reviews no Google'],
    falta: ['Pedido de review no Google, automático, depois da entrega do filme ou do álbum'],
  },
  {
    n: 9, nome: 'Embaixador', en: 'Brand Ambassador', lado: 'dir', estado: 'falta',
    objetivo: 'Trazem-nos novos casais.',
    naRL: ['Fotos dos convidados levam a marca RL a quem esteve no casamento'],
    ferramentas: [{ label: 'Fotos Convidados', href: '/galeria-convidados' }],
    medir: ['Leads que vieram por recomendação', 'Casais que recomendaram alguém'],
    falta: ['Pergunta "Quem vos recomendou?" no CRM, ligada ao casal que recomendou', 'Agradecimento ou oferta a quem recomenda', 'Novas parcerias com quintas e wedding planners (além da Lagus Resort e dos Plátanos)'],
  },
]

const ESTADOS: Record<Estado, { t: string; cor: string }> = {
  feito: { t: 'Já temos', cor: '#9db58b' },
  parte: { t: 'Em parte', cor: '#d8be93' },
  falta: { t: 'Por fazer', cor: '#d8a59b' },
}

const PASSOS = [
  { t: 'Pedido de review', d: 'Depois da entrega do filme ou do álbum, uma mensagem com o link direto para a review no Google. É a forma mais barata de chegar a novos casais.', fase: 8 },
  { t: 'Origem das leads', d: 'Registar no CRM de onde veio cada lead e quem a recomendou. Mostra quais os canais que realmente trazem casamentos.', fase: 9 },
  { t: 'Voltar a ser cliente', d: 'Um ano depois do casamento, convite para uma sessão de família ou para o batizado. O casal já confia em nós.', fase: 7 },
]

/* ── Geometria da gravata (viewBox 1000 × 440) ───────────────────── */
const W = 1000, H = 440, CX = 500, CY = 220
const NECK = 52           // meia-altura no nó
const OPEN = 190          // meia-altura nas pontas
const X0 = 30, XN = 430   // lado esquerdo: da ponta ao nó
// meia-altura ao longo do lado esquerdo (t = 0 na ponta, 1 no nó), com curva suave
const meia = (t: number) => NECK + (OPEN - NECK) * Math.pow(1 - t, 1.6)
// 1 casa decimal: evita diferenças de arredondamento entre servidor e browser (hidratação)
const r1 = (v: number) => Math.round(v * 10) / 10

// Fases de cada lado (esquerda 5, direita 4)
const N_ESQ = FASES.filter(f => f.lado === 'esq').length
const N_DIR = FASES.filter(f => f.lado === 'dir').length
const nLado = (lado: 'esq' | 'dir') => (lado === 'esq' ? N_ESQ : N_DIR)

function segmento(i: number, lado: 'esq' | 'dir') {
  const n = nLado(lado)
  const t0 = i / n, t1 = (i + 1) / n
  const pts = (a: number, b: number, topo: boolean) => {
    const out: string[] = []
    for (let k = 0; k <= 12; k++) {
      const t = a + (b - a) * (k / 12)
      const x = X0 + (XN - X0) * t
      const y = CY + (topo ? -1 : 1) * meia(t)
      out.push(`${r1(lado === 'esq' ? x : W - x)},${r1(y)}`)
    }
    return out
  }
  const topo = pts(t0, t1, true)
  const baixo = pts(t1, t0, false)
  return `M${topo.join(' L')} L${baixo.join(' L')} Z`
}
// centro horizontal de cada segmento (para a etiqueta)
const centroX = (i: number, lado: 'esq' | 'dir') => {
  const x = X0 + (XN - X0) * ((i + 0.5) / nLado(lado))
  return r1(lado === 'esq' ? x : W - x)
}

// Barra da esquerda desta página (Marketing)
const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/crescimento', 'Funil de Crescimento', 'M4 5l8 5 8-5v14l-8-5-8 5z'],
  ['/social-media', 'Comunicação', 'M4 10v4h3l7 4V6l-7 4H4zM17.5 9a4 4 0 010 6'],
  ['/redes', 'Redes', 'M7 3h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7a4 4 0 014-4zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  ['/newsletter-admin', 'Newsletter', 'M4 6h16v12H4zM4 7l8 6 8-6'],
  ['/crm', 'CRM', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/crm/follow-up', 'Follow Up', 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z'],
  ['/crm/stats', 'Estatísticas', 'M4 20h16M7 16V10M12 16V5M17 16v-4'],
]

export default function FunilCrescimento() {
  const [sel, setSel] = useState(1)
  const fase = FASES.find(f => f.n === sel)!
  const est = ESTADOS[fase.estado]
  const porEstado = (e: Estado) => FASES.filter(f => f.estado === e)
  const emFalta = FASES.reduce((n, f) => n + (f.falta?.length ?? 0), 0)

  return (
    <main className="crm-v cr">
      <div className="cv-fundo" aria-hidden />
      <RailCrm ativo="/crescimento" itens={RAIL} />

      <div className="cv-wrap">
        {/* ── TOPO ── */}
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">✳</span>
            <div>
              <h1>Funil de crescimento</h1>
              <p>Estratégia · <b>Crescimento</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <Link href="/secao/490653af-115b-4a9b-9d88-902c1a60f9c1" className="cv-btn">‹ Voltar ao menu</Link>
          <div className="cv-user"><span>RM</span><div><b>Rui M.</b><small>RL Photo.Video</small></div></div>
        </header>

        {/* ── Ideia do funil e ponto de situação ── */}
        <section className="cv-panel cr-intro">
          <p>
            <b>Um casamento compra-se uma vez, mas um casal feliz traz outros.</b> À esquerda está tudo o que acontece antes do dia:
            conquistar o casal, fechar o contrato e preparar o casamento, com o pré-wedding como extra. No centro está o dia do
            casamento, a experiência. À direita, depois do dia, essa experiência transforma-se em recomendações e em novos casais.
          </p>
          <div className="cv-tiles">
            {(Object.keys(ESTADOS) as Estado[]).map(k => (
              <div key={k} className="cv-tile">
                <p className="cv-tl cv-ponto"><i style={{ background: ESTADOS[k].cor }} />{ESTADOS[k].t}</p>
                <p className="cv-tv" style={{ color: ESTADOS[k].cor }}>{porEstado(k).length}<small> /{FASES.length} fases</small></p>
                <p className="cv-ts" title={porEstado(k).map(f => f.nome).join(', ')}>{porEstado(k).map(f => f.nome).join(', ')}</p>
              </div>
            ))}
            <div className="cv-tile">
              <p className="cv-tl">Ainda falta</p>
              <p className="cv-tv">{emFalta}<small> ações</small></p>
              <p className="cv-ts">para ter o funil completo</p>
            </div>
          </div>
        </section>

        <div className="cr-grid">
          {/* ── Gravata-borboleta ── */}
          <section className="cv-panel cr-gravata">
            <div className="cr-lados">
              <span>Antes do dia</span>
              <span>Depois do dia</span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="cr-svg" role="group" aria-label="Fases do funil de crescimento">
              <defs>
                <radialGradient id="crNo" cx="50%" cy="45%" r="60%">
                  <stop offset="0%" stopColor="#2f261b" />
                  <stop offset="100%" stopColor="#120f0b" />
                </radialGradient>
                <linearGradient id="crOn" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ecdcbc" />
                  <stop offset="100%" stopColor="#cfb183" />
                </linearGradient>
              </defs>

              {FASES.map(f => {
                // i conta da ponta (0) para o nó: à direita a primeira fase depois do dia fica junto ao nó
                const i = f.lado === 'esq' ? f.n - 1 : N_ESQ + N_DIR - f.n
                const nl = nLado(f.lado)
                // Mais intenso junto ao nó, como na gravata original
                const perto = (i / (nl - 1)) * 3
                const on = f.n === sel
                const x = centroX(i, f.lado)
                const m = meia((i + 0.5) / nl)
                return (
                  <g key={f.n} className={`cr-seg${on ? ' on' : ''}`} onClick={() => setSel(f.n)}
                    role="button" tabIndex={0} aria-pressed={on} aria-label={`${f.n}. ${f.nome}`}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(f.n) } }}>
                    <path d={segmento(i, f.lado)}
                      fill={on ? 'url(#crOn)' : `rgba(216,190,147,${(0.07 + perto * 0.04).toFixed(3)})`}
                      stroke={on ? '#efe2c8' : 'rgba(216,190,147,.28)'} strokeWidth={1} />
                    <text x={x} y={CY} className="cr-seg-t" transform={`rotate(-90 ${x} ${CY})`} textAnchor="middle" dominantBaseline="middle">{f.nome}</text>
                    <text x={x} y={r1(CY - m - 18)} className="cr-seg-n" textAnchor="middle">{String(f.n).padStart(2, '0')}</text>
                    <circle cx={x} cy={r1(CY + m + 18)} r={4.4} fill={ESTADOS[f.estado].cor} />
                    {(f.extras ?? []).map((e, k) => (
                      <text key={k} x={x} y={r1(CY + m + 42 + k * 16)} textAnchor="middle" className="cr-seg-x">{e.marca}</text>
                    ))}
                  </g>
                )
              })}

              {/* Nó: o dia do casamento, a experiência */}
              <g>
                <circle cx={CX} cy={CY} r={70} fill="url(#crNo)" stroke="#d8be93" strokeWidth={1.2} />
                <circle cx={CX} cy={CY} r={82} fill="none" stroke="rgba(216,190,147,.45)" strokeWidth={1} strokeDasharray="3 6" className="cr-orbita" />
                <text x={CX} y={CY - 22} textAnchor="middle" className="cr-no-t1">A experiência</text>
                <text x={CX} y={CY + 9} textAnchor="middle" className="cr-no-t2">O dia</text>
                <text x={CX} y={CY + 30} textAnchor="middle" className="cr-no-t3">aprender · mudar</text>
                <text x={CX} y={CY + 44} textAnchor="middle" className="cr-no-t3">melhorar</text>
              </g>

              {/* Otimizar: seta por baixo */}
              <path d={`M${X0 + 20},${H - 12} Q${CX},${H + 28} ${W - X0 - 20},${H - 12}`} fill="none" stroke="rgba(216,190,147,.35)" strokeWidth={1} strokeDasharray="2 5" />
              <text x={CX} y={H - 8} textAnchor="middle" className="cr-otimizar">otimizar cada passagem</text>
            </svg>

            <div className="cr-legenda">
              {(Object.keys(ESTADOS) as Estado[]).map(k => (
                <span key={k} className="cv-ponto"><i style={{ background: ESTADOS[k].cor }} />{ESTADOS[k].t}</span>
              ))}
              <span className="cr-dica">Carrega numa fase para ver o detalhe</span>
            </div>

            {/* Fases em lista (telemóvel e navegação rápida) */}
            <nav className="cr-chips" aria-label="Fases">
              {FASES.map(f => (
                <button key={f.n} type="button" className={`cv-chip${f.n === sel ? ' on' : ''}`} onClick={() => setSel(f.n)}>
                  {String(f.n).padStart(2, '0')} {f.nome}
                </button>
              ))}
            </nav>
          </section>

          {/* ── Detalhe da fase ── */}
          <section key={fase.n} className="cv-panel cr-detalhe">
            <div className="cr-det-topo">
              <span className="cr-num">{String(fase.n).padStart(2, '0')}</span>
              <div>
                <p className="cr-meta">{fase.lado === 'esq' ? 'Antes do dia' : 'Depois do dia'} · {fase.en}</p>
                <h2>{fase.nome}</h2>
              </div>
              <span className="cr-estado" style={{ color: est.cor, borderColor: est.cor }}>{est.t}</span>
            </div>
            <p className="cr-obj">{fase.objetivo}</p>

            <div className="cr-duas">
              <div className="cv-tile">
                <p className="cr-l">Na RL</p>
                <ul>{fase.naRL.map(x => <li key={x}>{x}</li>)}</ul>
              </div>
              <div className="cv-tile">
                <p className="cr-l">O que medir</p>
                <ul>{fase.medir.map(x => <li key={x}>{x}</li>)}</ul>
              </div>
            </div>

            <p className="cr-l cr-l-solto">Ferramentas</p>
            <div className="cr-links">
              {fase.ferramentas.map(l => (
                <Link key={l.href + l.label} href={l.href} className="cr-link">{l.label} <span>→</span></Link>
              ))}
            </div>

            {(fase.extras ?? []).map(x => (
              <div key={x.titulo} className="cr-extra">
                <div className="cr-extra-topo">
                  <p className="cr-l">{x.etiqueta}</p>
                  <span>{x.quando}</span>
                </div>
                <h3>{x.titulo}</h3>
                <p className="cr-extra-d">{x.texto}</p>
                {x.link.externo ? (
                  <a href={x.link.href} target="_blank" rel="noopener noreferrer" className="cr-link">{x.link.label} <span>↗</span></a>
                ) : (
                  <Link href={x.link.href} className="cr-link">{x.link.label} <span>→</span></Link>
                )}
              </div>
            ))}

            {fase.falta && (
              <div className="cr-falta">
                <p className="cr-l">Ainda falta</p>
                <ul>{fase.falta.map(x => <li key={x}>{x}</li>)}</ul>
              </div>
            )}

            <div className="cr-nav">
              <button type="button" className="cv-chip" disabled={sel === 1} onClick={() => setSel(s => Math.max(1, s - 1))}>‹ Anterior</button>
              <button type="button" className="cv-chip" disabled={sel === FASES.length} onClick={() => setSel(s => Math.min(FASES.length, s + 1))}>Seguinte ›</button>
            </div>
          </section>
        </div>

        {/* ── Próximos passos ── */}
        <section className="cv-panel">
          <div className="cv-ph">
            <h2>Onde está o crescimento mais barato</h2>
            <span className="cv-sub">Próximos passos recomendados</span>
          </div>
          <div className="cr-passos">
            {PASSOS.map((p, i) => (
              <button key={p.t} type="button" className="cr-passo" onClick={() => { setSel(p.fase); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                <span className="cr-num">{String(i + 1).padStart(2, '0')}</span>
                <b>{p.t}</b>
                <span className="cr-passo-d">{p.d}</span>
                <span className="cr-meta">Fase {String(p.fase).padStart(2, '0')} · {FASES[p.fase - 1].nome}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
