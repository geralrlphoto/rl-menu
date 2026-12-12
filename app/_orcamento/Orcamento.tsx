'use client'

// Peças comuns aos dois orçamentos (Deslocação e Serviço), em vidro como o resto das Finanças.
// O PDF é a própria página impressa: em papel esconde-se tudo menos o .print-only.
import { useState } from 'react'
import RailCrm from '../crm/RailCrm'
import { CAPA_FINANCAS } from '../secao/[id]/menusVidro'
import '../crm/crm-vidro.css'
import './orcamento.css'

export const fmt = (n: number) =>
  (Number(n) || 0).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' } as Intl.NumberFormatOptions) + ' €'

// Vai num <style> da página (e não no .css) para sair com ela: o @page e o fundo branco
// não podem ficar a valer quando se imprime outra página do portal.
const CSS_PDF = `
.print-only{display:none}
@media print{
  html,body{background:#fff!important;color:#000!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
  .no-print{display:none!important}
  .print-only{display:block!important}
  .print-only img{display:block!important;visibility:visible!important}
  @page{margin:1.5cm;size:A4}
  .total-box{background:#000!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
  .total-valor,.total-label{color:#fff!important}
  .total-sub{color:#aaa!important}
}
`

export function Moldura({ ativo, nome, titulo, texto, foto, total, onPdf, onLimpar, resumo, children, depois }: {
  ativo: string; nome: string; titulo: string; texto: string; foto: string
  total: number; onPdf: () => void; onLimpar: () => void
  resumo: React.ReactNode; children: React.ReactNode; depois?: React.ReactNode
}) {
  return (
    <>
    <style>{CSS_PDF}</style>
    <main className="crm-v ft or no-print">
      <div className="or-fundo" aria-hidden><span style={{ backgroundImage: `url(https://images.unsplash.com/photo-${foto}?w=1800&q=70&auto=format&fit=crop)` }} /></div>
      <RailCrm ativo={ativo} itens={CAPA_FINANCAS.rail} />
      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo" aria-hidden>€</span>
            <div><h1>Orçamento</h1><p>Finanças · <b>{nome}</b></p></div>
          </div>
        </header>

        <section className="ft-hero"><h2>{titulo}</h2><p>{texto}</p></section>

        <div className="or-grelha">
          <div className="or-campos">{children}</div>
          <aside className="cv-panel or-resumo" aria-label="Resumo do orçamento">
            <h2 className="cv-h2">Resumo</h2>
            {resumo}
            <p className="or-total"><span>Total</span><b>{fmt(total)}</b></p>
            <button type="button" className="cv-btn ouro" onClick={onPdf}>Gerar PDF</button>
            <button type="button" className="or-limpar" onClick={onLimpar}>Limpar tudo</button>
          </aside>
        </div>
        {depois}
      </div>

      {/* telemóvel: total e PDF sempre à mão */}
      <div className="or-barra"><span><small>Total</small><b>{fmt(total)}</b></span><button type="button" className="cv-btn ouro" onClick={onPdf}>Gerar PDF</button></div>
    </main>
    </>
  )
}

export function Seccao({ titulo, nota, children }: { titulo: string; nota?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="cv-panel or-seccao">
      <h2 className="cv-h2">{titulo}{nota ? <small>{nota}</small> : null}</h2>
      {children}
    </section>
  )
}

export function Texto({ nome, value, onChange, type = 'text', placeholder }: {
  nome: string; value: string; onChange: (v: string) => void; type?: 'text' | 'date'; placeholder?: string
}) {
  return <label className="or-campo"><span>{nome}</span><input type={type} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} /></label>
}

// Número com unidade. Enquanto se escreve guarda o texto tal como está, para se poder apagar tudo
// e escrever decimais sem ficar um zero agarrado.
export function Numero({ nome, value, onChange, unidade, step = 1 }: {
  nome: string; value: number; onChange: (v: number) => void; unidade?: string; step?: number
}) {
  const [rascunho, setRascunho] = useState<string | null>(null)
  return (
    <label className="or-campo">
      <span>{nome}</span>
      <span className="or-num">
        <input type="number" inputMode="decimal" min="0" step={step} placeholder="0" value={rascunho ?? (value || '')}
          onFocus={e => { setRascunho(value ? String(value) : ''); e.target.select() }}
          onBlur={() => setRascunho(null)}
          onChange={e => { setRascunho(e.target.value); onChange(Math.max(0, Number(e.target.value) || 0)) }} />
        {unidade && <i aria-hidden>{unidade}</i>}
      </span>
    </label>
  )
}

export function Observacoes({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <label className="or-campo"><span>Observações (aparecem no PDF)</span><textarea rows={3} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} /></label>
}
