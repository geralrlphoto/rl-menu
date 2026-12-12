'use client'

// Gestão › Staff. As pessoas da RL que aparecem nos emails aos noivos (por cima do
// bilhete: foto redonda, nome e função) e que falam no chat do portal.
// Cada email tem no máximo um responsável (lib/staff.ts).
// Dados: /api/staff e /api/staff/atividade (chat). Imagem nos emails: /api/staff/cartao?email=<chave>.

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { EMAILS_NOIVOS, TODAS_CHAVES } from '@/lib/staff'
import RailCrm, { type ItemRail } from '../crm/RailCrm'
import { Editor, Foto, Icone, VerEmail, gravar, type Pessoa, type Rascunho } from './Pecas'
import '../crm/crm-vidro.css'
import './staff-vidro.css'

const RAIL: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  ['/staff', 'Staff', 'M9 4a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM3 20c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5M16 4.5a3.3 3.3 0 010 6M17.5 14.8c2 .6 3.2 2.300 3.500 5.200'],
  ['/freelancers', 'Freelancers', 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  ['/recrutamento', 'Recrutamento', 'M10 3a4 4 0 100 8 4 4 0 000-8zM3 21c.7-4 3.5-6 7-6M18 14v6M15 17h6'],
  ['/account-manager', 'Account Manager', 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2'],
  ['/crm/follow-up', 'Jornada dos clientes', 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z'],
  ['/tarefas', 'Tarefas', 'M5 4h14v16H5zM9 12l2 2 4-4'],
  ['/calendario', 'Calendário', 'M4 6h16v14H4zM8 3v4M16 3v4M4 11h16'],
]
const OLHO = 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 9a3 3 0 100 6 3 3 0 000-6z'
const LOGO = /staff-logo-rl/   // fotografia provisória: o logótipo em vez de uma cara
const NOVA: Rascunho = { nome: '', funcao: '', foto_url: null, emails: [], ativo: true }

type Atividade = { porPessoa: Record<string, number>; porResponder: { nomes: string; desde: string; mensagens: number; url: string }[] }
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const lista = (v: string[]) => v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} e ${v.at(-1)}`
const haQuanto = (iso: string) => {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 36e5)
  return h < 1 ? 'há menos de uma hora' : h < 24 ? `há ${plural(h, 'hora', 'horas')}` : `há ${plural(Math.floor(h / 24), 'dia', 'dias')}`
}

export default function StaffPage() {
  const [staff, setStaff] = useState<Pessoa[] | null>(null)
  const [ativ, setAtiv] = useState<Atividade | null | 'erro'>(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [aEditar, setAEditar] = useState<Rascunho | null>(null)
  const [aVer, setAVer] = useState<{ chave: string; nome: string } | null>(null)
  const [aMudar, setAMudar] = useState(false)

  const carregar = useCallback(() => fetch('/api/staff').then(r => r.json())
    .then(d => { if (!d.staff) throw new Error(); setStaff(d.staff) })
    .catch(() => setErro('Não foi possível ler o staff. Recarrega a página.')), [])
  useEffect(() => {
    carregar()
    fetch('/api/staff/atividade').then(r => r.json()).then(d => setAtiv(d.porPessoa ? d : 'erro')).catch(() => setAtiv('erro'))
  }, [carregar])
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 5000)
    return () => clearTimeout(t)
  }, [aviso])

  const ativos = (staff ?? []).filter(s => s.ativo)
  const dono = (chave: string) => ativos.find(s => s.emails.includes(chave))
  const semDono = EMAILS_NOIVOS.flatMap(g => g.emails).filter(e => !dono(e.chave))
  const falhas = [
    ...ativos.filter(s => !s.foto_url).map(s => ({ s, o: 'sem fotografia', porque: 'Os noivos veem só a inicial do nome.' })),
    ...ativos.filter(s => LOGO.test(s.foto_url ?? '')).map(s => ({ s, o: 'com o logótipo', porque: 'Uma cara e um nome próprio aproximam mais do que o logótipo.' })),
    ...ativos.filter(s => !s.funcao.trim()).map(s => ({ s, o: 'sem função', porque: 'Os noivos não sabem de que departamento é.' })),
  ]
  const chat = ativ && ativ !== 'erro' ? ativ : null

  /** Entrega emails a uma pessoa (id vazio: ninguém). O servidor tira-os a quem os tinha. */
  async function atribuir(chaves: string[], id: string) {
    setAMudar(true); setErro('')
    try {
      const novo = ativos.find(s => s.id === id)
      if (novo) await gravar({ id, emails: [...new Set([...novo.emails, ...chaves])] })
      else for (const s of (staff ?? []).filter(x => x.emails.some(e => chaves.includes(e)))) await gravar({ id: s.id, emails: s.emails.filter(e => !chaves.includes(e)) })
      setAviso(novo ? `${plural(chaves.length, 'email passou', 'emails passaram')} para ${novo.nome}.` : 'O email ficou sem responsável.')
    } catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível guardar.') }
    await carregar()
    setAMudar(false)
  }
  const opcoes = ativos.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)

  return (
    <main className="crm-v ft stf">
      <div className="cv-fundo" aria-hidden />
      <RailCrm ativo="/staff" itens={RAIL} />
      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo" aria-hidden><Icone d={RAIL[1][2]} t={22} /></span>
            <div><h1>Staff</h1><p>Gestão</p></div>
          </div>
          <span className="cv-sp" />
          <button type="button" className="cv-btn ouro" onClick={() => setAEditar(NOVA)}>Nova pessoa</button>
        </header>

        <div className="ft-hero">
          <h2>As caras que os noivos conhecem</h2>
          <p>Quem aparece em cada email e quem responde no chat do portal.</p>
        </div>

        {erro && <p className="st-erro" role="alert">{erro}</p>}
        <p className={`st-aviso${aviso ? ' on' : ''}`} role="status">{aviso}</p>
        {!staff && !erro && <p className="cv-panel st-vazio">A carregar o staff…</p>}

        {staff && <>
          {!staff.length && <p className="cv-panel st-vazio">Ainda não há ninguém. Carrega em «Nova pessoa» e escolhe de que emails fica responsável.</p>}
          <div className="st-pessoas">
            {staff.map(s => {
              const n = chat?.porPessoa[s.id] ?? 0
              return (
                <button key={s.id} type="button" onClick={() => setAEditar(s)} className={`cv-panel${s.ativo ? '' : ' pausa'}`}>
                  <Foto p={s} t={84} />
                  <span className="st-quem"><b>{s.nome}</b><small>{s.funcao || 'Sem função'}</small></span>
                  <span className="st-dados">
                    <span><b>{s.emails.length}</b> {s.emails.length === 1 ? 'email' : 'emails'}</span>
                    {chat && <span title="Últimos 90 dias"><b>{n}</b> {n === 1 ? 'resposta' : 'respostas'} no chat</span>}
                  </span>
                  {!s.ativo && <em>Em pausa</em>}
                </button>
              )
            })}
          </div>

          <div className="st-duas">
            <section className="cv-panel">
              <h2 className="cv-h2">O que falta</h2>
              {!semDono.length && !falhas.length && <p className="st-bem">Nada. Todos os emails têm uma pessoa, com fotografia e função.</p>}
              <ul className="st-falta">
                {semDono.length > 0 && <li>
                  <div><b>{plural(semDono.length, 'email sem responsável', 'emails sem responsável')}</b><small>{lista(semDono.map(e => e.nome))}</small></div>
                  <select aria-label="Dar estes emails a" value="" disabled={aMudar} onChange={e => e.target.value && atribuir(semDono.map(x => x.chave), e.target.value)}>
                    <option value="">{semDono.length === 1 ? 'Dar a…' : 'Dar todos a…'}</option>{opcoes}
                  </select>
                </li>}
                {falhas.map(({ s, o, porque }) => (
                  <li key={s.id + o}>
                    <div><b>{s.nome} {o}</b><small>{porque}</small></div>
                    <button type="button" className="cv-btn" onClick={() => setAEditar(s)}>Completar</button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="cv-panel">
              <h2 className="cv-h2">Noivos à espera de resposta</h2>
              {!chat ? <p className="st-bem">{ativ === 'erro' ? 'Não foi possível ler o chat.' : 'A ler o chat…'}</p>
                : !chat.porResponder.length ? <p className="st-bem">Nenhuma conversa do chat por responder nos últimos 90 dias.</p>
                : <ul className="st-falta">{chat.porResponder.map(c => (
                  <li key={c.url}>
                    <div><b>{c.nomes}</b><small>{plural(c.mensagens, 'mensagem', 'mensagens')}, {haQuanto(c.desde)}</small></div>
                    <Link className="cv-btn" href={c.url}>Responder</Link>
                  </li>
                ))}</ul>}
            </section>
          </div>

          <div className="st-cab">
            <h2 className="cv-h2">Quem assina cada email</h2>
            <span>{TODAS_CHAVES.length - semDono.length} de {TODAS_CHAVES.length} com responsável</span>
          </div>
          <div className="st-grupos">
            {EMAILS_NOIVOS.map(g => (
              <section key={g.grupo} className="cv-panel">
                <h3>{g.grupo}</h3>
                <ul>
                  {g.emails.map(e => {
                    const d = dono(e.chave)
                    return (
                      <li key={e.chave} className={d ? '' : 'sem'}>
                        {d ? <Foto p={d} t={34} /> : <span className="st-foto" style={{ width: 34, height: 34 }} />}
                        <label><span>{e.nome}</span>
                          <select value={d?.id ?? ''} disabled={aMudar} onChange={x => atribuir([e.chave], x.target.value)}>
                            <option value="">Sem responsável</option>{opcoes}
                          </select>
                        </label>
                        <button type="button" className="cv-sq" title="Ver o email" aria-label={`Ver o email: ${e.nome}`} onClick={() => setAVer(e)}><Icone d={OLHO} t={17} /></button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        </>}
      </div>

      {aEditar && <Editor p={aEditar} todos={staff ?? []} onFechar={() => setAEditar(null)} onGuardado={t => { setAEditar(null); setAviso(t); carregar() }} />}
      {aVer && <VerEmail chave={aVer.chave} nome={aVer.nome} onFechar={() => setAVer(null)} />}
    </main>
  )
}
