'use client'

// Painel do Fotógrafo › Edição de fotos: os casamentos em que o membro é editor de fotos
// ou de álbum, pelo ponto em que estão. Entregar e mudar de estado é no portal do membro.

import Link from 'next/link'
import { MolduraPainel, NumerosPainel } from '../_components/MolduraPainel'
import { usePainel, portalDe, textoDias, corTom, Dia, OURO, VERDE, LILAS, CORAL, AZUL } from '../_components/DadosPainel'

const COLUNAS = [
  { k: 'comecar', t: 'Por começar', cor: OURO }, { k: 'edicao', t: 'Em edição', cor: LILAS },
  { k: 'noivos', t: 'À espera', cor: AZUL }, { k: 'feito', t: 'Entregues', cor: VERDE },
]

export default function EdicaoFotos() {
  const { id, dados } = usePainel()
  const todas = dados?.edicoes ?? []
  const de = (k: string) => todas.filter(e => e.estado === k || (k === 'noivos' && e.estado === 'revisao'))
    .sort((a, b) => k === 'feito' ? (b.data ?? '').localeCompare(a.data ?? '') : (a.prazo ?? '9999').localeCompare(b.prazo ?? '9999') || (a.data ?? '').localeCompare(b.data ?? ''))
  const atraso = todas.filter(e => e.dias !== null && e.dias < 0).length

  return (
    <div className="crm-v ft pf pd">
      <MolduraPainel titulo="Edição de fotos" texto="As fotografias e os álbuns que a RL te entregou para editar, com o prazo de cada um."
        acoes={dados && <Link href={portalDe(id)} className="cv-btn ouro">Entregar no meu portal</Link>}
        lado={dados && <NumerosPainel titulo="As minhas edições" itens={[
          { l: 'Por começar', v: de('comecar').length, cor: OURO }, { l: 'Em edição', v: de('edicao').length, cor: LILAS },
          { l: 'Em atraso', v: atraso, cor: atraso ? CORAL : undefined }, { l: 'Entregues', v: de('feito').length, cor: VERDE },
        ]} />}>
        {dados && (todas.length === 0 ? <section className="cv-panel"><p className="pf-vazio">Ainda não tens trabalhos de edição.</p></section> : (
          <div className="pf-quadro">
            {COLUNAS.map(c => (
              <section key={c.k} className="cv-panel">
                <div className="cv-ph"><h2><i style={{ background: c.cor }} />{c.t}</h2><span className="pf-conta">{de(c.k).length}</span></div>
                <div className="pf-lista">
                  {de(c.k).length === 0 && <p className="pf-vazio">Nada aqui.</p>}
                  {de(c.k).map(e => (
                    <article key={e.id} className="pf-linha">
                      <Dia iso={e.data} />
                      <span className="pf-nome"><b>{e.nome ?? e.referencia ?? 'Sem nome'}</b><small>{e.tipo}{c.k === 'noivos' ? ` · ${e.rotulo}` : ''}</small>
                        {(c.k === 'comecar' || c.k === 'edicao') && <small style={{ color: corTom(e.dias) }}>{textoDias(e.dias)}</small>}</span>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ))}
      </MolduraPainel>
    </div>
  )
}
