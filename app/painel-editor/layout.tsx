import '@/app/crm/crm-vidro.css'

// Todas as páginas do painel usam o design em vidro (.crm-v .ed). A barra, o topo
// e a capa das sub-páginas vêm de _components/MolduraEditor.tsx.
export default function PainelEditorLayout({ children }: { children: React.ReactNode }) {
  return <div className="text-white" style={{ background: '#000', minHeight: '100vh' }}>{children}</div>
}
