/* Aparece logo que se abre o /photo, enquanto o servidor junta os dados.
   Usa a foto dos noivos e o vidro da página, com os blocos nos mesmos sítios,
   para a passagem para o painel não dar um salto. */

import '../crm/crm-vidro.css'
import './photo-vidro.css'

export default function PhotoLoading() {
  return (
    <main className="crm-v ph-v" aria-busy="true">
      <div className="ph-fundo" aria-hidden />
      <div className="pl">
        <div className="pl-topo">
          <i style={{ width: 290, height: 96, maxWidth: '80vw' }} />
          <p role="status">A carregar o teu painel…</p>
        </div>
        <div className="pl-meio" aria-hidden>
          <div>
            <i style={{ width: 210, height: 14 }} />
            <i style={{ width: 'min(380px, 85%)', height: 52 }} />
            <i style={{ width: 'min(480px, 100%)', height: 16 }} />
            <i style={{ width: 'min(400px, 90%)', height: 44 }} />
          </div>
          <div className="ph-vidro pl-painel"><i /><i /><i /><i /></div>
        </div>
        <div className="pl-cartoes" aria-hidden>
          {[0, 1, 2, 3].map(k => (
            <div key={k} className="ph-vidro">
              <i style={{ width: 40, height: 40, borderRadius: '50%', flexShrink: 0 }} />
              <i style={{ flex: 1, height: 18, marginTop: 11 }} />
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
