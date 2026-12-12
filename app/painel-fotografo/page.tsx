'use client'

// Painel do Fotógrafo › Início: ponto de situação do membro com os dados reais
// (lib/painelFotografo.ts): o que falta fazer, próximos casamentos, calendário,
// entregas e recebimentos. Design em vidro do Departamento de Fotografia.

import Link from 'next/link'
import { MolduraPainel } from './_components/MolduraPainel'
import { CalendarioMes } from './_components/CalendarioMes'
import { usePainel, oQueFalta, portalDe, hojeISO, dataPt, diasAte, textoDias, corTom, euros, Dia, OURO, VERDE, CORAL, AZUL, LILAS } from './_components/DadosPainel'
import type { DadosPainel } from '@/lib/painelFotografo'
import '../edicao-fotografia/aneis-entregas.css'

export default function Inicio() {
  const { id, dados, com } = usePainel()
  const nome = dados?.membro.nome.split(/\s+/)[0]
  const d = dados && resumo(dados)

  return (
    <div className="crm-v ft pf pd pf-inicio">
      <MolduraPainel cara titulo={nome ? `Olá, ${nome}` : 'O meu painel'}
        texto="Os teus casamentos, os prazos de entrega e as tarefas, tudo num só sítio."
        acoes={dados && <>
          <Link href={com('/painel-fotografo/novos-projetos')} className="cv-btn ouro">Os meus casamentos</Link>
          <Link href={portalDe(id)} className="cv-btn">Abrir o meu portal</Link>
        </>}
        lado={d && <Entregas {...d.entregas} />}>
        {dados && d && <>
          <div className="ft-kpis">
            {[
              { l: 'Por fazer', v: String(d.fazer.length), s: d.atrasadas ? `${d.atrasadas} em atraso` : 'Nada em atraso', cor: d.atrasadas ? CORAL : OURO, href: '/painel-fotografo/tarefas' },
              { l: 'Próximos casamentos', v: String(d.proximos.length), s: d.proximos[0] ? `O próximo é a ${dataPt(d.proximos[0].data)}` : 'Nenhum marcado', cor: OURO, href: '/painel-fotografo/calendario' },
              { l: 'Edições por entregar', v: String(d.edicoes), s: 'Fotos e álbuns', cor: LILAS, href: '/painel-fotografo/edicao-fotos' },
              { l: 'Por receber', v: euros(d.porReceber), s: `Recebido em ${hojeISO().slice(0, 4)}: ${euros(d.recebido)}`, cor: AZUL, href: '/painel-fotografo/pagamentos' },
            ].map(k => (
              <Link key={k.l} href={com(k.href)} className="cv-panel ft-kpi">
                <span className="cv-ponto"><i style={{ background: k.cor }} />{k.l}</span>
                <div><b style={{ color: k.cor }}>{k.v}</b><small>{k.s}</small></div>
              </Link>
            ))}
          </div>

          <div className="pf-dois">
            <section className="cv-panel">
              <div className="cv-ph"><h2>O que tenho de fazer</h2><Link href={com('/painel-fotografo/tarefas')}>{d.fazer.length > 6 ? `Ver as ${d.fazer.length}` : 'Ver tudo'}</Link></div>
              {d.fazer.length === 0 ? <p className="pf-vazio">Está tudo em dia.</p> : (
                <div className="pf-lista">
                  {d.fazer.slice(0, 6).map(f => (
                    <Link key={f.id} href={com('/painel-fotografo/tarefas')} className="pf-linha">
                      <Dia iso={f.prazo} />
                      <span className="pf-nome"><b>{f.titulo}</b><small>{f.sub}</small></span>
                      <span className="pf-dir"><b style={{ color: corTom(f.dias) }}>{textoDias(f.dias)}</b></span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="cv-panel">
              <div className="cv-ph"><h2>Próximos casamentos</h2><Link href={com('/painel-fotografo/novos-projetos')}>Ver todos</Link></div>
              {d.proximos.length === 0 ? <p className="pf-vazio">Ainda não tens casamentos marcados.</p> : (
                <div className="pf-lista">
                  {d.proximos.slice(0, 6).map(c => (
                    <Link key={c.referencia} href={com('/painel-fotografo/novos-projetos')} className="pf-linha">
                      <Dia iso={c.data} />
                      <span className="pf-nome"><b>{c.noivos ?? c.referencia}</b><small>{c.local ?? 'Local por definir'}</small></span>
                      <span className="pf-dir"><b>{c.data.slice(0, 4)}</b>
                        <small>{c.acoes.some(a => a.tipo === 'confirmar') ? 'Por confirmar' : c.data === hojeISO() ? 'É hoje' : textoDias(diasAte(c.data))}</small></span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          <CalendarioMes dados={dados} />
        </>}
      </MolduraPainel>
    </div>
  )
}

function resumo(dados: DadosPainel) {
  const hoje = hojeISO(), fazer = oQueFalta(dados)
  const todas = dados.casamentos.flatMap(c => c.entregas)
  const feitas = todas.filter(e => e.feita).length
  const atraso = todas.filter(e => !e.feita && e.prazo < hoje).length
  return {
    fazer, atrasadas: fazer.filter(f => (f.dias ?? 0) < 0).length,
    proximos: dados.casamentos.filter(c => c.data >= hoje),
    edicoes: dados.edicoes.filter(e => e.estado === 'comecar' || e.estado === 'edicao').length,
    porReceber: dados.pagamentos.filter(p => !p.recebido).reduce((s, p) => s + p.valor, 0),
    recebido: dados.pagamentos.filter(p => p.recebido && p.pago?.startsWith(hoje.slice(0, 4))).reduce((s, p) => s + p.valor, 0),
    entregas: { total: todas.length, feitas, atraso, prazo: todas.length - feitas - atraso },
  }
}

/** Entregas de fotografias (provas, seleção e edição) dos casamentos já realizados */
function Entregas({ total, feitas, prazo, atraso }: { total: number; feitas: number; prazo: number; atraso: number }) {
  const pct = (n: number) => total ? Math.round(n / total * 100) : 0
  const aneis = [{ nome: 'Entregues', n: feitas, cor: VERDE, raio: 54 }, { nome: 'Dentro do prazo', n: prazo, cor: OURO, raio: 42 }, { nome: 'Em atraso', n: atraso, cor: CORAL, raio: 30 }]
  return (
    <section className="cv-panel an" aria-label="As minhas entregas">
      <h3>As minhas entregas</h3>
      <p>Provas, seleção e edição</p>
      <div className="an-corpo">
        <div className="an-graf">
          <svg viewBox="0 0 124 124" aria-hidden>
            <g transform="matrix(0 -1 -1 0 124 124)" fill="none" strokeWidth="8">
              {aneis.map(a => (
                <g key={a.nome}>
                  <circle cx="62" cy="62" r={a.raio} stroke="rgba(243,237,226,.09)" />
                  {a.n > 0 && <circle cx="62" cy="62" r={a.raio} pathLength={100} stroke={a.cor} strokeLinecap={pct(a.n) < 100 ? 'round' : 'butt'} strokeDasharray={`${pct(a.n)} 100`} className="an-arco" />}
                </g>
              ))}
            </g>
          </svg>
          <div><b>{total}</b></div>
        </div>
        <ul>{aneis.map(a => <li key={a.nome}><span><i style={{ background: a.cor }} />{a.nome}</span><b>{pct(a.n)}%<small>{a.n}</small></b></li>)}</ul>
      </div>
      <p className="an-pe">{total ? 'Nos casamentos já realizados' : 'Ainda sem casamentos realizados'}</p>
    </section>
  )
}
