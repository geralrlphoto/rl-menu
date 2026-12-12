'use client'

// Painel do Fotógrafo › Tarefas: as entregas que faltam nos casamentos (vêm dos prazos
// do departamento e fecham sozinhas) e as tarefas enviadas pela RL, que o membro
// conclui com uma resposta.

import { useState } from 'react'
import Link from 'next/link'
import { MolduraPainel, NumerosPainel } from '../_components/MolduraPainel'
import { usePainel, oQueFalta, portalDe, textoDias, corTom, dataPt, Dia, OURO, VERDE, CORAL, type Fazer } from '../_components/DadosPainel'
import type { TarefaPainel } from '@/lib/painelFotografo'

export default function Tarefas() {
  const { id, dados, recarregar } = usePainel()
  const [aberta, setAberta] = useState<Fazer | null>(null)
  const fazer = dados ? oQueFalta(dados) : []
  const atraso = fazer.filter(f => (f.dias ?? 0) < 0), resto = fazer.filter(f => (f.dias ?? 0) >= 0)
  const aguarda = dados?.tarefas.filter(t => t.estado === 'Aguarda aprovação') ?? []
  const feitas = dados?.tarefas.filter(t => t.estado === 'Concluída') ?? []

  const porFazer = (titulo: string, itens: Fazer[]) => itens.length > 0 && (
    <section className="cv-panel">
      <div className="cv-ph"><h2>{titulo}</h2><span className="pf-conta">{itens.length}</span></div>
      <div className="pf-lista">
        {itens.map(f => (
          <article key={f.id} className="pf-linha">
            <Dia iso={f.prazo} />
            <span className="pf-nome"><b>{f.titulo}</b><small>{f.sub}</small>{f.descricao && <small className="pf-desc">{f.descricao}</small>}</span>
            <span className="pf-dir"><b style={{ color: corTom(f.dias) }}>{textoDias(f.dias)}</b></span>
            {f.tarefa ? <button type="button" className="cv-chip" onClick={() => setAberta(f)}>Concluir</button> : <Link className="cv-chip" href={portalDe(id)}>Abrir no portal</Link>}
          </article>
        ))}
      </div>
    </section>
  )
  const fechadas = (titulo: string, itens: TarefaPainel[]) => itens.length > 0 && (
    <section className="cv-panel">
      <div className="cv-ph"><h2>{titulo}</h2><span className="pf-conta">{itens.length}</span></div>
      <div className="pf-lista">
        {itens.map(t => (
          <article key={t.id} className="pf-linha"><Dia iso={t.prazo} />
            <span className="pf-nome"><b>{t.titulo}</b>{t.descricao && <small className="pf-desc">{t.descricao}</small>}</span></article>
        ))}
      </div>
    </section>
  )

  return (
    <div className="crm-v ft pf pd">
      <MolduraPainel titulo="Tarefas" texto="As entregas que faltam nos teus casamentos e as tarefas que a RL te enviou."
        lado={dados && <NumerosPainel titulo="Ponto de situação" itens={[
          { l: 'Por fazer', v: fazer.length, cor: OURO },
          { l: 'Em atraso', v: atraso.length, cor: atraso.length ? CORAL : undefined },
          { l: 'À espera da RL', v: aguarda.length },
          { l: 'Concluídas', v: feitas.length, cor: feitas.length ? VERDE : undefined },
        ]} />}>
        {dados && <div className="pf-col">
          {fazer.length === 0 && <section className="cv-panel"><p className="pf-vazio">Está tudo em dia. Não tens nada por fazer.</p></section>}
          {porFazer('Em atraso', atraso)}
          {porFazer('A seguir', resto)}
          {fechadas('À espera da RL', aguarda)}
          {fechadas('Concluídas', feitas)}
        </div>}
      </MolduraPainel>
      {aberta && id && <Concluir tarefa={aberta} membro={id} fechar={() => setAberta(null)} feito={recarregar} />}
    </div>
  )
}

function Concluir({ tarefa, membro, fechar, feito }: { tarefa: Fazer; membro: string; fechar: () => void; feito: () => Promise<void> }) {
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setOcupado(true); setErro('')
    const r = await fetch('/api/painel-fotografo/tarefa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ freelancer: membro, id: tarefa.tarefa, resposta: texto }) }).catch(() => null)
    if (!r?.ok) { setErro((await r?.json().catch(() => null))?.error ?? 'Não foi possível guardar. Tenta outra vez.'); setOcupado(false); return }
    await feito()
    fechar()
  }

  return (
    <div className="fixed inset-0 pf-janela" role="dialog" aria-modal="true" aria-label={`Concluir: ${tarefa.titulo}`}
      onKeyDown={e => e.key === 'Escape' && fechar()} onMouseDown={e => e.target === e.currentTarget && fechar()}>
      <div>
        <form onSubmit={enviar}>
          <h2>{tarefa.titulo}</h2>
          {tarefa.prazo && <p>Prazo: {dataPt(tarefa.prazo)}</p>}
          {tarefa.descricao && <p>{tarefa.descricao}</p>}
          <label>A tua resposta para a RL<textarea autoFocus required rows={4} value={texto} onChange={e => setTexto(e.target.value)} placeholder="Ex.: Enviei hoje para o email das fotos." /></label>
          {erro && <p className="pf-erro" role="alert">{erro}</p>}
          <div className="pf-acoes">
            <button type="submit" className="cv-btn ouro" disabled={ocupado || !texto.trim()}>{ocupado ? 'A guardar…' : 'Concluir tarefa'}</button>
            <button type="button" className="cv-btn" onClick={fechar}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  )
}
