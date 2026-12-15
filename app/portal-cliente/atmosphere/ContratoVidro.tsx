'use client'

/* Contrato · CPS em vidro (protótipo, só com ?vidro=1).
   O mesmo aspeto das páginas de gestão em vidro: foto dos noivos em fundo,
   Montserrat, cartões escuros e botões dourados. Só apresentação. */

import { useRef, useState, type ReactNode } from 'react'
import './contrato-vidro.css'
import type { ContratoViewProps } from './ContratoView'

const fmtEur = (n: number | null | undefined) =>
  n === null || n === undefined || isNaN(Number(n)) ? '—' : `${Number(n).toLocaleString('pt-PT', { maximumFractionDigits: 0 })} €`

function EnviarAssinado({ referencia, enviadoEm, onEnviado }: { referencia: string; enviadoEm?: string | null; onEnviado?: (iso: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [estado, setEstado] = useState<'idle' | 'a-enviar' | 'erro'>('idle')
  const [erro, setErro] = useState('')
  const [feito, setFeito] = useState<string | null>(enviadoEm ?? null)

  async function enviar(f: File) {
    setEstado('a-enviar'); setErro('')
    const fd = new FormData()
    fd.append('referencia', referencia)
    fd.append('ficheiro', f)
    try {
      const r = await fetch('/api/portais-contrato-assinado', { method: 'POST', body: fd })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Não foi possível enviar.')
      setFeito(d.contratoAssinadoEm); setEstado('idle'); onEnviado?.(d.contratoAssinadoEm)
    } catch (e: any) {
      setErro(e.message || 'Não foi possível enviar.'); setEstado('erro')
    }
  }

  return (
    <div>
      <input ref={input} type="file" accept="application/pdf,image/*" hidden
        onChange={e => { const f = e.target.files?.[0]; if (f) enviar(f); e.target.value = '' }} />
      {feito
        ? <span className="cv-btn ok">✓ Recebido a {new Date(feito).toLocaleDateString('pt-PT')}</span>
        : <button type="button" className="cv-btn" disabled={estado === 'a-enviar'} onClick={() => input.current?.click()}>
            {estado === 'a-enviar' ? 'A enviar…' : 'Enviar contrato assinado'}
          </button>}
      {estado === 'erro' && <div className="erro">{erro}</div>}
      {!feito && estado !== 'erro' && <div className="nota">PDF ou fotografia, até 4 MB</div>}
    </div>
  )
}

const IcFoto = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13" r="3.2" />
  </svg>
)
const IcVideo = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="6" width="14" height="12" rx="2" /><path d="M17 10l4-2v8l-4-2z" />
  </svg>
)

export function ContratoVidro(props: ContratoViewProps & { fotoItems: string[]; videoItems: string[] }) {
  const disponivel = props.contratoDisponivel && !!props.contratoUrl
  const enviado = !!props.contratoAssinadoEm
  const estado = enviado ? 'feito' : disponivel ? 'pronto' : ''
  const estadoTxt = enviado ? 'Contrato assinado' : disponivel ? 'Pronto a assinar' : 'Em preparação'

  // passo em que os noivos estão agora
  const agora = !disponivel ? 1 : enviado ? 0 : 2
  const passos: Array<{ n: string; t: string; d: string; feito: boolean; acao?: ReactNode }> = [
    {
      n: '01', t: 'Descarregar', feito: disponivel,
      d: disponivel ? 'O contrato está pronto. Descarreguem e leiam com calma.' : 'Fica disponível em 7 dias úteis após a vossa adesão. Avisamos por e-mail.',
      acao: disponivel ? <a className="cv-btn" href={props.contratoUrl!} target="_blank" rel="noopener noreferrer">Abrir contrato</a> : undefined,
    },
    { n: '02', t: 'Assinar', feito: enviado, d: 'Assinem os dois, à mão ou com assinatura digital. Alguma dúvida? Falem connosco antes de assinar.' },
    {
      n: '03', t: 'Enviar', feito: enviado,
      d: enviado ? 'Recebemos o vosso contrato assinado. Obrigado!' : 'Enviem o contrato assinado por aqui. Chega-nos diretamente por e-mail.',
      acao: disponivel && props.referencia
        ? <EnviarAssinado referencia={props.referencia} enviadoEm={props.contratoAssinadoEm} onEnviado={props.onContratoAssinado} />
        : undefined,
    },
  ]
  const feitos = passos.filter(p => p.feito).length

  const servico = (titulo: string, ic: ReactNode, itens: string[], vazio: string) => (
    <div className="cv-servico">
      <div className="cab">
        <span className="ic">{ic}</span>
        <div><h3>{titulo}</h3><small>{itens.length ? `${itens.length} ${itens.length === 1 ? 'serviço' : 'serviços'}` : 'Não contratado'}</small></div>
      </div>
      {itens.length > 0 ? <ul>{itens.map((s, i) => <li key={i}>{s}</li>)}</ul> : <p className="vazio">{vazio}</p>}
    </div>
  )

  return (
    <div className="ct-v">
      <div className="cv-fundo" aria-hidden>
        <span style={{ backgroundImage: props.heroImageUrl ? `url('${props.heroImageUrl}')` : undefined }} />
      </div>

      {props.isAdmin && props.adminActions && <div className="abar">{props.adminActions}</div>}

      <div className="cv-topo">
        <a href={props.backHref}>‹ Voltar</a>
        <button type="button" onClick={props.onPrint}>Imprimir / guardar PDF</button>
      </div>

      {/* ── abertura ── */}
      <section className="cv-capa">
        <div className="cv-eti">
          {props.title || 'Contrato · CPS'}
          {props.isAdmin && props.onEditTitle && <span onClick={props.onEditTitle} style={{ cursor: 'pointer', opacity: .6 }}>✎</span>}
        </div>
        <h1>O vosso contrato</h1>
        <p>Tudo o que combinámos, por escrito. Três passos simples e o vosso dia fica oficialmente nas nossas mãos.</p>
        <div className="cv-bts">
          {disponivel
            ? <a className="cv-btn ouro" href={props.contratoUrl!} target="_blank" rel="noopener noreferrer">Descarregar contrato</a>
            : <span className="cv-btn" style={{ cursor: 'default', opacity: .6 }}>Contrato em preparação</span>}
          <span className={`cv-estado ${estado}`}><i />{estadoTxt}</span>
        </div>
      </section>

      <div className="cv-kpis">
        <div><span>Estado</span><b>{estadoTxt}</b><small>{feitos} de 3 passos feitos</small></div>
        <div className="ouro"><span>Total do serviço</span><b>{fmtEur(props.totalEur)}</b><small>Valor do contrato</small></div>
        <div><span>Fotografia</span><b>{props.fotoItems.length}</b><small>{props.fotoItems.length === 1 ? 'serviço incluído' : 'serviços incluídos'}</small></div>
        <div><span>Vídeo</span><b>{props.videoItems.length}</b><small>{props.videoItems.length === 1 ? 'serviço incluído' : 'serviços incluídos'}</small></div>
      </div>

      {/* ── passos ── */}
      <section>
        <div className="cv-tit"><h2>Como funciona</h2><p>Descarregar, assinar e enviar. Vamos marcando aqui o que já está feito.</p></div>
        <div className="cv-passos">
          {passos.map((p, i) => (
            <div key={p.n} className={`cv-passo${p.feito ? ' feito' : ''}${agora === i + 1 ? ' agora' : ''}`}>
              <div className="barra"><i /></div>
              <div className="cab"><span className="n">Passo {p.n}</span>{p.feito && <span className="ok">✓ Feito</span>}</div>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
              {p.acao && <div className="acao">{p.acao}</div>}
            </div>
          ))}
        </div>
      </section>

      {props.investParagraphs && props.investParagraphs.length > 0 && (
        <section className="cv-texto">
          <h2>{props.investParagraphs[0]}</h2>
          {props.investParagraphs.slice(1).map((t, i) => <p key={i}>{t}</p>)}
        </section>
      )}

      {/* ── serviços + total ── */}
      <section>
        <div className="cv-tit"><h2>Serviços contratados</h2><p>O que está incluído na vossa proposta.</p></div>
        <div className="cv-servicos">
          {servico('Fotografia', <IcFoto />, props.fotoItems, 'Sem itens contratados para fotografia.')}
          {servico('Vídeo', <IcVideo />, props.videoItems, 'Sem itens contratados para vídeo.')}
        </div>
        <div className="cv-total"><span>Total do serviço</span><b>{fmtEur(props.totalEur)}</b></div>
      </section>

      <div className="cv-pe">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/portal-noivos/logo-gold.png" alt="RL Photo Video" />
        <p>Alguma dúvida sobre o contrato? Falem connosco antes de assinar.</p>
      </div>
    </div>
  )
}
