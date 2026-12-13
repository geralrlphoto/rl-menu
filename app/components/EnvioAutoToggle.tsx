'use client'

import { useEffect, useState } from 'react'

// Interruptor global do envio automático de fotografias digitais.
// Lê/escreve /api/envio-auto-config. Aparece no menu Clientes (estilo em secao/[id]/menu-vidro.css).
export default function EnvioAutoToggle() {
  const [ativo, setAtivo] = useState<boolean | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/envio-auto-config').then(r => r.json()).then(d => setAtivo(!!d.ativo)).catch(() => {})
  }, [])

  async function toggle() {
    if (ativo === null) return
    setSaving(true)
    try {
      const d = await fetch('/api/envio-auto-config', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ativo: !ativo }),
      }).then(r => r.json())
      if (d.ok) setAtivo(!!d.ativo)
    } catch {}
    setSaving(false)
  }

  if (ativo === null) return null

  return (
    <div className="cv-panel fn-envio">
      <div><b>Envio automático</b><small>Fotografias digitais enviadas sem teres de carregar em nada</small></div>
      <span aria-live="polite">{saving ? 'A gravar…' : ativo ? 'Ligado' : 'Desligado'}</span>
      <button type="button" role="switch" aria-checked={ativo} aria-label="Envio automático das fotografias digitais" onClick={toggle} disabled={saving}><i /></button>
    </div>
  )
}
