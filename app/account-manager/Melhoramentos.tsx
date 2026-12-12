'use client'

import { useEffect, useState } from 'react'
import { horaPT } from './logica'

/* Recomendações do Account Manager para melhorar o negócio.
   Escritas e atualizadas pela conversa ACCOUNT MANAGER, no fecho do dia. */

type Estado = 'sugerida' | 'aceite' | 'em_curso' | 'feita' | 'recusada'
type Melhoria = {
  id: string; created_at: string; area: string; titulo: string; porque: string; como: string
  impacto: 'alto' | 'medio' | 'baixo'; esforco: 'pequeno' | 'medio' | 'grande'
  estado: Estado; estado_em: string; nota: string | null; nota_em: string | null
}

const NOME: Record<Estado, string> = { sugerida: 'Sugestão', aceite: 'Para avançar', em_curso: 'Em curso', feita: 'Feito', recusada: 'Não interessa' }
const COR: Record<Estado, string> = { sugerida: '', aceite: 'nova', em_curso: 'espera_sim', feita: 'feito', recusada: '' }
const PALAVRA = { alto: 'alto', medio: 'médio', baixo: 'baixo', pequeno: 'pequeno', grande: 'grande' }
const BOTOES: Record<Estado, [Estado, string][]> = {
  sugerida: [['aceite', 'Avançar'], ['feita', 'Já está feito'], ['recusada', 'Não interessa']],
  aceite: [['feita', 'Já está feito'], ['sugerida', 'Voltar atrás']],
  em_curso: [['feita', 'Já está feito'], ['recusada', 'Parar']],
  feita: [['sugerida', 'Reabrir']],
  recusada: [['sugerida', 'Reabrir']],
}
const ORDEM: Estado[] = ['em_curso', 'aceite', 'sugerida', 'feita', 'recusada']
const PESO = { alto: 0, medio: 1, baixo: 2 }

function Cartao({ m, mudar, ocupado }: { m: Melhoria; mudar: (m: Melhoria, e: Estado) => void; ocupado: boolean }) {
  return (
    <li className="am-melhoria">
      <div className="am-mel-topo"><span className={`am-tag ${COR[m.estado]}`}>{NOME[m.estado]}</span><small>{m.area}</small></div>
      <h3>{m.titulo}</h3>
      <p>{m.porque}</p>
      <p className="am-como"><b>Como:</b> {m.como}</p>
      {m.nota && <p className="am-resposta">{m.nota}{m.nota_em && <small>{horaPT(m.nota_em)}</small>}</p>}
      <div className="am-mel-pe">
        <small>Impacto {PALAVRA[m.impacto]}, esforço {PALAVRA[m.esforco]}</small>
        <div className="am-botoes">
          {BOTOES[m.estado].map(([e, nome]) => <button key={e} type="button" disabled={ocupado} className="cv-chip" onClick={() => mudar(m, e)}>{nome}</button>)}
        </div>
      </div>
    </li>
  )
}

export default function Melhoramentos({ recarregar }: { recarregar: boolean }) {
  const [lista, setLista] = useState<Melhoria[] | null>(null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [todas, setTodas] = useState(false)

  // Lê ao abrir e sempre que se carrega em Atualizar
  useEffect(() => {
    if (!recarregar && lista) return
    fetch('/api/account-manager/melhorias', { cache: 'no-store' }).then(r => r.json())
      .then(j => { if (!j.ok) throw new Error(); setLista(j.melhorias); setErro('') })
      .catch(() => setErro('Não foi possível ler os melhoramentos. Tenta atualizar.'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recarregar])

  async function mudar(m: Melhoria, estado: Estado) {
    setOcupado(m.id); setErro('')
    try {
      const r = await fetch('/api/account-manager/melhorias', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: m.id, estado }) })
      const j = await r.json()
      if (!r.ok || !j.ok) throw new Error()
      setLista(v => (v ?? []).map(x => x.id === m.id ? j.melhoria : x))
    } catch { setErro('Não foi possível gravar. Tenta outra vez.') }
    setOcupado('')
  }

  const ordenada = [...(lista ?? [])].sort((a, b) => ORDEM.indexOf(a.estado) - ORDEM.indexOf(b.estado) || PESO[a.impacto] - PESO[b.impacto])
  const abertas = ordenada.filter(m => m.estado !== 'feita' && m.estado !== 'recusada')
  const fechadas = ordenada.filter(m => m.estado === 'feita' || m.estado === 'recusada')
  const feitas = fechadas.filter(m => m.estado === 'feita').length
  const ultima = (lista ?? []).map(m => m.nota_em ?? m.created_at).sort((a, b) => Date.parse(b) - Date.parse(a))[0]
  const cartoes = (l: Melhoria[]) => <ul className="am-melhorias">{l.map(m => <Cartao key={m.id} m={m} mudar={mudar} ocupado={ocupado === m.id} />)}</ul>

  return (
    <section className="cv-panel am-bloco am-mel" aria-labelledby="am-mel">
      <div className="cv-ph">
        <h2 id="am-mel">Melhoramentos</h2>
        {lista && <span className="cv-sub">{abertas.length} em aberto, {feitas} {feitas === 1 ? 'feito' : 'feitos'}</span>}
      </div>
      <p className="am-estado">Recomendações do Account Manager. No fim do dia, escreve «fecha o dia» na conversa para as atualizar.{ultima && ` Última atualização: ${horaPT(ultima)}.`}</p>
      {erro && <p className="ft-erro" role="alert">{erro}</p>}
      {!lista ? !erro && <p className="am-vazio">A carregar…</p> : <>
        {abertas.length ? cartoes(todas ? abertas : abertas.slice(0, 6)) : <p className="am-vazio">Nada em aberto. Pede novas recomendações na conversa.</p>}
        {abertas.length > 6 && <button type="button" className="am-mais" onClick={() => setTodas(v => !v)}>{todas ? 'Mostrar menos' : `Ver todos (${abertas.length})`}</button>}
        {!!fechadas.length && <details className="am-analise"><summary>Feitos e postos de lado ({fechadas.length})</summary>{cartoes(fechadas)}</details>}
      </>}
    </section>
  )
}
