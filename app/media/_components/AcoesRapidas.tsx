'use client'

import { useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import FormMovimento from '@/app/media/financas/FormMovimento'
import NovoPortalMediaButton from '@/app/media/portal-cliente/NovoPortalMediaButton'
import NovoPortalRMButton from '@/app/media/crm/NovoPortalRMButton'
import { Icone } from './Icone'

const I = {
  mais: 'M12 5v14M5 12h14',
  folha: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6',
  ideia: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9V15h7v-1.1A6 6 0 0012 3z',
  reuniao: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  pasta: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2zM12 11v5M9.5 13.5h5',
  lupa: 'M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z',
}

// Fila de botões do topo: cada um começa logo uma tarefa
export default function AcoesRapidas() {
  return (
    <nav className="mp-acoes" aria-label="Ações rápidas">
      <Link href="/media/crm/nova-lead?interno=1" className="mp-btn cheio"><Icone d={I.mais} t={18} />Registar lead</Link>
      <Link href="/media/crm/agente" className="mp-btn"><Icone d={I.lupa} t={18} />Procurar empresas</Link>
      <NovoPortalRMButton className="mp-btn"><Icone d={I.reuniao} t={18} />Preparar reunião</NovoPortalRMButton>
      <Link href="/media/proposta-criativa" className="mp-btn"><Icone d={I.ideia} t={18} />Proposta criativa</Link>
      <Link href="/media/orcamentos?novo=1" className="mp-btn"><Icone d={I.folha} t={18} />Novo orçamento</Link>
      <NovoPortalMediaButton className="mp-btn"><Icone d={I.pasta} t={18} />Novo projeto</NovoPortalMediaButton>
    </nav>
  )
}

// Abre aqui mesmo a janela das Finanças para registar uma despesa ou receita
export function BotaoMovimento({ projetos, hoje }: { projetos: { ref: string; nome: string; cliente: string }[]; hoje: string }) {
  const [aberto, setAberto] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const router = useRouter()
  return (
    <>
      <button type="button" className="mp-btn largo" onClick={() => { setGuardado(false); setAberto(true) }}>
        <Icone d={I.mais} t={18} />Registar despesa ou receita
      </button>
      {guardado && <p className="mp-ok" role="status">Movimento guardado.</p>}
      {/* fora do painel: o vidro prende os elementos fixos */}
      {aberto && createPortal(
        <div className="rlp text-white"><FormMovimento inicial={null} projetos={projetos} hoje={hoje} onFechar={() => setAberto(false)}
          onGuardado={() => { setAberto(false); setGuardado(true); router.refresh() }} /></div>, document.body)}
    </>
  )
}
