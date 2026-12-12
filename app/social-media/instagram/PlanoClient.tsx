'use client'

import { useEffect, useMemo, useState } from 'react'
import { PLANO, POSTS, STORIES, STORIES_FICHEIROS, FACHADA, BLOCOS, METRICAS, contaDe, type Post, type Funil } from './_data/plano'
import { TelepontoBloco, textoDoGuiao } from './Teleponto'

// Séries que se publicam como colaboração com a conta da empresa
// onde sai cada publicação: campo `conta` do plano, ou colab pela série
const conta = contaDe
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const D = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)) }
const iso = (d: Date) => d.toISOString().slice(0, 10)
const CHAVE = 'rl-instagram-publicados'
const FUNIL: Record<Funil, { dias: string; mede: string }> = {
  alcance: { dias: 'segunda e quarta', mede: 'visualizações' },
  'conexão': { dias: 'quinta e sábado', mede: 'gostos e comentários' },
  'conversão': { dias: 'domingo', mede: 'respostas ao pedido (DATA, mensagens)' },
}
const maius = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const chaveDe = (p: Post) => `${p.data}-${p.serie}-${p.ep}`
const cls = (f: string) => f.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

// Miniatura que descarrega o ficheiro (imagem ou vídeo)
function Ficheiro({ f, i }: { f: string; i: number }) {
  return f.endsWith('.mp4')
    ? <a href={f} download className="ig-video"><video src={f} muted playsInline loop autoPlay preload="metadata" /><span>Descarregar vídeo</span></a>
    : <a href={f} download><img src={f} alt={`ficheiro ${i + 1}`} /></a>
}

export default function PlanoClient() {
  const [feitos, setFeitos] = useState<Record<string, boolean>>({})
  const [filtro, setFiltro] = useState<string | null>(null)
  const [hoje, setHoje] = useState('')
  const [copiado, setCopiado] = useState('')
  const [aba, setAba] = useState<'pub' | 'est'>('pub')
  const [abertos, setAbertos] = useState<Record<string, boolean>>({})

  useEffect(() => {
    try { setFeitos(JSON.parse(localStorage.getItem(CHAVE) || '{}')) } catch {}
    const n = new Date(); setHoje(iso(new Date(n.getTime() - n.getTimezoneOffset() * 60000)))
  }, [])
  const marca = (data: string, v: boolean) => {
    const f = { ...feitos, [data]: v }; setFeitos(f)
    try { localStorage.setItem(CHAVE, JSON.stringify(f)) } catch {}
  }
  const copiar = async (p: Post) => {
    try { await navigator.clipboard.writeText(p.legenda); setCopiado(p.data) } catch { setCopiado('erro') }
    setTimeout(() => setCopiado(''), 1500)
  }
  // abre a publicação (as outras ficam como estão) e desce até ela; limpa o filtro para ela estar na lista
  const ir = (data: string) => {
    const p = POSTS.find(x => x.data === data)
    if (!p) return
    setFiltro(null); setAbertos(a => ({ ...a, [chaveDe(p)]: true }))
    setTimeout(() => document.getElementById('p' + data)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  const feito = (p: Post) => !!p.publicado || !!feitos[p.data]
  const proximo = POSTS.find(p => hoje && p.data >= hoje && !p.publicado)
  const lista = POSTS.filter(p => !filtro || (filtro.startsWith('f:') ? p.apareces === filtro.slice(2) : filtro.startsWith('u:') ? p.funil === filtro.slice(2) : p.tipo === filtro))
  const n = (f: (p: Post) => boolean) => POSTS.filter(f).length
  const publicadas = n(feito)
  const resumo: [number, string][] = [
    [n(p => p.tipo === 'reel'), 'Reels'], [n(p => p.tipo === 'carrossel'), 'Carrosséis'],
    [n(p => p.tipo === 'foto'), 'Fotos'], [n(p => p.apareces === 'a falar'), 'A falar para a câmara'],
  ]

  // calendário por semanas (segunda a domingo), com separador de mês
  const celulas = useMemo(() => {
    // se houver 2 publicações no mesmo dia (feed + stories), o calendário mostra a primeira (a do feed)
    const byData = Object.fromEntries([...POSTS].reverse().map(p => [p.data, p]))
    const out: ({ tipo: 'mes'; m: number } | { tipo: 'vazio' } | { tipo: 'dia'; data: string; p?: Post })[] = []
    let cur = D(PLANO.inicio); const fim = D(PLANO.fim); let mes = -1
    while (cur <= fim) {
      if (cur.getUTCMonth() !== mes) {
        if (mes !== -1) { const ult = out.filter(c => c.tipo !== 'mes').length % 7; for (let k = ult ? 7 - ult : 0; k > 0; k--) out.push({ tipo: 'vazio' }) }
        mes = cur.getUTCMonth(); out.push({ tipo: 'mes', m: mes })
        for (let k = 0; k < (cur.getUTCDay() + 6) % 7; k++) out.push({ tipo: 'vazio' })
      }
      const k = iso(cur); out.push({ tipo: 'dia', data: k, p: byData[k] })
      cur = new Date(cur.getTime() + 864e5)
    }
    return out
  }, [])

  return (
    <>
      <header className="cv-top">
        <div className="cv-brand">
          <span className="cv-logo">◉</span>
          <div>
            <h1>Instagram</h1>
            <p><b>@rui_goncalves_rl</b></p>
          </div>
        </div>
        <div className="cv-sp" />
        <div className="cv-anos" role="group" aria-label="O que ver">
          <button type="button" className={aba === 'pub' ? 'on' : ''} aria-pressed={aba === 'pub'} onClick={() => setAba('pub')}>Publicações</button>
          <button type="button" className={aba === 'est' ? 'on' : ''} aria-pressed={aba === 'est'} onClick={() => setAba('est')}>Estratégia</button>
        </div>
      </header>

      {aba === 'pub' && <>
      <div className="ig-topo">
        {proximo && (
          <button type="button" className="ig-hoje" onClick={() => ir(proximo.data)}>
            <span className="ig-hoje-k">{proximo.data === hoje ? 'Hoje' : 'A seguir'}</span>
            <b>{proximo.titulo}</b>
            <span>{D(proximo.data).getUTCDate()} de {MESES[D(proximo.data).getUTCMonth()]} · {proximo.tipo}{proximo.pronto && ' · já está feito'}</span>
          </button>
        )}
        <div className="cv-panel ig-numeros">
          <div className="ig-total">
            <p className="cv-tl">Já publicadas</p>
            <p className="cv-tv">{publicadas} <small>de {POSTS.length}</small></p>
            <div className="cv-bar"><i style={{ width: `${publicadas / POSTS.length * 100}%` }} /></div>
          </div>
          {resumo.map(([q, t]) => <div key={t} className="cv-tile"><p className="cv-tl">{t}</p><p className="cv-tv">{q}</p></div>)}
        </div>
      </div>

      <section className="cv-panel">
        <div className="ig-cab">
          <h2>Calendário</h2>
          <p className="ig-chave">
            {(Object.keys(FUNIL) as Funil[]).map(k => <span key={k}><i className={'fu-' + cls(k)} />{maius(k)}</span>)}
            <span><i className="rl" />Só na conta da RL</span>
          </p>
        </div>
        <div className="ig-cal">
          {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(d => <div key={d} className="ig-cal-h">{d}</div>)}
          {celulas.map((c, i) => c.tipo === 'mes' ? <div key={i} className="ig-cal-mes">{maius(MESES[c.m])}</div>
            : c.tipo === 'vazio' ? <div key={i} className="ig-d vazio" />
            : c.p ? <button type="button" key={i} title={c.p.titulo} className={`ig-d post ${c.data === hoje ? 'hj' : ''} ${feito(c.p) ? 'feito' : ''} fu-${cls(c.p.funil)} ct-${conta(c.p)}`} onClick={() => ir(c.data)}>
                <span className="n">{D(c.data).getUTCDate()}{c.data === hoje && ' · hoje'}</span>
                <span className="ic">{maius(c.p.tipo)}{conta(c.p) === 'empresa' ? ' · RL' : conta(c.p) === 'colab' ? ' · colab' : ''}</span>
                <span className="ti">{c.p.titulo}</span>
              </button>
            : <div key={i} className={`ig-d ${c.data === hoje ? 'hj' : ''}`}><span className="n">{D(c.data).getUTCDate()}{c.data === hoje && ' · hoje'}</span></div>)}
        </div>
      </section>

      <nav className="cv-filtros" aria-label="Filtrar publicações">
        {([[null, 'Tudo'], ['reel', 'Reels'], ['carrossel', 'Carrosséis'], ['foto', 'Fotos'], ['f:a falar', 'Em que falo'], ['f:voz off', 'Voz off'], ['f:não', 'Sem aparecer'], ['u:alcance', 'Alcance'], ['u:conexão', 'Conexão'], ['u:conversão', 'Conversão']] as [string | null, string][]).map(([k, t]) =>
          <button key={t} type="button" aria-pressed={filtro === k} className={`cv-chip ${filtro === k ? 'on' : ''}`} onClick={() => setFiltro(k)}>{t}</button>)}
        <span className="ig-conta">{lista.length} {lista.length === 1 ? 'publicação' : 'publicações'}</span>
      </nav>

      {lista.map(p => {
        const d = D(p.data), k = chaveDe(p), aberto = !!abertos[k]
        return (
          <article key={k} id={'p' + p.data} className={`cv-panel ig-post fu-${cls(p.funil)} ${feito(p) ? 'feito' : ''} ${aberto ? 'aberto' : ''}`}>
            <button type="button" className="ig-linha" aria-expanded={aberto} onClick={() => setAbertos(a => ({ ...a, [k]: !aberto }))}>
              <span className="ig-data"><b>{d.getUTCDate()}</b><small>{SEMANA[d.getUTCDay()]} · {MESES[d.getUTCMonth()].slice(0, 3)}</small></span>
              <span className="ig-tit">
                <b>{p.titulo}</b>
                <small>{maius(p.tipo)} · {maius(p.funil)} · {p.apareces === 'não' ? 'não apareces' : p.apareces}{conta(p) === 'colab' ? ' · colab com a RL' : conta(p) === 'empresa' ? ' · só na conta da RL' : ''}</small>
              </span>
              {feito(p) ? <span className="ig-est ok">Publicado</span> : p.pronto ? <span className="ig-est pronto">Pronto</span> : p.sugestao ? <span className="ig-est">Sugestão</span> : null}
              <i aria-hidden>→</i>
            </button>
            {aberto && <div className="ig-dentro">
              <p className="ig-serie">{[p.serie, p.ep, p.duracao].filter(Boolean).join(' · ')}</p>
              {p.publicado && <p className="ig-pub"><a href={p.publicado.url} target="_blank" rel="noreferrer">Ver no Instagram ↗</a> · {p.publicado.gostos} gostos · {p.publicado.comentarios} comentários{p.nota && <><br /><span>{p.nota}</span></>}</p>}
              {!p.publicado && <>
              <p className="ig-gancho">{p.gancho}</p>
              <div className="ig-bloco"><h5>{p.tipo === 'carrossel' ? 'Slides' : p.tipo === 'foto' ? 'Texto' : 'O que dizes e o que se vê'}</h5><ol>{p.guiao.map((g, i) => <li key={i}>{g}</li>)}</ol></div>
              {p.ficheiros && (
                <div className="ig-bloco"><h5>Imagens prontas</h5>
                  <div className="ig-fich">{p.ficheiros.map((f, i) => <Ficheiro key={f} f={f} i={i} />)}</div>
                </div>
              )}
              <div className="ig-duas">
                <div className="ig-bloco"><h5>Imagem</h5><p>{p.visual}</p></div>
                <div className="ig-bloco"><h5>Stories do dia</h5><p>{p.stories}</p>
                  {p.storiesFicheiros && <div className="ig-st">{p.storiesFicheiros.map((f, i) => <Ficheiro key={f} f={f} i={i} />)}</div>}
                </div>
              </div>
              <div className="ig-bloco"><h5>Legenda</h5>
                <div className="ig-leg"><button type="button" onClick={() => copiar(p)}>{copiado === p.data ? 'Copiado ✓' : 'Copiar'}</button>{p.legenda}</div>
              </div>
              <div className="ig-duas">
                <div className="ig-bloco"><h5>Fecho</h5><p>{p.cta}</p></div>
                {p.nota && <div className="ig-bloco"><h5>Nota</h5><p>{p.nota}</p></div>}
              </div>
              {p.referencia && <div className="ig-bloco"><h5>Ideia tirada de</h5><p><a href={p.referencia.url} target="_blank" rel="noreferrer">{p.referencia.nome} ↗</a></p></div>}
              <label className="ig-feito"><input type="checkbox" checked={!!feitos[p.data]} onChange={e => marca(p.data, e.target.checked)} /> Já publiquei</label>
              {(p.apareces === 'a falar' || p.apareces === 'voz off') &&
                <TelepontoBloco chave={p.data + '-' + p.serie + '-' + p.ep} titulo={p.titulo} inicial={textoDoGuiao(p.guiao)} />}
              </>}
            </div>}
          </article>
        )
      })}

      </>}

      {aba === 'est' && <div className="ig-est-grelha">
        <section className="cv-panel larga">
          <h2>O plano</h2>
          <p className="ig-nota">{PLANO.ideia}</p>
          <div className="ig-fun">{(Object.keys(FUNIL) as Funil[]).map(k => (
            <div key={k} className={'cv-tile fu-' + cls(k)}><b>{maius(k)}</b><span>{maius(FUNIL[k].dias)}</span><small>Mede-se em {FUNIL[k].mede}</small></div>))}</div>
          <p className="ig-nota">Não ensinar, contar. As pessoas estão aqui para se ligarem, rir, validar ou discordar de opiniões e ouvir «eu fiz isto e aprendi aquilo». Não estão para aulas, informação densa ou «faz isto».</p>
          <p className="ig-nota">Nas publicações: «a falar» é cara e voz, «voz off» só a tua voz, «não apareces» só imagens e texto, «em foto» numa fotografia. «Colab» sai em colaboração com a @rlphoto_fotografia.video e «só na conta da RL» sai apenas lá.</p>
        </section>

        <section className="cv-panel larga">
          <h2>A tua fachada</h2>
          <p className="ig-nota">O perfil é a montra: quem entra decide em segundos se fica. Lido do teu perfil a 29 de novembro.</p>
          <div className="ig-fach">{FACHADA.map(f => (
            <div key={f.item} className="cv-tile">
              <div className="ig-fa-t"><b>{f.item}</b><span className={'ig-est ' + (f.estado === 'ok' ? 'ok' : f.estado === 'falta' ? 'falta' : '')}>{f.estado === 'ok' ? 'Feito' : f.estado === 'meio' ? 'A melhorar' : 'Falta'}</span></div>
              <p className="ag">{f.agora}</p><p>{f.fazer}</p>
            </div>))}</div>
        </section>

        <section className="cv-panel">
          <h2>Blocos de produção</h2>
          <dl className="ig-dl">{BLOCOS.map(([d, t]) => <div key={d}><dt>{d}</dt><dd>{t}</dd></div>)}</dl>
        </section>
        <section className="cv-panel">
          <h2>Dias de gravação</h2>
          <dl className="ig-dl">{PLANO.gravacoes.map(([q, o]) => <div key={q}><dt>{q}</dt><dd>{o}</dd></div>)}</dl>
        </section>
        <section className="cv-panel">
          <h2>Métricas, no dia 1 de cada mês</h2>
          <div className="ig-base">{METRICAS.base.map(([q, t]) => <div key={t} className="cv-tile"><p className="cv-tv">{q}</p><p className="cv-ts">{maius(t)}</p></div>)}</div>
          <p className="ig-nota">Ponto de partida a 29 de novembro. Próxima: {METRICAS.proxima}</p>
          <ul className="ig-medir">{METRICAS.medir.map(m => <li key={m}>{m}</li>)}</ul>
        </section>
        <section className="cv-panel">
          <h2>Stories fixas da semana</h2>
          <dl className="ig-dl">{STORIES.map(([q, o]) => <div key={q}><dt>{q}</dt><dd>{o}
            {STORIES_FICHEIROS[q] && <span className="ig-st">{STORIES_FICHEIROS[q].map((f, i) => <Ficheiro key={f} f={f} i={i} />)}</span>}</dd></div>)}</dl>
        </section>
      </div>}
    </>
  )
}
