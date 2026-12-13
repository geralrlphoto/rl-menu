'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { LeadPainel } from './PainelMedia'
import { lerData } from '@/app/media/_lib/eventos'

// Leads pela fase do funil, com os botões para agir sem abrir a ficha
const FASES = [
  { estado: 'Novo',            nome: 'Por contactar', vazio: 'Não há leads novas. Usa «Procurar empresas» para encontrar mais.' },
  { estado: 'Contactado',      nome: 'Contactadas',   vazio: 'Nenhuma lead à espera de resposta.' },
  { estado: 'Reunião marcada', nome: 'Com reunião',   vazio: 'Nenhuma reunião marcada.' },
  { estado: 'Negociação',      nome: 'Em negociação', vazio: 'Nenhuma proposta em negociação.' },
]
const MOSTRAR = 6

const diasDesde = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000))

function detalhe(l: LeadPainel): { texto: string; alerta: boolean } {
  if (l.estado === 'Reunião marcada') {
    const d = lerData(l.reuniao_data)
    if (!d) return { texto: 'Reunião sem data', alerta: true }
    const passou = d.getTime() < new Date().setHours(0, 0, 0, 0)
    return { texto: `${passou ? 'A reunião foi a' : 'Reunião a'} ${d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' })}${l.reuniao_hora ? ` às ${l.reuniao_hora.slice(0, 5)}` : ''}`, alerta: passou }
  }
  const nova = l.estado === 'Novo'
  const n = diasDesde(nova ? l.created_at : l.updated_at ?? l.created_at)
  if (nova) return { texto: n === 0 ? 'Entrou hoje' : n === 1 ? 'Entrou ontem' : `À espera há ${n} dias`, alerta: false }
  return { texto: n === 0 ? 'Atualizada hoje' : n === 1 ? 'Atualizada ontem' : `Sem novidades há ${n} dias`, alerta: n >= 5 }
}

const site = (v: string | null) => v ? (/^https?:\/\//i.test(v) ? v : `https://${v}`) : null
const insta = (v: string | null) => v ? (/^https?:\/\//i.test(v) ? v : `https://www.instagram.com/${v.replace(/^@/, '').replace(/^(www\.)?instagram\.com\//i, '')}`) : null

export default function FunilLeads({ leads }: { leads: LeadPainel[] }) {
  const router = useRouter()
  // Mudanças feitas aqui, por cima do que veio do servidor
  const [mudadas, setMudadas] = useState<Record<string, string>>({})
  const [ultima, setUltima] = useState<{ id: string; nome: string } | null>(null)
  const [ocupada, setOcupada] = useState<string | null>(null)
  const [erro, setErro] = useState('')
  const [fase, setFase] = useState(() => (FASES.find(f => leads.some(l => l.estado === f.estado)) ?? FASES[0]).estado)
  const todas = leads.map(l => mudadas[l.id] ? { ...l, estado: mudadas[l.id], updated_at: new Date().toISOString() } : l)
  const lista = todas.filter(l => l.estado === fase)

  async function mudar(l: { id: string; nome: string }, estado: string) {
    setOcupada(l.id); setErro('')
    const r = await fetch('/api/media-leads', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: l.id, estado }) }).catch(() => null)
    setOcupada(null)
    if (!r?.ok || r.redirected) { setErro('Não ficou gravado. Verifica a ligação e tenta outra vez.'); return }
    setMudadas(m => ({ ...m, [l.id]: estado }))
    setUltima(estado === 'Contactado' ? l : null)
    router.refresh()
  }

  return (
    <section className="mp-vidro mp-painel">
      <div className="mp-cab">
        <h2 className="rlp-t">Leads</h2>
        <Link href="/media/crm/leads">Abrir o funil completo</Link>
      </div>

      <div className="mp-fasesl" role="group" aria-label="Fase do funil">
        {FASES.map(f => (
          <button key={f.estado} type="button" aria-pressed={f.estado === fase} onClick={() => { setFase(f.estado); setErro('') }}>
            <b className="rlp-t">{todas.filter(l => l.estado === f.estado).length}</b>{f.nome}
          </button>
        ))}
      </div>

      {ultima && (
        <p className="mp-ok" role="status">
          {ultima.nome} passou para Contactadas. <button type="button" onClick={() => mudar(ultima, 'Novo')}>Anular</button>
        </p>
      )}
      {erro && <p className="mp-erro" role="alert">{erro}</p>}

      {lista.length === 0 ? <p className="mp-vazio">{FASES.find(f => f.estado === fase)!.vazio}</p> : (
        <ul className="mp-leads">
          {lista.slice(0, MOSTRAR).map(l => {
            const nome = l.empresa || l.nome || 'Lead'
            const d = detalhe(l)
            const tel = (l.telefone || '').replace(/\D/g, '').replace(/^00/, '')
            const wa = tel.length === 9 ? `351${tel}` : tel
            const semContacto = wa.length < 9 && !l.email
            return (
              <li key={l.id}>
                <Link href={`/media/crm/leads?lead=${l.id}`} className="mp-quem">
                  <b>{nome}</b>
                  <small><span className={d.alerta ? 'mal' : ''}>{d.texto}</span>{l.ramo ? ` · ${l.ramo}` : ''}</small>
                </Link>
                <div className="mp-botoes">
                  {wa.length >= 9 && <a className="mp-mini" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">WhatsApp</a>}
                  {wa.length >= 9 && <a className="mp-mini" href={`tel:+${wa}`}>Ligar</a>}
                  {l.email && <a className="mp-mini" href={`mailto:${l.email}`}>E-mail</a>}
                  {semContacto && site(l.website) && <a className="mp-mini" href={site(l.website)!} target="_blank" rel="noreferrer">Site</a>}
                  {semContacto && insta(l.instagram) && <a className="mp-mini" href={insta(l.instagram)!} target="_blank" rel="noreferrer">Instagram</a>}
                  {l.estado === 'Novo'
                    ? <button type="button" className="mp-mini cheio" disabled={ocupada === l.id} onClick={() => mudar({ id: l.id, nome }, 'Contactado')}>{ocupada === l.id ? 'A gravar…' : 'Já contactei'}</button>
                    : <Link className="mp-mini cheio" href={`/media/crm/leads?lead=${l.id}`}>Abrir ficha</Link>}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {lista.length > MOSTRAR && <Link href="/media/crm/leads" className="mp-mais">Ver as {lista.length} no CRM</Link>}
    </section>
  )
}
