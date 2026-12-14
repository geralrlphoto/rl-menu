'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

/* Separador "O casal": quem são e o que é (ou não) importante para eles.
   Vem da análise da reunião (crm_analises_reuniao) da lead ligada ao evento.
   Só leitura. */

type Dados = {
  lead: { id: string; nome: string } | null
  analise: {
    data_reuniao: string | null
    resumo: string | null
    perfil: Record<string, string> | null
    o_que_importa: { importante?: string[]; evitar?: string[]; pessoas?: string[] } | null
  } | null
}

const LISTAS = [
  { k: 'importante', titulo: 'Importante para eles', icone: 'M5 12.5 10 17l9-10' },
  { k: 'evitar', titulo: 'O que não querem', icone: 'M6 6l12 12M18 6 6 18' },
  { k: 'pessoas', titulo: 'Pessoas a não esquecer', icone: 'M4 21a8 8 0 0116 0M12 12a4 4 0 100-8 4 4 0 000 8z' },
] as const

const TEXTOS = [
  { k: 'casal', titulo: 'Quem são' },
  { k: 'evento', titulo: 'O dia que imaginam' },
  { k: 'valores', titulo: 'O que valorizam' },
  { k: 'orcamento', titulo: 'Orçamento' },
  { k: 'concorrencia', titulo: 'Outros fornecedores' },
]

export default function PerfilCasal({ eventoId, referencia, onLigar }: { eventoId: string; referencia?: string; onLigar: () => void }) {
  const [d, setD] = useState<Dados | null>(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    const qs = new URLSearchParams({ casal: '1', evento_id: eventoId })
    if (referencia) qs.set('ref', referencia)
    fetch(`/api/evento-historico?${qs}`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(setD).catch(() => setErro(true))
  }, [eventoId, referencia])

  if (erro) return <div className="ficha-card fv-vazio"><p>Não foi possível carregar o perfil. Atualiza a página.</p></div>
  if (!d) return <div className="ficha-card fv-vazio"><p>A carregar o perfil…</p></div>

  if (!d.lead) return (
    <div className="ficha-card fv-vazio">
      <h2>Este evento não está ligado a uma lead</h2>
      <p>O perfil vem da análise da reunião, que fica guardada na lead do CRM. Liga a lead no Histórico, ao fundo das Entregas.</p>
      <button type="button" onClick={onLigar}>Abrir Entregas</button>
    </div>
  )

  if (!d.analise) return (
    <div className="ficha-card fv-vazio">
      <h2>Ainda sem análise da reunião</h2>
      <p>Quando a reunião com {d.lead.nome.trim()} for analisada, o perfil aparece aqui sozinho.</p>
      <Link href={`/crm/${d.lead.id}`}>Abrir a lead</Link>
    </div>
  )

  const { perfil, o_que_importa: oq, data_reuniao, resumo } = d.analise
  const listas = LISTAS.filter(l => oq?.[l.k]?.length)
  return (
    <>
      {listas.length > 0 && (
        <div className="fv-importa">
          {listas.map(l => (
            <section key={l.k} className={`ficha-card ${l.k}`}>
              <h2>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={l.icone} /></svg>
                {l.titulo}
              </h2>
              <ul>{oq![l.k]!.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </section>
          ))}
        </div>
      )}
      <div className="ficha-card fv-perfil">
        <h2>Perfil do casal</h2>
        <dl>
          {TEXTOS.filter(t => perfil?.[t.k]).map(t => (
            <div key={t.k}><dt>{t.titulo}</dt><dd>{perfil![t.k]}</dd></div>
          ))}
          {!perfil && resumo && <div><dt>Resumo</dt><dd>{resumo}</dd></div>}
        </dl>
        <p className="fv-fonte">
          {data_reuniao ? `Da reunião de ${data_reuniao.split('-').reverse().join('/')}. ` : ''}
          <Link href={`/crm/${d.lead.id}`}>Ver o relatório completo</Link>
        </p>
      </div>
    </>
  )
}
