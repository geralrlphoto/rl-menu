'use client'

import { useState } from 'react'
import { whatsappLink } from '@/lib/crm'
import { linkPublico } from '@/lib/site-url'

// Botão "Formulário de Fotos" em dropdown: abrir o formulário ou enviá-lo ao cliente por WhatsApp.
export default function EnviarFormularioWhatsApp() {
  const [aberto, setAberto] = useState(false)
  const [nome, setNome] = useState('')
  const [contato, setContato] = useState('')

  const primeiroNome = nome.trim().split(/\s+/)[0] ?? ''
  const texto = [
    `Olá ${primeiroNome}`.trim() + ',',
    '',
    'Já pode fazer o seu pedido de fotografias através do nosso formulário:',
    linkPublico('/adquirir-fotografias'),
    '',
    'Qualquer dúvida, estamos disponíveis.',
    '',
    'Com os melhores cumprimentos,',
    'RL PhotoVideo',
  ].join('\n')
  const href = whatsappLink(contato, texto)

  return (
    <div className="gc-form">
      <button type="button" onClick={() => setAberto(a => !a)} aria-expanded={aberto} className="cv-btn ouro">Formulário de fotos</button>
      {aberto && (
        <div>
          <a href="/adquirir-fotografias" target="_blank" rel="noopener noreferrer" className="pv-bt">Abrir formulário</a>
          <p>Ou enviar ao cliente por WhatsApp</p>
          <input value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome do cliente" aria-label="Nome do cliente" className="pv-campo" />
          <input value={contato} onChange={e => setContato(e.target.value)} placeholder="Contacto, ex.: 912345678" aria-label="Contacto" inputMode="tel" className="pv-campo" />
          <a href={href ?? undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!href}
            onClick={e => { if (!href) e.preventDefault() }} className="pv-bt ouro">Enviar no WhatsApp</a>
        </div>
      )}
    </div>
  )
}
