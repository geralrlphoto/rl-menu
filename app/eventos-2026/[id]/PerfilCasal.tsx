'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

/* Separador "O casal": quem são e o que é (ou não) importante para eles.
   Vem da análise da reunião (crm_analises_reuniao) e do formulário de nova lead
   (crm_contacts) da lead ligada ao evento.
   Só leitura. */

type Lead = {
  id: string; nome: string; data_entrada: string | null; como_chegou: string | null; mensagem: string | null; notas: string | null
  tipo_cerimonia: string | null; num_convidados: string | null; orcamento: string | null; servicos: string | null
  formulario: Record<string, string | string[]> | null
}

type Dados = {
  lead: Lead | null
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

// Respostas vazias de conteúdo ("Nada", "Nenhuma", "De momento não."...) não se mostram
const vazia = (v: string) => /^(\.+|nada|nenhuma?( preocupa[çc][ãa]o)?|n[ãa]o( sei| ainda)?|ainda n[ãa]o|sim|link|de momento n[ãa]o|n\/a)[\s.!]*$/i.test(v.trim())

// Leads antigas só têm o texto em `mensagem`: "Zona: …", "Motivo do contacto: …" e, no fim, o que não gostam
function lerMensagem(m: string | null) {
  const blocos = (m ?? '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean)
  const iz = blocos.findIndex(b => b.startsWith('Zona:'))
  const depois = iz < 0 ? [] : blocos.slice(iz + 1)
  const motivo = depois.find(b => b.startsWith('Motivo do contacto:'))
  return {
    zona: iz < 0 ? '' : blocos[iz].slice(5).trim(),
    motivo: motivo ? motivo.slice(19).trim() : '',
    evitar: depois.filter(b => b !== motivo).join('\n\n'),
    livre: (iz < 0 ? blocos : blocos.slice(0, iz)).join('\n\n'),
  }
}

function Formulario({ lead }: { lead: Lead }) {
  const m = lerMensagem(lead.mensagem)
  const f = (k: string) => { const v = lead.formulario?.[k]; return Array.isArray(v) ? v.join(', ') : v ?? '' }
  const filtrar = (ls: [string, string | null][]) => ls.filter(([, v]) => v && v.trim() && !vazia(v)) as [string, string][]
  const palavras = filtrar([
    ['O que não gostam em fotos ou vídeo', f('evitar') || m.evitar],
    ['Porque nos contactaram', f('motivo') || m.motivo],
    ['O estilo deles', f('estilo')],
    ['Como imaginam ver as fotos e o filme daqui a 20 anos', f('visao_20anos')],
    ['Trabalho nosso que os emocionou', f('trabalho_favorito')],
    ['Mensagem', m.livre],
    ['Notas nossas na lead', lead.notas],
  ])
  const factos = filtrar([
    ['Cerimónia', lead.tipo_cerimonia], ['Convidados', lead.num_convidados], ['Orçamento previsto', lead.orcamento],
    ['Onde vivem', f('zona') || m.zona], ['Como chegaram', f('como_chegou') || lead.como_chegou], ['Serviços que pediram', lead.servicos],
  ])
  if (!palavras.length && !factos.length) return null
  return (
    <div className="ficha-card fv-perfil">
      <h2>O que escreveram no formulário</h2>
      {palavras.length > 0 && <dl>{palavras.map(([t, v]) => <div key={t}><dt>{t}</dt><dd className="pre">{v.trim()}</dd></div>)}</dl>}
      {factos.length > 0 && <dl className="fv-factos">{factos.map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v.trim()}</dd></div>)}</dl>}
      <p className="fv-fonte">
        {lead.data_entrada ? `Lead de ${lead.data_entrada.slice(0, 10).split('-').reverse().join('/')}. ` : ''}
        <Link href={`/crm/${lead.id}`}>Abrir a lead</Link>
      </p>
    </div>
  )
}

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
      <p>O perfil vem do formulário e da análise da reunião, guardados na lead do CRM. Liga a lead no Histórico, ao fundo das Entregas.</p>
      <button type="button" onClick={onLigar}>Abrir Entregas</button>
    </div>
  )

  if (!d.analise) return (
    <>
      <Formulario lead={d.lead} />
      <div className="ficha-card fv-vazio">
        <h2>Ainda sem análise da reunião</h2>
        <p>Quando a reunião com {d.lead.nome.trim()} for analisada, o perfil completo aparece aqui sozinho.</p>
      </div>
    </>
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
      <Formulario lead={d.lead} />
    </>
  )
}
