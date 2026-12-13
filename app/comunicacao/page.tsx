'use client'

// Departamento de Comunicação › Landing pages. Landing pages públicas para entregar aos
// clientes (ficheiros em public/lp, rota pública /lp/... no middleware).
// Cada landing tem: pré-visualização, abrir, copiar o link e WhatsApp de boas-vindas
// a pedir o preenchimento do formulário (wa.me manual, sem emojis).

import { useEffect, useRef, useState } from 'react'
import MolduraVidro from '../crm/MolduraVidro'
import Whats from '../crm/Whats'
import { RAIL_COM } from '../social-media/menu'
import './landing.css'

const DOMINIO = 'https://portal.rlphotovideo.pt'

const LANDINGS = [
  {
    id: 'casamentos', nome: 'Casamentos', path: '/lp/casamentos',
    descricao: 'Fotografia e filme de casamento: teaser, portfólio, entregas e o formulário dos noivos no fim da página.',
  },
]

// 912 345 678 → 351912345678; com indicativo fica como está
function numeroWa(tel: string) {
  const d = tel.replace(/\D/g, '').replace(/^00/, '')
  if (!d) return ''
  return d.length === 9 ? '351' + d : d
}

function mensagemBoasVindas(nome: string, link: string) {
  const ola = nome.trim() ? `Olá ${nome.trim()}!` : 'Olá!'
  return `${ola} Obrigado pelo vosso contacto, é um prazer receber-vos na RL Photo · Video.

Preparámos uma página para conhecerem o nosso trabalho: ${link}

No fim da página está o nosso formulário. Pedimos que o preencham com calma, para prepararmos a conversa à medida do vosso dia.

Qualquer dúvida, estamos por aqui.`
}

function CartaoLanding({ l }: { l: typeof LANDINGS[number] }) {
  const link = DOMINIO + l.path
  const [copiado, setCopiado] = useState(false)
  const [nome, setNome] = useState('')
  const [tel, setTel] = useState('')
  const msg = mensagemBoasVindas(nome, link)
  const num = numeroWa(tel)
  const wa = `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
  const caixa = useRef<HTMLAnchorElement>(null)
  const [esc, setEsc] = useState(0.5)
  useEffect(() => {
    const el = caixa.current; if (!el) return
    const ro = new ResizeObserver(() => setEsc(el.clientWidth / 1440))
    ro.observe(el); return () => ro.disconnect()
  }, [])

  async function copiar() {
    try { await navigator.clipboard.writeText(link) } catch {
      const t = document.createElement('textarea'); t.value = link; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove()
    }
    setCopiado(true); setTimeout(() => setCopiado(false), 2200)
  }

  return (
    <article className="cv-panel lp-cartao">
      {/* Pré-visualização (a página real, reduzida) */}
      <a ref={caixa} href={l.path} target="_blank" rel="noopener noreferrer" className="lp-ver" aria-label={`Abrir a landing ${l.nome}`}>
        <iframe src={l.path} title={`Pré-visualização ${l.nome}`} tabIndex={-1} style={{ transform: `scale(${esc})` }} />
      </a>

      <div className="lp-lado">
        <div>
          <h2>{l.nome}</h2>
          <p className="pv-nota">{l.descricao}</p>
        </div>
        <code>{link}</code>
        <div className="pv-bts">
          <button type="button" onClick={copiar} className="cv-btn ouro">{copiado ? 'Copiado' : 'Copiar link'}</button>
          <a href={l.path} target="_blank" rel="noopener noreferrer" className="cv-btn">Abrir página</a>
        </div>

        <div className="lp-wa">
          <h3 className="pv-h3">Boas-vindas por WhatsApp</h3>
          <div className="pv-campos">
            <label><span>Nomes</span><input value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex.: Ana e Paulo" className="pv-campo" /></label>
            <label><span>Telemóvel (opcional)</span><input value={tel} onChange={e => setTel(e.target.value)} placeholder="912 345 678" inputMode="tel" className="pv-campo" /></label>
          </div>
          <p className="lp-msg">{msg}</p>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="pv-bt wa"><Whats />{num ? 'Enviar no WhatsApp' : 'Abrir e escolher o contacto'}</a>
        </div>
      </div>
    </article>
  )
}

export default function ComunicacaoPage() {
  return (
    <MolduraVidro classe="lp" ativo="/comunicacao" rail={RAIL_COM} fundo="/boas-vindas-camera.webp" icone="M3 5h18v14H3zM3 9h18" titulo="Landing pages" sub="Páginas para entregar aos clientes">
      <div className="pv-pilha">
        {LANDINGS.map(l => <CartaoLanding key={l.id} l={l} />)}
      </div>
    </MolduraVidro>
  )
}
