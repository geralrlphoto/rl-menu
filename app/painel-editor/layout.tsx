import { Suspense } from 'react'
import '@/app/crm/crm-vidro.css'
import './subpaginas.css'
import { PortaEditor } from './_components/Editor'

// Todas as páginas do painel usam o design em vidro (.crm-v .ed). A barra, o topo
// e a capa das sub-páginas vêm de _components/MolduraEditor.tsx.
export default function PainelEditorLayout({ children }: { children: React.ReactNode }) {
  return <div className="text-white" style={{ background: '#000', minHeight: '100vh' }}><Suspense fallback={null}><PortaEditor>{children}</PortaEditor></Suspense></div>
}
