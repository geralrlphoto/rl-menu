'use client'

import SolicitarIbanBtn from '@/app/components/SolicitarIbanBtn'
import { nomeNoivos } from '@/lib/crm'
import React, { useEffect, useState, useCallback, useRef, Suspense } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { NotionBlocks, plainText, richText, type Block } from '../NotionRenderer'
import { carregarNavPortal } from '@/lib/portalNav'
import { BlocosComPrevisao } from '../atmosphere/PrevisaoIPMA'
import BlockEditor from '../BlockEditor'
import BriefingExtensions, { type BriefingExt, BotaoPartilhar } from './BriefingExtensions'
import BriefingPartilha from '../../p/[token]/BriefingPartilha'
import '../atmosphere/atmosphere.css'
import { PortalShell, SidebarCouple, SidebarNav, SidebarMiniCountdown, CaixaBloqueio, useTemaRL, type SidebarNavItem } from '../atmosphere/PortalShell'
import { PagamentosRL } from '../atmosphere/PagamentosRL'
import { FilmeRL, type VideoRL } from '../atmosphere/FilmeRL'
import { linkDescarregar } from '@/lib/linkDescarregar'
import { FilmeRoda } from '../atmosphere/FilmeRoda'
import { FilmeCinema } from '../atmosphere/FilmeCinema'
import { BriefingTopoRL } from '../atmosphere/BriefingTopoRL'
import { SatisfacaoRL } from '../atmosphere/SatisfacaoRL'
import { CronogramaRL, type EtapaRL } from '../atmosphere/CronogramaRL'
import { ContratoView } from '../atmosphere/ContratoView'
import { portalBloqueado, paginaSempreAberta, emFalta, adjudicacaoPaga } from '@/lib/portalBloqueio'
import { PreWeddingView, DEFAULT_CENARIOS, DEFAULT_INTRO, type PwSection, type PwIntro, type PwCenario } from '../atmosphere/PreWeddingView'
import ChatAtendimento from '@/app/components/ChatAtendimento'
import { AtendimentoThread } from '../atmosphere/AtendimentoThread'
import { NoivosNotificationsBell } from '../atmosphere/NoivosNotificationsBell'
import { FotografiasView, type FotografiasCard } from '../atmosphere/FotografiasView'
import { FotosRoda } from '../atmosphere/FotosRoda'
import { FORM_SELECAO_FOTOS_URL, linkSelecaoFotos, linkSelecaoFotosDoPortal } from '@/lib/links'

// ── Hero "O vosso filme está pronto" ─────────────────────────────────────────
const MESES_PT = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

/** "15/09/2026" ou "2026-09-15" -> "15 de Setembro de 2026" */
function dataPorExtenso(v?: string | null): string {
  if (!v) return ''
  const br = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (br) return `${Number(br[1])} de ${MESES_PT[Number(br[2]) - 1] ?? ''} de ${br[3]}`
  const iso = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (iso) return `${Number(iso[3])} de ${MESES_PT[Number(iso[2]) - 1] ?? ''} de ${iso[1]}`
  return v
}

/** "ANA " -> "Ana" (os nomes vêm em maiúsculas das definições do portal) */
function capitalizarNome(v?: string | null): string {
  return (v ?? '').trim().toLowerCase()
    .replace(/(^|[\s'’-])([a-zà-ÿ])/g, (_m, pre, ch) => pre + ch.toUpperCase())
}

/**
 * Os dois primeiros nomes do casal. Preferem-se os campos proprios do portal;
 * se estiverem vazios, parte-se o CLIENTE do evento (ex.: "ANA E MARIO").
 */
function nomesDoCasal(settings: any, evento: any): [string, string] {
  const a = capitalizarNome(settings?.noiva)
  const b = capitalizarNome(settings?.noivo)
  if (a || b) return [a, b]
  const partes = String(evento?.cliente ?? '')
    .split(/\s+(?:e|&|\/|\+)\s+/i)
    .map(capitalizarNome)
    .filter(Boolean)
  return [partes[0] ?? '', partes[1] ?? '']
}

// Selectores prefixados com `.rleh ` de proposito: sem isso, a regra base
// `.portal-atmosphere h1,h2,h3` (0,1,1) ganhava a `.rleh__names` (0,1,0) e
// impunha Jost aos nomes em vez do Cormorant Garamond.
const FILME_HERO_CSS = `
.rleh{ --g:#d8be93; --tx:#f3ede2; --tx-mid:rgba(243,237,226,.6); --tx-dim:rgba(243,237,226,.4); --line:rgba(243,237,226,.14);
  box-sizing:border-box; width:100%; text-align:center;
  padding:clamp(50px,9vh,110px) clamp(20px,5vw,60px) clamp(70px,10vh,120px);
  font-family:'Hanken Grotesk',system-ui,sans-serif; color:var(--tx); position:relative;
  container-type:inline-size; }
.rleh *{ box-sizing:border-box; }

.rleh .rleh__kick{ display:inline-flex; align-items:center; gap:.9em; justify-content:center;
  font-family:'Space Mono',monospace; font-size:clamp(10px,1.1vw,12px); letter-spacing:.32em; text-transform:uppercase; color:var(--g); }
.rleh .rleh__kick::before{ content:""; width:44px; height:1px; background:var(--g); opacity:.75; }

.rleh .rleh__names{ margin:26px 0 0; font-family:'Cormorant Garamond',serif; font-weight:300;
  line-height:1; letter-spacing:.01em; text-shadow:0 2px 40px rgba(0,0,0,.45);
  white-space:nowrap; max-width:100%;
  /* recurso para browsers sem container queries */
  font-size:clamp(34px,7vw,96px);
  /* --n = numero de caracteres, vindo do React. 0.47em e a largura media
     por caractere do Cormorant 300 (medida: 0.436) com folga. Assim a
     linha ocupa ~92% da coluna, seja qual for o comprimento dos nomes. */
  --n:12;
  font-size:clamp(26px, calc(92cqi / (var(--n) * 0.47)), 132px); }
.rleh .rleh__names em{ font-style:normal; color:var(--g); font-weight:300; }

.rleh .rleh__rule{ display:flex; align-items:center; justify-content:center; gap:16px; margin:clamp(22px,3vh,34px) 0; }
.rleh .rleh__rule span{ height:1px; width:clamp(46px,9vw,110px); background:var(--g); opacity:.65; }
.rleh .rleh__rule b{ width:5px; height:5px; border-radius:50%; background:var(--g); }

.rleh .rleh__date{ font-family:'Space Mono',monospace; font-size:clamp(10px,1.2vw,14px); letter-spacing:.34em;
  text-transform:uppercase; color:var(--tx-mid); }
.rleh .rleh__lede{ max-width:46ch; margin:clamp(26px,4vh,40px) auto 0; color:var(--tx-mid);
  font-size:clamp(15px,1.15vw,18px); line-height:1.75; }

.rleh .rleh__cue{ display:flex; flex-direction:column; align-items:center; gap:12px; margin-top:clamp(34px,5vh,56px);
  font-family:'Space Mono',monospace; font-size:9px; letter-spacing:.28em; text-transform:uppercase; color:var(--tx-dim); }
.rleh .rleh__cue .bar{ width:1px; height:44px; background:var(--line); position:relative; overflow:hidden; }
.rleh .rleh__cue .bar::after{ content:""; position:absolute; top:0; left:0; width:100%; height:40%; background:var(--g);
  animation:rleh-cue 2.2s cubic-bezier(.16,1,.3,1) infinite; }
@keyframes rleh-cue{ 0%{transform:translateY(-100%)} 60%,100%{transform:translateY(260%)} }

/* entrada */
.rleh .rleh__r{ animation:rleh-up 1.1s cubic-bezier(.16,1,.3,1) both; }
.rleh .rleh__r:nth-child(1){ animation-delay:.05s; }
.rleh .rleh__r:nth-child(2){ animation-delay:.16s; }
.rleh .rleh__r:nth-child(3){ animation-delay:.28s; }
.rleh .rleh__r:nth-child(4){ animation-delay:.38s; }
.rleh .rleh__r:nth-child(5){ animation-delay:.48s; }
.rleh .rleh__r:nth-child(6){ animation-delay:.6s; }
@keyframes rleh-up{ from{opacity:0; transform:translateY(26px)} to{opacity:1; transform:none} }
@media(prefers-reduced-motion:reduce){ .rleh .rleh__r{ animation:none; } .rleh .rleh__cue .bar::after{ animation:none; } }
`

const FILME_HERO_FONTS = `@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400&family=Hanken+Grotesk:wght@300;400&family=Space+Mono:wght@400&display=swap');`

/**
 * Hero de entrega do filme. Nomes e data vêm das definições do portal.
 * O <style> fica FORA de .rleh de proposito: dentro, contava como
 * :nth-child(1) e desalinhava todos os atrasos de animacao.
 */
export function FilmeHero({ settings, evento }: { settings?: any; evento?: any }) {
  const [a, b] = nomesDoCasal(settings, evento)
  // A data e o local vem do registo do evento, a mesma fonte usada pelo
  // contrato e pela ficha. As definicoes do portal servem so de recurso.
  const data = dataPorExtenso(evento?.data_evento ?? settings?.dataFormatada ?? settings?.data)
  const local = String(evento?.local ?? settings?.local ?? '').trim()
  const linha = [data, local].filter(Boolean).join(' · ')
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: FILME_HERO_FONTS + FILME_HERO_CSS }} />
      <div className="rleh">
        <div className="rleh__kick rleh__r">O vosso filme está pronto</div>
        {(a || b) && (
          <h1 className="rleh__names rleh__r"
            style={{ ['--n' as string]: String(`${a}${a && b ? ' / ' : ''}${b}`.length) } as React.CSSProperties}>
            {a}{a && b ? <> <em>/</em> </> : null}{b}
          </h1>
        )}
        <div className="rleh__rule rleh__r"><span /><b /><span /></div>
        {linha && <div className="rleh__date rleh__r">{linha}</div>}
        <p className="rleh__lede rleh__r">Foi um privilégio viver este dia convosco. Aqui fica a vossa história, para reviverem sempre que quiserem.</p>
        <div className="rleh__cue rleh__r"><span className="bar" />Ver</div>
      </div>
    </>
  )
}

// ── Bloco 2: titulo do filme, revelado ao entrar no ecra ─────────────────────
const FILME_TITULO_FONTS = `@import url('https://fonts.googleapis.com/css2?family=Jost:ital,wght@0,200;0,300;1,200&family=Hanken+Grotesk:wght@300;400&family=Space+Mono:wght@400&display=swap');`

// Tal como no hero, os selectores levam o prefixo `.rlft ` para ganharem a
// `.portal-atmosphere h1,h2,h3`, que de outra forma impunha os seus proprios
// line-height e letter-spacing ao titulo.
const FILME_TITULO_CSS = `
.rlft{ --g:#d8be93; --tx:rgba(243,237,226,.92); --tx-mid:rgba(243,237,226,.6);
  box-sizing:border-box; width:100%; text-align:center;
  padding:clamp(40px,6vh,80px) clamp(20px,5vw,60px) clamp(20px,3vh,34px);
  font-family:'Hanken Grotesk',system-ui,sans-serif; color:var(--tx); }
.rlft *{ box-sizing:border-box; }
.rlft .rlft__kick{ display:inline-flex; align-items:center; gap:.9em; justify-content:center;
  font-family:'Space Mono',monospace; font-size:clamp(10px,1.1vw,12px); letter-spacing:.32em; text-transform:uppercase; color:var(--g); }
.rlft .rlft__kick::before{ content:""; width:44px; height:1px; background:var(--g); opacity:.75; }
.rlft .rlft__title{ margin:22px auto 0; font-family:'Jost',sans-serif; font-weight:200;
  font-size:clamp(30px,5.4vw,76px); line-height:1.06; letter-spacing:-.02em; max-width:22ch; }
.rlft .rlft__title em{ font-style:italic; color:var(--g); }
.rlft .rlft__sub{ max-width:46ch; margin:22px auto 0; color:var(--tx-mid); font-size:clamp(15px,1.1vw,17px); line-height:1.7; }

.rlft.js .rlft__r{ opacity:0; transform:translateY(24px); }
.rlft .rlft__r{ transition:opacity 1s cubic-bezier(.16,1,.3,1), transform 1s cubic-bezier(.16,1,.3,1); }
.rlft.js.is-in .rlft__r{ opacity:1; transform:none; }
.rlft.js.is-in .rlft__r:nth-child(2){ transition-delay:.1s; }
.rlft.js.is-in .rlft__r:nth-child(3){ transition-delay:.2s; }
@media(prefers-reduced-motion:reduce){ .rlft.js .rlft__r{ opacity:1; transform:none; } }
`

/**
 * Revela-se quando entra no ecra. O <script> do original vira efeito React;
 * o <style> fica fora de .rlft para nao contar como :nth-child(1) e
 * desalinhar os atrasos.
 */
export function FilmeTitulo() {
  const ref = useRef<HTMLDivElement>(null)
  const [visivel, setVisivel] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) { setVisivel(true); return }
    const io = new IntersectionObserver(entradas => {
      entradas.forEach(e => { if (e.isIntersecting) { setVisivel(true); io.disconnect() } })
    }, { threshold: 0.2 })
    io.observe(el)
    // rede de seguranca do original: mostra na mesma ao fim de 1,5s
    const t = setTimeout(() => setVisivel(true), 1500)
    return () => { io.disconnect(); clearTimeout(t) }
  }, [])

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: FILME_TITULO_FONTS + FILME_TITULO_CSS }} />
      <div ref={ref} className={`rlft js${visivel ? ' is-in' : ''}`}>
        <div className="rlft__kick rlft__r">Filme completo</div>
        <h2 className="rlft__title rlft__r">O vosso <em>dia</em>, do início ao fim.</h2>
        <p className="rlft__sub rlft__r">Recomendamos verem com som, em ecrã inteiro e sem pressa. Vale a pena.</p>
      </div>
    </>
  )
}

/**
 * Capa e duracao de um video, a partir do link.
 * Vimeo: oEmbed publico, que responde com CORS e nao precisa de chave.
 * YouTube: miniatura estatica do ytimg.
 * Nada disto passa pelo Supabase, portanto nao consome egress.
 */
type VideoInfo = { thumb?: string; duracaoSeg?: number }
const cacheVideoInfo = new Map<string, VideoInfo>()

function idYouTube(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/)
  return m ? m[1] : null
}

async function obterVideoInfo(url: string): Promise<VideoInfo> {
  if (cacheVideoInfo.has(url)) return cacheVideoInfo.get(url)!
  let info: VideoInfo = {}
  try {
    const yt = idYouTube(url)
    if (yt) {
      info = { thumb: `https://i.ytimg.com/vi/${yt}/maxresdefault.jpg` }
    } else if (/vimeo\.com\//i.test(url)) {
      const limpo = url.split('?')[0]
      const r = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(limpo)}&width=1280`)
      if (r.ok) {
        const j = await r.json()
        info = { thumb: j.thumbnail_url || undefined, duracaoSeg: typeof j.duration === 'number' ? j.duration : undefined }
      }
    }
  } catch { /* fica sem capa; o painel cai para a imagem do Notion */ }
  cacheVideoInfo.set(url, info)
  return info
}

/** 489 -> "aprox. 8 min"; so abaixo de 1 min e que mostra segundos */
function duracaoPorExtenso(seg?: number): string {
  if (!seg || seg <= 0) return ''
  if (seg < 60) return `${Math.round(seg)} seg`
  return `aprox. ${Math.max(1, Math.round(seg / 60))} min`
}

// ── Bloco 3: leitor 16:9 por video ───────────────────────────────────
const FILME_PLAYER_FONTS = `@import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400&display=swap');`

const FILME_PLAYER_CSS = `
.rlfp{ --g:#d8be93; --ink:#0b0a08; --tx-mid:rgba(243,237,226,.55); --tx-dim:rgba(243,237,226,.22);
  box-sizing:border-box; width:100%; margin:clamp(18px,3vh,30px) 0 0; }
.rlfp *{ box-sizing:border-box; }

.rlfp .rlfp__frame{ position:relative; width:100%; aspect-ratio:16/9; overflow:hidden; border-radius:14px;
  border:1px solid rgba(216,190,147,.12); background:#0f0d0a; display:block; padding:0;
  background-image:repeating-linear-gradient(135deg, rgba(243,237,226,.022) 0 2px, transparent 2px 11px);
  transition:border-color .45s cubic-bezier(.16,1,.3,1); }
.rlfp .rlfp__frame img{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; opacity:.9;
  transition:opacity .6s cubic-bezier(.16,1,.3,1); }
.rlfp .rlfp__frame::after{ content:""; position:absolute; inset:0; pointer-events:none;
  box-shadow:inset 0 0 120px 20px rgba(0,0,0,.55);
  }
/* Mancha escura no centro apenas quando ha botao a destacar. Com a capa do
   video a mostra, o painel fica limpo e so guarda a vinheta das bordas. */
.rlfp .rlfp__frame:not(.com-capa)::after{
  background:radial-gradient(circle at 50% 50%, rgba(0,0,0,.5) 0, rgba(0,0,0,.22) 24%, transparent 48%); }

.rlfp .rlfp__ph{ position:absolute; inset:0; display:grid; place-items:center;
  font-family:'Space Mono',monospace; font-size:11px; letter-spacing:.3em; text-transform:uppercase;
  color:var(--tx-dim); text-align:center; padding:0 20px; }

.rlfp .rlfp__play{ position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); z-index:1;
  width:clamp(56px,13%,132px); aspect-ratio:1; border-radius:50%;
  border:1px solid rgba(243,237,226,.28); display:grid; place-items:center;
  background:rgba(11,10,8,.42); -webkit-backdrop-filter:blur(3px); backdrop-filter:blur(3px);
  transition:border-color .45s cubic-bezier(.16,1,.3,1), transform .45s cubic-bezier(.16,1,.3,1); }
.rlfp .rlfp__play i{ width:76%; aspect-ratio:1; border-radius:50%; background:var(--g); display:grid; place-items:center;
  box-shadow:0 6px 26px rgba(0,0,0,.5);
  transition:background .45s cubic-bezier(.16,1,.3,1); }
.rlfp .rlfp__play svg{ width:26%; height:auto; fill:rgba(11,10,8,.72); margin-left:8%; }

.rlfp a.rlfp__frame{ cursor:pointer; }
.rlfp a.rlfp__frame:hover{ border-color:rgba(216,190,147,.32); }
.rlfp a.rlfp__frame:hover img{ opacity:1; }
.rlfp a.rlfp__frame:hover .rlfp__play{ border-color:rgba(216,190,147,.55); transform:translate(-50%,-50%) scale(1.06); }
.rlfp a.rlfp__frame:hover .rlfp__play i{ background:#e4d3b3; }

/* em espera: leitor inerte e um pouco recuado */
.rlfp .rlfp__frame.is-wait .rlfp__play{ opacity:.72; }

/* distintivo de estado, sempre visivel sobre o painel */
.rlfp .rlfp__badge{ position:absolute; top:14px; left:14px; z-index:2;
  display:inline-flex; align-items:center; gap:.75em;
  font-family:'Space Mono',monospace; font-size:10px; letter-spacing:.24em; text-transform:uppercase;
  color:var(--g); background:rgba(11,10,8,.6); -webkit-backdrop-filter:blur(6px); backdrop-filter:blur(6px);
  border:1px solid rgba(216,190,147,.3); border-radius:40px; padding:7px 14px; white-space:nowrap; }
.rlfp .rlfp__badge .pip{ width:5px; height:5px; border-radius:50%; background:var(--g); flex:none; }
.rlfp .rlfp__frame.is-wait .rlfp__badge .pip{ animation:rlfp-pulse 2.4s ease-in-out infinite; }
@keyframes rlfp-pulse{ 0%,100%{opacity:.3} 50%{opacity:1} }
@media(prefers-reduced-motion:reduce){ .rlfp .rlfp__frame.is-wait .rlfp__badge .pip{ animation:none; } }
@media(max-width:520px){ .rlfp .rlfp__badge{ top:10px; left:10px; font-size:9px; padding:6px 11px; letter-spacing:.2em; } }

.rlfp .rlfp__cap{ margin:16px 0 0; text-align:center;
  font-family:'Space Mono',monospace; font-size:11px; letter-spacing:.28em; text-transform:uppercase; color:var(--tx-mid); }
.rlfp .rlfp__cap b{ font-weight:400; color:var(--tx-dim); }
`

const PLAY_SVG = (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
)

/**
 * Leitor 16:9 de um video. Com `url` e clicavel; sem url fica em espera,
 * mantendo o mesmo desenho. `imgUrl` e a miniatura vinda do Notion.
 */
export function FilmePlayer({ titulo, legenda, imgUrl, url }: {
  titulo: string; legenda?: string; imgUrl?: string | null; url?: string
}) {
  const [info, setInfo] = useState<VideoInfo>(() => (url && cacheVideoInfo.get(url)) || {})

  useEffect(() => {
    if (!url) return
    let vivo = true
    obterVideoInfo(url).then(v => { if (vivo) setInfo(v) })
    return () => { vivo = false }
  }, [url])

  // capa do Vimeo/YouTube primeiro; a imagem do Notion so como recurso
  const capa = info.thumb || imgUrl || null
  const dur = duracaoPorExtenso(info.duracaoSeg)
  const base = legenda ?? titulo
  const rodape = [base, dur].filter(Boolean).join(' · ')
  // Em espera fica o painel limpo; a miniatura so entra quando ja ha video,
  // senao mostrava-se a imagem generica do Notion por tras do botao.
  const temCapa = !!(url && capa)
  const interior = (
    <>
      {temCapa
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={capa!} alt="" onError={e => { e.currentTarget.style.display = 'none' }} />
        : <span className="rlfp__ph">Miniatura · 16:9</span>}
      {/* Com a capa a mostra, o painel fica limpo: e a propria capa que
          convida a carregar. Sem capa, mantem-se o botao da maquete. */}
      {!temCapa && <span className="rlfp__play"><i>{PLAY_SVG}</i></span>}
      <span className="rlfp__badge"><span className="pip" />{url ? 'Ver agora' : 'Aguardar'}</span>
    </>
  )
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: FILME_PLAYER_FONTS + FILME_PLAYER_CSS }} />
      <div className="rlfp">
        {url
          ? <a className={`rlfp__frame${temCapa ? ' com-capa' : ''}`} href={url} target="_blank" rel="noopener noreferrer" aria-label={titulo}>{interior}</a>
          : <div className="rlfp__frame is-wait" role="img" aria-label={`${titulo} — ainda não disponível`}>{interior}</div>}
        <p className="rlfp__cap">{rodape}{!url && <b> · Aguardar</b>}</p>
      </div>
    </>
  )
}

// ── Bloco 4: fila dos tres videos secundarios ────────────────────────────
/** Link de video -> URL de incorporacao. Devolve null se nao reconhecer. */
function paraEmbed(url: string): string | null {
  // Vídeos não listados (vimeo.com/ID/HASH): sem o h=HASH só abrem para quem tem sessão no Vimeo
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]{6,}))?/)
  const vh = vm?.[2] ?? url.match(/[?&]h=([0-9a-f]+)/)?.[1]
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?dnt=1${vh ? `&h=${vh}` : ''}`
  const yt = idYouTube(url)
  if (yt) return `https://www.youtube.com/embed/${yt}?rel=0`
  const gd = url.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/)
  if (gd) return `https://drive.google.com/file/d/${gd[1]}/preview`
  return null
}

type TextoVideo = { eyebrow: string; titulo: React.ReactNode; sub: string }

/** Copy de cada um dos tres, indexada pelo titulo do card no Notion. */
function textoDoVideo(tituloCard: string): TextoVideo {
  const t = tituloCard.toUpperCase()
  if (t.includes('TEASER') || t.includes('TRAILER')) return {
    eyebrow: 'Trailer',
    titulo: <>Um <em>vislumbre</em> do vosso dia.</>,
    sub: 'Curto e intenso, feito para partilhar com quem quiserem.',
  }
  if (t.includes('PRÉ-WEDDING') || t.includes('PRE-WEDDING')) return {
    eyebrow: 'Pré-Wedding',
    titulo: <>Onde tudo <em>começou</em>.</>,
    sub: 'A sessão que fizemos antes do grande dia, quando ainda contávamos os meses.',
  }
  if (t.includes('SAME DAY')) return {
    eyebrow: 'Same Day Edit',
    titulo: <>O filme que viram <em>no próprio dia</em>.</>,
    sub: 'Editado em horas, mostrado à mesa. As imagens ainda quentes do vosso casamento.',
  }
  return { eyebrow: tituloCard, titulo: tituloCard, sub: '' }
}

const FILME_TRIO_FONTS = `@import url('https://fonts.googleapis.com/css2?family=Jost:ital,wght@0,200;0,300;1,200&family=Hanken+Grotesk:wght@300;400&family=Space+Mono:wght@400&display=swap');`

const FILME_TRIO_CSS = `
.rlt3{ --g:#d8be93; --tx:rgba(243,237,226,.92); --tx-mid:rgba(243,237,226,.58); --tx-dim:rgba(243,237,226,.22);
  --line:rgba(243,237,226,.12);
  box-sizing:border-box; width:100%; margin:clamp(34px,6vh,64px) 0 0;
  font-family:'Hanken Grotesk',system-ui,sans-serif; color:var(--tx);
  display:grid; gap:clamp(42px,7vh,76px);
  grid-template-columns:1fr; align-items:stretch; }
.rlt3 *{ box-sizing:border-box; }
/* Uma coluna so: cada video fica a largura toda, do mesmo tamanho do
   filme completo. O texto vai centrado por cima, com largura contida
   para as linhas nao esticarem de ponta a ponta. */
.rlt3 .rlt3__col{ text-align:center; min-width:0; display:flex; flex-direction:column; }
.rlt3 .rlt3__texto{ max-width:620px; margin:0 auto 22px; }

.rlt3 .rlt3__eyebrow{ display:inline-flex; align-items:center; gap:.8em; justify-content:center;
  font-family:'Space Mono',monospace; font-size:10px; letter-spacing:.3em; text-transform:uppercase; color:var(--g); }
.rlt3 .rlt3__eyebrow::before{ content:""; width:30px; height:1px; background:var(--g); opacity:.7; }

.rlt3 .rlt3__titulo{ margin:16px 0 0; font-family:'Jost',sans-serif; font-weight:200;
  font-size:clamp(22px,2.6vw,34px); line-height:1.16; letter-spacing:-.01em; color:var(--tx); }
.rlt3 .rlt3__titulo em{ font-style:italic; color:var(--g); }
.rlt3 .rlt3__sub{ margin:14px 0 0; color:var(--tx-mid); font-size:14px; line-height:1.65; }

.rlt3 .rlt3__video{ position:relative; margin:auto 0 0; width:100%; aspect-ratio:16/9;
  border-radius:14px; overflow:hidden; border:1px solid var(--line); background:#0f0d0a;
  padding:0; font:inherit; color:inherit; display:block; }
.rlt3 .rlt3__video iframe{ position:absolute; inset:0; width:100%; height:100%; border:0; display:block; }

/* Capa propria em vez do leitor do Vimeo: parado nao mostra botao de play,
   barra de tempo nem logotipo. O leitor entra so depois do clique. */
.rlt3 button.rlt3__video{ cursor:pointer; transition:border-color .45s cubic-bezier(.16,1,.3,1); }
.rlt3 .rlt3__video img{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover;
  opacity:.9; transition:opacity .5s cubic-bezier(.16,1,.3,1); }
.rlt3 button.rlt3__video:hover{ border-color:rgba(216,190,147,.32); }
.rlt3 button.rlt3__video:hover img{ opacity:1; }
.rlt3 button.rlt3__video::after{ content:""; position:absolute; inset:0; pointer-events:none;
  box-shadow:inset 0 0 60px 10px rgba(0,0,0,.45); }

/* em espera: mesmo painel dos outros, em versao reduzida */
.rlt3 .rlt3__espera{ position:absolute; inset:0; display:grid; place-items:center;
  background-image:repeating-linear-gradient(135deg, rgba(243,237,226,.022) 0 2px, transparent 2px 11px); }
.rlt3 .rlt3__espera span{ font-family:'Space Mono',monospace; font-size:11px; letter-spacing:.3em;
  text-transform:uppercase; color:var(--tx-dim); }
.rlt3 .rlt3__selo{ position:absolute; top:14px; left:14px; display:inline-flex; align-items:center; gap:.75em;
  font-family:'Space Mono',monospace; font-size:10px; letter-spacing:.24em; text-transform:uppercase; color:var(--g);
  background:rgba(11,10,8,.6); -webkit-backdrop-filter:blur(6px); backdrop-filter:blur(6px);
  border:1px solid rgba(216,190,147,.3); border-radius:40px; padding:7px 14px; }
.rlt3 .rlt3__selo .pip{ width:5px; height:5px; border-radius:50%; background:var(--g); flex:none; }
.rlt3 .rlt3__selo.esperar .pip{ animation:rlfp-pulse 2.4s ease-in-out infinite; }
@media(prefers-reduced-motion:reduce){ .rlt3 .rlt3__selo.esperar .pip{ animation:none; } }
@media(max-width:520px){ .rlt3 .rlt3__selo{ top:10px; left:10px; font-size:9px; padding:6px 11px; letter-spacing:.2em; } }
`

/**
 * Video de uma coluna. Parado mostra a capa do Vimeo, sem qualquer moldura
 * do leitor; o iframe so e criado ao clicar, ja com autoplay. Assim o
 * repouso fica limpo e nao se carregam tres leitores por cada visita.
 */
function TrioVideo({ titulo, url }: { titulo: string; url?: string }) {
  const [info, setInfo] = useState<VideoInfo>(() => (url && cacheVideoInfo.get(url)) || {})
  const [aTocar, setATocar] = useState(false)

  useEffect(() => {
    if (!url) return
    let vivo = true
    obterVideoInfo(url).then(v => { if (vivo) setInfo(v) })
    return () => { vivo = false }
  }, [url])

  const embed = url ? paraEmbed(url) : null

  if (!embed) return (
    <div className="rlt3__video">
      <span className="rlt3__espera"><span>Miniatura · 16:9</span></span>
      <span className="rlt3__selo esperar"><span className="pip" />Aguardar</span>
    </div>
  )

  if (aTocar) return (
    <div className="rlt3__video">
      <iframe
        src={`${embed}&autoplay=1`}
        title={titulo}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
    </div>
  )

  return (
    <button type="button" className="rlt3__video" onClick={() => setATocar(true)} aria-label={`Ver ${titulo}`}>
      {info.thumb
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={info.thumb} alt="" />
        : <span className="rlt3__espera" />}
      <span className="rlt3__selo"><span className="pip" />Ver agora</span>
    </button>
  )
}

/** Fila dos tres videos secundarios, cada um com a sua copy por cima. */
export function FilmeTrio({ itens }: { itens: Array<{ titulo: string; url?: string }> }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: FILME_TRIO_FONTS + FILME_TRIO_CSS }} />
      <div className="rlt3">
        {itens.map(({ titulo, url }) => {
          const t = textoDoVideo(titulo)
          return (
            <div className="rlt3__col" key={titulo}>
              <div className="rlt3__texto">
                <p className="rlt3__eyebrow">{t.eyebrow}</p>
                <h3 className="rlt3__titulo">{t.titulo}</h3>
                {t.sub && <p className="rlt3__sub">{t.sub}</p>}
              </div>
              <TrioVideo titulo={titulo} url={url} />
            </div>
          )
        })}
      </div>
    </>
  )
}

// ── Bloco 5: o que fazer a seguir, antes dos testemunhos ─────────────────
const FILME_ACOES_FONTS = `@import url('https://fonts.googleapis.com/css2?family=Jost:wght@200;300&family=Hanken+Grotesk:wght@300;400&family=Space+Mono:wght@400&display=swap');`

const FILME_ACOES_CSS = `
.rlac{ --g:#d8be93; --tx:rgba(243,237,226,.92); --tx-mid:rgba(243,237,226,.58);
  --line:rgba(216,190,147,.12);
  box-sizing:border-box; width:100%; margin:clamp(40px,7vh,72px) 0 clamp(30px,5vh,48px);
  font-family:'Hanken Grotesk',system-ui,sans-serif; color:var(--tx);
  display:grid; gap:clamp(16px,2vw,24px); grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); }
.rlac *{ box-sizing:border-box; }

.rlac .rlac__card{ position:relative; overflow:hidden; display:flex; flex-direction:column;
  border:1px solid var(--line); border-radius:14px; background:#100e0b;
  padding:clamp(22px,2.4vw,30px); min-width:0;
  transition:border-color .45s cubic-bezier(.16,1,.3,1); }
.rlac .rlac__card::before{ content:""; position:absolute; inset:0; pointer-events:none;
  background:linear-gradient(150deg, transparent 55%, rgba(243,237,226,.035) 100%); }
.rlac .rlac__card:hover{ border-color:rgba(216,190,147,.3); }

.rlac .rlac__n{ font-family:'Space Mono',monospace; font-size:11px; letter-spacing:.3em; color:var(--g); opacity:.8; }
.rlac .rlac__t{ margin:14px 0 0; font-family:'Jost',sans-serif; font-weight:200;
  font-size:clamp(21px,2.1vw,28px); line-height:1.15; letter-spacing:-.01em; color:var(--tx); }
.rlac .rlac__d{ margin:10px 0 0; color:var(--tx-mid); font-size:14px; line-height:1.65; }

.rlac .rlac__a{ margin:22px 0 0; align-self:flex-start; display:inline-flex; align-items:center; gap:.7em;
  font-family:'Space Mono',monospace; font-size:11px; letter-spacing:.2em; text-transform:uppercase;
  color:var(--g); background:none; border:0; padding:0; cursor:pointer; text-align:left;
  transition:gap .35s cubic-bezier(.16,1,.3,1), opacity .3s; }
.rlac .rlac__a:hover{ gap:1.1em; }
.rlac .rlac__a[data-inerte="1"]{ color:var(--tx-mid); cursor:default; opacity:.55; }
.rlac .rlac__a[data-inerte="1"]:hover{ gap:.7em; }
`

type Accao = { n: string; titulo: string; texto: string; etiqueta: string;
  href?: string; copiar?: boolean; nota?: string }

/**
 * URL desta pagina em modo partilha: mesma pagina, mas sem navegacao para o
 * resto do portal. Limpa parametros que nao devem viajar no link.
 */
async function linkDePartilha(): Promise<string> {
  const u = new URL(window.location.href)
  const id = u.pathname.split('/').filter(Boolean).pop() ?? ''
  const ref = u.searchParams.get('portalRef') ?? ''
  const titulo = u.searchParams.get('title') ?? ''
  // Preferido: token assinado, que so abre esta pagina e caduca.
  try {
    const r = await fetch(
      `/api/partilha-token?id=${encodeURIComponent(id)}&ref=${encodeURIComponent(ref)}&titulo=${encodeURIComponent(titulo)}`,
      { cache: 'no-store' })
    if (r.ok) {
      const d = await r.json()
      if (d?.url) return d.url as string
    }
  } catch { /* cai para o link simples */ }
  // Recurso: mesma pagina em modo partilha, sem navegacao.
  ;['admin', 'freelancer', 'from', 'fromTitle'].forEach(k => u.searchParams.delete(k))
  u.searchParams.set('partilha', '1')
  return u.toString()
}

/** Card com a accao; o "copiar link" guarda estado proprio para confirmar. */
function AccaoCard({ a }: { a: Accao }) {
  const [copiado, setCopiado] = useState(false)

  const copiar = async () => {
    const texto = await linkDePartilha()
    let ok = false
    // Caminho moderno: exige HTTPS e a janela em foco.
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(texto)
        ok = true
      }
    } catch { /* cai para o metodo antigo */ }
    // Recurso: funciona sem foco e em browsers mais antigos.
    if (!ok) {
      try {
        const ta = document.createElement('textarea')
        ta.value = texto
        ta.setAttribute('readonly', '')
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
        document.body.appendChild(ta)
        ta.select()
        ta.setSelectionRange(0, texto.length)
        ok = document.execCommand('copy')
        document.body.removeChild(ta)
      } catch { ok = false }
    }
    if (!ok) return
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2500)
  }

  const corpo = (
    <>
      <p className="rlac__n">{a.n}</p>
      <h3 className="rlac__t">{a.titulo}</h3>
      <p className="rlac__d">{a.texto}</p>
    </>
  )

  return (
    <div className="rlac__card">
      {corpo}
      {a.copiar ? (
        <button type="button" className="rlac__a" onClick={copiar}>
          {copiado ? 'Copiado ✓' : a.etiqueta} {!copiado && <span aria-hidden>→</span>}
        </button>
      ) : a.href ? (
        <a className="rlac__a" href={a.href} target="_blank" rel="noopener noreferrer">
          {a.etiqueta} <span aria-hidden>→</span>
        </a>
      ) : (
        // Sem link, o rodape do card fica inerte: ou a nota do proprio card,
        // ou "Em breve", para nao prometer um botao que nao leva a lado nenhum.
        <span className="rlac__a" data-inerte="1">{a.nota ?? 'Em breve'}</span>
      )}
    </div>
  )
}

/** Tres passos seguintes, apresentados antes dos testemunhos. */
export function FilmeAcoes({ settings }: { settings?: any }) {
  const accoes: Accao[] = [
    { n: '01', titulo: 'Descarregar', etiqueta: 'Abrir pasta',
      texto: 'Abram cada vídeo, façam o download e guardem no vosso computador.',
      nota: 'Disponível 30 dias',
      // O proprio filme, nunca a galeria das fotos (que expira); antes da estreia fica inerte
      href: (settings?.wedding_film_estreia && Date.parse(settings.wedding_film_estreia) > Date.now()) ? undefined : (settings?.wedding_film_url ? linkDescarregar(String(settings.wedding_film_url), settings?.referencia) : undefined) },
    { n: '02', titulo: 'Partilhar', etiqueta: 'Copiar link', copiar: true,
      texto: 'Enviem este link a quem quiserem. A página é privada, só acede quem o tiver.' },
    { n: '03', titulo: 'Deixar testemunho', etiqueta: 'Escrever',
      texto: 'Se gostaram, umas palavras vossas ajudam-nos mais do que imaginam.',
      href: settings?.testemunhoUrl || 'https://tally.so/r/pbKJry' },
  ]
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: FILME_ACOES_FONTS + FILME_ACOES_CSS }} />
      <div className="rlac">
        {accoes.map(a => <AccaoCard key={a.n} a={a} />)}
      </div>
    </>
  )
}

const PORTAL_PAGE_ID = '311220116d8a80d29468e817ae7bb79f'

// O Nosso Filme em roda (FilmeRoda): ligado em todos os portais do tema RL desde 2026-12-08
const FILME_RODA_TODOS = true
// O Nosso Filme em versão cinema (FilmeCinema): ligado em todos os portais do tema RL desde 2026-12-17
const FILME_CINEMA_TODOS = true
const FILME_RODA_REFS = ['CAS_148_26_RL']
// Portais de teste que mostram sempre os vídeos de exemplo (do CAS_064_27_RL)
const FILME_EXEMPLO_REFS = ['CAS_148_26_RL']
// Fotografias em roda (FotosRoda): ligado em todos os portais do tema RL desde 2026-12-08
const FOTOS_RODA_TODOS = true
const FOTOS_RODA_REFS = ['CAS_148_26_RL']
// Portais de teste que mostram galerias de exemplo (de outros noivos) onde faltam links
const FOTOS_EXEMPLO_REFS = ['CAS_148_26_RL']

// Sub-paginas onde o texto introdutorio aparece dentro de um dropdown.
// Em teste apenas nesta pagina; para alargar a todos os portais, trocar a
// verificacao por `isFilmePage` em vez de consultar esta lista.
const DROPDOWN_INTRO_PAGES = ['32c22011-6d8a-80d5-bd1c-f22ddfbb59f2']
const semTracos = (v: string) => v.replace(/-/g, '').toLowerCase()

/** Bloco recolhivel para o texto introdutorio das sub-paginas. */
export function IntroDropdown({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mb-5 rounded-2xl border overflow-hidden"
      style={{ borderColor: 'rgba(216,190,147,0.22)', background: 'rgba(216,190,147,0.02)' }}>
      <button type="button" onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
        style={{ color: '#d8be93' }}>
        <span className="text-[10px] font-bold tracking-[0.3em] uppercase">{titulo}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
          style={{ flex: 'none', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .35s cubic-bezier(.16,1,.3,1)' }}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {/* 0fr -> 1fr da altura animada sem precisar de medir o conteudo */}
      <div style={{ display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows .4s cubic-bezier(.16,1,.3,1)' }}>
        <div style={{ overflow: 'hidden' }}>
          <div className="px-5 pb-5">{children}</div>
        </div>
      </div>
    </div>
  )
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function findImageBlocks(
  blocks: Block[],
  parentId: string | null = null
): Array<{ id: string; url: string; parentId: string | null; prevSiblingId: string | null }> {
  const out: Array<{ id: string; url: string; parentId: string | null; prevSiblingId: string | null }> = []
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    const prevSiblingId = i > 0 ? blocks[i - 1].id : null
    if (b.type === 'image') {
      const src = b.image?.type === 'external' ? b.image?.external?.url : b.image?.file?.url
      if (src) out.push({ id: b.id, url: src, parentId, prevSiblingId })
    }
    if (b.children) out.push(...findImageBlocks(b.children, b.id))
  }
  return out
}

function patchBlockUrl(blocks: Block[], blockId: string, newUrl: string): Block[] {
  return blocks.map(b => {
    if (b.id === blockId && b.type === 'image') {
      return { ...b, image: { type: 'external' as const, external: { url: newUrl } } }
    }
    if (b.children) return { ...b, children: patchBlockUrl(b.children, blockId, newUrl) }
    return b
  })
}

function uploadWithProgress(file: File, onProgress: (pct: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const fd = new FormData()
    fd.append('file', file)
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)) }
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText)
        if (data.url) resolve(data.url)
        else reject(new Error(data.error ?? 'Upload falhou'))
      } catch { reject(new Error('Resposta inválida')) }
    }
    xhr.onerror = () => reject(new Error('Erro de rede'))
    xhr.open('POST', '/api/upload-image')
    xhr.send(fd)
  })
}

// ─── image editor ─────────────────────────────────────────────────────────────

function ImageEditor({ blocks, pageId, onBlocksUpdated, onDone }: {
  blocks: Block[]
  pageId: string
  onBlocksUpdated: (newBlocks: Block[]) => void
  onDone: () => void
}) {
  const images = findImageBlocks(blocks)
  const [urls, setUrls] = useState<Record<string, string>>(() =>
    Object.fromEntries(images.map(img => [img.id, img.url]))
  )
  const [progress, setProgress] = useState<Record<string, number | null>>({})
  const [status, setStatus] = useState<Record<string, { state: 'idle' | 'saving' | 'ok' | 'err'; msg: string }>>({})

  function setErr(id: string, msg: string) {
    setStatus(s => ({ ...s, [id]: { state: 'err', msg } }))
  }
  function setOk(id: string) {
    setStatus(s => ({ ...s, [id]: { state: 'ok', msg: '✓ Guardado!' } }))
    setTimeout(() => setStatus(s => ({ ...s, [id]: { state: 'idle', msg: '' } })), 3000)
  }

  async function handleSave(blockId: string, urlOverride?: string) {
    const newUrl = (urlOverride ?? urls[blockId])?.trim()
    if (!newUrl) { setErr(blockId, 'Sem URL — carrega uma foto ou cola um URL.'); return }

    const img = images.find(x => x.id === blockId)
    if (!img) return

    setStatus(s => ({ ...s, [blockId]: { state: 'saving', msg: 'A apagar bloco antigo...' } }))

    // Step 1: delete old block
    const delRes = await fetch('/api/notion-block', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: blockId }),
    })
    if (!delRes.ok) {
      const d = await delRes.json().catch(() => ({}))
      setErr(blockId, `Erro ao apagar: ${d.error ?? delRes.status}`)
      return
    }

    setStatus(s => ({ ...s, [blockId]: { state: 'saving', msg: 'A criar nova imagem...' } }))

    // Step 2: create new image block
    const postRes = await fetch('/api/notion-block', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        parentId: img.parentId ?? pageId,
        type: 'image',
        imageUrl: newUrl,
        after: img.prevSiblingId ?? undefined,
      }),
    })
    if (!postRes.ok) {
      const d = await postRes.json().catch(() => ({}))
      setErr(blockId, `Erro ao criar: ${d.error ?? postRes.status}`)
      return
    }

    // Update local state immediately
    onBlocksUpdated(patchBlockUrl(blocks, blockId, newUrl))
    setOk(blockId)
  }

  async function handleUpload(blockId: string, file: File) {
    setStatus(s => ({ ...s, [blockId]: { state: 'idle', msg: '' } }))
    setProgress(p => ({ ...p, [blockId]: 0 }))
    try {
      const url = await uploadWithProgress(file, pct => setProgress(p => ({ ...p, [blockId]: pct })))
      setUrls(u => ({ ...u, [blockId]: url }))
      setProgress(p => ({ ...p, [blockId]: null }))
      // Auto-save immediately after upload so photo persists when leaving editor
      await handleSave(blockId, url)
    } catch (err: any) {
      setErr(blockId, `Upload falhou: ${err.message}. Tenta colar um URL directamente.`)
      setProgress(p => ({ ...p, [blockId]: null }))
    }
  }

  if (images.length === 0) return (
    <div className="text-center py-12 text-white/30 text-sm">Esta página não tem fotografias.</div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 pb-4 border-b border-gold/20">
        <div className="w-2 h-2 rounded-full bg-gold animate-pulse" />
        <span className="text-xs text-gold/70 tracking-widest uppercase mr-auto">Editar Fotografias</span>
        <button onClick={onDone} className="px-4 py-1.5 text-xs bg-gold/20 border border-gold/40 rounded-lg text-gold hover:bg-gold/30">
          ✓ Concluído
        </button>
      </div>

      {images.map((img, i) => {
        const pct = progress[img.id]
        const st = status[img.id] ?? { state: 'idle', msg: '' }
        const currentUrl = urls[img.id]
        const uploading = pct !== null && pct !== undefined
        const saving = st.state === 'saving'

        return (
          <div key={img.id} className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden">
            <p className="text-[10px] text-white/30 tracking-widest uppercase px-4 pt-3 mb-2">
              Fotografia {i + 1}
            </p>

            {/* Preview */}
            {currentUrl ? (
              <div className="mx-4 mb-3 rounded-lg aspect-video bg-cover bg-center border border-white/5"
                style={{ backgroundImage: `url(${currentUrl})` }} />
            ) : (
              <div className="mx-4 mb-3 rounded-lg aspect-video bg-white/[0.03] flex items-center justify-center">
                <span className="text-white/20 text-xs">sem imagem</span>
              </div>
            )}

            <div className="px-4 pb-4 space-y-2">
              {/* Upload */}
              <label className={`relative flex items-center justify-center w-full py-3 rounded-lg border border-dashed cursor-pointer transition-all overflow-hidden
                ${uploading || saving ? 'border-gold/40 bg-gold/5 text-gold/70 cursor-not-allowed' : 'border-white/15 hover:border-gold/40 hover:bg-gold/5 text-white/35 hover:text-gold/70'}`}>
                <input type="file" accept="image/*" className="hidden" disabled={uploading || saving}
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(img.id, f); e.target.value = '' }} />
                {uploading ? (
                  <>
                    <div className="absolute inset-0 bg-gold/10 transition-all duration-150" style={{ width: `${pct}%` }} />
                    <div className="relative flex items-center gap-2">
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                      </svg>
                      <span className="text-sm font-medium">{pct}%</span>
                    </div>
                  </>
                ) : saving ? (
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                    </svg>
                    <span className="text-sm font-medium">{st.msg}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                    </svg>
                    <span className="text-sm">Carregar fotografia do dispositivo</span>
                  </div>
                )}
              </label>

              {/* URL */}
              <input
                value={currentUrl ?? ''}
                onChange={e => setUrls(u => ({ ...u, [img.id]: e.target.value }))}
                placeholder="ou cola um URL público aqui..."
                className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-sm text-white/80 outline-none focus:border-gold/40 transition-colors placeholder:text-white/20"
              />

              {/* Save */}
              <button
                onClick={() => handleSave(img.id)}
                disabled={saving || uploading}
                className={`w-full py-2.5 rounded-lg text-sm font-medium transition-all border
                  ${st.state === 'ok'
                    ? 'border-green-500/40 bg-green-500/10 text-green-400'
                    : st.state === 'err'
                    ? 'border-red-500/30 bg-red-500/5 text-gold border-gold/30 hover:bg-gold/20'
                    : 'border-gold/30 bg-gold/10 text-gold hover:bg-gold/20 disabled:opacity-40'}`}
              >
                {st.state === 'saving' ? st.msg
                  : st.state === 'ok' ? st.msg
                  : 'Guardar foto'}
              </button>

              {/* Error */}
              {st.state === 'err' && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2">
                  <p className="text-xs text-red-400">{st.msg}</p>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── maquete album section ────────────────────────────────────────────────────

const MESES_AL = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
function fmtAl(d: string | null) {
  if (!d) return '—'
  const dt = new Date(d.split('T')[0] + 'T00:00:00')
  if (isNaN(dt.getTime())) return '—'
  return `${String(dt.getDate()).padStart(2,'0')} ${MESES_AL[dt.getMonth()]} ${dt.getFullYear()}`
}

const STATUS_LABEL_AL: Record<string, string> = {
  'NOVO ÁLBUM':    'Aguardar',
  'EM EDIÇÃO':     'Em Edição',
  'PARA APROVAÇÃO':'Em Aprovação',
  'APROVADO':      'Aprovado',
  'ENTREGUE':      'Entregue',
}

function MaqueteAlbumSection({ portalRef, imgUrl }: { portalRef: string; imgUrl: string | null }) {
  const [open, setOpen]       = useState(false)
  const [album, setAlbum]     = useState<any>(null)
  const [saving, setSaving]   = useState(false)
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    if (!portalRef) return
    fetch(`/api/albuns-by-ref?ref=${encodeURIComponent(portalRef)}`)
      .then(r => r.json())
      .then(d => setAlbum(d))
      .catch(() => {})
  }, [portalRef])

  async function handleAprovar() {
    if (!album?.id) return
    setSaving(true)
    setFeedback('')
    const res = await fetch('/api/albuns-casamento', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: album.id, status: 'APROVADO' }),
    }).then(r => r.json())
    if (res.row) {
      setAlbum((a: any) => ({ ...a, status: 'APROVADO', data_aprovacao: res.row.data_aprovacao, data_prevista_entrega: res.row.data_prevista_entrega }))
      setFeedback('✓ Álbum aprovado com sucesso!')
      setTimeout(() => setFeedback(''), 5000)
    }
    setSaving(false)
  }

  const labelStatus = album ? (STATUS_LABEL_AL[album.status] ?? album.status ?? 'Aguardar') : 'Aguardar'
  const isAprovado  = album?.status === 'APROVADO' || album?.status === 'ENTREGUE'

  return (
    <div className="mt-3 rounded-2xl border border-white/40 bg-black overflow-hidden"
      style={{ boxShadow: '0 0 18px 4px rgba(255,255,255,0.18), 0 0 6px 1px rgba(255,255,255,0.25), inset 0 0 20px 0 rgba(255,255,255,0.06)' }}>

      {/* Header row */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
        <span className="text-[10px] tracking-[0.35em] text-white/50 uppercase font-bold">Maquete Álbum</span>
        <div className="flex items-center gap-2">
          {album && (
            <span className={`text-[9px] px-2 py-0.5 rounded border tracking-widest ${isAprovado ? 'bg-green-500/15 border-green-500/30 text-green-300' : 'bg-yellow-500/10 border-yellow-500/25 text-yellow-300/70'}`}>
              {labelStatus}
            </span>
          )}
          <button onClick={() => setOpen(o => !o)}
            className="text-[10px] tracking-[0.2em] uppercase px-3 py-1.5 rounded-xl border border-white/40 bg-white/5 text-white font-semibold hover:bg-white/10 transition-all"
            style={{ boxShadow: '0 0 10px 2px rgba(255,255,255,0.15)' }}>
            {open ? 'FECHAR' : 'VER MAIS →'}
          </button>
        </div>
      </div>

      {/* Inline panel */}
      {open && (
        <div className="p-4 flex flex-col gap-4">
          {/* Image */}
          {imgUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imgUrl} alt="Maquete Álbum" className="w-full rounded-xl object-contain border border-white/10" />
          )}

          {/* Album info */}
          {album?.id ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3 flex flex-col gap-1">
                <span className="text-[8px] tracking-[0.3em] text-white/25 uppercase">Fotos p/Álbum</span>
                <span className="text-lg font-semibold text-white">{album.num_fotografias ?? '—'}</span>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3 flex flex-col gap-1">
                <span className="text-[8px] tracking-[0.3em] text-white/25 uppercase">Estado</span>
                <span className={`text-sm font-medium ${isAprovado ? 'text-green-300' : 'text-yellow-300/70'}`}>{labelStatus}</span>
              </div>
              {album.data_entrega_fotos && (
                <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3 flex flex-col gap-1">
                  <span className="text-[8px] tracking-[0.3em] text-white/25 uppercase">Entrada de Fotos</span>
                  <span className="text-sm text-white/70">{fmtAl(album.data_entrega_fotos)}</span>
                </div>
              )}
              {album.data_aprovacao && (
                <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3 flex flex-col gap-1">
                  <span className="text-[8px] tracking-[0.3em] text-white/25 uppercase">Data Aprovação</span>
                  <span className="text-sm text-white/70">{fmtAl(album.data_aprovacao)}</span>
                </div>
              )}
              {album.data_prevista_entrega && (
                <div className="col-span-2 bg-white/[0.03] border border-white/[0.06] rounded-xl p-3 flex flex-col gap-1">
                  <span className="text-[8px] tracking-[0.3em] text-white/25 uppercase">Data Prevista Entrega</span>
                  <span className="text-sm text-white/70">{fmtAl(album.data_prevista_entrega)}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-white/30 italic text-center py-2">A preparar o seu álbum...</p>
          )}

          {/* Feedback */}
          {feedback && (
            <p className="text-sm text-green-400 text-center tracking-wide">{feedback}</p>
          )}

          {/* Action buttons */}
          {album?.id && !isAprovado && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button onClick={handleAprovar} disabled={saving}
                className="py-3 rounded-xl border border-green-500/40 bg-green-500/10 text-green-300 font-bold text-xs tracking-widest uppercase hover:bg-green-500/20 transition-all disabled:opacity-50"
                style={{ boxShadow: '0 0 12px 2px rgba(74,222,128,0.12)' }}>
                {saving ? '...' : '✓ APROVADO'}
              </button>
              <a href={`/portal-cliente/album-alteracao?ref=${encodeURIComponent(portalRef)}`}
                className="py-3 rounded-xl border border-white/30 bg-white/5 text-white/70 font-bold text-xs tracking-widest uppercase hover:bg-white/10 transition-all text-center"
                style={{ boxShadow: '0 0 10px 2px rgba(255,255,255,0.08)' }}>
                ✎ FAZER ALTERAÇÃO
              </a>
            </div>
          )}
          {isAprovado && (
            <div className="py-3 rounded-xl border border-green-500/30 bg-green-500/8 text-center">
              <span className="text-green-300 text-xs tracking-widest font-bold uppercase">✓ Álbum Aprovado</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── payment phases ───────────────────────────────────────────────────────────

type Pagamento = {
  id: string
  fase_pagamento: string[]
  metodo_pagamento: string[]
  valor_liquidado: number | null
  data_pagamento: string | null
}

function PaymentPhasesSection({ referencia, valorTotal, pagamentos, onRefresh, refreshing }: {
  referencia: string
  valorTotal: number
  pagamentos: Pagamento[]
  onRefresh: () => void
  refreshing: boolean
}) {
  const adj = 400
  const remainder = Math.max(0, (valorTotal || 0) - adj)
  const faseValores: Record<string, number> = {
    'ADJUDICAÇÃO': valorTotal > 0 ? adj : 0,
    'REFORÇO':     valorTotal > 0 ? Math.round(remainder * 0.8 * 100) / 100 : 0,
    'FINAL':       valorTotal > 0 ? Math.round(remainder * 0.2 * 100) / 100 : 0,
  }
  const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
  const fmtD = (d: string | null) => {
    if (!d) return null
    const dt = new Date(d.split('T')[0] + 'T00:00:00')
    return `${String(dt.getDate()).padStart(2,'0')} ${MESES[dt.getMonth()]} ${dt.getFullYear()}`
  }

  const totalPagoGeral = pagamentos.reduce((s, p) => s + (p.valor_liquidado ?? 0), 0)
  const faltaGeral = Math.max(0, (valorTotal || 0) - totalPagoGeral)
  // Se soma total paga >= valor total do serviço → todas as fases liquidadas
  const tudoLiquidado = (valorTotal || 0) > 0 && totalPagoGeral >= (valorTotal || 0)

  // Cascata: ADJ → REFORÇO → FINAL — o totalPagoGeral preenche por ordem
  const cumAdj     = faseValores['ADJUDICAÇÃO']
  const cumReforco = cumAdj + faseValores['REFORÇO']
  const cumFinal   = cumReforco + faseValores['FINAL']
  const faseCum: Record<string, number> = {
    'ADJUDICAÇÃO': cumAdj,
    'REFORÇO':     cumReforco,
    'FINAL':       cumFinal,
  }

  return (
    <div className="mb-6 pb-6 border-b border-white/[0.06]">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] tracking-[0.3em] text-white/25 uppercase">Fases de Pagamento</span>
          <button onClick={onRefresh} title="Atualizar" className="text-white/20 hover:text-gold transition-colors">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={refreshing ? 'animate-spin' : ''}>
              <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
            </svg>
          </button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {['ADJUDICAÇÃO','REFORÇO','FINAL'].map(label => {
          const valorFase  = faseValores[label]
          const cumThresh  = faseCum[label]
          const prevThresh = cumThresh - valorFase
          const totalPago = Math.max(0, Math.min(totalPagoGeral, cumThresh) - prevThresh)
          const falta = Math.max(0, valorFase - totalPago)
          const liquidado = tudoLiquidado || (valorFase > 0 && totalPagoGeral >= cumThresh)
          const parcial = totalPago > 0 && !liquidado
          const pct = valorFase > 0 ? Math.min(100, Math.round((totalPago / valorFase) * 100)) : 0
          const pagsByTag = pagamentos.filter(p => p.fase_pagamento.includes(label))
          const pags = pagsByTag.length > 0 ? pagsByTag : (totalPago > 0 ? pagamentos : [])
          const lastPag = pags[pags.length - 1]
          const metodos = Array.from(new Set(pags.flatMap(p => p.metodo_pagamento)))

          const borderCls = liquidado ? 'bg-green-500/8 border-green-500/25'
            : parcial ? 'bg-orange-500/5 border-orange-500/20'
            : 'bg-white/[0.02] border-white/[0.06]'
          const valorCls = liquidado ? 'text-green-400' : parcial ? 'text-orange-400' : 'text-white/50'
          const statusLabel = liquidado ? 'LIQUIDADO' : parcial ? 'PARCIAL' : 'PENDENTE'
          const statusCls = liquidado ? 'text-green-400/80 bg-green-500/10'
            : parcial ? 'text-orange-400/80 bg-orange-500/10'
            : 'text-white/20 bg-white/5'
          const dotCls = liquidado ? 'bg-green-400' : parcial ? 'bg-orange-400' : 'bg-white/20'

          return (
            <div key={label} className={`flex flex-col gap-2.5 p-4 rounded-xl border transition-all ${borderCls}`}>
              <span className="text-[9px] tracking-[0.35em] text-white/30 uppercase">{label}</span>
              <span className={`text-lg font-semibold ${valorCls}`}>{valorFase.toLocaleString('pt-PT')} €</span>
              <div className="h-1 rounded-full bg-white/8 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${liquidado ? 'bg-green-400' : parcial ? 'bg-orange-400' : 'bg-white/10'}`}
                  style={{ width: `${pct}%` }} />
              </div>
              <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full w-fit ${statusCls}`}>
                <div className={`w-1.5 h-1.5 rounded-full ${dotCls}`} />
                <span className="text-[9px] tracking-widest">{statusLabel}</span>
              </div>
              <div className="flex flex-col gap-0.5 pt-1 border-t border-white/[0.05]">
                {totalPago > 0 && (
                  <span className="text-[10px] text-white/40">
                    Pago: <span className={`font-medium ${liquidado ? 'text-green-400' : 'text-orange-400'}`}>{totalPago.toLocaleString('pt-PT')} €</span>
                  </span>
                )}
                {!liquidado && falta > 0 && (
                  <span className="text-[10px] text-white/30">
                    Falta: <span className="text-white/50 font-medium">{falta.toLocaleString('pt-PT')} €</span>
                  </span>
                )}
                {lastPag?.data_pagamento && <span className="text-[10px] text-white/25">{fmtD(lastPag.data_pagamento)}</span>}
                {metodos.length > 0 && <span className="text-[10px] text-white/20">{metodos.join(', ')}</span>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── contrato proposta section ────────────────────────────────────────────────

function ContratoPropostaSection({ evento, blocks, settings, contratoDisponivel, contratoUrl, portalRef, pagamentos, loadPagamentos, pagRefreshing }: {
  evento: any
  blocks: Block[]
  settings: { hiddenNav: string[] }
  contratoDisponivel: boolean | null
  contratoUrl: string | null
  portalRef: string
  pagamentos: any[]
  loadPagamentos: () => void
  pagRefreshing: boolean
}) {
  const fotoItems: string[] = evento.servico_foto ?? []
  const videoItems: string[] = evento.servico_video ?? []
  const hasFoto  = fotoItems.length > 0
  const hasVideo = videoItems.length > 0
  const contratoHref = (contratoUrl ?? '/eventos-2026/' + evento.id + '/contrato') + '?readonly=1'

  return (
    <>
      {/* Contrato status banner */}
      {!contratoDisponivel && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl mb-6 border bg-white/[0.02] border-white/[0.08]">
          <div className="w-2 h-2 rounded-full flex-shrink-0 bg-white/20" />
          <div className="flex-1">
            <p className="text-xs font-semibold tracking-wider text-white/30">CONTRATO INDISPONÍVEL</p>
            <p className="text-[10px] text-white/25 mt-0.5">O contrato ainda não foi disponibilizado. Será notificado quando estiver pronto.</p>
          </div>
        </div>
      )}
      {contratoDisponivel && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400" />
              <p className="text-xs font-semibold tracking-wider text-green-400">CONTRATO DISPONÍVEL</p>
            </div>
            <a href={contratoHref} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-white/50 text-[10px] hover:text-white/80 transition-all">
              Abrir em nova aba ↗
            </a>
          </div>
          <iframe
            src={contratoHref}
            className="w-full rounded-xl border border-white/10"
            style={{ height: '80vh', minHeight: '600px' }}
            title="Contrato de Prestação de Serviços"
          />
        </div>
      )}
      <NotionBlocks blocks={blocks.filter(b => b.type !== 'image')} hiddenNav={settings.hiddenNav} />
      <div className="mt-8 pt-6 border-t border-white/[0.06]">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-5 bg-gold rounded-full" />
          <span className="text-[11px] tracking-[0.4em] text-gold uppercase font-semibold">A Vossa Escolha</span>
          {evento.proposta && (
            <span className="ml-auto text-[9px] tracking-widest text-white/30 uppercase bg-white/[0.04] border border-white/[0.08] px-3 py-1 rounded-full">
              {evento.proposta}
            </span>
          )}
        </div>

        <div className={`grid gap-4 ${hasFoto && hasVideo ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          {hasFoto && (
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.06] flex items-center gap-2">
                <svg className="w-4 h-4 text-gold/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                </svg>
                <span className="text-[10px] tracking-[0.3em] text-white/50 uppercase font-semibold">Serviço de Fotografia</span>
              </div>
              <ul className="p-4 space-y-2">
                {fotoItems.map((item, i) => (
                  <li key={i} className="flex items-center gap-3 py-1.5 border-b border-white/[0.04] last:border-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-gold/50 flex-shrink-0" />
                    <span className="text-sm text-white/70 tracking-wide">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {hasVideo && (
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.06] flex items-center gap-2">
                <svg className="w-4 h-4 text-gold/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
                </svg>
                <span className="text-[10px] tracking-[0.3em] text-white/50 uppercase font-semibold">Serviço de Vídeo</span>
              </div>
              <ul className="p-4 space-y-2">
                {videoItems.map((item, i) => (
                  <li key={i} className="flex items-center gap-3 py-1.5 border-b border-white/[0.04] last:border-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-gold/50 flex-shrink-0" />
                    <span className="text-sm text-white/70 tracking-wide">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {((evento.valor_foto as number ?? 0) + (evento.valor_video as number ?? 0)) > 0 && (
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-gold/5 border border-gold/20">
              <span className="text-[10px] tracking-widest text-gold/60 uppercase">Total do Serviço</span>
              <span className="text-gold font-bold text-lg">
                {((evento.valor_foto as number ?? 0) + (evento.valor_video as number ?? 0)).toLocaleString('pt-PT')} €
              </span>
            </div>
            <PaymentPhasesSection
              referencia={portalRef}
              valorTotal={(evento.valor_foto as number ?? 0) + (evento.valor_video as number ?? 0)}
              pagamentos={pagamentos}
              onRefresh={loadPagamentos}
              refreshing={pagRefreshing}
            />
          </div>
        )}
      </div>
    </>
  )
}

// ─── pre-wedding calendar ─────────────────────────────────────────────────────

type PreWeddingSlot = { id: string; date: string; time: string; local: string }

function PreWeddingSection({ slots, reservedSlotId, reservingSlotId, showReservedWarning, blocks, settings, onReserve, onNotificarNoivos, sendingNotifNoivos, notifNoivosEnviado }: {
  slots: PreWeddingSlot[]
  reservedSlotId: string | null
  reservingSlotId: string | null
  showReservedWarning: boolean
  blocks: Block[]
  settings: { hiddenNav: string[] }
  onReserve: (slotId: string) => void
  onNotificarNoivos?: () => void
  sendingNotifNoivos?: boolean
  notifNoivosEnviado?: boolean
}) {
  const MESES_FULL = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']
  const DIAS_ABBR  = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']

  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`
  const [year, setYear]   = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())

  const hasSlotDate = (dateStr: string) => slots.some(s => s.date === dateStr)

  function calDays(): Array<{ dateStr: string | null; day: number | null }> {
    const firstDow = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells: Array<{ dateStr: string | null; day: number | null }> = []
    for (let i = 0; i < firstDow; i++) cells.push({ dateStr: null, day: null })
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
      cells.push({ dateStr: ds, day: d })
    }
    return cells
  }

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1) } else setMonth(m => m - 1)
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1) } else setMonth(m => m + 1)
  }

  // All upcoming slots sorted
  const upcomingSlots = [...slots]
    .filter(s => s.date >= todayStr)
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.time.localeCompare(b.time))

  const fmtSlotDate = (ds: string) => {
    const [y, m, d] = ds.split('-').map(Number)
    const dt = new Date(y, m - 1, d)
    return {
      day: String(d).padStart(2, '0'),
      month: MESES_FULL[m - 1].slice(0, 3).toUpperCase(),
      weekday: DIAS_ABBR[dt.getDay()],
      full: `${String(d).padStart(2,'0')} ${MESES_FULL[m-1]} ${y}`,
    }
  }

  const cells = calDays()

  return (
    <>
      {/* NotionBlocks removido — conteúdo da página vem de portais.settings */}
      <div className="mt-8 pt-6 border-t border-white/[0.06]">
        {/* Section header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-5 bg-gold rounded-full" />
          <span className="text-[11px] tracking-[0.4em] text-gold uppercase font-semibold">Marcar Pré-Wedding</span>
        </div>

        {upcomingSlots.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 rounded-2xl border border-white/[0.06] bg-white/[0.01] text-center">
            <svg className="w-8 h-8 text-white/15 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
            </svg>
            <p className="text-xs text-white/25 tracking-wide">Ainda não há datas disponíveis.</p>
            <p className="text-[10px] text-white/15 mt-1">Em breve serão disponibilizadas datas para o pré-wedding.</p>
          </div>
        ) : (
          <>
            {/* Calendar overview */}
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] overflow-hidden mb-6">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
                <button onClick={prevMonth} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/40 hover:text-white/80 transition-all text-lg">‹</button>
                <span className="text-xs tracking-[0.2em] text-white/60 uppercase font-medium">{MESES_FULL[month]} {year}</span>
                <button onClick={nextMonth} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/40 hover:text-white/80 transition-all text-lg">›</button>
              </div>
              <div className="grid grid-cols-7 border-b border-white/[0.04]">
                {DIAS_ABBR.map(d => (
                  <div key={d} className="py-2 text-center text-[9px] tracking-widest text-white/20 uppercase">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 p-2 gap-1">
                {cells.map((cell, idx) => {
                  if (!cell.dateStr) return <div key={idx} />
                  const active = hasSlotDate(cell.dateStr)
                  const isPast = cell.dateStr < todayStr
                  return (
                    <div key={cell.dateStr}
                      className={`relative aspect-square flex flex-col items-center justify-center rounded-xl text-xs font-medium
                        ${active ? 'bg-gold/15 border border-gold/30 text-gold font-bold'
                          : isPast ? 'text-white/10' : 'text-white/25'}`}
                    >
                      {cell.day}
                      {active && <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-gold" />}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Slots list with Reservar buttons */}
            <div className="space-y-3">
              <p className="text-[10px] tracking-[0.3em] text-white/25 uppercase mb-4">Datas Disponíveis</p>
              {showReservedWarning && (
                <div className="flex items-start gap-3 px-4 py-3 mb-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                  <svg className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/></svg>
                  <p className="text-xs text-amber-300/90 leading-relaxed">
                    Já tens uma data reservada. Para alterar, por favor contacta-nos directamente.
                  </p>
                </div>
              )}
              {upcomingSlots.map(slot => {
                const d = fmtSlotDate(slot.date)
                return (
                  <div key={slot.id} className="flex items-center gap-4 px-4 py-4 rounded-2xl bg-white/[0.02] border border-white/[0.07] hover:border-gold/20 transition-all">
                    {/* Date badge */}
                    <div className="flex-shrink-0 flex flex-col items-center justify-center w-12 h-12 rounded-xl bg-gold/10 border border-gold/20">
                      <span className="text-base font-bold text-gold leading-none">{d.day}</span>
                      <span className="text-[9px] tracking-wider text-gold/60 uppercase">{d.month}</span>
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-white/30 uppercase tracking-widest">{d.weekday}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-sm font-semibold text-white/80">{slot.time}</span>
                        {slot.local && (
                          <span className="text-xs text-white/40 truncate">📍 {slot.local}</span>
                        )}
                      </div>
                    </div>
                    {/* Reservar button */}
                    {(() => {
                      const isThisReserved   = reservedSlotId === slot.id
                      const isOtherReserved  = !!reservedSlotId && reservedSlotId !== slot.id
                      const isReserving      = reservingSlotId === slot.id
                      if (isThisReserved) return (
                        <button
                          onClick={() => onReserve(slot.id)}
                          className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-500/20 border border-green-500/40 text-green-400 text-xs font-bold tracking-wide cursor-default">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                          Reservado
                        </button>
                      )
                      if (isOtherReserved) return (
                        <span className="flex-shrink-0 px-4 py-2 rounded-xl border border-white/[0.06] text-white/15 text-xs tracking-wide">
                          Reservar
                        </span>
                      )
                      return (
                        <button
                          onClick={() => onReserve(slot.id)}
                          disabled={isReserving}
                          className="flex-shrink-0 px-4 py-2 rounded-xl bg-gold text-black text-xs font-bold tracking-wide hover:bg-gold/80 transition-all disabled:opacity-50">
                          {isReserving ? '...' : 'Reservar'}
                        </button>
                      )
                    })()}
                  </div>
                )
              })}
            </div>
          </>
        )}

        {onNotificarNoivos && (
          <div className="mt-6 pt-5 border-t border-white/[0.06] flex flex-col items-center gap-2">
            <button
              onClick={onNotificarNoivos}
              disabled={sendingNotifNoivos || notifNoivosEnviado}
              className="w-full py-3 rounded-xl border border-white/40 bg-white/5 text-white font-semibold text-xs tracking-widest uppercase hover:bg-white/10 transition-all disabled:opacity-50"
              style={{ boxShadow: '0 0 10px 2px rgba(255,255,255,0.12)' }}>
              {notifNoivosEnviado ? '✓ CARD ENVIADO' : sendingNotifNoivos ? '...' : 'NOTIFICAR NOIVOS'}
            </button>
          </div>
        )}
      </div>
    </>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

function PortalSubPageContent() {
  const { id } = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const [blocks, setBlocks] = useState<Block[]>([])
  const [settings, setSettings] = useState<{ hiddenNav: string[] }>({ hiddenNav: [] })
  const [settingsBlockId, setSettingsBlockId] = useState<string | null>(null)
  const [title, setTitle] = useState(searchParams.get('title') ?? '')
  const fromId = searchParams.get('from')
  const fromTitle = searchParams.get('fromTitle')
  const refParam = searchParams.get('portalRef')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [editing, setEditing] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    // Sub-páginas do portal de exemplo (sem refParam): admin só com sessão de admin,
    // decidido mais abaixo pelo isAdmin da /api/portais-clientes (os noivos chegam
    // aqui a partir da Proposta Criativa e não devem ver os controlos de edição).
    if (!refParam) return
    // ?admin=1 na URL → activa admin imediatamente E persiste em sessionStorage
    // para que continue activo nas navegações seguintes sem ter de incluir o
    // parâmetro em todas as URLs.
    if (searchParams.get('admin') === '1') {
      sessionStorage.setItem(`portalAdmin_${refParam}`, 'true')
      setIsAdmin(true)
      return
    }
    if (sessionStorage.getItem(`portalAdmin_${refParam}`) === 'true') setIsAdmin(true)
  }, [refParam, searchParams])

  const [editingPhotos, setEditingPhotos] = useState(false)
  const [error, setError] = useState('')
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([])
  const [portalRef, setPortalRef] = useState('')

  // Also check admin when portalRef state loads (for portals without URL refParam)
  useEffect(() => {
    if (portalRef && !refParam) {
      const key = `portalAdmin_${portalRef}`
      // ?admin=1 também activa quando o portalRef carrega depois
      if (searchParams.get('admin') === '1') {
        sessionStorage.setItem(key, 'true')
        setIsAdmin(true)
        return
      }
      if (sessionStorage.getItem(key) === 'true') setIsAdmin(true)
    }
  }, [portalRef, refParam, searchParams])
  const [portalTotal, setPortalTotal] = useState(0)
  // Sufixo &total= para os links do Registar Pagamento (proposta aceite → ficha do evento)
  const totalRegistoQS = (() => { const t = portalTotal > 0 ? portalTotal : (eventoData ? (eventoData.valor_foto ?? 0) + (eventoData.valor_video ?? 0) : 0); return t > 0 ? `&total=${t}` : '' })
  const [portalFoto, setPortalFoto] = useState<number | null>(null)
  const [portalVideo, setPortalVideo] = useState<number | null>(null)
  const [portalExtras, setPortalExtras] = useState<number | null>(null)
  const [pagRefreshing, setPagRefreshing] = useState(false)
  const DEFAULT_GUIA_LINKS = {
    blogUrl: 'https://www.rlprod.pt/blog-list1',
    fotosSelecaoUrl: FORM_SELECAO_FOTOS_URL,
    fotosVerMaisUrl: '',
    fotosConvidadosUrl: 'https://tally.so/r/w56N86',
    dadosContratoUrl: '/contrato-cps/casamento',
    pagamentosRegistoUrl: '/registar-pagamento',
  }
  const [guiaLinks, setGuiaLinks] = useState<{blogUrl?:string,fotosSelecaoUrl?:string,fotosVerMaisUrl?:string,fotosConvidadosUrl?:string,dadosContratoUrl?:string,pagamentosRegistoUrl?:string}>(DEFAULT_GUIA_LINKS)
  const [parceiros, setParceiros] = useState<Array<{imageUrl:string;url?:string}>>([])
  const [portalSettingsBlockId, setPortalSettingsBlockId] = useState<string|null>(null)
  const [editingParceiros, setEditingParceiros] = useState(false)
  const [parceirosForm, setParceirosForm] = useState<Array<{imageUrl:string;url?:string}>>([])
  const [savingParceiros, setSavingParceiros] = useState(false)
  const [subpageHeaderUrl, setSubpageHeaderUrl] = useState('')
  const [portalHeroImageUrl, setPortalHeroImageUrl] = useState('')
  const [designPremiumPages, setDesignPremiumPages] = useState<string[]>([])
  // id do portal: endereço da página dos convidados (/convidados/<id>)
  const [portalRowId, setPortalRowId] = useState<string | null>(null)
  // Novo design (tema RL) só nos portais em teste (lidos pelo endereço)
  const temaRL = useTemaRL()
  const [preWeddingSlots, setPreWeddingSlots] = useState<Array<{id:string;date:string;time:string;local:string}>>([])
  const [reservedSlotId, setReservedSlotId] = useState<string | null>(null)
  const [reservingSlotId, setReservingSlotId] = useState<string | null>(null)
  const [showReservedWarning, setShowReservedWarning] = useState(false)
  const [editingPreWedding, setEditingPreWedding] = useState(false)
  const [preWeddingForm, setPreWeddingForm] = useState<Array<{id:string;date:string;time:string;local:string}>>([])
  const [savingSlots, setSavingSlots] = useState(false)
  const [sendingNotifNoivos, setSendingNotifNoivos] = useState(false)
  const [notifNoivosEnviado, setNotifNoivosEnviado] = useState(false)

  const [eventoData, setEventoData] = useState<any>(null)
  const [contratoDisponivel, setContratoDisponivel] = useState<boolean | null>(null)
  const [contratoUrl, setContratoUrl] = useState<string | null>(null)
  const [portalSettingsObj, setPortalSettingsObj] = useState<any>({})
  const [propostaData, setPropostaData] = useState<{ nome: string; servicos_foto: string[]; servicos_video: string[]; valor?: string | null } | null>(null)
  const [propostaToken, setPropostaToken] = useState('')
  const [savingPropostaToken, setSavingPropostaToken] = useState(false)
  const [editingPropostaToken, setEditingPropostaToken] = useState(false)
  const [propostaTokenForm, setPropostaTokenForm] = useState('')
  const [notionServicos, setNotionServicos] = useState<{ proposta: string | null; servico_foto: string[]; servico_video: string[] } | null>(null)
  const [pageTitles, setPageTitles] = useState<Record<string, string>>({})
  // Lista de sub-páginas do portal pai — para a sidebar Atmosphère
  const [parentNavPages, setParentNavPages] = useState<Array<{ id: string; title: string }>>([])
  useEffect(() => carregarNavPortal(PORTAL_PAGE_ID, setParentNavPages), [])
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleInput, setTitleInput] = useState('')
  const [savingTitle, setSavingTitle] = useState(false)
  const [calloutLinks, setCalloutLinks] = useState<Record<string, Record<string, string>>>({})
  const [editingCalloutLinks, setEditingCalloutLinks] = useState(false)
  const [calloutLinksForm, setCalloutLinksForm] = useState<Record<string, string>>({})
  const [savingCalloutLinks, setSavingCalloutLinks] = useState(false)
  const [fotosVerMaisUrlForm, setFotosVerMaisUrlForm] = useState('')
  const [briefingLinks, setBriefingLinks] = useState<Record<string, string>>({})
  const [pageHeaders, setPageHeaders] = useState<Record<string, string>>({})
  const [uploadingPageHeader, setUploadingPageHeader] = useState(false)
  /** Map de fotos da página Pré-Wedding (slot → URL). Gerido 100% no app, sem Notion.
   *  Slots: 'hero', 'intro', 'tript-0', 'cen-0/1/2', 'custom-<id>' (secções custom). */
  const [pwPhotos, setPwPhotos] = useState<Record<string, string>>({})
  const [uploadingPwSlot, setUploadingPwSlot] = useState<string | null>(null)
  /** Secções personalizadas (texto + foto) adicionadas pelo admin na página. */
  const [pwSections, setPwSections] = useState<PwSection[]>([])
  /** Intro editável (substitui leitura do Notion após migração). */
  const [pwIntro, setPwIntro] = useState<PwIntro | null>(null)
  /** 3 cenários editáveis (substitui leitura do Notion após migração). */
  const [pwCenarios, setPwCenarios] = useState<PwCenario[] | null>(null)
  const [briefingInfo, setBriefingInfo] = useState<Record<string, BriefingExt>>({})
  // Equipa da ficha do evento (fotógrafos e videógrafos), mostrada na "Equipa atribuída" do briefing
  const [equipaFicha, setEquipaFicha] = useState<Array<{ role: string; name: string }>>([])
  useEffect(() => {
    if (!refParam || !(searchParams.get('title') ?? '').toUpperCase().includes('BRIEFING')) return
    const bonito = (n: string) => n.toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase())
    fetch(`/api/equipa-do-dia?ref=${encodeURIComponent(refParam)}`)
      .then(r => r.json())
      .then(d => setEquipaFicha((d?.equipa ?? []).map((e: { role: string; name: string }) => ({ role: e.role, name: bonito(e.name) }))))
      .catch(() => {})
  }, [refParam, searchParams])

  // Fichas Individuais (NOIVO / NOIVA / etc.) — accordion editável com
  // caixas de texto label + value que o admin/cliente preenche.
  type FichaCampo = { id: string; label: string; value: string }
  const [briefingFichas, setBriefingFichas] = useState<Record<string, FichaCampo[]>>({})
  const [openFichaKey, setOpenFichaKey] = useState<string | null>(null)
  const [fichaSaving, setFichaSaving] = useState(false)
  // Guarda anti-perda: o loader de settings volta a correr sempre que a janela
  // ganha foco e repoe as fichas com o que esta no servidor. Enquanto houver
  // alteracoes por gravar, esse refetch nao pode tocar em briefingFichas, senao
  // apaga o que o utilizador esta a escrever nas caixas de texto.
  const [fichaDirty, setFichaDirty] = useState(false)
  const fichaDirtyRef = useRef(false)
  const markFichaDirty = () => { fichaDirtyRef.current = true; setFichaDirty(true) }
  // Aviso do browser se tentar sair com fichas por guardar.
  useEffect(() => {
    if (!fichaDirty) return
    const onLeave = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [fichaDirty])
  const [editingBriefingInfo, setEditingBriefingInfo] = useState(false)
  const [briefingFieldsForm, setBriefingFieldsForm] = useState<Array<{ label: string; value: string }>>([])
  const [editingInfoGeral, setEditingInfoGeral] = useState(false)
  const [infoGeralForm, setInfoGeralForm] = useState('')
  const [savingInfoGeral, setSavingInfoGeral] = useState(false)
  const [savingBriefingInfo, setSavingBriefingInfo] = useState(false)
  const [editingEquipa, setEditingEquipa] = useState(false)
  const [equipaForm, setEquipaForm] = useState<Array<{ role: string; name: string }>>([])
  const [savingEquipa, setSavingEquipa] = useState(false)
  const [editingBriefing, setEditingBriefing] = useState(false)
  const [briefingForm, setBriefingForm] = useState<Record<string, string>>({})
  const [savingBriefing, setSavingBriefing] = useState(false)
  const [sendingBriefing, setSendingBriefing] = useState(false)
  const [briefingSent, setBriefingSent] = useState(false)
  const [cronogramaStatus, setCronogramaStatus] = useState<Record<string, boolean>>({})
  const [satisfacao, setSatisfacao] = useState<{ nota: number; comentario: string; submetidoEm: string } | null>(null)
  const [notaSat, setNotaSat] = useState(0)
  const [hoverNotaSat, setHoverNotaSat] = useState(0)
  const [comentarioSat, setComentarioSat] = useState('')
  const [enviandoSat, setEnviandoSat] = useState(false)
  const [enviadoSat, setEnviadoSat] = useState(false)
  const [erroSat, setErroSat] = useState<string | null>(null)

  const isSobrePage       = title.toUpperCase().includes('SOBRE')
  const isSobreViewMode   = isSobrePage && !editing && !editingPhotos && !editingParceiros && !editingBriefing && !editingCalloutLinks && !editingPreWedding

  // SOBRE O MENU é fullscreen 100vh/100vw — bloqueia scroll do body para garantir
  // que nunca aparecem barras de scroll, independentemente do conteúdo dos blocos.
  useEffect(() => {
    if (typeof document === 'undefined') return
    if (isSobreViewMode) {
      const prevHtml = document.documentElement.style.overflow
      const prevBody = document.body.style.overflow
      document.documentElement.style.overflow = 'hidden'
      document.body.style.overflow = 'hidden'
      return () => {
        document.documentElement.style.overflow = prevHtml
        document.body.style.overflow = prevBody
      }
    }
  }, [isSobreViewMode])

  // Sobre o Menu → SEMPRE design premium (foto background fullscreen),
  // como o Pagamentos. Outras páginas podem ser marcadas via admin toggle.
  const isDesignPremium   = isSobrePage || (id ? designPremiumPages.includes(id) : false)
  const dpEffectivePhoto  = (() => {
    if (!isDesignPremium) return ''
    const perPage = id ? pageHeaders[id as string] : undefined
    return perPage === 'none' ? '' : (perPage || subpageHeaderUrl || portalHeroImageUrl)
  })()
  const isPaymentsPage    = title.toUpperCase().includes('PAGAMENTO')
  const isGuiaPage        = title.toUpperCase().includes('GUIA') && !title.toUpperCase().includes('WEDDING')
  const isPreWeddingPage  = title.toUpperCase().includes('WEDDING')
  const isContratoPage    = title.toUpperCase().includes('CONTRATO')
  const isBriefingPage    = title.toUpperCase().includes('BRIEFING')
  const isFotografiasPage = title.toUpperCase().includes('FOTOGRAF')
  // Vista bloqueada para freelancers: abrem o briefing via "Ver Briefing" no
  // seu portal e só podem ver MESMO o briefing — escondemos toda a navegação
  // (sidebar, menu, Voltar, sino de notificações) para não acederem ao portal
  // completo dos noivos. Ativada com ?freelancer=1 no URL do iframe.
  const isFreelancerView  = searchParams.get('freelancer') === '1'
  // Modo partilha (?partilha=1): mostra so esta pagina, sem qualquer
  // navegacao para o resto do portal. Usado pelo botao "Copiar link".
  const isPartilha        = searchParams.get('partilha') === '1'
  const isFilmePage       = title.toUpperCase().includes('FILME') || title.toUpperCase().includes('NOSSO FILME')
  const isSatisfacaoPage   = title.toUpperCase().includes('SAT.') || title.toUpperCase().includes('SATISF')
  const isCronogramaPage   = title.toUpperCase().includes('CRONOGRAMA')
  // Tema RL: etapas do cronograma que vêm de outras tabelas (preparação, briefing à equipa)
  const [cronoAuto, setCronoAuto] = useState<{ reuniaoPreparacao?: boolean; preWeddingMarcado?: boolean; briefingEquipa?: boolean }>({})
  useEffect(() => {
    const r = portalRef || refParam
    if (!temaRL || !isCronogramaPage || !r) return
    fetch(`/api/cronograma-auto?ref=${encodeURIComponent(r)}`).then(x => x.ok ? x.json() : {}).then(setCronoAuto).catch(() => {})
  }, [temaRL, isCronogramaPage, portalRef, refParam])

  const loadPagamentos = useCallback(async () => {
    setPagRefreshing(true)
    try {
      let ps: Record<string, any> = {}
      let settingsBlockIdVal: string | null = null

      if (refParam) {
        // Ref-based portal: load settings from Supabase
        // E em PARALELO os settings do template-mestre (Notion) para usar
        // como fallback nos campos VISUAIS (fotos, layout, etc.) — assim
        // alterar o template propaga a todos os portais que não tenham
        // override pessoal para esse campo. Tudo o que é específico do
        // casal (referência, noivos, valores, datas, estados das
        // entregas, mensagens, URLs das galerias, password, etc.)
        // continua a ser preservado do portal individual.
        const [d, templateD] = await Promise.all([
          fetch(`/api/portais?ref=${encodeURIComponent(refParam)}`).then(r => r.json()),
          fetch(`/api/portais-clientes?id=${PORTAL_PAGE_ID}&settingsOnly=1`, { cache: 'no-store' }).then(r => r.json()).catch(() => null),
        ])
        ps = d.portal?.settings ?? {}
        setPortalRowId(d.portal?.id ?? null)

        // ── Apply template fallback APENAS para campos visuais ──
        const tmpl: Record<string, any> = templateD?.settings ?? {}
        const useTemplateIfEmpty = (campo: string) => {
          const cur = ps[campo]
          const isEmpty =
            cur === undefined || cur === null || cur === '' ||
            (Array.isArray(cur) && cur.length === 0)
          if (isEmpty && tmpl[campo] !== undefined && tmpl[campo] !== null && tmpl[campo] !== '') {
            ps[campo] = tmpl[campo]
          }
        }

        // Foto-hero global e das sub-páginas (placeholder se template
        // vazio também)
        useTemplateIfEmpty('heroImageUrl')
        useTemplateIfEmpty('subpageHeaderUrl')

        // pageHeaders: merge — overrides do portal vencem sobre template
        if (tmpl.pageHeaders && typeof tmpl.pageHeaders === 'object') {
          ps.pageHeaders = { ...(tmpl.pageHeaders ?? {}), ...(ps.pageHeaders ?? {}) }
        }

        // pwPhotos: merge — override pessoal vence; campos vazios herdam
        if (tmpl.pwPhotos && typeof tmpl.pwPhotos === 'object') {
          ps.pwPhotos = { ...(tmpl.pwPhotos ?? {}), ...(ps.pwPhotos ?? {}) }
        }
        // pwHeroPhoto (legacy single field) — só usa template se ambos
        // pwPhotos.hero e o legacy estão vazios
        if (!ps.pwHeroPhoto && tmpl.pwHeroPhoto) {
          ps.pwHeroPhoto = tmpl.pwHeroPhoto
        }

        // pwSections / pwIntro / pwCenarios: editoriais do Pré-Wedding —
        // só herdam se o portal individual NUNCA tocou neles
        useTemplateIfEmpty('pwSections')
        useTemplateIfEmpty('pwIntro')
        useTemplateIfEmpty('pwCenarios')

        // parceiros: lista global — só herda se o portal não tem própria
        useTemplateIfEmpty('parceiros')

        // guiaLinks: merge — campos default do template vêm como fallback;
        // links específicos do casal (já preenchidos no portal) ganham
        if (tmpl.guiaLinks && typeof tmpl.guiaLinks === 'object') {
          ps.guiaLinks = { ...(tmpl.guiaLinks ?? {}), ...(ps.guiaLinks ?? {}) }
        }
        // designPremiumPages: lista de páginas com design premium ON
        useTemplateIfEmpty('designPremiumPages')
      } else {
        // Main portal: load settings from Notion
        const d = await fetch(`/api/portais-clientes?id=${PORTAL_PAGE_ID}&bust=1`, { cache: 'no-store' }).then(r => r.json())
        setIsAdmin(!!d.isAdmin)
        ps = d.settings ?? {}
        settingsBlockIdVal = d.settingsBlockId ?? null
        // Auto-extract reference from portal page blocks if not in settings
        if (!ps.referencia) {
          for (const b of (d.blocks ?? []) as Block[]) {
            if (b.type === 'paragraph') {
              const text = plainText(b.paragraph?.rich_text ?? [])
              if (/^(referên|referência|referencia|ref\.?\s*:|ref\s+)/i.test(text.trim())) {
                ps.referencia = text.replace(/^.*?:\s*/i, '').trim()
                break
              }
            }
          }
        }
      }

      const ref: string = ps.referencia ?? refParam ?? ''
      const total: number = ps.valorTotal ?? 0
      setPortalFoto(ps.valorFoto ?? null)
      setPortalVideo(ps.valorVideo ?? null)
      setPortalExtras(ps.valorExtras ?? null)
      const loadedGuiaLinks = { ...(ps.guiaLinks ?? {}) }
      // Migrate old payment URL to correct one
      if (/tally\.so\/r\/(81Gxyo|A72PQB)/.test(loadedGuiaLinks.pagamentosRegistoUrl ?? '')) {
        loadedGuiaLinks.pagamentosRegistoUrl = '/registar-pagamento'
      }
      setGuiaLinks({ ...DEFAULT_GUIA_LINKS, ...loadedGuiaLinks })
      setParceiros(ps.parceiros ?? [])
      setPortalSettingsBlockId(settingsBlockIdVal)
      setSubpageHeaderUrl(ps.subpageHeaderUrl ?? '')
      setPortalHeroImageUrl(ps.heroImageUrl ?? '')
      setDesignPremiumPages(ps.designPremiumPages ?? [])
      // Unificado com a secção "Marcação" da ficha: quando o admin aprova
      // (bookingActive), usa os bookingSlots; senão cai para os preWeddingSlots antigos.
      const slots = ps.bookingActive && Array.isArray(ps.bookingSlots) && ps.bookingSlots.length
        ? ps.bookingSlots
        : (ps.preWeddingSlots ?? [])
      setPreWeddingSlots(slots)
      const savedId = ps.bookingReservedSlotId ?? ps.preWeddingReservedSlotId ?? null
      const validId = savedId && slots.some((s: {id: string}) => s.id === savedId) ? savedId : null
      setReservedSlotId(validId)
      setContratoDisponivel(ps.contratoDisponivel ?? false)
      // Links internos (/eventos-2026/<id>/contrato) são sempre recalculados a
      // partir do evento do próprio portal — portais antigos herdaram do modelo
      // o contrato de outro casal.
      const storedContratoUrl: string | null = ps.contratoUrl ?? null
      const contratoUrlInterno = !storedContratoUrl || storedContratoUrl.startsWith('/eventos-2026/')
      setContratoUrl(contratoUrlInterno ? null : storedContratoUrl)
      setPortalSettingsObj(ps)
      const pt = ps.pageTitles ?? {}
      setPageTitles(pt)
      if (id && pt[id as string]) setTitle(pt[id as string])
      setCalloutLinks(ps.calloutLinks ?? {})
      setBriefingLinks(ps.briefingLinks ?? {})
      setPageHeaders(ps.pageHeaders ?? {})
      // pwPhotos é o novo formato; pwHeroPhoto era o legacy (foto abaixo do hero)
      const photos = { ...(ps.pwPhotos ?? {}) }
      if (ps.pwHeroPhoto && !photos.hero) photos.hero = ps.pwHeroPhoto
      setPwPhotos(photos)
      setPwSections(Array.isArray(ps.pwSections) ? ps.pwSections : [])
      setPwIntro(ps.pwIntro && typeof ps.pwIntro === 'object' ? ps.pwIntro : null)
      setPwCenarios(Array.isArray(ps.pwCenarios) ? ps.pwCenarios : null)
      setBriefingInfo(ps.briefingInfo ?? {})
      if (!fichaDirtyRef.current) setBriefingFichas(ps.briefingFichas ?? {})
      setCronogramaStatus(ps.cronogramaStatus ?? {})
      setSatisfacao(ps.satisfacao ?? null)

      // Proposta token (links portal to CRM lead proposal)
      const propToken = ps.propostaToken ?? ''
      setPropostaToken(propToken)
      setPropostaTokenForm(propToken)

      if (ref) {
        setPortalRef(ref)
        setPortalTotal(total)
        const fetches: Promise<any>[] = [
          fetch(`/api/pagamentos-by-ref?ref=${encodeURIComponent(ref)}`).then(r => r.json()).catch(() => ({})),
          fetch(`/api/evento-by-ref?ref=${encodeURIComponent(ref)}`).then(r => r.json()).catch(() => ({})),
        ]
        if (propToken) fetches.push(fetch(`/api/crm-proposta-by-token?token=${encodeURIComponent(propToken)}`).then(r => r.json()).catch(() => ({})))
        const results = await Promise.all(fetches)
        const [pd, ed, propd] = results
        setPagamentos(pd.payments ?? [])
        if (ed.found) {
          setEventoData(ed.evento)
          if ((ps.contratoDisponivel ?? false) && contratoUrlInterno) {
            setContratoUrl(`/eventos-2026/${ed.evento.id}/contrato`)
          }
          // Serviços da proposta directamente do Notion
          setNotionServicos({
            proposta:      ed.evento.proposta      ?? null,
            servico_foto:  ed.evento.servico_foto  ?? [],
            servico_video: ed.evento.servico_video ?? [],
          })
        }
        if (propd?.found) {
          setPropostaData(propd.proposta)
          // Se o portal não tem valorTotal definido, usa o valor da proposta CRM
          if (!total && propd.proposta?.valor) {
            const v = parseFloat(String(propd.proposta.valor).replace(',', '.'))
            if (!isNaN(v) && v > 0) setPortalTotal(v)
          }
        }
      }
    } catch {
      // Silently fail — portal still renders with available data
    } finally {
      setPagRefreshing(false)
    }
  }, [refParam])

  useEffect(() => {
    loadPagamentos()
  }, [loadPagamentos])

  // Refresca pagamentos ao voltar à aba (sem poll — poupa egress).
  // A carga inicial fica no useEffect acima; aqui só reavaliamos quando
  // o utilizador regressa ao separador. Parado/escondido = 0 leituras.
  useEffect(() => {
    const onBack = () => { if (!document.hidden) loadPagamentos() }
    document.addEventListener('visibilitychange', onBack)
    window.addEventListener('focus', onBack)
    return () => {
      document.removeEventListener('visibilitychange', onBack)
      window.removeEventListener('focus', onBack)
    }
  }, [loadPagamentos])

  // Dedicated fetch for proposta data — runs immediately from refParam (URL param)
  // This is independent of loadPagamentos so it works even if other fetches fail
  useEffect(() => {
    if (!refParam) return
    fetch(`/api/evento-by-ref?ref=${encodeURIComponent(refParam)}`)
      .then(r => r.json())
      .then(ed => {
        if (ed.found) {
          setNotionServicos({
            proposta:      ed.evento.proposta      ?? null,
            servico_foto:  ed.evento.servico_foto  ?? [],
            servico_video: ed.evento.servico_video ?? [],
          })
        }
      })
      .catch(() => {})
  }, [refParam])

  const loadBlocks = useCallback(async (bust = false) => {
    if (!id) return
    const url = `/api/portais-clientes?id=${id}${bust ? '&bust=1' : ''}`
    try {
      const d = await fetch(url).then(r => r.json())
      if (d.error) {
        // API error — silently fail, portal renders without Notion blocks
        setBlocks([])
      } else {
        // Patch: para portais de casamento (CAS_*), substituir 'batizado' /
        // 'vosso bebé' por 'casamento' nos textos vindos do Notion.
        const ref = portalRef || refParam || ''
        const isCasamento = /^CAS[_-]/i.test(ref)
        const fixText = (text: string): string => isCasamento && text
          ? text
              .replace(/grande dia do vosso bebé/gi, 'grande dia do vosso casamento')
              .replace(/dia do vosso bebé/gi, 'dia do vosso casamento')
              .replace(/vosso bebé/gi, 'vosso casamento')
              .replace(/gestão do batizado/gi, 'gestão do casamento')
              .replace(/dia do batizado/gi, 'dia do casamento')
              .replace(/do batizado/gi, 'do casamento')
              .replace(/o batizado/gi, 'o casamento')
              .replace(/\bBatizado\b/g, 'Casamento')
              .replace(/\bBATIZADO\b/g, 'CASAMENTO')
              .replace(/\bbatizado\b/g, 'casamento')
          : text
        const patchBlocks = (bks: any[]): any[] => isCasamento
          ? bks.map(b => {
              const out: any = { ...b }
              const types = ['paragraph','heading_1','heading_2','heading_3','bulleted_list_item','numbered_list_item','quote','callout','to_do','toggle','code']
              for (const t of types) {
                if (out[t]?.rich_text && Array.isArray(out[t].rich_text)) {
                  out[t] = { ...out[t], rich_text: out[t].rich_text.map((rt: any) => rt ? {
                    ...rt,
                    plain_text: rt.plain_text ? fixText(rt.plain_text) : rt.plain_text,
                    text: rt.text ? { ...rt.text, content: rt.text.content ? fixText(rt.text.content) : rt.text.content } : rt.text,
                  } : rt) }
                }
              }
              if (out.child_page?.title) out.child_page = { ...out.child_page, title: fixText(out.child_page.title) }
              if (Array.isArray(out.children)) out.children = patchBlocks(out.children)
              return out
            })
          : bks
        setBlocks(patchBlocks(d.blocks ?? []))
        setSettings(d.settings ?? { hiddenNav: [] })
        setSettingsBlockId(d.settingsBlockId ?? null)
      }
    } catch {
      // Network error — portal still renders (payments, contrato, etc. work independently)
      setBlocks([])
    }
  }, [id])

  useEffect(() => {
    if (!id) return
    loadBlocks().finally(() => setLoading(false))
    if (!title) {
      fetch(`/api/notion-page-title?id=${id}`)
        .then(r => r.json())
        .then(d => { if (d.title) setTitle(d.title) })
        .catch(() => {})
    }
  }, [id, loadBlocks])

  async function handleRefresh() {
    setRefreshing(true)
    await loadBlocks(true)
    setRefreshing(false)
  }

  async function handleSaved() {
    setEditing(false)
    setRefreshing(true)
    await loadBlocks(true)
    setRefreshing(false)
  }

  async function handlePhotosDone() {
    setEditingPhotos(false)
    // Reload fresh blocks from Notion after a short delay (eventual consistency)
    setTimeout(() => loadBlocks(true), 1500)
  }

  const [publishing, setPublishing] = useState(false)
  const [published,  setPublished]  = useState(false)

  async function handlePublicar() {
    setPublishing(true)
    try {
      await fetch('/api/portais', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // Sincroniza fotos + lista de páginas em Design Premium
          photoSettings: {
            subpageHeaderUrl,
            pageHeaders,
            designPremiumPages,
          },
          tipoPortal: 'casamento',
        }),
      })
      setPublished(true)
      setTimeout(() => setPublished(false), 3000)
    } finally { setPublishing(false) }
  }

  async function savePortalSettings(newSettings: Record<string, any>) {
    if (refParam) {
      await fetch('/api/portais', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referencia: refParam, updates: { settings: newSettings } }),
      })
    } else {
      // Template sub-page: save to Notion
      const res = await fetch('/api/portal-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageId: PORTAL_PAGE_ID, settings: newSettings, settingsBlockId: portalSettingsBlockId }),
      })
      const saved = await res.json().catch(() => ({}))
      if (saved.settingsBlockId) setPortalSettingsBlockId(saved.settingsBlockId)
      // Sync all photo fields to every casamento portal in Supabase
      const photoFields: Record<string, any> = {}
      if (newSettings.heroImageUrl     !== undefined) photoFields.heroImageUrl     = newSettings.heroImageUrl
      if (newSettings.galleryUrls      !== undefined) photoFields.galleryUrls      = newSettings.galleryUrls
      if (newSettings.subpageHeaderUrl !== undefined) photoFields.subpageHeaderUrl = newSettings.subpageHeaderUrl
      if (newSettings.pageHeaders      !== undefined) photoFields.pageHeaders      = newSettings.pageHeaders
      if (Object.keys(photoFields).length > 0) {
        fetch('/api/portais', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ photoSettings: photoFields, tipoPortal: 'casamento' }),
        })
      }
    }
  }

  async function handleSaveTitle() {
    if (!id || !titleInput.trim()) return
    setSavingTitle(true)
    const newPt = { ...pageTitles, [id as string]: titleInput.trim() }
    await savePortalSettings({ ...portalSettingsObj, pageTitles: newPt })
    setPageTitles(newPt)
    setTitle(titleInput.trim())
    setEditingTitle(false)
    setSavingTitle(false)
  }

  async function handleUploadPageHeader(file: File) {
    if (!id) return
    setUploadingPageHeader(true)
    try {
      const url = await uploadWithProgress(file, () => {})
      const newPH = { ...pageHeaders, [id as string]: url }
      await savePortalSettings({ ...portalSettingsObj, pageHeaders: newPH })
      setPageHeaders(newPH)
    } finally { setUploadingPageHeader(false) }
  }

  async function handleRemovePageHeader() {
    if (!id) return
    // 'none' sentinel = explicitly no photo (overrides global default)
    const newPH = { ...pageHeaders, [id as string]: 'none' }
    await savePortalSettings({ ...portalSettingsObj, pageHeaders: newPH })
    setPageHeaders(newPH)
  }

  // ── Fotos da página Pré-Wedding — geridas no app por slot, sem Notion ──
  async function handleUploadPwPhoto(slot: string, file: File) {
    setUploadingPwSlot(slot)
    try {
      const url = await uploadWithProgress(file, () => {})
      const next = { ...pwPhotos, [slot]: url }
      await savePortalSettings({ ...portalSettingsObj, pwPhotos: next })
      setPwPhotos(next)
    } finally { setUploadingPwSlot(null) }
  }
  async function handleRemovePwPhoto(slot: string) {
    const next = { ...pwPhotos }
    delete next[slot]
    await savePortalSettings({ ...portalSettingsObj, pwPhotos: next })
    setPwPhotos(next)
  }

  // ── Intro editável (substitui leitura do Notion) ──
  async function handleSavePwIntro(next: PwIntro) {
    await savePortalSettings({ ...portalSettingsObj, pwIntro: next })
    setPwIntro(next)
  }
  // ── Cenário editável: grava por índice ──
  async function handleSavePwCenario(idx: number, next: PwCenario) {
    const arr = pwCenarios ? [...pwCenarios] : []
    while (arr.length <= idx) arr.push({ num: String(arr.length + 1).padStart(2, '0'), title: '', paragraphs: [], bullets: [] })
    arr[idx] = next
    await savePortalSettings({ ...portalSettingsObj, pwCenarios: arr })
    setPwCenarios(arr)
  }

  // ── Secções personalizadas (texto + foto) na página Pré-Wedding ──
  async function handleChangePwSections(next: PwSection[]) {
    // Limpa fotos órfãs (slots custom-<id> que já não existem)
    const validIds = new Set(next.map(s => s.id))
    const cleanedPhotos: Record<string, string> = {}
    for (const [k, v] of Object.entries(pwPhotos)) {
      if (!k.startsWith('custom-')) { cleanedPhotos[k] = v; continue }
      const sid = k.slice('custom-'.length)
      if (validIds.has(sid)) cleanedPhotos[k] = v
    }
    // Liga as URLs de foto às secções para render directo
    const withPhotos = next.map(s => ({ ...s, photoUrl: cleanedPhotos[`custom-${s.id}`] || null }))
    await savePortalSettings({ ...portalSettingsObj, pwSections: withPhotos, pwPhotos: cleanedPhotos })
    setPwSections(withPhotos)
    setPwPhotos(cleanedPhotos)
  }

  async function handleToggleDesignPremium() {
    if (!id) return
    const already = designPremiumPages.includes(id)
    const newList = already ? designPremiumPages.filter(p => p !== id) : [...designPremiumPages, id]
    await savePortalSettings({ ...portalSettingsObj, designPremiumPages: newList })
    setDesignPremiumPages(newList)
  }

  async function handleSaveBriefingInfo() {
    if (!id) return
    setSavingBriefingInfo(true)
    const existing = briefingInfo[id as string] ?? {}
    const newBI = { ...briefingInfo, [id as string]: { ...existing, fields: briefingFieldsForm } }
    await savePortalSettings({ ...portalSettingsObj, briefingInfo: newBI })
    setBriefingInfo(newBI)
    setEditingBriefingInfo(false)
    setSavingBriefingInfo(false)
  }

  async function handleSaveInfoGeral() {
    if (!id) return
    setSavingInfoGeral(true)
    const existing = briefingInfo[id as string] ?? {}
    const newBI = { ...briefingInfo, [id as string]: { ...existing, infoGeral: infoGeralForm } }
    await savePortalSettings({ ...portalSettingsObj, briefingInfo: newBI })
    setBriefingInfo(newBI)
    setEditingInfoGeral(false)
    setSavingInfoGeral(false)
  }

  async function handleSaveEquipa() {
    if (!id) return
    setSavingEquipa(true)
    const existing = briefingInfo[id as string] ?? {}
    const newBI = { ...briefingInfo, [id as string]: { ...existing, equipa: equipaForm } }
    await savePortalSettings({ ...portalSettingsObj, briefingInfo: newBI })
    setBriefingInfo(newBI)
    setEditingEquipa(false)
    setSavingEquipa(false)
  }

  // Save genérico para todas as secções do BriefingExtensions
  async function handleSaveBriefingExt(patch: Partial<BriefingExt>) {
    if (!id) return
    const pid = id as string
    const junta = (bi: Record<string, any> | undefined) => ({ ...(bi ?? {}), [pid]: { ...(bi?.[pid] ?? {}), ...patch } })
    // Atualiza as duas cópias locais: sem isto, gravar a seguir outra coisa do portal
    // (ex.: uma ficha) reenviava o briefing antigo e apagava o que acabou de ser gravado
    setBriefingInfo(prev => junta(prev)) // optimistic
    setPortalSettingsObj((prev: any) => ({ ...prev, briefingInfo: junta(prev?.briefingInfo) }))
    if (refParam) {
      // Só o que mudou; o servidor junta ao que já está gravado
      await fetch('/api/portais', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referencia: refParam, briefingPatch: { pageId: pid, patch } }),
      })
    } else {
      await savePortalSettings({ ...portalSettingsObj, briefingInfo: junta(briefingInfo) })
    }
  }

  async function handleSaveCalloutLinks() {
    if (!id) return
    setSavingCalloutLinks(true)
    const newCL = { ...calloutLinks, [id as string]: calloutLinksForm }
    const newGuiaLinks = isFotografiasPage
      ? { ...guiaLinks, fotosVerMaisUrl: fotosVerMaisUrlForm.trim() }
      : guiaLinks
    await savePortalSettings({ ...portalSettingsObj, calloutLinks: newCL, guiaLinks: newGuiaLinks })
    setCalloutLinks(newCL)
    setGuiaLinks(newGuiaLinks)
    setEditingCalloutLinks(false)
    setSavingCalloutLinks(false)
  }

  async function toggleCronogramaSection(blockId: string) {
    const newStatus = { ...cronogramaStatus, [blockId]: !cronogramaStatus[blockId] }
    setCronogramaStatus(newStatus)
    await savePortalSettings({ ...portalSettingsObj, cronogramaStatus: newStatus })
  }

  const SAT_LABELS = ['', 'Fraco', 'Razoável', 'Bom', 'Muito Bom', 'Excelente']

  async function submeterSatisfacao() {
    if (notaSat === 0) { setErroSat('Seleciona uma classificação.'); return }
    setEnviandoSat(true)
    setErroSat(null)
    try {
      const resposta = { nota: notaSat, comentario: comentarioSat.trim(), submetidoEm: new Date().toISOString() }
      const newSettings = { ...portalSettingsObj, satisfacao: resposta }
      await savePortalSettings(newSettings)
      setPortalSettingsObj(newSettings)

      // Notificar admin
      const nomePortal = portalSettingsObj.noiva && portalSettingsObj.noivo
        ? `${portalSettingsObj.noiva} & ${portalSettingsObj.noivo}`
        : portalRef || refParam || 'Portal Cliente'
      fetch('/api/media-portal/notify-satisfacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nomeProjeto: nomePortal,
          cliente:     nomePortal,
          ref:         portalRef || refParam || '',
          nota:        notaSat,
          comentario:  comentarioSat.trim(),
        }),
      }).catch(() => {})

      setSatisfacao(resposta)
      setEnviadoSat(true)
    } catch {
      setErroSat('Erro ao enviar. Tenta novamente.')
    }
    setEnviandoSat(false)
  }

  async function handleSaveBriefing() {
    setSavingBriefing(true)
    const newBL = { ...briefingLinks, ...briefingForm }
    await savePortalSettings({ ...portalSettingsObj, briefingLinks: newBL })
    setBriefingLinks(newBL)
    setEditingBriefing(false)
    setSavingBriefing(false)
  }

  async function handleEnviarBriefing() {
    const ref = portalRef || refParam
    if (!ref) return
    setSendingBriefing(true)
    try {
      // Get evento info (id, local, data) from referencia
      const ev = await fetch(`/api/evento-by-ref?ref=${encodeURIComponent(ref)}`).then(r => r.json())
      const briefing_url = typeof window !== 'undefined' ? window.location.href : ''
      const evento_id = ev?.evento?.id ?? ev?.id ?? null
      const local = ev?.evento?.local ?? ev?.local ?? null
      const data_casamento = ev?.evento?.data_evento ?? ev?.data_evento ?? null
      // 1) Preparar: guardar o link do briefing no evento.
      await fetch('/api/evento-equipa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referencia: ref, briefing_url, evento_id, local, data_casamento }),
      })
      // 2) Distribuir à equipa: desbloqueia "Ver Briefing" + notificação + email
      //    a todos os membros atribuídos a este evento (sem lista = todos).
      await fetch('/api/briefing-equipa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referencia: ref, evento_id, local, data_casamento }),
      }).catch(() => {})
      setBriefingSent(true)
      setTimeout(() => setBriefingSent(false), 3000)
    } finally {
      setSendingBriefing(false)
    }
  }

  // Find all callout blocks (with images) across blocks tree
  function findCalloutCards(bks: Block[]): Block[] {
    const out: Block[] = []
    for (const b of bks) {
      if (b.type === 'callout') {
        const hasImg = (b.children ?? []).some((c: Block) => c.type === 'image')
        if (hasImg) out.push(b)
      }
      if (b.type === 'column_list' || b.type === 'column') {
        out.push(...findCalloutCards(b.children ?? []))
      }
    }
    return out
  }

  const hasImages = findImageBlocks(blocks).length > 0

  // ── Sidebar Atmosphère (presentation only) ────────────────────────────
  const _atmTitleFor = (p: { id: string; title: string }) =>
    (pageTitles[p.id] ?? p.title).replace(/\s*\(\d+\)\s*$/, '')
  const _atmHref = (pid: string, t: string) => {
    const qs = new URLSearchParams()
    qs.set('title', t)
    if (portalRef) qs.set('portalRef', portalRef)
    return `/portal-cliente/${pid}?${qs.toString()}`
  }
  // Item "Início" no topo da nav — leva à home do portal
  const _atmHomeHref = portalRef
    ? `/portal-cliente/ref/${encodeURIComponent(portalRef)}`
    : '/portal-cliente'
  const _atmInicioItem: SidebarNavItem = {
    id: '__inicio__',
    label: 'Início',
    href: _atmHomeHref,
    active: false,
  }
  const _bloqueado = !isAdmin && portalBloqueado(portalSettingsObj, pagamentos)
  const _atmNavItems: SidebarNavItem[] = [_atmInicioItem, ...parentNavPages
    .filter(p => !((portalSettingsObj?.hiddenNav ?? []) as string[]).includes(p.id))
    .filter(p => {
      // Ocultar "Guia dos Noivos" (mantém só Guia Pré-Wedding)
      const t = ((portalSettingsObj?.pageTitles?.[p.id] ?? p.title) || '').toUpperCase()
      if (t.includes('GUIA DOS NOIVOS')) return false
      return true
    })
    .map(p => {
      const t = _atmTitleFor(p)
      return {
        id: p.id,
        label: t,
        active: id === p.id,
        href: _atmHref(p.id, t),
        locked: _bloqueado && !paginaSempreAberta(t),
      }
    })]
  const _atmWeddingIso: string | null = portalSettingsObj?.data ?? null
  const _atmWeddingDate = _atmWeddingIso
    ? (() => {
        const m = _atmWeddingIso.match(/^(\d{4})-(\d{2})-(\d{2})/)
        if (!m) return null
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0)
      })()
    : null
  const _atmSidebar = (
    <>
      <SidebarCouple
        noiva={portalSettingsObj?.noiva ?? null}
        noivo={portalSettingsObj?.noivo ?? null}
        data={portalSettingsObj?.dataFormatada ?? null}
        fotoUrl={portalSettingsObj?.casalFotoUrl ?? null}
      />
      <SidebarNav items={_atmNavItems} falta={_bloqueado ? emFalta(portalSettingsObj, pagamentos) : undefined} />
      <SidebarMiniCountdown
        weddingDate={_atmWeddingDate}
        coupleCode={portalSettingsObj?.referencia ?? portalRef ?? null}
      />
    </>
  )

  // Portal entregue automaticamente: até à adjudicação paga + contrato assinado
  // só Contrato e Pagamentos abrem (links diretos às outras páginas mostram isto)
  if (_bloqueado && !paginaSempreAberta(title) && !loading) {
    return (
      <PortalShell sidebar={_atmSidebar}>
        <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px' }}>
          <CaixaBloqueio falta={emFalta(portalSettingsObj, pagamentos)}
            hrefContrato={_atmNavItems.find(i => /CONTRATO/i.test(i.label))?.href}
            hrefPagamentos={_atmNavItems.find(i => /PAGAMENTO/i.test(i.label))?.href} />
        </div>
      </PortalShell>
    )
  }

  // ── Atmosphère view (text-only sub-pages: Atendimento, Lista de Presentes, etc.)
  //    Aplica-se quando NÃO está em edit-mode, NÃO é Sobre (full-screen) e NÃO é design premium.
  //    Sub-páginas especiais (Pagamentos/Contrato/Pré-Wedding/Briefing/Guia) caem no render
  //    existente em baixo.
  const _atmIsSimple = !editing && !editingPhotos && !editingParceiros && !editingBriefing
    && !editingCalloutLinks && !editingPreWedding && !editingPropostaToken
    && !isSobreViewMode && !isDesignPremium
    && !isPaymentsPage && !isContratoPage && !isPreWeddingPage && !isBriefingPage && !isGuiaPage && !isSobrePage
    && !isFotografiasPage && !isFilmePage && !isSatisfacaoPage && !isCronogramaPage
    && !error
  const _atmEffectiveHeader = (() => {
    const perPage = id ? pageHeaders[id as string] : undefined
    return perPage === 'none' ? '' : (perPage || subpageHeaderUrl || portalHeroImageUrl)
  })()
  const _atmBackHref = fromId
    ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}`
    : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : '/portal-cliente'

  // ── Cronograma no novo design (tema RL): só nos portais em teste ──
  if (temaRL && isCronogramaPage && !loading && !error && !editing && !editingPhotos && !isFreelancerView && !isPartilha) {
    const ps: any = portalSettingsObj ?? {}
    const hojeIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date())
    const dataEv = String(eventoData?.data_evento ?? ps.data ?? '').slice(0, 10)
    const pagos = (pagamentos ?? []).filter((x: any) => x.confirmado !== false)
    const faseConfirmada = (re: RegExp) => pagos.some((x: any) => Number(x.valor_liquidado ?? 0) > 0 &&
      (Array.isArray(x.fase_pagamento) ? x.fase_pagamento : [x.fase_pagamento]).some((f: any) => re.test(String(f ?? ''))))
    // O que a app já sabe, sem ninguém carregar no botão
    const automatico = (t: string): boolean => {
      const u = t.toUpperCase()
      if (u.includes('REUNIÃO INICIAL') || u.includes('REUNIAO INICIAL')) return true
      if (u.startsWith('CONTRATO')) return !!(ps.contratoDisponivel || ps.contratoAssinadoEm)
      if (u.startsWith('ADJUDICA')) return adjudicacaoPaga(pagos)
      if (u.includes('PRÉ-WEDDING') || u.includes('PRE-WEDDING')) return !!(ps.bookingReservedSlotId || ps.preWeddingReservedSlotId || ps.prewedding_url || cronoAuto.preWeddingMarcado)
      if (u.includes('PRÉ-CASAMENTO') || u.includes('PRE-CASAMENTO')) return !!cronoAuto.reuniaoPreparacao
      if (u.includes('BRIEFING DE EQUIPA')) return !!cronoAuto.briefingEquipa
      if (u.startsWith('REFOR')) return faseConfirmada(/REFOR|FINAL/i)
      if (u.startsWith('DIA DO CASAMENTO')) return !!dataEv && dataEv <= hojeIso
      if (u.startsWith('BACKUP')) return !!ps.armazenamento_backup
      if (u.startsWith('FOTOGRAFIAS')) return !!ps.fotos_finais_url
      if (u.startsWith('VÍDEO') || u.startsWith('VIDEO')) return !!ps.wedding_film_url
      if (u.startsWith('ENTREGA FINAL')) return !!(ps.fotos_finais_url && ps.wedding_film_url)
      return false
    }
    const frase = (v: string) => { const t = v.trim().replace(/[,.]$/, ''); return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : '' }
    const _etapas: EtapaRL[] = blocks.filter(b => b.type === 'callout').map(b => {
      const bruto = plainText(b.callout?.rich_text ?? []).trim()
      const [cab, ...resto] = bruto.split(/\s+-\s+/)
      const auto = automatico(bruto)
      return {
        id: b.id,
        titulo: frase(cab),
        texto: resto.join(' · ').trim().replace(/,$/, '') || undefined,
        feito: auto || !!cronogramaStatus[b.id],
        automatico: auto,
      }
    })
    const _intro = blocks.filter(b => b.type === 'paragraph' && plainText(b.paragraph?.rich_text ?? []).trim())
    return (
      <PortalShell sidebar={_atmSidebar} headerRight={<NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
        <CronogramaRL
          title={title}
          heroUrl={dpEffectivePhoto || _atmEffectiveHeader}
          backHref={_atmBackHref}
          etapas={_etapas}
          onAlternar={id2 => toggleCronogramaSection(id2)}
          intro={_intro.length > 0 ? (
            <IntroDropdown titulo="Como funciona o cronograma">
              <NotionBlocks blocks={_intro} hiddenNav={settings.hiddenNav} />
            </IntroDropdown>
          ) : undefined}
        />
      </PortalShell>
    )
  }

  // ── Área SAT no novo design (tema RL): só nos portais em teste ──
  if (temaRL && isSatisfacaoPage && !loading && !error && !editing && !editingPhotos && !isFreelancerView && !isPartilha) {
    const _primeiraImg = blocks.findIndex(b => b.type === 'image')
    const _texto = (_primeiraImg !== -1 ? blocks.slice(0, _primeiraImg) : blocks)
      .filter(b => b.type === 'paragraph' && plainText(b.paragraph?.rich_text ?? []).trim())
    return (
      <PortalShell sidebar={_atmSidebar} headerRight={<NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
        <SatisfacaoRL
          title={title}
          heroUrl={dpEffectivePhoto || _atmEffectiveHeader}
          backHref={_atmBackHref}
          intro={_texto.length > 0 ? (
            <IntroDropdown titulo="Sobre esta área">
              <NotionBlocks blocks={_texto} hiddenNav={settings.hiddenNav} />
            </IntroDropdown>
          ) : undefined}
          nota={notaSat}
          hover={hoverNotaSat}
          setNota={setNotaSat}
          setHover={setHoverNotaSat}
          comentario={comentarioSat}
          setComentario={setComentarioSat}
          onSubmeter={submeterSatisfacao}
          enviando={enviandoSat}
          erro={erroSat}
          resposta={satisfacao ?? (enviadoSat ? { nota: notaSat, comentario: comentarioSat.trim() } : null)}
        />
      </PortalShell>
    )
  }

  // ── O Nosso Filme no novo design (tema RL): só nos portais em teste ──
  if (temaRL && isFilmePage && !loading && !error && !editing && !editingPhotos && !isFreelancerView && !isPartilha) {
    const _links = calloutLinks[id as string] ?? {}
    const _img = (b: Block): string | null => {
      const c = (b.children ?? []).find((x: Block) => x.type === 'image')
      if (!c) return null
      return (c.image?.type === 'external' ? c.image.external?.url : c.image?.file?.url) ?? null
    }
    const _urlDe = (t: string): string => {
      const u = t.toUpperCase()
      return _links[t] || (
        u.includes('WEDDING FILM') ? (portalSettingsObj?.wedding_film_url ?? '') :
        u.includes('PRÉ-WEDDING') || u.includes('PRE-WEDDING') ? (portalSettingsObj?.video_prewedding_url ?? '') :
        u.includes('SAME DAY') ? (portalSettingsObj?.same_day_edit_url ?? '') :
        u.includes('TEASER') || u.includes('TRAILER') ? (portalSettingsObj?.teaser_url ?? '') : ''
      ) || ''
    }
    const _enviadoDe = (t: string): string | null => {
      const u = t.toUpperCase()
      const k = u.includes('WEDDING FILM') ? 'wedding_film_enviada'
        : u.includes('PRÉ-WEDDING') || u.includes('PRE-WEDDING') ? 'video_prewedding_enviada'
        : u.includes('SAME DAY') ? 'same_day_edit_enviada'
        : u.includes('TEASER') || u.includes('TRAILER') ? 'teaser_enviada' : ''
      return k ? (portalSettingsObj?.[k] ? String(portalSettingsObj[k]) : null) : null
    }
    const _callouts = findCalloutCards(blocks)
    const _base: VideoRL[] = _callouts.length
      ? _callouts.map(b => {
          const t = plainText(b.callout?.rich_text ?? []).trim()
          return { titulo: t, url: _urlDe(t) || null, capa: _img(b), principal: t.toUpperCase().includes('WEDDING FILM'), enviadoEm: _enviadoDe(t) }
        })
      : ['Wedding Film', 'Teaser', 'Pré-Wedding', 'Same Day Edit'].map(t => ({ titulo: t, url: _urlDe(t) || null, principal: t === 'Wedding Film', enviadoEm: _enviadoDe(t) }))
    // Ordem: Wedding Film, teaser, pré-wedding, same day edit
    const _ordem = ['WEDDING FILM', 'TEASER', 'PRÉ-WEDDING', 'SAME DAY']
    const _pos = (v: VideoRL) => { const u = v.titulo.toUpperCase(); const k = _ordem.findIndex(o => u.includes(o) || (o === 'TEASER' && u.includes('TRAILER')) || (o === 'PRÉ-WEDDING' && u.includes('PRE-WEDDING'))); return k === -1 ? 99 : k }
    // Vídeos extra (Ações Vídeo da ficha do evento): entram no fim, só os que têm link
    const _extras: VideoRL[] = (Array.isArray(portalSettingsObj?.videos_extra) ? portalSettingsObj.videos_extra : [])
      .filter((v: any) => v && String(v.url ?? '').trim())
      .map((v: any) => ({ titulo: String(v.titulo ?? '').trim() || 'Vídeo', url: String(v.url).trim(), enviadoEm: v.enviada ?? null }))
    const _videos = [...[..._base].sort((a, b) => _pos(a) - _pos(b)), ..._extras]
    // Texto introdutório (parágrafos antes do primeiro cartão de vídeo), dentro do dropdown
    const _primeiroCard = blocks.findIndex(b => findCalloutCards([b]).length > 0)
    const _intro = blocks.filter((b, k) => (_primeiroCard === -1 || k < _primeiroCard) && b.type === 'paragraph' && plainText(b.paragraph?.rich_text ?? []).trim())
    // Versão nova em roda: em teste só nestes portais
    const _refFilme = String(portalSettingsObj?.referencia ?? refParam ?? portalRef ?? '').toUpperCase()
    // Versão cinema (foto em ecrã inteiro): em todos os portais desde 17/12/2026 (imagens das capas do Vimeo)
    if (FILME_CINEMA_TODOS) {
      return (
        <FilmeCinema
          referencia={_refFilme}
          backHref={_atmBackHref}
          videos={_videos}
          dataCasamento={String(eventoData?.data_evento ?? portalSettingsObj?.data ?? '').slice(0, 10) || null}
          proposta={eventoData?.proposta ?? propostaData?.nome ?? null}
          paginaConvidados={portalRowId ? `https://portal.rlphotovideo.pt/convidados/${portalRowId}/filme` : null}
          estreia={portalSettingsObj?.wedding_film_estreia ?? null}
          noiva={portalSettingsObj?.noiva ?? null}
          noivo={portalSettingsObj?.noivo ?? null}
          fotoInicio={portalHeroImageUrl || _atmEffectiveHeader || null}
        />
      )
    }
    if (FILME_RODA_TODOS || FILME_RODA_REFS.includes(_refFilme)) {
      return (
        <PortalShell sidebar={_atmSidebar} headerRight={<NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
          <FilmeRoda
            title={title}
            heroUrl={dpEffectivePhoto || _atmEffectiveHeader}
            backHref={_atmBackHref}
            videos={_videos}
            dataCasamento={String(eventoData?.data_evento ?? portalSettingsObj?.data ?? '').slice(0, 10) || null}
            proposta={eventoData?.proposta ?? propostaData?.nome ?? null}
            intro={_intro.length > 0 ? <NotionBlocks blocks={_intro} hiddenNav={settings.hiddenNav} /> : undefined}
            paginaConvidados={portalRowId ? `https://portal.rlphotovideo.pt/convidados/${portalRowId}/filme` : null}
            estreia={portalSettingsObj?.wedding_film_estreia ?? null}
            referencia={portalSettingsObj?.referencia ?? refParam ?? portalRef ?? null}
            exemplo={FILME_EXEMPLO_REFS.includes(_refFilme)}
          />
        </PortalShell>
      )
    }
    return (
      <PortalShell sidebar={_atmSidebar} headerRight={<NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
        <FilmeRL
          title={title}
          heroUrl={dpEffectivePhoto || _atmEffectiveHeader}
          backHref={_atmBackHref}
          videos={_videos}
          dataCasamento={String(eventoData?.data_evento ?? portalSettingsObj?.data ?? '').slice(0, 10) || null}
          proposta={eventoData?.proposta ?? propostaData?.nome ?? null}
          estadoVideo={eventoData?.video_estado ?? null}
          intro={_intro.length > 0 ? (
            <IntroDropdown titulo="Sobre o vosso filme">
              <NotionBlocks blocks={_intro} hiddenNav={settings.hiddenNav} />
            </IntroDropdown>
          ) : undefined}
          acoes={<FilmeAcoes settings={portalSettingsObj} />}
          paginaConvidados={portalRowId ? `https://portal.rlphotovideo.pt/convidados/${portalRowId}/filme` : null}
          estreia={portalSettingsObj?.wedding_film_estreia ?? null}
          referencia={portalSettingsObj?.referencia ?? refParam ?? portalRef ?? null}
        />
      </PortalShell>
    )
  }

  // ── Pagamentos no novo design (tema RL): só nos portais em teste ──
  if (temaRL && isPaymentsPage && !loading && !error && !editing && !editingPhotos && !isFreelancerView && !isPartilha) {
    const _ref = portalSettingsObj?.referencia ?? refParam ?? portalRef ?? ''
    const _nomes = nomeNoivos(eventoData?.cliente, portalSettingsObj?.noiva || eventoData?.nome_noiva, portalSettingsObj?.noivo || eventoData?.nome_noivo)
    // Total: o da proposta aceite (portal, com os extras); se não houver, o da ficha do evento
    const _total = portalTotal > 0 ? portalTotal : (eventoData ? (eventoData.valor_foto ?? 0) + (eventoData.valor_video ?? 0) : 0)
    return (
      <PortalShell sidebar={_atmSidebar} headerRight={<NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
        <PagamentosRL
          title={title}
          heroUrl={dpEffectivePhoto || _atmEffectiveHeader}
          backHref={_atmBackHref}
          total={_total || 0}
          pagamentos={pagamentos as any}
          registarUrl={`/registar-pagamento?ref=${encodeURIComponent(_ref)}&noivos=${encodeURIComponent(_nomes)}&data=${encodeURIComponent(String(eventoData?.data_evento ?? portalSettingsObj?.data ?? '').slice(0, 10))}${_total > 0 ? `&total=${_total}` : ''}`}
          ibanNode={<SolicitarIbanBtn pronto={Object.keys(portalSettingsObj ?? {}).length > 0} referencia={_ref} nomeNoivos={_nomes} />}
          comoPagar={(() => {
            // Um dropdown por título da página (ex.: Controlo de Pagamentos, Formas de Pagamento)
            const seccoes: Array<{ titulo: string; blocks: Block[] }> = []
            // Fora: blocos que a app não mostra (vazios) e o "Valor do serviço" do modelo (o total certo está no resumo)
            const mostravel = (x: Block) => !['image', 'unsupported', 'child_database', 'divider'].includes(x.type)
              && !/valor (do|de) servi[cç]o/i.test(plainText(x[x.type]?.rich_text ?? []))
            for (const b of blocks.filter(mostravel)) {
              if (b.type.startsWith('heading_')) { seccoes.push({ titulo: plainText(b[b.type]?.rich_text ?? []).trim(), blocks: [] }); continue }
              if (!seccoes.length) seccoes.push({ titulo: 'Informação', blocks: [] })
              seccoes[seccoes.length - 1].blocks.push(b)
            }
            const comConteudo = seccoes.filter(sc => sc.titulo && sc.blocks.some(b => b.type !== 'paragraph' || plainText(b.paragraph?.rich_text ?? []).trim()))
            return comConteudo.length ? (
              <>{comConteudo.map(sc => (
                <IntroDropdown key={sc.titulo} titulo={sc.titulo}>
                  <NotionBlocks blocks={sc.blocks} hiddenNav={settings.hiddenNav} />
                </IntroDropdown>
              ))}</>
            ) : undefined
          })()}
          isAdmin={isAdmin}
          dataCasamento={String(eventoData?.data_evento ?? portalSettingsObj?.data ?? '').slice(0, 10) || null}
        />
      </PortalShell>
    )
  }

  // Equipa (painel do freelancer, ?freelancer=1, o que o Enviar Briefing desbloqueia):
  // o briefing abre no layout novo, igual ao link partilhado mas sem o Guia,
  // e só com as secções preenchidas (inclui as notas internas, não o histórico)
  if (isFreelancerView && isBriefingPage && !loading && !error && id) {
    const bi = briefingInfo[id as string] ?? {}
    const manual = (bi.equipa ?? []).filter(e => e?.name)
    const norm = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
    const jaTem = new Set(manual.map(e => norm(e.name)))
    const equipaT = [...manual, ...equipaFicha.filter(e => !jaTem.has(norm(e.name)))]
    const [noivaT, noivoT] = nomesDoCasal(portalSettingsObj, eventoData)
    const { historico: _hist, ...semHistorico } = bi
    return (
      <BriefingPartilha
        semGuia
        info={{ ...semHistorico, equipa: equipaT }}
        fichas={briefingFichas}
        equipa={equipaT.map(e => ({ role: e.role, name: e.name }))}
        nomes={{ noiva: noivaT, noivo: noivoT }}
        casal={eventoData ? { cliente: eventoData.cliente ?? '', data_evento: eventoData.data_evento ?? null, local: eventoData.local ?? '' } : null}
        capa={_atmEffectiveHeader || ''}
      />
    )
  }

  if (_atmIsSimple && !loading) {
    const handleEditTitle = () => {
      setTitleInput(title)
      setEditingTitle(true)
    }
    return (
      <PortalShell sidebar={_atmSidebar} headerRight={<NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
        {/* Admin actions bar */}
        {isAdmin && (
          <div className="abar">
            <button type="button" className="abtn" onClick={handleRefresh} disabled={refreshing}>
              <svg className={refreshing ? 'animate-spin' : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 11a8 8 0 1 0-.6 4" /><path d="M20 5v6h-6" />
              </svg>
              {refreshing ? 'A atualizar' : 'Atualizar'}
            </button>
            {hasImages && (
              <button type="button" className="abtn" onClick={() => setEditingPhotos(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="M5 17l4.5-4 3 2.5L16 11l3 3" />
                </svg>
                Fotos
              </button>
            )}
            <button type="button" className="abtn primary" onClick={() => setEditing(true)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 15V4M8 8l4-4 4 4" /><path d="M5 14v5h14v-5" />
              </svg>
              Publicar
            </button>
            <button type="button" className="abtn accent" onClick={() => setEditing(true)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l1.8 5.7L19.5 10l-5.7 1.3L12 17l-1.8-5.7L4.5 10l5.7-1.3Z" />
              </svg>
              Premium
            </button>
            <button type="button" className="abtn" onClick={() => setEditing(true)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 19l1-4L16 5l3 3L9 18l-4 1Z" /><path d="M14 7l3 3" />
              </svg>
              Editar
            </button>
          </div>
        )}

        {/* Hero */}
        <header className="subhero">
          {_atmEffectiveHeader ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={_atmEffectiveHeader} alt="" className="img" />
          ) : (
            <div className="ph img" data-label={`Fotografia · ${title}`} />
          )}
          <div className="scrim" />
          {/* Voltar — canto superior esquerdo do hero */}
          <a className="back back-hero" href={_atmBackHref}>
            <span className="chev">‹</span> Voltar
          </a>
          {isAdmin && (
            <div className="imgctrl">
              <button type="button" className="gbtn" onClick={() => setEditingPhotos(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="M5 17l4.5-4 3 2.5L16 11l3 3" />
                </svg>
                Trocar
              </button>
              {_atmEffectiveHeader && (
                <button type="button" className="gbtn danger" onClick={handleRemovePageHeader}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                  Remover
                </button>
              )}
            </div>
          )}
          <div className="cap">
            <div className="eyebrow e">RL Photo · Video</div>
            <div className="title">
              <h1>{title || 'Atendimento'}</h1>
              {isAdmin && (
                <span className="pencil" onClick={handleEditTitle}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 19l1-4L16 5l3 3L9 18l-4 1Z" /><path d="M14 7l3 3" />
                  </svg>
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Article */}
        <article className="subarticle">
          <div className="body">
            <NotionBlocks
              blocks={blocks.filter(b => b.type !== 'image')}
              hiddenNav={settings.hiddenNav}
              backUrl={_atmBackHref}
            />

            {/* Chat e histórico de mensagens (só páginas Atendimento) */}
            {portalRef && title.toUpperCase().includes('ATEND') && (
              <div className="msg-info-wrap">
                {/* Chat com a equipa (staff RL ↔ noivos) */}
                <ChatAtendimento referencia={portalRef} noivos={[portalSettingsObj?.noiva, portalSettingsObj?.noivo].filter(Boolean).join(' & ') || null} />

                {/* Histórico de mensagens + respostas da RL */}
                <AtendimentoThread referencia={portalRef} />

                <style jsx>{`
                  .msg-info-wrap {
                    margin: 40px 0 10px;
                  }
                  .msg-info {
                    border: 1px solid rgba(200,168,102,.22);
                    border-left: 2px solid rgba(200,168,102,.6);
                    background: linear-gradient(180deg, rgba(200,168,102,.04), rgba(200,168,102,.01));
                    padding: 26px 30px 24px;
                    border-radius: 4px;
                    margin-bottom: 18px;
                  }
                  .msg-info-eyebrow {
                    font-family: 'Hanken Grotesk', sans-serif;
                    font-size: 10px;
                    letter-spacing: .42em;
                    text-transform: uppercase;
                    color: #c8a866;
                    font-weight: 600;
                    margin-bottom: 12px;
                  }
                  .msg-info-title {
                    font-family: 'Cormorant Garamond', serif;
                    font-weight: 400;
                    font-size: 24px;
                    line-height: 1.25;
                    color: #efe7d6;
                    margin: 0 0 14px;
                  }
                  .msg-info-title em {
                    font-style: italic;
                    color: #d7bd87;
                  }
                  .msg-info p {
                    font-family: 'Hanken Grotesk', sans-serif !important;
                    font-size: 14.5px !important;
                    line-height: 1.75 !important;
                    color: #c3b8a3 !important;
                    margin: 0 0 12px !important;
                    font-weight: 400 !important;
                  }
                  .msg-info p strong {
                    color: #efe7d6;
                    font-weight: 600;
                  }
                  .msg-info-note {
                    margin: 14px 0 0 !important;
                    padding-top: 14px;
                    border-top: 1px solid rgba(239,231,214,.06);
                    font-size: 13.5px !important;
                    color: #8c8170 !important;
                  }
                `}</style>
              </div>
            )}
          </div>

          {/* Logo card final (mesmo que o template); no tema RL, assinatura dourada */}
          {temaRL ? (
            <div className="mt-12 mb-4 flex flex-col items-center text-center">
              <div className="w-16 h-px mb-6" style={{ background: 'linear-gradient(90deg, transparent, rgba(216,190,147,0.6), transparent)' }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/portal-noivos/logo-gold.png" alt="RL Photo Video" className="h-12 w-auto object-contain opacity-90" />
              <p className="mt-3 text-[9px] tracking-[0.45em] uppercase" style={{ color: 'rgba(216,190,147,0.65)' }}>Photo · Video · Wedding Moments</p>
            </div>
          ) : (
          <div className="logocard">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/portal-noivos/logo-ink.png" alt="RL Photo Video" />
            <div className="url">www.rlphotovideo.pt</div>
          </div>
          )}
        </article>
      </PortalShell>
    )
  }

  // ── Atmosphère view · CONTRATO · CPS ──────────────────────────────────────
  const _atmIsContrato = isContratoPage && !editing && !editingPhotos
    && !editingParceiros && !editingBriefing && !editingCalloutLinks
    && !editingPreWedding && !editingPropostaToken && !error
  if (_atmIsContrato && !loading) {
    const handleEditTitle = () => { setTitleInput(title); setEditingTitle(true) }
    // Serviços vêm do CRM proposta (propostaData) ou do Notion (notionServicos)
    const servicosFoto =
      (propostaData?.servicos_foto && propostaData.servicos_foto.length > 0
        ? propostaData.servicos_foto
        : notionServicos?.servico_foto ?? [])
    const servicosVideo =
      (propostaData?.servicos_video && propostaData.servicos_video.length > 0
        ? propostaData.servicos_video
        : notionServicos?.servico_video ?? [])
    // Total — porta settings > evento (valor_foto + valor_video + valor_extras)
    const totalEur = (portalTotal && portalTotal > 0)
      ? portalTotal
      : (eventoData ? (eventoData.valor_foto ?? 0) + (eventoData.valor_video ?? 0) + (eventoData.valor_extras ?? 0) : 0)
    // Pagamentos mapped to ContratoView shape
    const planos = (pagamentos ?? []).map((p: any, i: number) => ({
      label: p.descricao || p.label || ['Assinatura', 'Entrada', 'Final'][i] || `Fase ${i + 1}`,
      roman: ['I', 'II', 'III', 'IV', 'V'][i] ?? `${i + 1}`,
      valor: Number(p.valor ?? p.amount ?? 0),
      paid: p.pago === true || p.status === 'pago' || p.estado === 'pago' || p.paid === true,
      when: p.data_pagamento ? new Date(p.data_pagamento).toLocaleDateString('pt-PT') : (p.previsao ?? undefined),
    }))
    // Investimento — para mostrar a copy "Mais do que um serviço…" usamos
    // os parágrafos do Notion (filtra h1/h2 e imagens, fica só texto).
    const investParagraphs: string[] = []
    for (const b of blocks) {
      if (b.type === 'paragraph') {
        const txt = plainText(b.paragraph?.rich_text ?? [])
        if (txt.trim()) investParagraphs.push(txt)
      }
    }

    return (
      <PortalShell sidebar={_atmSidebar} headerRight={<NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
        <ContratoView
          title={title}
          referencia={portalRef || null}
          contratoAssinadoEm={portalSettingsObj?.contratoAssinadoEm ?? null}
          onContratoAssinado={iso => setPortalSettingsObj((prev: any) => ({ ...prev, contratoAssinadoEm: iso }))}
          heroImageUrl={_atmEffectiveHeader}
          backHref={_atmBackHref}
          contratoDisponivel={!!contratoDisponivel}
          contratoUrl={contratoUrl}
          onPrint={() => window.print()}
          investParagraphs={investParagraphs.slice(0, 5)}
          servicosFoto={servicosFoto}
          servicosVideo={servicosVideo}
          totalEur={totalEur}
          pagamentos={planos}
          isAdmin={isAdmin}
          onEditTitle={handleEditTitle}
          paymentPhasesNode={
            <PaymentPhasesSection
              referencia={portalRef}
              valorTotal={portalTotal}
              pagamentos={pagamentos}
              onRefresh={loadPagamentos}
              refreshing={pagRefreshing}
            />
          }
          adminActions={
            <>
              <button type="button" className="abtn" onClick={handleRefresh} disabled={refreshing}>
                <svg className={refreshing ? 'animate-spin' : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 11a8 8 0 1 0-.6 4" /><path d="M20 5v6h-6" />
                </svg>
                {refreshing ? 'A atualizar' : 'Atualizar'}
              </button>
              {hasImages && (
                <button type="button" className="abtn" onClick={() => setEditingPhotos(true)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="M5 17l4.5-4 3 2.5L16 11l3 3" />
                  </svg>
                  Fotos
                </button>
              )}
              <button type="button" className="abtn primary" onClick={() => setEditing(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 15V4M8 8l4-4 4 4" /><path d="M5 14v5h14v-5" />
                </svg>
                Publicar
              </button>
              <button type="button" className="abtn accent" onClick={() => setEditing(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3l1.8 5.7L19.5 10l-5.7 1.3L12 17l-1.8-5.7L4.5 10l5.7-1.3Z" />
                </svg>
                Premium
              </button>
              <button type="button" className="abtn" onClick={() => setEditing(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 19l1-4L16 5l3 3L9 18l-4 1Z" /><path d="M14 7l3 3" />
                </svg>
                Editar
              </button>
            </>
          }
        />
      </PortalShell>
    )
  }

  // ── Atmosphère view · GUIA PRÉ-WEDDING ────────────────────────────────────
  const _atmIsPreWedding = isPreWeddingPage && !editing && !editingPhotos
    && !editingParceiros && !editingBriefing && !editingCalloutLinks
    && !editingPreWedding && !editingPropostaToken && !error
  if (_atmIsPreWedding && !loading) {
    const handleEditTitlePW = () => { setTitleInput(title); setEditingTitle(true) }

    // Os textos vivem 100% em portais.settings. Notion já não é consultado.
    const introFinal: PwIntro = pwIntro ?? DEFAULT_INTRO
    const cenariosFinal: PwCenario[] = pwCenarios ?? (DEFAULT_CENARIOS as PwCenario[])

    return (
      <PortalShell sidebar={_atmSidebar} headerRight={<NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
        <PreWeddingView
          title={title}
          heroImageUrl={_atmEffectiveHeader}
          backHref={_atmBackHref}
          isAdmin={isAdmin}
          onEditTitle={handleEditTitlePW}
          onUploadPhoto={isAdmin ? handleUploadPwPhoto : undefined}
          onRemovePhoto={isAdmin ? handleRemovePwPhoto : undefined}
          uploadingSlot={uploadingPwSlot}
          heroPhotoUrl={pwPhotos.hero || null}
          introPhotoUrl={pwPhotos.intro || null}
          introParagraphs={introFinal.paragraphs.slice(0, 4)}
          triptychUrls={[pwPhotos['tript-0']]}
          cenarios={cenariosFinal.map((c, i) => ({
            ...c,
            photoUrl: pwPhotos[`cen-${i}`] || null,
          })) as any}
          intro={introFinal}
          onSaveIntro={isAdmin ? handleSavePwIntro : undefined}
          onSaveCenario={isAdmin ? handleSavePwCenario : undefined}
          customSections={pwSections.map(s => ({ ...s, photoUrl: pwPhotos[`custom-${s.id}`] || null }))}
          onChangeCustomSections={isAdmin ? handleChangePwSections : undefined}
          adminActions={
            <>
              <button type="button" className="abtn" onClick={handleRefresh} disabled={refreshing}>
                <svg className={refreshing ? 'animate-spin' : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 11a8 8 0 1 0-.6 4" /><path d="M20 5v6h-6" />
                </svg>
                {refreshing ? 'A atualizar' : 'Atualizar'}
              </button>
              {hasImages && (
                <button type="button" className="abtn" onClick={() => setEditingPhotos(true)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="M5 17l4.5-4 3 2.5L16 11l3 3" />
                  </svg>
                  Fotos
                </button>
              )}
              <button type="button" className="abtn primary" onClick={() => setEditing(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 15V4M8 8l4-4 4 4" /><path d="M5 14v5h14v-5" />
                </svg>
                Publicar
              </button>
              <button type="button" className="abtn accent" onClick={() => setEditing(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3l1.8 5.7L19.5 10l-5.7 1.3L12 17l-1.8-5.7L4.5 10l5.7-1.3Z" />
                </svg>
                Premium
              </button>
              <button type="button" className="abtn" onClick={() => setEditing(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 19l1-4L16 5l3 3L9 18l-4 1Z" /><path d="M14 7l3 3" />
                </svg>
                Editar
              </button>
            </>
          }
          bookNode={
            <PreWeddingSection
              slots={preWeddingSlots}
              reservedSlotId={reservedSlotId}
              reservingSlotId={reservingSlotId}
              showReservedWarning={showReservedWarning}
              blocks={blocks}
              settings={settings}
              onReserve={async (slotId: string) => {
                setReservingSlotId(slotId)
                try {
                  // Grava só a parte alterada (merge no servidor) — escreve em
                  // bookingReservedSlotId para o admin ver na ficha + receber notif.
                  await fetch(`/api/portais?ref=${encodeURIComponent(portalRef)}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      referencia: portalRef,
                      updates: {
                        settings: {
                          bookingReservedSlotId: slotId,
                          bookingReservedAt: new Date().toISOString(),
                          preWeddingReservedSlotId: slotId,
                          preWeddingReservedAt: new Date().toISOString(),
                        },
                      },
                    }),
                  })
                  // Email ao admin com a data/hora/local escolhidos
                  const s = preWeddingSlots.find(x => x.id === slotId)
                  if (s) {
                    fetch('/api/send-booking-reservation', {
                      method: 'POST', headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ referencia: portalRef, tipoEvento: 'casamento', bookingType: 'sessao', date: s.date, time: s.time, local: s.local }),
                    }).catch(() => {})
                  }
                  setReservedSlotId(slotId)
                  setShowReservedWarning(true)
                } finally { setReservingSlotId(null) }
              }}
              onNotificarNoivos={isAdmin ? async () => {
                setSendingNotifNoivos(true)
                try {
                  await fetch('/api/portal-notif-prewedding', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ referencia: portalRef }),
                  })
                  setNotifNoivosEnviado(true)
                } finally { setSendingNotifNoivos(false) }
              } : undefined}
              sendingNotifNoivos={sendingNotifNoivos}
              notifNoivosEnviado={notifNoivosEnviado}
            />
          }
        />
      </PortalShell>
    )
  }

  // ── Atmosphère view · FOTOGRAFIAS ─────────────────────────────────────────
  const _atmIsFotografias = isFotografiasPage && !editing && !editingPhotos
    && !editingParceiros && !editingBriefing && !editingCalloutLinks
    && !editingPreWedding && !editingPropostaToken && !error
  if (_atmIsFotografias && !loading) {
    const handleEditTitleFP = () => { setTitleInput(title); setEditingTitle(true) }
    const fpEnviarUrl = linkSelecaoFotosDoPortal(guiaLinks.fotosSelecaoUrl, portalSettingsObj?.referencia ?? portalRef ?? refParam ?? null, 'casamento')
    const fpRef = portalRef || refParam || ''

    // Estado das URLs de cada card — vazio = bloqueado, presente = disponível
    const urlGalerias  = String(portalSettingsObj?.galerias_url     ?? '')
    const urlSelecao   = String(portalSettingsObj?.selecao_url      ?? '')
    const urlPrewed    = String(portalSettingsObj?.prewedding_url   ?? '')
    const urlEditadas  = String(portalSettingsObj?.fotos_finais_url ?? '')

    // Cálculo dos 30 dias para download de Fotos Editadas
    const fotosFinaisEnviadaIso: string = String(portalSettingsObj?.fotos_finais_enviada ?? '')
    let editadasFootnote: string | null = urlEditadas ? '30 dias para download' : null
    if (urlEditadas && fotosFinaisEnviadaIso) {
      const m = fotosFinaisEnviadaIso.match(/^(\d{4})-(\d{2})-(\d{2})/)
      if (m) {
        const enviada = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12)
        const limite  = new Date(enviada.getTime() + 30 * 86400000)
        const hoje    = new Date()
        const ms      = limite.getTime() - hoje.getTime()
        const dias    = Math.max(0, Math.ceil(ms / 86400000))
        editadasFootnote = dias > 0
          ? `Faltam ${dias} dia${dias === 1 ? '' : 's'} para download`
          : 'Período de download expirado'
      }
    }

    const fpCards: FotografiasCard[] = [
      // Sneak peek (Departamento de Fotografia): só aparece depois de enviado
      ...(portalSettingsObj?.sneakpeek_url ? [{
        key: 'sneakpeek',
        lead: {
          kicker: 'Sneak peek',
          title: <>As <em>primeiras</em> fotografias.</>,
          subtitle: 'Uma pequena amostra do vosso dia, enquanto preparamos a galeria completa.',
        },
        title: 'SNEAK PEEK',
        heading: 'Sneak Peek',
        caption: 'As primeiras fotografias do vosso dia',
        mark: 'S',
        url: String(portalSettingsObj.sneakpeek_url),
      }] : []),
      {
        key: 'galerias',
        lead: {
          kicker: 'Galeria On-line',
          title: <>A vossa <em>galeria</em> completa.</>,
          subtitle: 'A vista completa do dia, pronta a partilhar com família e amigos.',
        },
        title: 'GALERIA ONLINE',
        heading: 'Galeria Online',
        caption: 'Vista completa para partilharem com família e amigos',
        mark: 'G',
        url: urlGalerias,
      },
      {
        key: 'selecao',
        lead: {
          kicker: 'Seleção',
          title: <>As fotografias que vão <em>escolher</em>.</>,
          subtitle: 'Entram, escolhem as preferidas e enviam-nos a lista. É dessa escolha que nasce o vosso álbum.',
        },
        title: 'GALERIA PARA SELEÇÃO',
        heading: 'Galeria para Seleção',
        caption: 'Escolham as fotos preferidas para o vosso álbum',
        mark: 'S',
        url: urlSelecao,
      },
      {
        key: 'prewedding',
        lead: {
          kicker: 'Pré-Wedding',
          title: <>As vossas <em>fotografias</em> pré-wedding.</>,
          subtitle: 'A sessão que fizemos antes do grande dia, quando ainda contavam os meses.',
        },
        title: 'FOTOS PRÉ-WEDDING',
        heading: 'Fotos Pré-Wedding',
        caption: 'A sessão antes do grande dia',
        mark: 'P',
        url: urlPrewed,
      },
      {
        key: 'editadas',
        lead: {
          kicker: 'Edição',
          title: <>As vossas fotografias <em>editadas</em>.</>,
          subtitle: 'A selecção final, tratada uma a uma e pronta para imprimir.',
        },
        title: 'FOTOS EDITADAS',
        heading: 'Fotos Editadas',
        caption: 'Selecção final, editada, pronta para imprimir',
        mark: 'E',
        url: urlEditadas,
        footnote: editadasFootnote,
      },
    ]

    // Versão nova em roda: em teste só nestes portais
    const _refFotos = String(portalSettingsObj?.referencia ?? refParam ?? portalRef ?? '').toUpperCase()
    if (temaRL && (FOTOS_RODA_TODOS || FOTOS_RODA_REFS.includes(_refFotos))) {
      return (
        <PortalShell sidebar={_atmSidebar} headerRight={<NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
          <FotosRoda
            key={eventoData ? 'ficha' : 'sem-ficha'}
            servicosFoto={eventoData ? (eventoData.servico_foto ?? []) : null}
            title={title}
            heroUrl={_atmEffectiveHeader || portalHeroImageUrl || null}
            backHref={_atmBackHref}
            cards={fpCards}
            convidadosUrl={portalRowId
              ? ((portalSettingsObj?.convidados_url || portalSettingsObj?.galerias_url) ? `/convidados/${portalRowId}` : '')
              : null}
            enviarFotosUrl={fpEnviarUrl}
            portalRef={String(portalSettingsObj?.referencia ?? fpRef)}
            maqueteUrl={String(portalSettingsObj?.maquete_url ?? '') || null}
            dataCasamento={String(eventoData?.data_evento ?? portalSettingsObj?.data ?? '').slice(0, 10) || null}
            estadoEdicao={eventoData?.fotos_edicao_estado ?? null}
            proposta={eventoData?.proposta ?? propostaData?.nome ?? null}
            exemplo={FOTOS_EXEMPLO_REFS.includes(_refFotos)}
          />
        </PortalShell>
      )
    }

    return (
      <PortalShell sidebar={_atmSidebar} headerRight={<NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
        {/* Admin actions bar */}
        {isAdmin && (
          <div className="abar">
            <button type="button" className="abtn" onClick={handleRefresh} disabled={refreshing}>
              <svg className={refreshing ? 'animate-spin' : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 11a8 8 0 1 0-.6 4" /><path d="M20 5v6h-6" />
              </svg>
              {refreshing ? 'A atualizar' : 'Atualizar'}
            </button>
            {hasImages && (
              <button type="button" className="abtn" onClick={() => setEditingPhotos(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="M5 17l4.5-4 3 2.5L16 11l3 3" />
                </svg>
                Fotos
              </button>
            )}
            <button type="button" className="abtn primary" onClick={() => setEditing(true)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 15V4M8 8l4-4 4 4" /><path d="M5 14v5h14v-5" />
              </svg>
              Publicar
            </button>
            <button type="button" className="abtn accent" onClick={() => setEditing(true)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l1.8 5.7L19.5 10l-5.7 1.3L12 17l-1.8-5.7L4.5 10l5.7-1.3Z" />
              </svg>
              Premium
            </button>
            <button type="button" className="abtn" onClick={() => setEditing(true)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 19l1-4L16 5l3 3L9 18l-4 1Z" /><path d="M14 7l3 3" />
              </svg>
              Editar
            </button>
          </div>
        )}

        {/* Hero */}
        <header className="subhero">
          {_atmEffectiveHeader ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={_atmEffectiveHeader} alt="" className="img" />
          ) : (
            <div className="ph img" data-label={`Fotografia · ${title}`} />
          )}
          <div className="scrim" />
          <a className="back back-hero" href={_atmBackHref}>
            <span className="chev">‹</span> Voltar
          </a>
          {isAdmin && (
            <div className="imgctrl">
              <button type="button" className="gbtn" onClick={() => setEditingPhotos(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="M5 17l4.5-4 3 2.5L16 11l3 3" />
                </svg>
                Trocar
              </button>
              {_atmEffectiveHeader && (
                <button type="button" className="gbtn danger" onClick={handleRemovePageHeader}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                  Remover
                </button>
              )}
            </div>
          )}
          <div className="cap">
            <div className="eyebrow e">RL Photo · Video</div>
            <div className="title">
              <h1>{title || 'Fotografias'}</h1>
              {isAdmin && (
                <span className="pencil" onClick={handleEditTitleFP}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 19l1-4L16 5l3 3L9 18l-4 1Z" /><path d="M14 7l3 3" />
                  </svg>
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Article — body com FotografiasView */}
        <article className="subarticle">
          <div className="body">
            <FotografiasView
              enviarFotosUrl={fpEnviarUrl}
              selecaoAvailable={Boolean(urlSelecao)}
              cards={fpCards}
              separatorImageUrl={_atmEffectiveHeader || subpageHeaderUrl || portalHeroImageUrl || null}
              portalRef={fpRef}
              maqueteUrl={String(portalSettingsObj?.maquete_url ?? '') || null}
              dataCasamento={String(eventoData?.data_evento ?? portalSettingsObj?.data ?? '').slice(0, 10) || null}
              estadoEdicao={eventoData?.fotos_edicao_estado ?? null}
              capaFallback={_atmEffectiveHeader || portalHeroImageUrl || null}
              // Cartão dos convidados: disponível quando há link (Estado das Entregas → Link Fotos para
              // convidados; sem ele, a Galeria Online). Vazio = "A aguardar".
              convidadosUrl={portalRowId
                ? ((portalSettingsObj?.convidados_url || portalSettingsObj?.galerias_url) ? `/convidados/${portalRowId}` : '')
                : null}
            />
          </div>

          {/* Logo card final (mesmo template das outras Atmosphère); no tema RL, assinatura dourada */}
          {temaRL ? (
            <div className="mt-12 mb-4 flex flex-col items-center text-center">
              <div className="w-16 h-px mb-6" style={{ background: 'linear-gradient(90deg, transparent, rgba(216,190,147,0.6), transparent)' }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/portal-noivos/logo-gold.png" alt="RL Photo Video" className="h-12 w-auto object-contain opacity-90" />
              <p className="mt-3 text-[9px] tracking-[0.45em] uppercase" style={{ color: 'rgba(216,190,147,0.65)' }}>Photo · Video · Wedding Moments</p>
            </div>
          ) : (
          <div className="logocard">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/portal-noivos/logo-ink.png" alt="RL Photo Video" />
            <div className="url">www.rlphotovideo.pt</div>
          </div>
          )}
        </article>
      </PortalShell>
    )
  }

  return (
    <PortalShell sidebar={_atmSidebar} headerRight={isFreelancerView || isPartilha ? undefined : <NoivosNotificationsBell notifs={portalSettingsObj?.noivos_notifications ?? []} refKey={portalRef || refParam || 'portal'} />}>
    {/* Vista freelancer ou partilha: esconde a navegação para só se ver esta página */}
    {(isFreelancerView || isPartilha) && (
      <style dangerouslySetInnerHTML={{ __html: `
        .portal-atmosphere .sidebar nav,
        .portal-atmosphere .sidebar .nav-label,
        .portal-atmosphere .sidebar .mini,
        .portal-atmosphere .menu-toggle,
        .portal-atmosphere .atm-back,
        .portal-atmosphere .cards-head,
        .portal-atmosphere .cards-grid { display: none !important; }
      ` }} />
    )}
    <main className={isSobreViewMode ? 'relative sobre-view' : temaRL && isBriefingPage && !isFreelancerView && !isPartilha ? 'relative max-w-[1000px] mx-auto px-3 sm:px-6 py-6 sm:py-10 briefing-rl' : 'relative max-w-[860px] mx-auto px-3 sm:px-6 py-6 sm:py-10'}>
      {temaRL && isBriefingPage && !isFreelancerView && !isPartilha && !loading && (
        <BriefingTopoRL
          title={title}
          heroUrl={dpEffectivePhoto || _atmEffectiveHeader}
          backHref={_atmBackHref}
          dataCasamento={String(eventoData?.data_evento ?? portalSettingsObj?.data ?? '').slice(0, 10) || null}
        />
      )}
      {/* ── Design premium: fundo fixo cobre o viewport inteiro ── */}
      {isDesignPremium && (
        <>
          <div className="fixed inset-0" style={{ zIndex: -2 }}>
            {dpEffectivePhoto && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={dpEffectivePhoto} alt="" className="w-full h-full object-cover object-center" />
            )}
          </div>
          <div className="fixed inset-0" style={{
            zIndex: -1,
            background: dpEffectivePhoto
              ? 'linear-gradient(to right, rgba(10,8,6,0.97) 0%, rgba(10,8,6,0.88) 28%, rgba(10,8,6,0.55) 55%, rgba(10,8,6,0.10) 80%, transparent 100%)'
              : 'rgba(10,8,6,0.96)',
          }} />
        </>
      )}
      <div className={`flex items-center justify-end gap-2 flex-wrap z-30 ${isSobreViewMode ? 'fixed top-4 right-4' : 'mb-8'}`}>
        <div className="flex items-center gap-2">
          {isAdmin && !editing && !editingPhotos && (
            <button onClick={handleRefresh} disabled={refreshing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white/40 hover:text-white/70 border border-white/10 hover:border-white/20 transition-all">
              <svg className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              {refreshing ? 'A atualizar...' : 'Atualizar'}
            </button>
          )}
          {isAdmin && !editing && !editingPhotos && !loading && !error && hasImages && (
            <button onClick={() => setEditingPhotos(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white/50 hover:text-white/80 border border-white/15 hover:border-white/30 transition-all">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-3.5 h-3.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Fotos
            </button>
          )}
          {isAdmin && !editing && !editingPhotos && !loading && !error && isGuiaPage && (
            <button onClick={() => { setParceirosForm(parceiros.length > 0 ? parceiros : []); setEditingParceiros(true) }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white/50 hover:text-white/80 border border-white/15 hover:border-white/30 transition-all">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Parceiros
            </button>
          )}
          {isAdmin && !editing && !editingPhotos && !loading && !error && (() => {
            const calloutCards = findCalloutCards(blocks)
            return calloutCards.length > 0 && (
              <button onClick={() => { setCalloutLinksForm({ ...(calloutLinks[id as string] ?? {}) }); setFotosVerMaisUrlForm(guiaLinks.fotosVerMaisUrl ?? ''); setEditingCalloutLinks(true) }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white/50 hover:text-white/80 border border-white/15 hover:border-white/30 transition-all">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                </svg>
                Links
              </button>
            )
          })()}
          {isAdmin && !editing && !editingPhotos && !loading && !error && isPreWeddingPage && (
            <button onClick={() => { setPreWeddingForm(preWeddingSlots.map(s => ({...s}))); setEditingPreWedding(true) }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white/50 hover:text-white/80 border border-white/15 hover:border-white/30 transition-all">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              </svg>
              Agenda
            </button>
          )}
          {isAdmin && !editing && !editingPhotos && !loading && !error && isBriefingPage && refParam && (
            <BotaoPartilhar compacto />
          )}
          {isAdmin && !editing && !editingPhotos && !loading && !error && (
            <button onClick={handlePublicar} disabled={publishing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-emerald-400/70 hover:text-emerald-400 border border-emerald-400/20 hover:border-emerald-400/40 transition-all disabled:opacity-40">
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 7.5m0 0L7.5 12M12 7.5v9"/>
              </svg>
              {published ? '✓ Publicado' : publishing ? 'A publicar...' : 'Publicar'}
            </button>
          )}
          {isAdmin && !editing && !editingPhotos && !loading && !error && !isSobrePage && (
            <button onClick={handleToggleDesignPremium}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-all ${isDesignPremium ? 'text-amber-300 border-amber-300/40 bg-amber-300/10' : 'text-white/30 border-white/10 hover:text-amber-300/70 hover:border-amber-300/30'}`}>
              ◆ Premium
            </button>
          )}
          {isAdmin && !editing && !editingPhotos && !loading && !error && (
            <button onClick={() => setEditing(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gold/60 hover:text-gold border border-gold/20 hover:border-gold/40 transition-all">
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              ✎ Editar
            </button>
          )}
        </div>
      </div>

      {!isSobreViewMode && <header className="mb-8">
        {editingTitle ? (
          <div className="flex flex-col gap-3 max-w-sm">
            <p className="text-xs tracking-[0.4em] text-white/30 uppercase mb-1">RL PHOTO.VIDEO</p>
            <input
              autoFocus
              value={titleInput}
              onChange={e => setTitleInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSaveTitle(); if (e.key === 'Escape') setEditingTitle(false) }}
              className="bg-white/[0.06] border border-gold/30 rounded-lg px-3 py-2 text-sm text-white tracking-widest uppercase outline-none focus:border-gold/60"
              placeholder={title}
            />
            <div className="flex gap-2">
              <button onClick={handleSaveTitle} disabled={savingTitle}
                className="px-4 py-1.5 rounded-lg text-xs bg-gold/20 text-gold border border-gold/30 hover:bg-gold/30 transition-all disabled:opacity-50">
                {savingTitle ? 'A guardar...' : 'Guardar'}
              </button>
              <button onClick={() => setEditingTitle(false)}
                className="px-4 py-1.5 rounded-lg text-xs text-white/40 border border-white/10 hover:border-white/20 transition-all">
                Cancelar
              </button>
            </div>
          </div>
        ) : (() => {
          // 'none' sentinel = user explicitly cleared the photo
          const perPage = id ? pageHeaders[id as string] : undefined
          const effectiveHeader = perPage === 'none' ? '' : (perPage || subpageHeaderUrl || portalHeroImageUrl)
          // SOBRE O MENU uses the photo in the content area — skip banner here
          if (isDesignPremium) {
            return (
              <>
                {/* ‹ Voltar — fixed top-left */}
                <Link href={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : '/portal-cliente'}
                  className="fixed top-6 left-6 z-50 inline-flex items-center gap-2 text-[10px] tracking-[0.35em] text-white/40 hover:text-gold transition-colors uppercase">
                  ‹ Voltar
                </Link>
                {/* Title block — fluxo normal, conteúdo rola abaixo */}
                <div className="mb-8 pt-10">
                  <p className="text-[9px] tracking-[0.5em] text-white/30 uppercase mb-3">RL PHOTO.VIDEO</p>
                  <h1 className="font-cormorant font-light uppercase text-gold mb-3"
                    style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.6rem)', letterSpacing: '0.18em', lineHeight: 1.1 }}>
                    {title || '...'}
                  </h1>
                  <div className="w-10 h-px bg-gold/50" />
                  {/* Admin: trocar foto de fundo */}
                  {isAdmin && (
                    <div className="mt-4 flex items-center gap-2">
                      {dpEffectivePhoto && (
                        <button onClick={handleRemovePageHeader} disabled={uploadingPageHeader}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/50 border border-red-400/30 text-red-400/50 text-xs hover:text-red-400 transition-colors backdrop-blur-sm">
                          ✕ Remover foto
                        </button>
                      )}
                      <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white/40 text-[11px] hover:text-white/70 transition-colors cursor-pointer backdrop-blur-sm">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                        </svg>
                        {uploadingPageHeader ? 'A carregar...' : dpEffectivePhoto ? '+ Trocar foto' : '+ Foto de fundo'}
                        <input type="file" accept="image/*" className="hidden" disabled={uploadingPageHeader}
                          onChange={e => { const f = e.target.files?.[0]; if (f) handleUploadPageHeader(f) }} />
                      </label>
                    </div>
                  )}
                </div>
              </>
            )
          }
          return effectiveHeader && !isSobrePage ? (
          <div className="relative w-full h-48 sm:h-64 rounded-2xl overflow-hidden mb-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={effectiveHeader} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-0 left-0 p-5 flex items-end gap-3">
              <div>
                <p className="text-[10px] tracking-[0.4em] text-white/50 uppercase mb-1">RL PHOTO.VIDEO</p>
                <h1 className="font-cormorant font-light text-2xl sm:text-3xl tracking-[0.2em] text-white uppercase drop-shadow-lg">
                  {title || '...'}
                </h1>
              </div>
              {isAdmin && (
                <button onClick={() => { setTitleInput(title); setEditingTitle(true) }}
                  className="mb-1 text-white/30 hover:text-white/70 transition-colors">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              )}
            </div>
            {/* Admin photo controls — always visible */}
            {isAdmin && (
              <div className="absolute top-3 right-3 flex gap-2">
                <label className="cursor-pointer">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/70 border border-white/25 text-white/75 text-xs hover:text-white transition-colors">
                    {uploadingPageHeader ? 'A carregar...' : (
                      <>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        Trocar
                      </>
                    )}
                  </div>
                  <input type="file" accept="image/*" className="hidden" disabled={uploadingPageHeader}
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleUploadPageHeader(f) }} />
                </label>
                <button
                  onClick={handleRemovePageHeader}
                  disabled={uploadingPageHeader}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/70 border border-red-400/30 text-red-400/60 text-xs hover:text-red-400 hover:border-red-400/60 transition-colors disabled:opacity-40">
                  ✕ Remover
                </button>
              </div>
            )}
          </div>
          ) : (
          <>
            <p className="text-xs tracking-[0.4em] text-white/30 uppercase mb-1">RL PHOTO.VIDEO</p>
            <div className="flex items-center gap-2">
              <h1 className="font-cormorant font-light text-xl sm:text-2xl tracking-[0.2em] text-gold uppercase">
                {title || '...'}
              </h1>
              {isAdmin && (
                <button onClick={() => { setTitleInput(title); setEditingTitle(true) }}
                  className="text-white/20 hover:text-gold/60 transition-colors mt-0.5">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              )}
            </div>
            <div className="mt-3 h-px w-16 bg-gold/40" />
            {/* Admin: add header photo */}
            {isAdmin && (
              <label className="mt-3 inline-flex items-center gap-1.5 cursor-pointer text-[10px] text-white/25 hover:text-white/50 border border-dashed border-white/10 hover:border-white/20 px-3 py-1.5 rounded-lg transition-all">
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                </svg>
                {uploadingPageHeader ? 'A carregar...' : '+ Foto de cabeçalho'}
                <input type="file" accept="image/*" className="hidden" disabled={uploadingPageHeader}
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleUploadPageHeader(f) }} />
              </label>
            )}
          </>
          )
        })()}
      </header>}

      {loading && <div className="text-center py-24 text-white/20 text-xs tracking-widest uppercase">A carregar...</div>}
      {error   && <div className="text-center py-24 text-red-400/60 text-sm">{error}</div>}
      {!loading && !error && (
        <div className={
          isSobrePage && !editing && !editingPhotos && !editingParceiros && !editingBriefing && !editingCalloutLinks && !editingPreWedding
            ? ''
            : isDesignPremium
              ? 'bg-black/60 border border-white/[0.08] rounded-2xl p-5 sm:p-8 backdrop-blur-sm'
              : 'bg-white/[0.02] border border-white/[0.07] rounded-2xl p-5 sm:p-8'
        }>
          {editingPhotos
            ? <ImageEditor blocks={blocks} pageId={id!} onBlocksUpdated={setBlocks} onDone={handlePhotosDone} />
            : editingParceiros
              ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] tracking-[0.3em] text-gold uppercase">Gerir Parceiros</span>
                    <div className="flex gap-2">
                      <button onClick={() => setEditingParceiros(false)}
                        className="px-3 py-1.5 rounded-lg text-xs border border-white/10 text-white/40 hover:text-white/70 transition-all">
                        Cancelar
                      </button>
                      <button
                        disabled={savingParceiros}
                        onClick={async () => {
                          setSavingParceiros(true)
                          try {
                            const newSettings = { ...portalSettingsObj, parceiros: parceirosForm }
                            await savePortalSettings(newSettings)
                            setPortalSettingsObj(newSettings)
                            setParceiros(parceirosForm)
                            setEditingParceiros(false)
                          } finally { setSavingParceiros(false) }
                        }}
                        className="px-4 py-1.5 rounded-lg text-xs bg-gold text-black font-semibold hover:bg-gold/80 transition-all disabled:opacity-50">
                        {savingParceiros ? 'A guardar...' : 'Guardar'}
                      </button>
                    </div>
                  </div>
                  {parceirosForm.map((p, i) => (
                    <div key={i} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-white/30 tracking-widest uppercase">Parceiro {i+1}</span>
                        <button onClick={() => setParceirosForm(prev => prev.filter((_,j) => j!==i))}
                          className="text-white/20 hover:text-red-400 transition-colors text-sm">✕ Remover</button>
                      </div>
                      {/* Image upload */}
                      <div>
                        {p.imageUrl
                          ? (
                            <div className="relative group">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={p.imageUrl} alt="" className="w-full max-h-40 object-contain rounded-xl bg-white/[0.03]" />
                              <label className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl cursor-pointer">
                                <span className="text-xs text-white font-semibold tracking-widest">TROCAR FOTO</span>
                                <input type="file" accept="image/*" className="hidden"
                                  onChange={async e => {
                                    const file = e.target.files?.[0]; if (!file) return
                                    setParceirosForm(prev => { const a=[...prev]; a[i]={...a[i],imageUrl:'uploading'}; return a })
                                    const fd = new FormData(); fd.append('file', file)
                                    const res = await fetch('/api/upload-image', { method:'POST', body: fd }).then(r => r.json())
                                    if (res.url) setParceirosForm(prev => { const a=[...prev]; a[i]={...a[i],imageUrl:res.url}; return a })
                                  }}
                                />
                              </label>
                              {p.imageUrl === 'uploading' && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/70 rounded-xl">
                                  <span className="text-xs text-white/60 animate-pulse">A carregar...</span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <label className="flex flex-col items-center justify-center w-full h-28 rounded-xl border border-dashed border-white/10 hover:border-gold/30 bg-white/[0.02] cursor-pointer transition-all group">
                              <svg className="w-6 h-6 text-white/20 group-hover:text-gold/40 mb-1 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                              </svg>
                              <span className="text-[10px] text-white/20 group-hover:text-gold/40 tracking-widest transition-colors">CARREGAR FOTO</span>
                              <input type="file" accept="image/*" className="hidden"
                                onChange={async e => {
                                  const file = e.target.files?.[0]; if (!file) return
                                  setParceirosForm(prev => { const a=[...prev]; a[i]={...a[i],imageUrl:'uploading'}; return a })
                                  const fd = new FormData(); fd.append('file', file)
                                  const res = await fetch('/api/upload-image', { method:'POST', body: fd }).then(r => r.json())
                                  if (res.url) setParceirosForm(prev => { const a=[...prev]; a[i]={...a[i],imageUrl:res.url}; return a })
                                }}
                              />
                            </label>
                          )
                        }
                      </div>
                      {/* URL do site */}
                      <input
                        value={p.url ?? ''}
                        onChange={e => setParceirosForm(prev => { const a=[...prev]; a[i]={...a[i],url:e.target.value}; return a })}
                        placeholder="URL do site do parceiro (https://...)"
                        className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-sm text-white/80 outline-none focus:border-gold/40 transition-colors placeholder:text-white/20"
                      />
                    </div>
                  ))}
                  <button
                    onClick={() => setParceirosForm(prev => [...prev, { imageUrl: '', url: '' }])}
                    className="w-full py-3 rounded-xl border border-dashed border-gold/20 text-gold/40 hover:text-gold/70 hover:border-gold/40 text-xs tracking-widest transition-all">
                    + ADICIONAR PARCEIRO
                  </button>
                </div>
              )
            : editingBriefing
              ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] tracking-[0.3em] text-gold uppercase">Secções do Briefing</span>
                    <div className="flex gap-2">
                      <button onClick={() => setEditingBriefing(false)}
                        className="px-3 py-1.5 rounded-lg text-xs border border-white/10 text-white/40 hover:text-white/70 transition-all">
                        Cancelar
                      </button>
                      <button onClick={handleSaveBriefing} disabled={savingBriefing}
                        className="px-4 py-1.5 rounded-lg text-xs bg-gold text-black font-semibold hover:bg-gold/80 transition-all disabled:opacity-50">
                        {savingBriefing ? 'A guardar...' : 'Guardar'}
                      </button>
                    </div>
                  </div>
                  <p className="text-[10px] text-white/30 tracking-wide">Cola o URL da sub-página do portal ou link externo para cada secção.</p>
                  {(['NOIVO', 'NOIVA', 'CERIMÓNIA', 'QUINTA'] as const).map(section => (
                    <div key={section} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
                      <label className="block text-[10px] text-white/40 tracking-widest uppercase">{section}</label>
                      <input
                        value={briefingForm[section] ?? ''}
                        onChange={e => setBriefingForm(prev => ({ ...prev, [section]: e.target.value }))}
                        placeholder="https://... ou /portal-cliente/..."
                        className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-sm text-white/80 outline-none focus:border-gold/40 transition-colors placeholder:text-white/20"
                      />
                    </div>
                  ))}
                </div>
              )
            : editingCalloutLinks
              ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] tracking-[0.3em] text-gold uppercase">Gerir Links dos Cards</span>
                    <div className="flex gap-2">
                      <button onClick={() => setEditingCalloutLinks(false)}
                        className="px-3 py-1.5 rounded-lg text-xs border border-white/10 text-white/40 hover:text-white/70 transition-all">
                        Cancelar
                      </button>
                      <button onClick={handleSaveCalloutLinks} disabled={savingCalloutLinks}
                        className="px-4 py-1.5 rounded-lg text-xs bg-gold text-black font-semibold hover:bg-gold/80 transition-all disabled:opacity-50">
                        {savingCalloutLinks ? 'A guardar...' : 'Guardar'}
                      </button>
                    </div>
                  </div>
                  {findCalloutCards(blocks).map(callout => {
                    const cardTitle = plainText(callout.callout?.rich_text ?? []).trim()
                    return (
                      <div key={cardTitle} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
                        <label className="block text-[10px] text-white/40 tracking-widest uppercase">{cardTitle}</label>
                        <input
                          value={calloutLinksForm[cardTitle] ?? ''}
                          onChange={e => setCalloutLinksForm(prev => ({ ...prev, [cardTitle]: e.target.value }))}
                          placeholder="https://..."
                          className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-sm text-white/80 outline-none focus:border-gold/40 transition-colors placeholder:text-white/20"
                        />
                      </div>
                    )
                  })}
                </div>
              )
            : editingPreWedding
              ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] tracking-[0.3em] text-gold uppercase">Gerir Disponibilidade Pré-Wedding</span>
                    <div className="flex gap-2">
                      <button onClick={() => setEditingPreWedding(false)}
                        className="px-3 py-1.5 rounded-lg text-xs border border-white/10 text-white/40 hover:text-white/70 transition-all">
                        Cancelar
                      </button>
                      <button
                        disabled={savingSlots}
                        onClick={async () => {
                          setSavingSlots(true)
                          try {
                            const newSettings = { ...portalSettingsObj, preWeddingSlots: preWeddingForm }
                            await savePortalSettings(newSettings)
                            setPortalSettingsObj(newSettings)
                            setPreWeddingSlots(preWeddingForm)
                            setEditingPreWedding(false)
                          } finally { setSavingSlots(false) }
                        }}
                        className="px-4 py-1.5 rounded-lg text-xs bg-gold text-black font-semibold hover:bg-gold/80 transition-all disabled:opacity-50">
                        {savingSlots ? 'A guardar...' : 'Guardar'}
                      </button>
                    </div>
                  </div>
                  <p className="text-[10px] text-white/30 tracking-wide mb-4">Adiciona os dias e horários que disponibilizas para o pré-wedding. Apenas tu vês este painel.</p>
                  {preWeddingForm.map((slot, i) => (
                    <div key={slot.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-white/30 tracking-widest uppercase">Slot {i+1}</span>
                        <button onClick={() => setPreWeddingForm(prev => prev.filter(s => s.id !== slot.id))}
                          className="text-white/20 hover:text-red-400 transition-colors text-sm">✕ Remover</button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-1">
                          <label className="block text-[9px] text-white/25 tracking-widest uppercase mb-1">Data</label>
                          <input type="date"
                            value={slot.date}
                            onChange={e => setPreWeddingForm(prev => prev.map(s => s.id===slot.id ? {...s, date: e.target.value} : s))}
                            className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-2 py-2 text-xs text-white/80 outline-none focus:border-gold/40 transition-colors"
                          />
                        </div>
                        <div className="col-span-1">
                          <label className="block text-[9px] text-white/25 tracking-widest uppercase mb-1">Hora</label>
                          <input type="time"
                            value={slot.time}
                            onChange={e => setPreWeddingForm(prev => prev.map(s => s.id===slot.id ? {...s, time: e.target.value} : s))}
                            className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-2 py-2 text-xs text-white/80 outline-none focus:border-gold/40 transition-colors"
                          />
                        </div>
                        <div className="col-span-1">
                          <label className="block text-[9px] text-white/25 tracking-widest uppercase mb-1">Local</label>
                          <input type="text"
                            value={slot.local}
                            onChange={e => setPreWeddingForm(prev => prev.map(s => s.id===slot.id ? {...s, local: e.target.value} : s))}
                            placeholder="ex: Sintra"
                            className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-2 py-2 text-xs text-white/80 outline-none focus:border-gold/40 transition-colors placeholder:text-white/15"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => setPreWeddingForm(prev => [...prev, { id: `slot-${Date.now()}`, date: '', time: '', local: '' }])}
                    className="w-full py-3 rounded-xl border border-dashed border-gold/20 text-gold/40 hover:text-gold/70 hover:border-gold/40 text-xs tracking-widest transition-all">
                    + ADICIONAR SLOT
                  </button>
                </div>
              )
            : editing && id
              ? <BlockEditor blocks={blocks} pageId={id} settings={settings} settingsBlockId={settingsBlockId} onSaved={handleSaved} />
              : (
                <>
                  {!isSobrePage && !isDesignPremium && (
                  <div className="mb-6">
                    <Link href={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : '/portal-cliente'}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gold/30 bg-gold/10 text-gold hover:bg-gold/20 transition-all text-sm tracking-wide">
                      ‹ Voltar
                    </Link>
                  </div>
                  )}
                  {(() => {
                    if (isContratoPage && eventoData) {
                      return <ContratoPropostaSection evento={eventoData} blocks={blocks} settings={settings} contratoDisponivel={contratoDisponivel} contratoUrl={contratoUrl} portalRef={portalRef} pagamentos={pagamentos} loadPagamentos={loadPagamentos} pagRefreshing={pagRefreshing} />
                    }
                    if (isContratoPage) {
                      // No evento linked yet — show status banner + blocks
                      return (
                        <>
                          {!contratoDisponivel && (
                            <div className="flex items-center gap-3 px-4 py-3 rounded-xl mb-6 border bg-white/[0.02] border-white/[0.08]">
                              <div className="w-2 h-2 rounded-full flex-shrink-0 bg-white/20" />
                              <p className="text-xs font-semibold tracking-wider text-white/30">CONTRATO INDISPONÍVEL</p>
                            </div>
                          )}
                          {contratoDisponivel && contratoUrl && (
                            <div className="mb-6">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-green-400" />
                                  <p className="text-xs font-semibold tracking-wider text-green-400">CONTRATO DISPONÍVEL</p>
                                </div>
                                <a href={`${contratoUrl}?readonly=1`} target="_blank" rel="noopener noreferrer"
                                  className="px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-white/50 text-[10px] hover:text-white/80 transition-all">
                                  Abrir em nova aba ↗
                                </a>
                              </div>
                              <iframe
                                src={`${contratoUrl}?readonly=1`}
                                className="w-full rounded-xl border border-white/10"
                                style={{ height: '80vh', minHeight: '600px' }}
                                title="Contrato de Prestação de Serviços"
                              />
                            </div>
                          )}
                          <NotionBlocks blocks={blocks.filter(b => b.type !== 'image')} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />
                        </>
                      )
                    }
                    if (isCronogramaPage) {
                      const backUrlCron = fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined
                      return (
                        <div className="space-y-2">
                          {blocks.map((b) => {
                            if (b.type !== 'callout') {
                              return (
                                <div key={b.id}>
                                  <NotionBlocks blocks={[b]} hiddenNav={settings.hiddenNav} backUrl={backUrlCron} neutralCallout />
                                </div>
                              )
                            }
                            const done = !!cronogramaStatus[b.id]
                            return (
                              <div key={b.id} className="relative rounded-2xl overflow-hidden transition-all duration-300"
                                style={done ? {
                                  border: '1px solid rgba(74,222,128,0.5)',
                                  boxShadow: '0 0 18px 4px rgba(74,222,128,0.2), 0 0 6px 1px rgba(74,222,128,0.3), inset 0 0 20px 0 rgba(74,222,128,0.06)',
                                  background: 'rgba(0,0,0,0.95)',
                                } : {
                                  border: '1px solid rgba(239,68,68,0.45)',
                                  boxShadow: '0 0 18px 4px rgba(239,68,68,0.15), 0 0 6px 1px rgba(239,68,68,0.25), inset 0 0 20px 0 rgba(239,68,68,0.04)',
                                  background: 'rgba(0,0,0,0.95)',
                                }}>
                                <div className="pr-28">
                                  <NotionBlocks blocks={[b]} hiddenNav={settings.hiddenNav} backUrl={backUrlCron} neutralCallout />
                                </div>
                                <button
                                  onClick={() => toggleCronogramaSection(b.id)}
                                  className={`absolute top-1/2 -translate-y-1/2 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-bold tracking-widest uppercase transition-all ${
                                    done
                                      ? 'border border-green-400/50 text-green-400 bg-green-400/10 hover:bg-green-400/20'
                                      : 'border border-red-500/40 text-red-400/70 bg-red-500/5 hover:bg-red-500/15'
                                  }`}>
                                  {done
                                    ? <><svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>Concluído</>
                                    : <>○ Pendente</>
                                  }
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      )
                    }
                    if (isSatisfacaoPage) {
                      const backUrlSat = fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined
                      const firstImgIdx = blocks.findIndex(b => b.type === 'image')
                      const textBlocks = firstImgIdx !== -1 ? blocks.slice(0, firstImgIdx) : blocks
                      const afterTextBlocks = firstImgIdx !== -1 ? blocks.slice(firstImgIdx) : []
                      return (
                        <>
                          <NotionBlocks blocks={textBlocks} hiddenNav={settings.hiddenNav} backUrl={backUrlSat} />
                          {/* ── Satisfação ── */}
                          {(satisfacao || enviadoSat) ? (
                            /* Já submetido */
                            <div className="mt-6 rounded-xl border border-emerald-400/30 bg-black overflow-hidden"
                              style={{ boxShadow: '0 0 18px 2px rgba(52,211,153,0.08), inset 0 0 16px 0 rgba(52,211,153,0.03)' }}>
                              <div className="px-6 py-6 flex flex-col items-center text-center gap-4">
                                <span className="text-emerald-400/70 text-2xl">✓</span>
                                <p className="text-[10px] font-bold tracking-[0.35em] uppercase text-emerald-400/70">Obrigado pelo teu feedback</p>
                                <div className="flex gap-1">
                                  {[1,2,3,4,5].map(i => (
                                    <span key={i} className="text-2xl leading-none select-none"
                                      style={{ color: i <= (satisfacao?.nota ?? notaSat) ? '#f59e0b' : 'rgba(255,255,255,0.10)' }}>★</span>
                                  ))}
                                </div>
                                {(satisfacao?.nota ?? notaSat) > 0 && (
                                  <p className="text-[10px] tracking-[0.3em] text-amber-400/60 uppercase -mt-1">
                                    {SAT_LABELS[satisfacao?.nota ?? notaSat]}
                                  </p>
                                )}
                                {(satisfacao?.comentario || (enviadoSat && comentarioSat.trim())) && (
                                  <div className="border border-white/10 bg-white/[0.02] rounded-lg px-5 py-4 max-w-sm w-full text-left">
                                    <p className="text-[9px] tracking-[0.35em] uppercase text-white/25 mb-2">Comentário</p>
                                    <p className="text-[13px] font-light text-white/50 leading-relaxed italic">
                                      &ldquo;{satisfacao?.comentario || comentarioSat.trim()}&rdquo;
                                    </p>
                                  </div>
                                )}
                                <p className="text-[11px] text-white/25 font-light">A tua avaliação foi registada. Obrigado pela confiança.</p>
                              </div>
                            </div>
                          ) : (
                            /* Formulário */
                            <div className="mt-6 rounded-xl border border-white/40 bg-black overflow-hidden"
                              style={{ boxShadow: '0 0 14px 3px rgba(255,255,255,0.12), inset 0 0 16px 0 rgba(255,255,255,0.03)' }}>
                              <div className="px-6 py-6 flex flex-col items-center gap-6">
                                <p className="text-xs font-bold tracking-[0.25em] uppercase text-white/70 self-start">Dar Satisfação</p>

                                {/* Estrelas */}
                                <div className="flex flex-col items-center gap-2">
                                  <p className="text-[9px] tracking-[0.4em] uppercase text-white/30">Classificação</p>
                                  <div className="flex gap-1.5">
                                    {[1,2,3,4,5].map(i => (
                                      <button key={i}
                                        onClick={() => setNotaSat(i)}
                                        onMouseEnter={() => setHoverNotaSat(i)}
                                        onMouseLeave={() => setHoverNotaSat(0)}
                                        className="text-4xl leading-none transition-all duration-100"
                                        style={{ color: i <= (hoverNotaSat || notaSat) ? '#f59e0b' : 'rgba(255,255,255,0.12)' }}
                                      >★</button>
                                    ))}
                                  </div>
                                  <p className={`text-[10px] tracking-[0.3em] uppercase transition-all duration-150 ${
                                    (hoverNotaSat || notaSat) > 0 ? 'text-amber-400/60 opacity-100' : 'opacity-0'
                                  }`}>
                                    {SAT_LABELS[hoverNotaSat || notaSat] ?? ''}
                                  </p>
                                </div>

                                {/* Comentário */}
                                <div className="w-full max-w-md">
                                  <p className="text-[9px] tracking-[0.4em] uppercase text-white/30 mb-2">
                                    Comentário <span className="normal-case tracking-normal text-white/15">(opcional)</span>
                                  </p>
                                  <textarea
                                    value={comentarioSat}
                                    onChange={e => setComentarioSat(e.target.value)}
                                    placeholder="Partilha a tua experiência..."
                                    rows={4}
                                    className="w-full rounded-lg bg-white/[0.04] border border-white/10 px-4 py-3
                                               text-[13px] font-light text-white/60 placeholder:text-white/15
                                               focus:outline-none focus:border-white/25 resize-none leading-relaxed transition-colors"
                                  />
                                </div>

                                {erroSat && (
                                  <p className="text-[11px] text-red-400/70 -mt-2">⚠ {erroSat}</p>
                                )}

                                <button
                                  onClick={submeterSatisfacao}
                                  disabled={enviandoSat || notaSat === 0}
                                  className="rounded-lg border border-white/30 bg-white/[0.05] hover:bg-white/[0.12]
                                             px-10 py-3 text-[9px] tracking-[0.45em] text-white/70 hover:text-white
                                             uppercase transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
                                  style={{ boxShadow: notaSat > 0 ? '0 0 16px rgba(255,255,255,0.07)' : 'none' }}
                                >
                                  {enviandoSat ? '⏳ A enviar...' : 'Submeter Avaliação'}
                                </button>
                              </div>
                            </div>
                          )}
                          {afterTextBlocks.length > 0 && (
                            <NotionBlocks blocks={afterTextBlocks} hiddenNav={settings.hiddenNav} backUrl={backUrlSat} />
                          )}
                        </>
                      )
                    }
                    if (isPreWeddingPage) {
                      return (
                        <PreWeddingSection
                          slots={preWeddingSlots}
                          reservedSlotId={reservedSlotId}
                          reservingSlotId={reservingSlotId}
                          showReservedWarning={showReservedWarning}
                          blocks={blocks}
                          settings={settings}
                          sendingNotifNoivos={sendingNotifNoivos}
                          notifNoivosEnviado={notifNoivosEnviado}
                          onNotificarNoivos={async () => {
                            setSendingNotifNoivos(true)
                            try {
                              await fetch('/api/portal-notif-prewedding', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ emailNoiva: portalSettingsObj.emailNoiva ?? null, referencia: refParam ?? portalSettingsObj.referencia ?? null }),
                              })
                              setNotifNoivosEnviado(true)
                              setTimeout(() => setNotifNoivosEnviado(false), 5000)
                            } catch (e) { console.error('[notif-noivos]', e) }
                            setSendingNotifNoivos(false)
                          }}
                          onReserve={async (slotId) => {
                            if (reservedSlotId) { setShowReservedWarning(true); setTimeout(() => setShowReservedWarning(false), 4000); return }
                            setReservingSlotId(slotId)
                            try {
                              const newSettings = { ...portalSettingsObj, preWeddingReservedSlotId: slotId, preWeddingReservedAt: new Date().toISOString() }
                              await savePortalSettings(newSettings)
                              setReservedSlotId(slotId)
                              // Notificação ao admin
                              const slot = preWeddingSlots.find(s => s.id === slotId)
                              const nomeNoivos = portalSettingsObj.noiva && portalSettingsObj.noivo
                                ? `${portalSettingsObj.noiva} & ${portalSettingsObj.noivo}`
                                : portalSettingsObj.noiva ?? portalSettingsObj.noivo ?? refParam ?? 'Noivos'
                              fetch('/api/send-admin-notification', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  tipo: 'prewedding_reserva',
                                  nome_noivos: nomeNoivos,
                                  referencia: refParam ?? portalSettingsObj.referencia ?? null,
                                  data_evento: slot?.date ?? null,
                                  local: slot ? `${slot.time}${slot.local ? ' · ' + slot.local : ''}` : null,
                                  email_noiva: portalSettingsObj.emailNoiva ?? null,
                                }),
                              }).catch(() => {})
                            } finally { setReservingSlotId(null) }
                          }}
                        />
                      )
                    }
                    if (isBriefingPage) {
                      const childPages = blocks.filter(b => b.type === 'child_page')
                      // Find range of "Acesso" section to hide from site
                      const allOther = blocks.filter(b => b.type !== 'child_page')
                      const aceIdx = allOther.findIndex(b =>
                        ['heading_1','heading_2','heading_3','paragraph'].includes(b.type) &&
                        plainText(b[b.type]?.rich_text ?? []).toUpperCase().includes('ACESSO')
                      )
                      const aceEnd = aceIdx !== -1
                        ? (() => {
                            let i = aceIdx + 1
                            while (i < allOther.length && (allOther[i].type === 'callout' || allOther[i].type === 'paragraph')) i++
                            return i
                          })()
                        : -1
                      // Em modo equipa (freelancer, ?freelancer=1) mostra-se TUDO,
                      // incluindo a secção "ACESSO" que normalmente é escondida do
                      // portal dos noivos — é a informação que só a equipa deve ver.
                      const aceHidden = new Set(
                        isFreelancerView ? [] : (aceIdx !== -1 ? allOther.slice(aceIdx, aceEnd).map(b => b.id) : [])
                      )
                      // Tema RL: sem a imagem solta do logótipo (e o título vazio antes dela); vai uma assinatura no fim
                      const semLogoRL = (b: Block) => !(temaRL && !isFreelancerView && (
                        b.type === 'image' ||
                        (['heading_1','heading_2','heading_3'].includes(b.type) && !plainText(b[b.type]?.rich_text ?? []).trim())
                      ))
                      const otherBlocks = allOther.filter(b =>
                        semLogoRL(b) &&
                        !aceHidden.has(b.id) &&
                        !(b.type === 'callout' && (b.children ?? []).some((c: Block) => c.type === 'image')) &&
                        !(b.type === 'column_list' && (b.children ?? []).some((col: Block) =>
                          (col.children ?? []).some((c: Block) => c.type === 'callout' && (c.children ?? []).some((ch: Block) => ch.type === 'image'))
                        ))
                      )
                      // Mapeia título do card → ícone + descrição (fallback genérico se outro título)
                      const CARD_META: Record<string, { icon: string; desc: string }> = {
                        'NOIVO':     { icon: '♂', desc: 'Detalhes do noivo · contactos e logística' },
                        'NOIVA':     { icon: '♀', desc: 'Detalhes da noiva · contactos e logística' },
                        'CERIMÓNIA': { icon: '✦', desc: 'Local, horário e detalhes da cerimónia' },
                        'CERIMONIA': { icon: '✦', desc: 'Local, horário e detalhes da cerimónia' },
                        'QUINTA':    { icon: '◇', desc: 'Recinto, copo-de-água e espaços' },
                        'FESTA':     { icon: '◈', desc: 'Música, ambiente e momentos especiais' },
                      }
                      // Nomes do casal no lugar de NOIVO / NOIVA (ex.: Ana & Joana)
                      const [nomeNoiva, nomeNoivo] = nomesDoCasal(portalSettingsObj, eventoData)
                      const nomeDaFicha = (k: string) => k === 'NOIVO' ? nomeNoivo : k === 'NOIVA' ? nomeNoiva : ''
                      const cardsGrid = childPages.length > 0 && (
                        <div className="mt-8">
                          <div className="flex items-end justify-between mb-4 gap-3 flex-wrap">
                            <div>
                              <p className="text-[10px] tracking-[0.4em] text-gold/70 uppercase mb-1.5">Briefing por Área</p>
                              <h3 className="text-xl text-white font-light tracking-tight" style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                                Fichas <span className="italic text-gold/80">individuais</span>
                              </h3>
                            </div>
                            <span className="text-[10px] tracking-widest text-white/30 uppercase">
                              {childPages.filter(cp => {
                                const k = (cp.child_page?.title ?? '').toUpperCase().trim()
                                return k !== 'CERIMÓNIA' && k !== 'CERIMONIA' && k !== 'QUINTA'
                              }).length} secções
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-3">
                            {childPages
                              .filter(cp => {
                                const k = (cp.child_page?.title ?? '').toUpperCase().trim()
                                return k !== 'CERIMÓNIA' && k !== 'CERIMONIA' && k !== 'QUINTA'
                              })
                              .map(cp => {
                              const pageTitle = cp.child_page?.title ?? ''
                              const key = pageTitle.toUpperCase().trim()
                              const nomeFicha = nomeDaFicha(key)
                              const meta = nomeFicha
                                ? { icon: nomeFicha.charAt(0).toUpperCase(), desc: `Detalhes de ${nomeFicha} · contactos e logística` }
                                : CARD_META[key] ?? { icon: '◆', desc: 'Aceder a esta secção do briefing' }
                              const isOpen = openFichaKey === key
                              // Default fields se ainda não houver
                              const defaultCampos: FichaCampo[] = [
                                { id: 'nome',    label: 'Nome',     value: '' },
                                { id: 'contato', label: 'Contacto', value: '' },
                              ]
                              const campos = briefingFichas[key] ?? defaultCampos

                              const updateCampo = (idx: number, field: 'label' | 'value', val: string) => {
                                markFichaDirty()
                                setBriefingFichas(prev => ({
                                  ...prev,
                                  [key]: (prev[key] ?? defaultCampos).map((c, i) =>
                                    i === idx ? { ...c, [field]: val } : c
                                  ),
                                }))
                              }
                              const addCampo = () => {
                                markFichaDirty()
                                const newCampo: FichaCampo = {
                                  id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                  label: 'Novo campo',
                                  value: '',
                                }
                                setBriefingFichas(prev => ({
                                  ...prev,
                                  [key]: [...(prev[key] ?? defaultCampos), newCampo],
                                }))
                              }
                              const removeCampo = (idx: number) => {
                                markFichaDirty()
                                setBriefingFichas(prev => ({
                                  ...prev,
                                  [key]: (prev[key] ?? defaultCampos).filter((_, i) => i !== idx),
                                }))
                              }
                              const saveFicha = async () => {
                                setFichaSaving(true)
                                try {
                                  const newSettings = { ...portalSettingsObj, briefingFichas }
                                  await savePortalSettings(newSettings)
                                  setPortalSettingsObj(newSettings)
                                  fichaDirtyRef.current = false
                                  setFichaDirty(false)
                                } finally { setFichaSaving(false) }
                              }

                              return (
                                <div key={cp.id} className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.025] to-transparent overflow-hidden transition-all duration-300"
                                  style={{ boxShadow: '0 12px 30px -16px rgba(0,0,0,0.5)' }}>
                                  {/* Header da ficha (clicável) */}
                                  <button
                                    type="button"
                                    onClick={() => setOpenFichaKey(prev => prev === key ? null : key)}
                                    className="w-full text-left relative group px-5 py-5 hover:bg-gold/[0.04] transition-all"
                                  >
                                    <span className="absolute -top-12 -right-12 w-32 h-32 rounded-full pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                                      style={{ background: 'radial-gradient(circle, rgba(201,164,92,0.18), transparent 70%)' }} />
                                    <div className="relative flex items-center gap-4">
                                      <div className="w-12 h-12 rounded-xl border border-gold/30 bg-gold/[0.06] flex items-center justify-center text-gold text-lg shrink-0 group-hover:bg-gold/[0.12] group-hover:border-gold/50 transition-all"
                                        style={{ boxShadow: '0 0 14px -6px rgba(201,164,92,0.5)' }}>
                                        {meta.icon}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-[10px] tracking-[0.35em] text-gold/65 uppercase mb-1.5 group-hover:text-gold/85 transition-colors">{nomeFicha || pageTitle}</p>
                                        <p className="text-[12px] text-white/55 leading-relaxed">{meta.desc}</p>
                                      </div>
                                      <span className={`text-gold/60 text-xl transition-transform duration-300 shrink-0 ${isOpen ? 'rotate-90' : ''}`}>›</span>
                                    </div>
                                  </button>

                                  {/* Painel expansível com formulário */}
                                  <div className={`grid transition-all duration-300 ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                                    <div className="overflow-hidden">
                                      <div className="px-5 pb-5 pt-2 border-t border-white/[0.06]">
                                        <p className="text-[9px] tracking-[0.4em] text-white/30 uppercase mb-4">Caixas de Texto</p>
                                        <div className="flex flex-col gap-3">
                                          {campos.map((campo, idx) => (
                                            <div key={campo.id} className="flex flex-col sm:flex-row gap-2 items-start group/row">
                                              {/* Label */}
                                              <input
                                                value={campo.label}
                                                onChange={e => updateCampo(idx, 'label', e.target.value)}
                                                placeholder="Etiqueta"
                                                className="sm:w-44 shrink-0 bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-[11px] tracking-[0.18em] uppercase text-gold/80 placeholder:text-white/20 focus:outline-none focus:border-gold/50 transition-colors font-semibold"
                                              />
                                              {/* Value */}
                                              <input
                                                value={campo.value}
                                                onChange={e => updateCampo(idx, 'value', e.target.value)}
                                                placeholder="Conteúdo"
                                                className="flex-1 bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-sm text-white/85 placeholder:text-white/25 focus:outline-none focus:border-gold/50 transition-colors"
                                              />
                                              {/* Remover */}
                                              {isAdmin && (
                                                <button
                                                  type="button"
                                                  onClick={() => removeCampo(idx)}
                                                  title="Remover este campo"
                                                  className="opacity-0 group-hover/row:opacity-100 w-9 h-9 rounded-lg text-white/30 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-all flex items-center justify-center"
                                                >
                                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <line x1="18" y1="6" x2="6" y2="18" />
                                                    <line x1="6" y1="6" x2="18" y2="18" />
                                                  </svg>
                                                </button>
                                              )}
                                            </div>
                                          ))}

                                          {/* Botão Adicionar */}
                                          <button
                                            type="button"
                                            onClick={addCampo}
                                            className="mt-1 self-start inline-flex items-center gap-2 px-3 py-2 rounded-lg text-[10px] tracking-[0.25em] uppercase font-bold text-gold/85 border border-dashed border-gold/35 hover:border-gold/65 hover:bg-gold/[0.06] transition-all"
                                          >
                                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                                              <path d="M12 5v14M5 12h14" />
                                            </svg>
                                            Adicionar Caixa de Texto
                                          </button>
                                        </div>

                                        {/* Footer com Guardar */}
                                        <div className="mt-5 pt-4 border-t border-white/[0.05] flex items-center justify-between gap-3">
                                          <span className={`text-[10px] italic ${fichaDirty ? 'text-gold/80 not-italic font-semibold' : 'text-white/30'}`}>
                                            {fichaDirty
                                              ? '● Alterações por guardar'
                                              : `${campos.length} caixa${campos.length === 1 ? '' : 's'} · guarda para persistir`}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={saveFicha}
                                            disabled={fichaSaving}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-[11px] tracking-[0.22em] uppercase font-bold text-black bg-gold hover:brightness-110 transition-all disabled:opacity-50"
                                            style={{ boxShadow: '0 0 18px -8px rgba(201,164,92,0.55)' }}
                                          >
                                            {fichaSaving ? 'A guardar…' : '✓ Guardar Ficha'}
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                      return (
                        <>
                          {(() => {
                            const ROLES = ['Fotógrafo', 'Videógrafo', 'Assistente', 'Editor']
                            const equipaBI = briefingInfo[id as string] ?? {}
                            // Equipa escrita no briefing + quem está na ficha do evento (sem repetir nomes)
                            const equipaManual = equipaBI.equipa ?? []
                            const nomeNorm = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
                            const jaNaLista = new Set(equipaManual.map(e => nomeNorm(e.name ?? '')))
                            const equipa = [...equipaManual, ...equipaFicha.filter(e => !jaNaLista.has(nomeNorm(e.name)))]
                            const ROLE_ICONS: Record<string, string> = {
                              'Fotógrafo':  '◉',
                              'Videógrafo': '▶',
                              'Assistente': '◇',
                              'Editor':     '✎',
                            }
                            const equipaBox = (
                              <div className="mb-6 rounded-2xl border border-white/[0.08] overflow-hidden"
                                style={{ background: 'linear-gradient(135deg, rgba(20,15,8,0.45), rgba(11,11,11,0.55))', boxShadow: '0 20px 40px -20px rgba(0,0,0,0.5)' }}>
                                <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.05]">
                                  <div className="flex items-center gap-3">
                                    <span className="w-8 h-8 rounded-lg border border-gold/35 bg-gold/[0.08] flex items-center justify-center text-gold text-sm">⌘</span>
                                    <div>
                                      <p className="text-[10px] tracking-[0.4em] text-gold/70 uppercase">Equipa Atribuída</p>
                                      <p className="text-[11px] text-white/40 mt-0.5">{equipa.length > 0 ? `${equipa.length} ${equipa.length === 1 ? 'profissional' : 'profissionais'}` : 'Define os profissionais deste evento'}</p>
                                    </div>
                                  </div>
                                  {!editingEquipa && (
                                    <button onClick={() => { setEquipaForm(equipa.length ? equipa.map(e => ({ ...e })) : [{ role: 'Fotógrafo', name: '' }]); setEditingEquipa(true) }}
                                      className="px-2.5 py-1.5 rounded-md text-[9px] tracking-[0.25em] uppercase font-bold border border-gold/30 bg-gold/[0.06] text-gold/85 hover:bg-gold/15 hover:border-gold/55 transition-all flex items-center gap-1.5">
                                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                      </svg>
                                      Editar
                                    </button>
                                  )}
                                </div>
                                <div className="px-5 py-4">
                                  {editingEquipa ? (
                                    <div className="space-y-2">
                                      {equipaForm.map((member, idx) => (
                                        <div key={idx} className="flex gap-2 items-center">
                                          <select value={member.role}
                                            onChange={e => setEquipaForm(f => f.map((x, i) => i === idx ? { ...x, role: e.target.value } : x))}
                                            className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-2.5 text-[12px] text-white/85 outline-none focus:border-gold/50 transition-colors shrink-0 [color-scheme:dark]">
                                            {ROLES.map(r => <option key={r} value={r} className="bg-neutral-900">{r}</option>)}
                                          </select>
                                          <input type="text" value={member.name}
                                            onChange={e => setEquipaForm(f => f.map((x, i) => i === idx ? { ...x, name: e.target.value } : x))}
                                            placeholder="Nome do profissional"
                                            className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2.5 text-[13px] text-white outline-none focus:border-gold/50 transition-colors placeholder:text-white/20" />
                                          <button onClick={() => setEquipaForm(f => f.filter((_, i) => i !== idx))}
                                            className="w-9 h-9 flex items-center justify-center rounded-lg text-white/25 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-all shrink-0">
                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                          </button>
                                        </div>
                                      ))}
                                      <button onClick={() => setEquipaForm(f => [...f, { role: 'Fotógrafo', name: '' }])}
                                        className="w-full py-2.5 rounded-xl border border-dashed border-gold/25 text-gold/60 hover:text-gold hover:border-gold/50 hover:bg-gold/[0.04] text-[11px] tracking-[0.3em] uppercase font-bold transition-all">
                                        + Adicionar Membro
                                      </button>
                                      <div className="flex gap-2 pt-1.5">
                                        <button onClick={handleSaveEquipa} disabled={savingEquipa}
                                          className="flex-1 py-2.5 rounded-xl bg-gold text-black font-bold text-[11px] tracking-[0.25em] uppercase hover:bg-gold/90 transition-all disabled:opacity-50"
                                          style={!savingEquipa ? { boxShadow: '0 0 14px -4px rgba(201,164,92,0.55)' } : undefined}>
                                          {savingEquipa ? 'A guardar…' : '✓ Guardar'}
                                        </button>
                                        <button onClick={() => setEditingEquipa(false)}
                                          className="flex-1 py-2.5 rounded-xl border border-white/15 text-white/60 text-[11px] tracking-[0.25em] uppercase font-bold hover:bg-white/[0.04] hover:text-white/85 transition-all">
                                          Cancelar
                                        </button>
                                      </div>
                                    </div>
                                  ) : equipa.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      {equipa.map((member, idx) => (
                                        <div key={idx} className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-white/[0.025] border border-white/[0.06] hover:border-gold/25 hover:bg-gold/[0.03] transition-colors">
                                          <span className="w-9 h-9 rounded-lg border border-gold/30 bg-gold/[0.06] flex items-center justify-center text-gold text-base shrink-0">
                                            {ROLE_ICONS[member.role] ?? '◆'}
                                          </span>
                                          <div className="flex-1 min-w-0">
                                            <p className="text-[9px] tracking-[0.3em] text-gold/60 uppercase mb-0.5">{member.role}</p>
                                            <p className="text-[13px] text-white/85 font-medium truncate">{member.name || <span className="text-white/25 italic text-[12px]">Sem nome</span>}</p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-center py-6">
                                      <span className="text-3xl opacity-15 block mb-2">⌘</span>
                                      <p className="text-[12px] text-white/35 italic">Sem equipa definida.</p>
                                      <p className="text-[10px] text-white/25 mt-1">Clica em <span className="text-gold/65 font-medium">Editar</span> para adicionar membros.</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )
                            // (Hero antigo removido — o BriefingExtensions tem agora um hero próprio mais rico.)
                            const briefingGeralIdx = otherBlocks.findIndex(b =>
                              ['heading_1','heading_2','heading_3'].includes(b.type) &&
                              plainText(b[b.type]?.rich_text ?? []).toUpperCase().includes('BRIEFING GERAL')
                            )
                            // Slot do botão Enviar Briefing (versão compacta, sem hero — o hero é gerado pelo BriefingExtensions)
                            const enviarBtnSlot = (portalRef || refParam) ? (
                              <button
                                onClick={handleEnviarBriefing}
                                disabled={sendingBriefing || briefingSent}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-bold tracking-[0.25em] uppercase transition-all ${
                                  briefingSent
                                    ? 'bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 cursor-default'
                                    : sendingBriefing
                                      ? 'bg-white/[0.04] border border-white/15 text-white/50 cursor-wait'
                                      : 'bg-gold text-black hover:bg-gold/90'
                                }`}
                                style={!briefingSent && !sendingBriefing ? { boxShadow: '0 0 18px -4px rgba(201,164,92,0.55)' } : briefingSent ? { boxShadow: '0 0 14px -4px rgba(52,211,153,0.4)' } : undefined}>
                                {briefingSent ? (
                                  <>
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                                    Briefing Enviado
                                  </>
                                ) : sendingBriefing ? (
                                  <>
                                    <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                    A enviar…
                                  </>
                                ) : (
                                  <>
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                                    Enviar Briefing
                                  </>
                                )}
                              </button>
                            ) : null

                            const briefingExtBlock = (
                              <BriefingExtensions
                                info={{ ...equipaBI, equipa } as BriefingExt}
                                isAdmin={isAdmin}
                                teamView={isFreelancerView}
                                onSave={handleSaveBriefingExt}
                                pageTitle={title}
                                portalRef={portalRef || refParam || undefined}
                                dataEvento={eventoData?.data_evento ?? null}
                                local={eventoData?.local ?? null}
                                enviarBriefingNode={enviarBtnSlot}
                                equipaNode={equipaBox}
                                fichasNode={cardsGrid}
                                nomes={{ noivo: nomeNoivo, noiva: nomeNoiva }}
                                casamento
                              />
                            )
                            // Notion content (Briefing Geral) – mostrado entre o hero e o resto do briefing
                            const notionPre  = briefingGeralIdx === -1 ? otherBlocks : otherBlocks.slice(0, briefingGeralIdx)
                            const notionMid  = briefingGeralIdx === -1 ? []         : [otherBlocks[briefingGeralIdx]]
                            const notionPost = briefingGeralIdx === -1 ? []         : otherBlocks.slice(briefingGeralIdx + 1)
                            const backUrl = fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined
                            return (
                              <>
                                {notionPre.length > 0 && <BlocosComPrevisao blocks={notionPre} local={eventoData?.local} data={eventoData?.data_evento} render={bs => <NotionBlocks blocks={bs} hiddenNav={settings.hiddenNav} backUrl={backUrl} />} />}
                                {notionMid.length > 0 && <NotionBlocks blocks={notionMid} hiddenNav={settings.hiddenNav} backUrl={backUrl} />}
                                {briefingExtBlock}
                                {notionPost.length > 0 && <BlocosComPrevisao blocks={notionPost} local={eventoData?.local} data={eventoData?.data_evento} render={bs => <NotionBlocks blocks={bs} hiddenNav={settings.hiddenNav} backUrl={backUrl} />} />}
                                {temaRL && !isFreelancerView && (
                                  <div className="mt-12 mb-4 flex flex-col items-center text-center">
                                    <div className="w-16 h-px mb-6" style={{ background: 'linear-gradient(90deg, transparent, rgba(216,190,147,0.6), transparent)' }} />
                                    <img src="/portal-noivos/logo-gold.png" alt="RL Photo Video" className="h-12 w-auto object-contain opacity-90" />
                                    <p className="mt-3 text-[9px] tracking-[0.45em] uppercase" style={{ color: 'rgba(216,190,147,0.65)' }}>Photo · Video · Wedding Moments</p>
                                  </div>
                                )}
                              </>
                            )
                          })()}
                        </>
                      )
                    }
                    const isBriefingChildPage = fromTitle?.toUpperCase().includes('BRIEFING')
                    if (isBriefingChildPage) {
                      const info = briefingInfo[id as string] ?? {}
                      const defaultFields = [
                        { label: 'Nome', value: '' },
                        { label: 'Local Preparação', value: '' },
                        { label: 'Hora de Início', value: '' },
                        { label: 'Contato', value: '' },
                        { label: 'Nome Familiar', value: '' },
                        { label: 'Contato Familiar', value: '' },
                      ]
                      const fields = info.fields ?? defaultFields
                      return (
                        <>
                          {/* Briefing info section */}
                          <div className="mb-6 pb-6 border-b border-white/[0.06]">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[10px] tracking-[0.3em] text-white/60 uppercase">Informação</span>
                              {!editingBriefingInfo && (
                                <button
                                  onClick={() => { setBriefingFieldsForm(fields.map(f => ({ ...f }))); setEditingBriefingInfo(true) }}
                                  className="p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors text-white/30 hover:text-white/70"
                                  title="Editar informação">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                  </svg>
                                </button>
                              )}
                            </div>
                            {editingBriefingInfo ? (
                              <div className="space-y-3">
                                {briefingFieldsForm.map((field, idx) => (
                                  <div key={idx} className="flex gap-2 items-start">
                                    <div className="flex flex-col gap-0.5 shrink-0 mt-1">
                                      <button onClick={() => setBriefingFieldsForm(f => { const a = [...f]; if (idx === 0) return a; [a[idx-1], a[idx]] = [a[idx], a[idx-1]]; return a })}
                                        disabled={idx === 0}
                                        className="p-1 rounded text-white/20 hover:text-white/60 disabled:opacity-20 disabled:cursor-default transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
                                      </button>
                                      <button onClick={() => setBriefingFieldsForm(f => { const a = [...f]; if (idx === a.length - 1) return a; [a[idx], a[idx+1]] = [a[idx+1], a[idx]]; return a })}
                                        disabled={idx === briefingFieldsForm.length - 1}
                                        className="p-1 rounded text-white/20 hover:text-white/60 disabled:opacity-20 disabled:cursor-default transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                                      </button>
                                    </div>
                                    <div className="flex-1 space-y-1">
                                      <input type="text" value={field.label}
                                        onChange={e => setBriefingFieldsForm(f => f.map((x, i) => i === idx ? { ...x, label: e.target.value } : x))}
                                        placeholder="Nome do campo"
                                        className="w-full bg-white/[0.03] border border-white/[0.07] rounded-lg px-2.5 py-1.5 text-[10px] text-white/50 tracking-widest uppercase outline-none focus:border-gold/30 transition-colors placeholder:text-white/15" />
                                      <input type="text" value={field.value}
                                        onChange={e => setBriefingFieldsForm(f => f.map((x, i) => i === idx ? { ...x, value: e.target.value } : x))}
                                        placeholder="Valor"
                                        className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm text-white/80 outline-none focus:border-gold/40 transition-colors placeholder:text-white/15" />
                                    </div>
                                    <button onClick={() => setBriefingFieldsForm(f => f.filter((_, i) => i !== idx))}
                                      className="mt-1 p-1.5 rounded-lg text-white/20 hover:text-red-400 hover:bg-white/[0.04] transition-colors shrink-0">
                                      <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                    </button>
                                  </div>
                                ))}
                                <button onClick={() => setBriefingFieldsForm(f => [...f, { label: '', value: '' }])}
                                  className="w-full py-2 rounded-xl border border-dashed border-white/20 text-white/30 hover:text-white/60 hover:border-white/40 text-xs tracking-widest transition-all">
                                  + Adicionar Campo
                                </button>
                                <div className="flex gap-2 pt-1">
                                  <button onClick={handleSaveBriefingInfo} disabled={savingBriefingInfo}
                                    className="flex-1 py-2 rounded-xl bg-gold text-black font-semibold text-xs tracking-widest hover:bg-gold/80 transition-all disabled:opacity-50">
                                    {savingBriefingInfo ? 'A guardar...' : 'Guardar'}
                                  </button>
                                  <button onClick={() => setEditingBriefingInfo(false)}
                                    className="flex-1 py-2 rounded-xl border border-white/10 text-white/50 text-xs tracking-widest hover:bg-white/[0.04] transition-all">
                                    Cancelar
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {fields.map(({ label, value }, idx) => (
                                  <div key={idx} className="flex items-center justify-between px-4 py-2.5 bg-white/[0.02] border border-white/[0.06] rounded-xl">
                                    <span className="text-[10px] tracking-widest text-white/35 uppercase">{label}</span>
                                    <span className="text-sm text-white/70 font-medium">{value || <span className="text-white/20 text-xs italic">—</span>}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          {/* Informação Geral section */}
                          <div className="mb-6 pb-6 border-b border-white/[0.06]">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[10px] tracking-[0.3em] text-white/60 uppercase">Informação Geral</span>
                              {!editingInfoGeral && (
                                <button onClick={() => { setInfoGeralForm(info.infoGeral ?? ''); setEditingInfoGeral(true) }}
                                  className="p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors text-white/30 hover:text-white/70"
                                  title="Editar informação geral">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                  </svg>
                                </button>
                              )}
                            </div>
                            {editingInfoGeral ? (
                              <div className="space-y-3">
                                <textarea value={infoGeralForm} onChange={e => setInfoGeralForm(e.target.value)}
                                  rows={5} placeholder="Escreve aqui informação geral..."
                                  className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-sm text-white/80 outline-none focus:border-gold/40 transition-colors placeholder:text-white/15 resize-none" />
                                <div className="flex gap-2">
                                  <button onClick={handleSaveInfoGeral} disabled={savingInfoGeral}
                                    className="flex-1 py-2 rounded-xl bg-gold text-black font-semibold text-xs tracking-widest hover:bg-gold/80 transition-all disabled:opacity-50">
                                    {savingInfoGeral ? 'A guardar...' : 'Guardar'}
                                  </button>
                                  <button onClick={() => setEditingInfoGeral(false)}
                                    className="flex-1 py-2 rounded-xl border border-white/10 text-white/50 text-xs tracking-widest hover:bg-white/[0.04] transition-all">
                                    Cancelar
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="px-4 py-3 bg-white/[0.02] border border-white/[0.06] rounded-xl min-h-[60px]">
                                {info.infoGeral
                                  ? <p className="text-sm text-white/70 whitespace-pre-wrap leading-relaxed">{info.infoGeral}</p>
                                  : <p className="text-xs text-white/20 italic">Sem informação geral.</p>
                                }
                              </div>
                            )}
                          </div>
                          <NotionBlocks blocks={blocks} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />
                        </>
                      )
                    }
                    if (isGuiaPage) {
                      // ── GUIA DOS NOIVOS: the 4 sections live inside a column_list ──
                      // Structure: column_list → [column[BLOG, FOTOS], column[DADOS, PAGAMENTOS]]
                      // Each section is a callout with title in rich_text + image in children
                      // Helper: anexa ?ref=portalRef quando a URL é interna /contrato-cps
                      const withRef = (u: string | undefined): string | undefined => {
                        if (!u || !portalRef) return u
                        if (!u.startsWith('/contrato-cps')) return u
                        const sep = u.includes('?') ? '&' : '?'
                        return `${u}${sep}ref=${encodeURIComponent(portalRef)}`
                      }
                      const SECTION_META: Record<string, { icon: string; label: string; url: string | undefined }> = {
                        'BLOG':                     { icon: '✍️', label: 'Ver Blog',             url: guiaLinks.blogUrl },
                        'FOTOS CONVIDADOS':          { icon: '📷', label: 'Solicitar Fotos',      url: guiaLinks.fotosConvidadosUrl },
                        'DADOS PARA CONTRATO - CPS': { icon: '📋', label: 'Preencher Dados',      url: withRef(guiaLinks.dadosContratoUrl) },
                        'PAGAMENTOS/REGISTO':        { icon: '💳', label: 'Registar Pagamento',   url: `/registar-pagamento?ref=${encodeURIComponent(portalSettingsObj?.referencia ?? refParam ?? portalRef ?? '')}&noivos=${encodeURIComponent(nomeNoivos(eventoData?.cliente, portalSettingsObj?.noiva || eventoData?.nome_noiva, portalSettingsObj?.noivo || eventoData?.nome_noivo))}&data=${encodeURIComponent(String(eventoData?.data_evento ?? portalSettingsObj?.data ?? '').slice(0, 10))}${totalRegistoQS()}` },
                      }
                      // find the column_list that contains the 4 section callouts
                      const colListIdx = blocks.findIndex(b =>
                        b.type === 'column_list' &&
                        b.children?.some((col: Block) =>
                          col.children?.some((child: Block) =>
                            child.type === 'callout' &&
                            Object.keys(SECTION_META).includes(plainText(child.callout?.rich_text ?? []).trim().toUpperCase())
                          )
                        )
                      )
                      if (colListIdx === -1) return <NotionBlocks blocks={blocks} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />
                      const colList = blocks[colListIdx]
                      // collect all callout children from all columns
                      const sectionCallouts: Block[] = []
                      for (const col of (colList.children ?? []) as Block[]) {
                        for (const child of (col.children ?? []) as Block[]) {
                          const t = plainText(child.callout?.rich_text ?? []).trim().toUpperCase()
                          if (child.type === 'callout' && SECTION_META[t]) sectionCallouts.push(child)
                        }
                      }
                      const getImgUrl = (b: Block) => {
                        const imgChild = (b.children ?? []).find((c: Block) => c.type === 'image')
                        if (!imgChild) return null
                        return imgChild.image?.type === 'external' ? imgChild.image.external?.url : imgChild.image?.file?.url
                      }
                      return (
                        <>
                          <NotionBlocks blocks={blocks.slice(0, colListIdx)} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />
                          <div className="grid grid-cols-2 gap-3 my-4">
                            {sectionCallouts.map(callout => {
                              const titleText = plainText(callout.callout?.rich_text ?? []).trim().toUpperCase()
                              const meta = SECTION_META[titleText]
                              if (!meta) return null
                              const imgUrl = getImgUrl(callout)
                              return (
                                <div key={titleText} className="flex flex-col rounded-2xl overflow-hidden border border-white/[0.08] bg-white/[0.02]">
                                  <div className="flex items-center gap-2 px-3 pt-3 pb-2">
                                    <span className="text-lg">{meta.icon}</span>
                                    <span className="text-[10px] font-bold tracking-widest text-white/60 uppercase">{titleText}</span>
                                  </div>
                                  {imgUrl && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={imgUrl} alt={titleText} className="w-full object-contain" />
                                  )}
                                  <div className="p-3">
                                    {meta.url ? (
                                      <a href={meta.url} target="_blank" rel="noopener noreferrer"
                                        className="block w-full text-center px-4 py-2.5 rounded-xl bg-gold text-black font-semibold text-xs tracking-wide hover:bg-gold/80 transition-all">
                                        {meta.label}
                                      </a>
                                    ) : (
                                      <div className="block w-full text-center px-4 py-2.5 rounded-xl border border-gold/20 text-gold/40 text-xs tracking-wide">
                                        {meta.label}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                          {(() => {
                            const afterSections = blocks.slice(colListIdx + 1)
                            // find the parceiros column_list (has only image children)
                            const parcIdx = afterSections.findIndex(b =>
                              b.type === 'column_list' &&
                              b.children?.every((col: Block) =>
                                col.children?.every((c: Block) => c.type === 'image')
                              ) &&
                              (b.children?.flatMap((col: Block) => col.children ?? []).length ?? 0) >= 4
                            )
                            // Use settings parceiros if available, else fall back to Notion blocks
                            const parcList = parceiros.length > 0 ? parceiros : (() => {
                              if (parcIdx === -1) return null
                              const imgs: Array<{imageUrl:string;url?:string}> = []
                              for (const col of (afterSections[parcIdx].children ?? []) as Block[]) {
                                for (const img of (col.children ?? []) as Block[]) {
                                  const u = img.image?.type === 'external' ? img.image.external?.url : img.image?.file?.url
                                  if (u) imgs.push({ imageUrl: u })
                                }
                              }
                              return imgs
                            })()
                            const parcSectionEnd = parceiros.length > 0 ? (parcIdx !== -1 ? parcIdx : afterSections.length - 1) : parcIdx
                            return (
                              <>
                                <NotionBlocks blocks={afterSections.slice(0, parcSectionEnd !== -1 ? parcSectionEnd : afterSections.length)} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />
                                {parcList && parcList.length > 0 && (
                                  <div className="grid grid-cols-2 gap-3 my-4">
                                    {parcList.map((p, idx) => {
                                      const content = (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={p.imageUrl} alt={`Parceiro ${idx+1}`} className="w-full object-contain rounded-xl" />
                                      )
                                      return p.url ? (
                                        <a key={idx} href={p.url} target="_blank" rel="noopener noreferrer" className="block hover:opacity-80 transition-opacity">
                                          {content}
                                        </a>
                                      ) : (
                                        <div key={idx}>{content}</div>
                                      )
                                    })}
                                  </div>
                                )}
                                {parcSectionEnd !== -1 && <NotionBlocks blocks={afterSections.slice(parcSectionEnd + 1)} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />}
                              </>
                            )
                          })()}
                        </>
                      )
                    }
                    if (isFotografiasPage) {
                      const fotosUrl = linkSelecaoFotos(guiaLinks.fotosSelecaoUrl)
                      const pageCalloutLinks = calloutLinks[id as string] ?? {}
                      const calloutCards = findCalloutCards(blocks)
                      const getImgUrl = (b: Block) => {
                        const imgChild = (b.children ?? []).find((c: Block) => c.type === 'image')
                        if (!imgChild) return null
                        return imgChild.image?.type === 'external' ? imgChild.image.external?.url : imgChild.image?.file?.url
                      }
                      const backUrl = fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined
                      return (
                        <>
                          {/* ── ENVIAR FOTOS ── */}
                          <div className="mb-8 rounded-2xl border border-white/40 bg-black overflow-hidden"
                            style={{ boxShadow: '0 0 24px 4px rgba(255,255,255,0.12), 0 0 8px 2px rgba(255,255,255,0.18), inset 0 0 30px 0 rgba(255,255,255,0.04)' }}>
                            <div className="px-6 py-5">
                              <h2 className="text-base sm:text-lg font-bold tracking-[0.3em] uppercase text-white mb-3"
                                style={{ textShadow: '0 0 14px rgba(255,255,255,0.9), 0 0 28px rgba(255,255,255,0.5)' }}>
                                Enviar Fotos
                              </h2>
                              <p className="text-sm text-white/55 leading-relaxed mb-5">
                                Noivos, este formulário é para vocês nos enviarem a vossa escolha através dele, de outra forma não é considerado entregue.
                              </p>
                              <a href={fotosUrl} target="_blank" rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/40 bg-white/5 text-white text-sm font-semibold tracking-wide hover:bg-white/10 transition-all"
                                style={{ boxShadow: '0 0 12px 2px rgba(255,255,255,0.15)' }}>
                                ENVIAR SELECÇÃO →
                              </a>
                            </div>
                          </div>
                          {/* ── BLOCKS com cards VER MAIS por card ── */}
                          {(() => {
                            if (calloutCards.length === 0) return <NotionBlocks blocks={blocks} hiddenNav={settings.hiddenNav} backUrl={backUrl} />
                            const renderedSections: React.ReactNode[] = []
                            let i = 0
                            while (i < blocks.length) {
                              const b = blocks[i]
                              const cardsInBlock = b.type === 'column_list'
                                ? (b.children ?? []).flatMap((col: Block) =>
                                    (col.children ?? []).filter((c: Block) =>
                                      c.type === 'callout' && (c.children ?? []).some((ch: Block) => ch.type === 'image')
                                    )
                                  )
                                : b.type === 'callout' && (b.children ?? []).some((c: Block) => c.type === 'image')
                                  ? [b] : []
                              if (cardsInBlock.length > 0) {
                                renderedSections.push(
                                  <div key={`cards-${i}`} className="grid grid-cols-2 gap-3 my-4">
                                    {cardsInBlock.map((callout: Block) => {
                                      const cardTitle = plainText(callout.callout?.rich_text ?? []).trim()
                                      const imgUrl = getImgUrl(callout)
                                      const _ct = cardTitle.toUpperCase()
                                      const actionUrlFallback =
                                        _ct.includes('SELEÇ') ? (portalSettingsObj?.selecao_url ?? '') :
                                        _ct.includes('PRÉ-WEDDING') || _ct.includes('PRE-WEDDING') ? (portalSettingsObj?.prewedding_url ?? '') :
                                        _ct.includes('EDITADAS') ? (portalSettingsObj?.fotos_finais_url ?? '') :
                                        _ct.includes('GALERIA ON') || _ct.includes('ON-LINE') ? (portalSettingsObj?.galerias_url ?? '') :
                                        _ct.includes('MAQUETE') ? (portalSettingsObj?.maquete_url ?? '') : ''
                                      const url = pageCalloutLinks[cardTitle] || actionUrlFallback || ''
                                      return (
                                        <div key={cardTitle} className="flex flex-col rounded-2xl overflow-hidden border border-[rgba(216,190,147,0.30)] bg-black"
                                          style={{ boxShadow: '0 0 22px 3px rgba(216,190,147,0.10), 0 0 7px 1px rgba(216,190,147,0.14), inset 0 0 22px 0 rgba(216,190,147,0.04)' }}>
                                          <div className="px-3 pt-3 pb-2">
                                            <span className="text-[10px] font-bold tracking-widest text-[rgba(216,190,147,0.78)] uppercase">{cardTitle}</span>
                                          </div>
                                          {imgUrl && (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={imgUrl} alt={cardTitle} className="w-full object-contain" />
                                          )}
                                          {url ? (
                                            <div className="p-3">
                                              <a href={url} target="_blank" rel="noopener noreferrer"
                                                className="block w-full text-center px-4 py-2.5 rounded-xl border border-[rgba(216,190,147,0.35)] bg-[rgba(216,190,147,0.06)] text-[#d8be93] font-semibold text-xs tracking-widest uppercase hover:bg-[rgba(216,190,147,0.12)] transition-all"
                                                style={{ boxShadow: '0 0 12px 2px rgba(216,190,147,0.12)' }}>
                                                VER MAIS →
                                              </a>
                                            </div>
                                          ) : (
                                            <div className="p-3">
                                              <span className="block w-full text-center px-4 py-2.5 rounded-xl border border-[rgba(216,190,147,0.14)] bg-[rgba(216,190,147,0.03)] text-[rgba(216,190,147,0.32)] font-semibold text-xs tracking-widest uppercase">
                                                AGUARDAR
                                              </span>
                                            </div>
                                          )}
                                        </div>
                                      )
                                    })}
                                  </div>
                                )
                              } else {
                                renderedSections.push(
                                  <NotionBlocks key={`block-${i}`} blocks={[b]} hiddenNav={settings.hiddenNav} backUrl={backUrl} />
                                )
                              }
                              i++
                            }
                            return <>{renderedSections}</>
                          })()}
                          {/* ── MAQUETE ÁLBUM — regra obrigatória em todas as páginas FOTOGRAFIAS ── */}
                          {(portalRef || refParam) && (
                            <div className="mt-6">
                              <MaqueteAlbumSection portalRef={portalRef || refParam || ''} imgUrl={null} />
                            </div>
                          )}
                        </>
                      )
                    }
                    if (isSobrePage) {
                      const _textBlocks = blocks.filter(b => b.type !== 'image')
                      const sobrePer = id ? pageHeaders[id as string] : undefined
                      const sobrePhoto = sobrePer === 'none' ? '' : (sobrePer || subpageHeaderUrl || portalHeroImageUrl)
                      return (
                        /* Full-viewport section — true fullscreen, no gap */
                        <div
                          className="relative overflow-hidden"
                          style={{
                            height: '100vh',
                            width: '100vw',
                          }}
                        >
                          {/* Background photo — full bleed */}
                          {sobrePhoto
                            ? <img src={sobrePhoto} alt="" className="absolute inset-0 w-full h-full object-cover object-center" />
                            : <div className="absolute inset-0 bg-[#0a0806]" />
                          }

                          {/* Gradient: dark left → transparent right (same as couple slide) */}
                          <div className="absolute inset-0" style={{
                            background: sobrePhoto
                              ? 'linear-gradient(to right, rgba(10,8,6,0.97) 0%, rgba(10,8,6,0.88) 28%, rgba(10,8,6,0.55) 55%, rgba(10,8,6,0.10) 80%, transparent 100%)'
                              : 'rgba(10,8,6,1)',
                          }} />

                          {/* ‹ Voltar — top left overlay */}
                          <Link
                            href={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : '/portal-cliente'}
                            className="absolute top-6 left-8 sm:top-8 sm:left-16 z-20 inline-flex items-center gap-2 text-[10px] tracking-[0.35em] text-white/40 hover:text-gold transition-colors uppercase"
                          >
                            ‹ Voltar
                          </Link>

                          {/* Text — centered left, matching couple slide */}
                          <div className="absolute inset-y-0 left-0 z-10 flex flex-col justify-center px-8 sm:px-16" style={{ maxWidth: '58%' }}>
                            {/* Page title (from portal sub-page title) */}
                            <p className="text-[9px] tracking-[0.5em] text-white/30 uppercase mb-3">RL PHOTO.VIDEO</p>
                            <h1 className="font-cormorant font-light uppercase text-gold mb-2"
                              style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.6rem)', letterSpacing: '0.18em', lineHeight: 1.1 }}>
                              {title}
                            </h1>
                            <div className="mb-6 w-10 h-px bg-gold/50" />
                            {_textBlocks.map((b) => {
                              const type = b.type
                              const data = b[type] ?? {}
                              if (type === 'heading_1' || type === 'heading_2') {
                                const text = plainText(data.rich_text ?? [])
                                if (!text) return null
                                return (
                                  <h2 key={b.id} className="font-cormorant font-light uppercase text-white mb-3"
                                    style={{ fontSize: 'clamp(1.4rem, 2.8vw, 2.2rem)', letterSpacing: '0.15em', lineHeight: 1.15 }}>
                                    {richText(data.rich_text)}
                                  </h2>
                                )
                              }
                              if (type === 'heading_3') {
                                const text = plainText(data.rich_text ?? [])
                                if (!text) return null
                                return (
                                  <h3 key={b.id} className="font-cormorant font-light uppercase text-gold/70 mb-3"
                                    style={{ fontSize: 'clamp(1rem, 2vw, 1.3rem)', letterSpacing: '0.25em' }}>
                                    {richText(data.rich_text)}
                                  </h3>
                                )
                              }
                              if (type === 'paragraph') {
                                const text = plainText(data.rich_text ?? [])
                                if (!text) return <div key={b.id} className="h-2" />
                                return (
                                  <React.Fragment key={b.id}>
                                    <p className="font-cormorant font-light italic text-white/65 leading-relaxed mb-2"
                                      style={{ fontSize: 'clamp(0.95rem, 1.7vw, 1.15rem)' }}>
                                      {richText(data.rich_text)}
                                    </p>
                                  </React.Fragment>
                                )
                              }
                              return null
                            })}
                          </div>

                          {/* Admin: Trocar/Remover foto — bottom right corner */}
                          {isAdmin && (
                            <div className="absolute bottom-6 right-6 z-20 flex items-center gap-2">
                              {sobrePhoto && (
                                <button onClick={handleRemovePageHeader} disabled={uploadingPageHeader}
                                  className="flex items-center gap-1 px-3 py-2 rounded-lg bg-black/70 border border-red-400/30 text-red-400/60 text-xs hover:text-red-400 hover:border-red-400/60 transition-colors disabled:opacity-40 backdrop-blur-sm">
                                  ✕
                                </button>
                              )}
                              <label className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-black/70 border border-white/20 text-white/60 text-[11px] hover:text-white hover:border-white/40 transition-colors cursor-pointer backdrop-blur-sm">
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                                </svg>
                                {uploadingPageHeader ? 'A carregar...' : sobrePhoto ? '+ Trocar foto' : '+ Foto de fundo'}
                                <input type="file" accept="image/*" className="hidden" disabled={uploadingPageHeader}
                                  onChange={e => { const f = e.target.files?.[0]; if (f) handleUploadPageHeader(f) }} />
                              </label>
                            </div>
                          )}
                        </div>
                      )
                    }

                    if (!isPaymentsPage) {
                      // Check if page has callout cards — render them with URL buttons
                      const pageCalloutLinks = calloutLinks[id as string] ?? {}
                      const calloutCards = findCalloutCards(blocks)
                      if (calloutCards.length === 0) {
                        const _backUrl = fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined
                        const _textBlocks = blocks.filter(b => b.type !== 'image')
                        const _imgBlocks  = findImageBlocks(blocks)
                        return (
                          <div className="space-y-4">
                            <NotionBlocks blocks={_textBlocks} hiddenNav={settings.hiddenNav} backUrl={_backUrl} />
                            {_imgBlocks.map(img => (
                              <div key={img.id} className="rounded-2xl overflow-hidden">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={img.url} alt="" className="w-full rounded-2xl object-cover max-h-96" />
                              </div>
                            ))}
                          </div>
                        )
                      }

                      // Build a flat list: non-callout blocks + callout cards
                      const getImgUrl = (b: Block) => {
                        const imgChild = (b.children ?? []).find((c: Block) => c.type === 'image')
                        if (!imgChild) return null
                        return imgChild.image?.type === 'external' ? imgChild.image.external?.url : imgChild.image?.file?.url
                      }

                      // Paragrafos introdutorios (antes do primeiro bloco de cards).
                      // Quando activo, entram todos num dropdown em vez de ficarem
                      // sempre visiveis. O botao Voltar e os cards ficam de fora.
                      const temCards = (b: Block) => b.type === 'column_list'
                        ? (b.children ?? []).some((col: Block) =>
                            (col.children ?? []).some((c: Block) =>
                              c.type === 'callout' && (c.children ?? []).some((ch: Block) => ch.type === 'image')))
                        : b.type === 'callout' && (b.children ?? []).some((c: Block) => c.type === 'image')
                      const dropdownIntro = DROPDOWN_INTRO_PAGES.some(v => semTracos(v) === semTracos(String(id ?? '')))
                      // Mesmo ambito de teste do dropdown: leitores 16:9 em vez da grelha.
                      const layoutFilmeNovo = dropdownIntro
                      const primeiroCard = blocks.findIndex(temCards)
                      const introIdx = !dropdownIntro ? [] : blocks
                        .map((b, idx) => [b, idx] as [Block, number])
                        .filter(([b, idx]) => (primeiroCard === -1 || idx < primeiroCard)
                          && b.type === 'paragraph'
                          && plainText(b.paragraph?.rich_text ?? []).trim().length > 0)
                        .map(([, idx]) => idx)
                      const introSet = new Set(introIdx)

                      // Render blocks, replacing column_list that contain callouts with card grid
                      const renderedSections: React.ReactNode[] = []
                      let i = 0
                      while (i < blocks.length) {
                        const b = blocks[i]
                        const cardsInBlock = b.type === 'column_list'
                          ? (b.children ?? []).flatMap((col: Block) =>
                              (col.children ?? []).filter((c: Block) =>
                                c.type === 'callout' && (c.children ?? []).some((ch: Block) => ch.type === 'image')
                              )
                            )
                          : b.type === 'callout' && (b.children ?? []).some((c: Block) => c.type === 'image')
                            ? [b] : []

                        if (cardsInBlock.length > 0 && layoutFilmeNovo) {
                          // Layout novo: um leitor 16:9 por video, empilhados,
                          // em vez da grelha de cards pequenos.
                          const comLink = cardsInBlock.map((callout: Block) => {
                            const cardTitle = plainText(callout.callout?.rich_text ?? []).trim()
                            const _ct = cardTitle.toUpperCase()
                            const url = pageCalloutLinks[cardTitle] || (
                              _ct.includes('WEDDING FILM') ? (portalSettingsObj?.wedding_film_url ?? '') :
                              _ct.includes('PRÉ-WEDDING') || _ct.includes('PRE-WEDDING') ? (portalSettingsObj?.video_prewedding_url ?? '') :
                              _ct.includes('SAME DAY') ? (portalSettingsObj?.same_day_edit_url ?? '') :
                              _ct.includes('TEASER') || _ct.includes('TRAILER') ? (portalSettingsObj?.teaser_url ?? '') : ''
                            ) || ''
                            return { callout, cardTitle, _ct, url }
                          })
                          const principal = comLink.find(c => c._ct.includes('WEDDING FILM'))
                          // Ordem pedida para a fila: trailer, pre-wedding, same day edit
                          const ordem = ['TEASER', 'PRÉ-WEDDING', 'SAME DAY']
                          const secundarios = comLink
                            .filter(c => c !== principal)
                            .sort((a, b) => {
                              const pos = (x: any) => {
                                const i2 = ordem.findIndex(o => x._ct.includes(o) || (o === 'TEASER' && x._ct.includes('TRAILER')))
                                return i2 === -1 ? 99 : i2
                              }
                              return pos(a) - pos(b)
                            })
                          renderedSections.push(
                            <div key={`players-${i}`} className="my-4">
                              {principal && (
                                <FilmePlayer
                                  titulo={principal.cardTitle}
                                  legenda="Filme completo"
                                  imgUrl={getImgUrl(principal.callout)}
                                  url={principal.url || undefined}
                                />
                              )}
                              {secundarios.length > 0 && (
                                <FilmeTrio itens={secundarios.map(c => ({ titulo: c.cardTitle, url: c.url || undefined }))} />
                              )}
                            </div>
                          )
                        } else if (cardsInBlock.length > 0) {
                          renderedSections.push(
                            <div key={`cards-${i}`} className="grid grid-cols-2 gap-3 my-4">
                              {cardsInBlock.map((callout: Block) => {
                                const cardTitle = plainText(callout.callout?.rich_text ?? []).trim()
                                const imgUrl = getImgUrl(callout)
                                const _ct = cardTitle.toUpperCase()
                                const videoActionFallback = isFilmePage ? (
                                  _ct.includes('WEDDING FILM') ? (portalSettingsObj?.wedding_film_url ?? '') :
                                  _ct.includes('PRÉ-WEDDING') || _ct.includes('PRE-WEDDING') ? (portalSettingsObj?.video_prewedding_url ?? '') :
                                  _ct.includes('SAME DAY') ? (portalSettingsObj?.same_day_edit_url ?? '') :
                                  _ct.includes('TEASER') || _ct.includes('TRAILER') ? (portalSettingsObj?.teaser_url ?? '') : ''
                                ) : ''
                                const url = pageCalloutLinks[cardTitle] || videoActionFallback || ''
                                return (
                                  <div key={cardTitle} className="flex flex-col rounded-2xl overflow-hidden border border-[rgba(216,190,147,0.30)] bg-black"
                                    style={{ boxShadow: '0 0 22px 3px rgba(216,190,147,0.10), 0 0 7px 1px rgba(216,190,147,0.14), inset 0 0 22px 0 rgba(216,190,147,0.04)' }}>
                                    <div className="px-3 pt-3 pb-2">
                                      <span className="text-[10px] font-bold tracking-widest text-[rgba(216,190,147,0.78)] uppercase">{cardTitle}</span>
                                    </div>
                                    {imgUrl && (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img src={imgUrl} alt={cardTitle} className="w-full object-contain" />
                                    )}
                                    {url ? (
                                      <div className="p-3">
                                        <a href={url} target="_blank" rel="noopener noreferrer"
                                          className="block w-full text-center px-4 py-2.5 rounded-xl border border-[rgba(216,190,147,0.35)] bg-[rgba(216,190,147,0.06)] text-[#d8be93] font-semibold text-xs tracking-widest uppercase hover:bg-[rgba(216,190,147,0.12)] transition-all"
                                          style={{ boxShadow: '0 0 12px 2px rgba(216,190,147,0.12)' }}>
                                          VER MAIS →
                                        </a>
                                      </div>
                                    ) : (
                                      <div className="p-3">
                                        <span className="block w-full text-center px-4 py-2.5 rounded-xl border border-[rgba(216,190,147,0.14)] bg-[rgba(216,190,147,0.03)] text-[rgba(216,190,147,0.32)] font-semibold text-xs tracking-widest uppercase">
                                          AGUARDAR
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          )
                        } else if (introSet.has(i)) {
                          // So o primeiro paragrafo desenha o dropdown; os restantes
                          // ja vao la dentro, por isso sao saltados aqui.
                          if (i === introIdx[0]) {
                            renderedSections.push(
                              <IntroDropdown key="intro-dropdown" titulo="Sobre o vosso filme">
                                <NotionBlocks blocks={introIdx.map(k => blocks[k])} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />
                              </IntroDropdown>
                            )
                            renderedSections.push(
                              <FilmeHero key="filme-hero" settings={portalSettingsObj} evento={eventoData} />
                            )
                            renderedSections.push(<FilmeTitulo key="filme-titulo" />)
                          }
                        } else {
                          // Os tres passos entram mesmo antes do cabecalho dos testemunhos.
                          const ehTestemunhos = b.type === 'heading_2'
                            && plainText(b.heading_2?.rich_text ?? []).trim().toUpperCase().startsWith('TESTEMUNHO')
                          if (layoutFilmeNovo && ehTestemunhos) {
                            renderedSections.push(<FilmeAcoes key="filme-acoes" settings={portalSettingsObj} />)
                          }
                          renderedSections.push(
                            <NotionBlocks key={`block-${i}`} blocks={[b]} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />
                          )
                        }
                        i++
                      }
                      return <>{renderedSections}</>
                    }
                    const numerarioIdx = blocks.findIndex(b =>
                      plainText((b[b.type]?.rich_text ?? [])).toLowerCase().includes('numerário contatar')
                    )
                    const beforeNumerario = numerarioIdx !== -1 ? blocks.slice(0, numerarioIdx + 1) : blocks
                    const afterNumerario  = numerarioIdx !== -1 ? blocks.slice(numerarioIdx + 1) : []
                    return (
                      <>
                        <NotionBlocks blocks={beforeNumerario} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />
                        {numerarioIdx !== -1 && (
                          <div className="my-5 flex flex-wrap gap-3">
                            <a href={`/registar-pagamento?ref=${encodeURIComponent(portalSettingsObj?.referencia ?? refParam ?? portalRef ?? '')}&noivos=${encodeURIComponent(nomeNoivos(eventoData?.cliente, portalSettingsObj?.noiva || eventoData?.nome_noiva, portalSettingsObj?.noivo || eventoData?.nome_noivo))}&data=${encodeURIComponent(String(eventoData?.data_evento ?? portalSettingsObj?.data ?? '').slice(0, 10))}${totalRegistoQS()}`} target="_blank" rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold text-black font-semibold text-sm tracking-wide hover:bg-gold/80 transition-all">
                              Registar Pagamento
                            </a>
                            <SolicitarIbanBtn pronto={Object.keys(portalSettingsObj ?? {}).length > 0} referencia={portalSettingsObj?.referencia ?? refParam ?? portalRef ?? ''} nomeNoivos={nomeNoivos(eventoData?.cliente, portalSettingsObj?.noiva || eventoData?.nome_noiva, portalSettingsObj?.noivo || eventoData?.nome_noivo)} />
                          </div>
                        )}
                        {(() => {
                          const valorIdx = afterNumerario.findIndex(b =>
                            plainText((b[b.type]?.rich_text ?? [])).toLowerCase().includes('valor do serviço') ||
                            plainText((b[b.type]?.rich_text ?? [])).toLowerCase().includes('valor de serviço')
                          )
                          const beforeValor = valorIdx !== -1 ? afterNumerario.slice(0, valorIdx) : afterNumerario
                          const afterValor  = valorIdx !== -1 ? afterNumerario.slice(valorIdx + 1) : []
                          return (
                            <>
                              <NotionBlocks blocks={beforeValor} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />
                              {/* ── Proposta Escolhida (Notion) ───────────── */}
                              {notionServicos && (notionServicos.proposta || notionServicos.servico_foto.length > 0 || notionServicos.servico_video.length > 0) && (
                                <div className="mb-6 pb-6 border-b border-white/[0.06]">
                                  <div className="flex items-center gap-3 mb-4">
                                    <div className="w-1 h-4 bg-gold rounded-full" />
                                    <span className="text-[10px] tracking-[0.35em] text-gold uppercase font-semibold">Proposta</span>
                                    {notionServicos.proposta && (
                                      <span className="ml-auto text-[9px] tracking-widest text-white/50 uppercase bg-white/[0.04] border border-white/[0.08] px-3 py-1 rounded-full">
                                        {notionServicos.proposta}
                                      </span>
                                    )}
                                  </div>
                                  <div className="grid gap-3 grid-cols-2">
                                    {notionServicos.servico_video.length > 0 && (
                                      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
                                        <div className="px-3 py-2.5 border-b border-white/[0.05] flex items-center gap-2">
                                          <svg className="w-3.5 h-3.5 text-gold/50 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
                                          </svg>
                                          <span className="text-[9px] tracking-[0.3em] text-white/40 uppercase font-semibold">Serviço de Vídeo</span>
                                        </div>
                                        <div className="p-3 flex flex-col gap-1.5">
                                          {notionServicos.servico_video.map((item: string, i: number) => (
                                            <span key={i} className="block w-full text-[10px] tracking-wider text-gold/80 uppercase bg-gold/[0.06] border border-gold/20 px-2.5 py-1.5 rounded-lg">{item}</span>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                    {notionServicos.servico_foto.length > 0 && (
                                      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
                                        <div className="px-3 py-2.5 border-b border-white/[0.05] flex items-center gap-2">
                                          <svg className="w-3.5 h-3.5 text-gold/50 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                                          </svg>
                                          <span className="text-[9px] tracking-[0.3em] text-white/40 uppercase font-semibold">Serviço de Fotografia</span>
                                        </div>
                                        <div className="p-3 flex flex-col gap-1.5">
                                          {notionServicos.servico_foto.map((item: string, i: number) => (
                                            <span key={i} className="block w-full text-[10px] tracking-wider text-gold/80 uppercase bg-gold/[0.06] border border-gold/20 px-2.5 py-1.5 rounded-lg">{item}</span>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                              {/* ── Financeiro ─────────────────────────── */}
                              <div className="mb-6 pb-6 border-b border-white/[0.06]">
                                <span className="text-[10px] tracking-[0.3em] text-gold uppercase block mb-3">Financeiro</span>
                                <div className="flex items-center justify-between px-4 py-3 bg-gold/5 border border-gold/20 rounded-xl">
                                  <div>
                                    <span className="text-xs tracking-widest text-gold/60 uppercase block">Total do Serviço</span>
                                  </div>
                                  <span className="text-gold font-bold text-lg">
                                    {(eventoData ? (eventoData.valor_foto ?? 0) + (eventoData.valor_video ?? 0) : portalTotal || 0).toLocaleString('pt-PT')} €
                                  </span>
                                </div>
                              </div>
                              <PaymentPhasesSection
                                referencia={portalRef}
                                valorTotal={eventoData ? (eventoData.valor_foto ?? 0) + (eventoData.valor_video ?? 0) : portalTotal}
                                pagamentos={pagamentos}
                                onRefresh={loadPagamentos}
                                refreshing={pagRefreshing}
                              />
                              <NotionBlocks blocks={afterValor} hiddenNav={settings.hiddenNav} backUrl={fromId ? `/portal-cliente/${fromId}?title=${encodeURIComponent(fromTitle ?? '')}${refParam ? `&portalRef=${encodeURIComponent(refParam)}` : ''}` : refParam ? `/portal-cliente/ref/${encodeURIComponent(refParam)}` : undefined} />
                            </>
                          )
                        })()}
                      </>
                    )
                  })()}
                </>
              )
          }
        </div>
      )}
    </main>
    </PortalShell>
  )
}

export default function PortalSubPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-zinc-950 flex items-center justify-center"><span className="text-white/30 text-xs tracking-widest animate-pulse">A carregar...</span></main>}>
      <PortalSubPageContent />
    </Suspense>
  )
}
