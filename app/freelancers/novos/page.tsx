'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import MolduraVidro from '../../crm/MolduraVidro'
import Whats from '../../crm/Whats'
import { RAIL_EQUIPA } from '../menu'
import './novos.css'

type NovoFreelancer = {
  id: string
  nome: string
  instagram: string | null
  funcao: string | null
  tipo_eventos: string[]
  zona: string | null
  telefone: string | null
  valor_servico: string | null
  valor_drone: string | null
  valor_edicao: string | null
  servicos_feitos: number | null
  drone: string | null
  faz_edicao: string | null
  equipamento_cameras: string | null
  captacao_audio: string | null
  marca_drone: string | null
  link_trailer: string | null
  link_trailer2: string | null
  link_video: string | null
  link_video2: string | null
  avaliacao: string[]
  tipo_videos: string[]
  tempo_entrega: string | null
  software_edicao: string[]
  skills_editor: string | null
  mensagem: string | null
}

const FUNCAO_OPTIONS = ['FOTOGRAFO', 'VIDEOGRAFO', 'EDITOR', 'ASSISTENTE', 'DRONE', 'OUTRO']

const FUNCAO_LABEL: Record<string, string> = {
  FOTOGRAFO: 'Fotógrafos', VIDEOGRAFO: 'Videógrafos', EDITOR: 'Editores',
  ASSISTENTE: 'Assistentes', DRONE: 'Drone', OUTRO: 'Outros',
}
const FUNCAO_UM: Record<string, string> = {
  FOTOGRAFO: 'Fotógrafo', VIDEOGRAFO: 'Videógrafo', EDITOR: 'Editor',
  ASSISTENTE: 'Assistente', DRONE: 'Piloto de drone', OUTRO: 'Outro',
}
// O webhook antigo do Tally gravava as opções com o id (ex.: 71107c57-…) em vez do texto
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-/i
const funcaoValida = (f: string | null) => (f && !UUID_RE.test(f) ? f : null)

const EMPTY_FORM = {
  nome: '', instagram: '', funcao: 'FOTOGRAFO', tipo_eventos: [] as string[], zona: '',
  telefone: '', valor_servico: '', valor_drone: '', valor_edicao: '',
  servicos_feitos: '', drone: '', faz_edicao: '', equipamento_cameras: '', captacao_audio: '', marca_drone: '',
  link_trailer: '', link_trailer2: '',
  link_video: '', link_video2: '', avaliacao: [] as string[],
  tipo_videos: [] as string[], tempo_entrega: '',
  software_edicao: [] as string[], skills_editor: '', mensagem: '',
}

// Número em formato WhatsApp: assume Portugal quando vem só com 9 dígitos
function linkWhatsapp(contato?: string | null, texto?: string): string | null {
  const so = (contato ?? '').replace(/[^\d+]/g, '')
  if (!so) return null
  let digitos = so.replace(/\D/g, '')
  if (digitos.startsWith('00')) digitos = digitos.slice(2)
  if (digitos.length < 9) return null
  if (digitos.length === 9) digitos = `351${digitos}`
  return texto ? `https://wa.me/${digitos}?text=${encodeURIComponent(texto)}` : `https://wa.me/${digitos}`
}

// Respostas ao freelancer que preencheu o formulário (sem emojis: no wa.me viram "?")
// 'analisar' = vamos ver o portfólio; 'completa' = equipa de edição fechada, ficamos com o contacto
function mensagemFreelancer(tipo: 'analisar' | 'completa', nome?: string | null): string {
  const primeiro = (nome ?? '').trim().split(/\s+/)[0]
  const corpo = tipo === 'analisar'
    ? 'Agora vamos analisar com atenção o teu portfólio e o teu trabalho. Em breve entramos em contacto contigo com mais informações.'
    : 'De momento a nossa equipa de edição já está completa e não pretendemos alargá-la. Ainda assim, vamos ficar com o teu contacto para que no futuro possamos trabalhar juntos.'
  return [
    primeiro ? `Olá ${primeiro}, tudo bem?` : 'Olá, tudo bem?',
    '',
    'Muito obrigado pelo teu interesse em trabalhar com a RL PhotoVideo!',
    '',
    corpo,
    '',
    'Um abraço grande,',
    'RL PhotoVideo',
    '',
    'Visite-nos: www.rlphotovideo.pt',
  ].join('\n')
}

const ESTRELA = 'M12 17.3l-5.5 3.2 1.5-6.2L3 10.1l6.4-.5L12 3.7l2.6 5.9 6.4.5-5 4.2 1.5 6.2z'

function AvaliacaoEditor({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const current = parseInt(value?.[0] ?? '0')
  return (
    <div className="nf-estrelas grandes" role="group" aria-label="Avaliação">
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button" onClick={() => onChange(current === n ? [] : [String(n)])} aria-label={`${n} em 5`} aria-pressed={current === n} className={n <= current ? 'on' : ''}>
          <svg viewBox="0 0 24 24" aria-hidden><path d={ESTRELA} /></svg>
        </button>
      ))}
    </div>
  )
}

function AvaliacaoStars({ avaliacao }: { avaliacao: string[] }) {
  const val = parseInt(avaliacao?.[0] ?? '0')
  if (!val) return null
  return (
    <span className="nf-estrelas" role="img" aria-label={`Avaliação ${val} em 5`}>
      {[1, 2, 3, 4, 5].map(i => <svg key={i} viewBox="0 0 24 24" className={i <= val ? 'on' : ''} aria-hidden><path d={ESTRELA} /></svg>)}
    </span>
  )
}

const CAMPOS: [chave: keyof typeof EMPTY_FORM, nome: string, exemplo: string][] = [
  ['nome', 'Nome', 'Nome do freelancer'], ['telefone', 'Telefone', '9xx xxx xxx'], ['instagram', 'Instagram', '@utilizador ou link'],
  ['zona', 'Zona de residência', 'ex.: Lisboa'], ['valor_servico', 'Valor por serviço', 'ex.: 250€'], ['valor_drone', 'Valor do drone', 'ex.: 100€'],
  ['valor_edicao', 'Valor da edição de 20 min', 'ex.: 80€'], ['link_trailer', 'Link do trailer', 'https://…'], ['link_trailer2', 'Link do trailer 2', 'https://…'],
  ['link_video', 'Link do vídeo completo', 'https://…'], ['link_video2', 'Link do vídeo completo 2', 'https://…'],
]

function FreelancerForm({ titulo, initial, onSave, onCancel, saving }: {
  titulo: string
  initial: typeof EMPTY_FORM
  onSave: (data: typeof EMPTY_FORM) => void
  onCancel: () => void
  saving: boolean
}) {
  const [form, setForm] = useState(initial)
  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }))
  const simNao = (k: 'drone' | 'faz_edicao', nome: string) => (
    <label>
      <span>{nome}</span>
      <select value={form[k] ?? ''} onChange={e => set(k, e.target.value)} className="pv-campo">
        <option value="">Por saber</option>
        <option value="SIM">Sim</option>
        <option value="NÃO">Não</option>
      </select>
    </label>
  )

  return (
    <form className="cv-panel" onSubmit={e => { e.preventDefault(); onSave(form) }}>
      <div className="cv-ph"><h2>{titulo}</h2></div>
      <div className="pv-campos">
        {CAMPOS.map(([k, nome, exemplo]) => (
          <label key={k}>
            <span>{nome}</span>
            <input value={(form[k] as string) ?? ''} onChange={e => set(k, e.target.value)} placeholder={exemplo} required={k === 'nome'} className="pv-campo" />
          </label>
        ))}
        <label>
          <span>Função</span>
          <select value={form.funcao ?? ''} onChange={e => set('funcao', e.target.value)} className="pv-campo">
            {!FUNCAO_OPTIONS.includes(form.funcao) && <option value={form.funcao ?? ''}>Por definir</option>}
            {FUNCAO_OPTIONS.map(f => <option key={f} value={f}>{FUNCAO_UM[f]}</option>)}
          </select>
        </label>
        {simNao('drone', 'Tem drone')}
        {simNao('faz_edicao', 'Faz edição de vídeo')}
        <div>
          <span className="pv-etq">Avaliação</span>
          <AvaliacaoEditor value={form.avaliacao} onChange={v => set('avaliacao', v)} />
        </div>
        <label className="toda">
          <span>Mensagem ou notas</span>
          <textarea value={form.mensagem ?? ''} onChange={e => set('mensagem', e.target.value)} rows={3} placeholder="Apresentação ou notas" className="pv-campo" />
        </label>
      </div>
      <div className="pv-bts nf-fim">
        <button type="submit" disabled={saving || !form.nome} className="cv-btn ouro">{saving ? 'A guardar…' : 'Guardar'}</button>
        <button type="button" onClick={onCancel} className="cv-btn">Cancelar</button>
      </div>
    </form>
  )
}

export default function NovosFreelancersPage() {
  const [list, setList]             = useState<NovoFreelancer[]>([])
  const [loading, setLoading]       = useState(true)
  const [activeTab, setActiveTab]   = useState('TODOS')
  const [search, setSearch]         = useState('')
  const [expanded, setExpanded]     = useState<string | null>(null)
  const [editingId, setEditingId]   = useState<string | null>(null)
  const [showAdd, setShowAdd]       = useState(false)
  const [saving, setSaving]         = useState(false)
  const [juntandoId, setJuntandoId] = useState<string | null>(null)
  const [juntadoIds, setJuntadoIds] = useState<Set<string>>(new Set())

  function load() {
    setLoading(true)
    fetch('/api/freelancers-novos')
      .then(r => r.json())
      .then(d => { setList(d.rows ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  // Tabs dinâmicas baseadas nos dados
  const tabsFromData = Array.from(new Set(list.map(f => funcaoValida(f.funcao)).filter(Boolean) as string[]))
  const tabs = ['TODOS', ...FUNCAO_OPTIONS.filter(f => tabsFromData.includes(f)), ...tabsFromData.filter(f => !FUNCAO_OPTIONS.includes(f))]

  const semAcentos = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

  const filtered = list.filter(f => {
    const matchTab = activeTab === 'TODOS' || f.funcao === activeTab
    if (!matchTab) return false
    const q = semAcentos(search.trim())
    if (!q) return true
    const alvo = semAcentos([f.nome, f.zona, f.mensagem, f.telefone, f.equipamento_cameras].filter(Boolean).join(' '))
    return alvo.includes(q)
  })

  const countByTab = (tab: string) => tab === 'TODOS' ? list.length : list.filter(f => f.funcao === tab).length

  // Números do topo
  const comDrone = list.filter(f => (f.drone ?? '').toUpperCase() === 'SIM').length
  const comEdicao = list.filter(f => (f.faz_edicao ?? '').toUpperCase() === 'SIM').length
  const bemAvaliados = list.filter(f => parseInt(f.avaliacao?.[0] ?? '0') >= 4).length

  async function handleAdd(form: typeof EMPTY_FORM) {
    setSaving(true)
    const res = await fetch('/api/freelancers-novos', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
    })
    const d = await res.json()
    if (d.ok) { setList(prev => [d.row, ...prev]); setShowAdd(false) }
    setSaving(false)
  }

  async function handleEdit(id: string, form: typeof EMPTY_FORM) {
    setSaving(true)
    const res = await fetch('/api/freelancers-novos', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...form }),
    })
    const d = await res.json()
    if (d.ok) { setList(prev => prev.map(f => f.id === id ? d.row : f)); setEditingId(null) }
    setSaving(false)
  }

  async function handleDelete(id: string) {
    if (!confirm('Remover este candidato?')) return
    await fetch('/api/freelancers-novos', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }),
    })
    setList(prev => prev.filter(f => f.id !== id))
  }

  // Mapeamento funcao → status da equipa (EDITORES é o nome na equipa)
  function funcaoToStatus(funcao: string | null): string {
    if (funcao === 'EDITOR') return 'EDITORES'
    if (funcao === 'DRONE') return 'OUTRO'
    return funcao ?? 'OUTRO'
  }

  async function handleJuntarEquipa(f: NovoFreelancer) {
    if (!confirm(`Juntar "${f.nome}" à equipa de trabalho?`)) return
    setJuntandoId(f.id)
    try {
      // 1. Criar na equipa de trabalho (Supabase)
      const res = await fetch('/api/freelancers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: f.nome,
          status: funcaoToStatus(f.funcao),
          contato: f.telefone ?? '',
          email: '',
          nome_sos: '',
          contato_sos: '',
          order_index: 999,
        }),
      })
      if (!res.ok) { alert('Erro ao adicionar à equipa.'); return }
      // 2. Arquivar dos Novos (Notion)
      await fetch('/api/freelancers-novos', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: f.id }),
      })
      setJuntadoIds(prev => new Set([...prev, f.id]))
      setTimeout(() => {
        setList(prev => prev.filter(x => x.id !== f.id))
        setJuntadoIds(prev => { const s = new Set(prev); s.delete(f.id); return s })
      }, 1200)
    } finally {
      setJuntandoId(null)
    }
  }

  const nomeFuncao = (t: string) => t === 'TODOS' ? 'Todos' : (FUNCAO_LABEL[t] ?? t.charAt(0) + t.slice(1).toLowerCase())
  const sim = (v: string | null) => (v ?? '').toUpperCase() === 'SIM'

  return (
    <MolduraVidro classe="nf" ativo="/freelancers/novos" rail={RAIL_EQUIPA} fundo="/boas-vindas-camera.webp"
      icone={RAIL_EQUIPA[2][2]} titulo="Novos freelancers" sub="Candidaturas à espera de entrar na equipa"
      acoes={<>
        <Link href="/recrutamento" className="cv-btn">Formulário</Link>
        <button type="button" onClick={() => { setShowAdd(true); setEditingId(null) }} className="cv-btn ouro">Adicionar candidato</button>
      </>}>

      <div className="cv-tiles">
        {([['Candidatos', list.length], ['Com 4 estrelas ou mais', bemAvaliados], ['Com drone', comDrone], ['Fazem edição', comEdicao]] as [string, number][]).map(([l, v]) => (
          <div key={l} className="cv-panel cv-tile">
            <p className="cv-tl">{l}</p>
            <p className="pv-v">{loading ? '…' : v}</p>
          </div>
        ))}
      </div>

      <div className="cv-filtros nf-filtros">
        <div className="cv-chips">
          {tabs.map(tab => {
            const count = countByTab(tab), on = activeTab === tab
            if (count === 0 && tab !== 'TODOS') return null
            return <button key={tab} type="button" onClick={() => setActiveTab(tab)} aria-pressed={on} className={`cv-chip${on ? ' on' : ''}`}>{nomeFuncao(tab)}<b>{count}</b></button>
          })}
        </div>
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Procurar nome, zona ou notas" aria-label="Procurar" className="pv-campo" />
      </div>

      {showAdd && <FreelancerForm titulo="Adicionar candidato" initial={EMPTY_FORM} onSave={handleAdd} onCancel={() => setShowAdd(false)} saving={saving} />}

      {loading ? (
        <p className="cv-panel cv-vazio">A carregar as candidaturas…</p>
      ) : filtered.length === 0 ? (
        <p className="cv-panel cv-vazio">Sem candidatos nesta vista.</p>
      ) : (
        <div className="nf-grelha">
          {filtered.map(f => {
            if (editingId === f.id) {
              return (
                <div key={f.id} className="nf-larga">
                  <FreelancerForm
                    titulo={`Editar ${f.nome}`}
                    initial={{ ...EMPTY_FORM, ...(f as any), servicos_feitos: String(f.servicos_feitos ?? '') }}
                    onSave={form => handleEdit(f.id, form)}
                    onCancel={() => setEditingId(null)}
                    saving={saving}
                  />
                </div>
              )
            }

            const aberto = expanded === f.id
            const waOpcoes = ([
              ['analisar', 'Vamos analisar', 'Agradecer e dizer que vamos analisar o portfólio'],
              ['completa', 'Equipa completa', 'Agradecer, equipa de edição completa, ficamos com o contacto'],
            ] as const).map(([tipo, label, title]) => ({ tipo, label, title, href: linkWhatsapp(f.telefone, mensagemFreelancer(tipo, f.nome)) }))
            const fc = funcaoValida(f.funcao)
            const trabalho = f.link_trailer || f.link_video
            const factos = ([
              ['Valor por serviço', f.valor_servico],
              ['Valor do drone', f.valor_drone],
              ['Edição de 20 min', f.valor_edicao],
              ['Tempo de entrega', f.tempo_entrega],
              ['Serviços feitos', f.servicos_feitos != null ? String(f.servicos_feitos) : null],
            ] as [string, string | null][]).filter(([, v]) => v)
            const notas = [
              f.drone && !UUID_RE.test(f.drone) ? `Drone: ${f.drone.toLowerCase()}${f.marca_drone ? `, ${f.marca_drone}` : ''}` : null,
              f.equipamento_cameras ? `Câmaras: ${f.equipamento_cameras}` : null,
              f.captacao_audio ? `Áudio: ${f.captacao_audio}` : null,
              f.faz_edicao && !UUID_RE.test(f.faz_edicao) ? `Edição: ${f.faz_edicao.toLowerCase()}` : null,
              ...(f.tipo_eventos ?? []), ...(f.tipo_videos ?? []), ...(f.software_edicao ?? []),
              ...(f.skills_editor ?? '').split(' · ').filter(Boolean),
            ].filter(Boolean) as string[]

            return (
              <article key={f.id} className="cv-panel nf-cartao">
                <div className="nf-quem">
                  <span className="nf-foto" aria-hidden>{(f.nome || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()}</span>
                  <div>
                    <h3>{f.nome || 'Sem nome'}</h3>
                    <p>{[fc ? FUNCAO_UM[fc] ?? nomeFuncao(fc) : 'Sem função', f.zona && !UUID_RE.test(f.zona) ? f.zona : null].filter(Boolean).join(' · ')}</p>
                    <AvaliacaoStars avaliacao={f.avaliacao} />
                  </div>
                  <div className="nf-cantos">
                    <button type="button" onClick={() => setEditingId(f.id)} title="Editar" aria-label={`Editar ${f.nome}`} className="pv-bt so"><Traco d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" /></button>
                    <button type="button" onClick={() => handleDelete(f.id)} title="Remover candidato" aria-label={`Remover ${f.nome}`} className="pv-bt so mal"><Traco d="M4 6h16M9 6V4h6v2M18 6l-1 14H7L6 6" /></button>
                  </div>
                </div>

                <div className="pv-bts">
                  {f.valor_servico && <span className="pv-tag ouro">{f.valor_servico}</span>}
                  {f.telefone && <a href={`tel:${f.telefone}`} className="pv-tag" title="Ligar">{f.telefone}</a>}
                  {sim(f.drone) && <span className="pv-tag">Drone</span>}
                  {sim(f.faz_edicao) && <span className="pv-tag">Faz edição</span>}
                  {f.tempo_entrega && <span className="pv-tag">Entrega {f.tempo_entrega.toLowerCase()}</span>}
                </div>

                <div className="pv-bts nf-acoes">
                  {juntadoIds.has(f.id) ? (
                    <span className="pv-tag bom">Já está na equipa</span>
                  ) : (
                    <button type="button" onClick={() => handleJuntarEquipa(f)} disabled={juntandoId === f.id} className="pv-bt ouro">{juntandoId === f.id ? 'A juntar…' : 'Juntar à equipa'}</button>
                  )}
                  {trabalho && <a href={trabalho} target="_blank" rel="noopener noreferrer" className="pv-bt">Ver trabalho</a>}
                  {f.instagram && <a href={f.instagram} target="_blank" rel="noopener noreferrer" className="pv-bt">Instagram</a>}
                  {waOpcoes.map(o => o.href && (
                    <a key={o.tipo} href={o.href} target="_blank" rel="noopener noreferrer" title={`WhatsApp a ${f.nome}: ${o.title}`} className="pv-bt wa"><Whats />{o.label}</a>
                  ))}
                  <button type="button" onClick={() => setExpanded(aberto ? null : f.id)} aria-expanded={aberto} className="pv-bt">{aberto ? 'Fechar ficha' : 'Ver ficha'}</button>
                </div>

                {aberto && (
                  <div className="nf-ficha">
                    {factos.length > 0 && <dl>{factos.map(([l, v]) => <div key={l} className="cv-tile"><dt>{l}</dt><dd>{v}</dd></div>)}</dl>}
                    {notas.length > 0 && <div className="pv-bts">{notas.map((t, i) => <span key={i} className="pv-tag">{t}</span>)}</div>}
                    <div className="pv-bts">
                      {([
                        [f.link_trailer, f.link_trailer2 ? 'Trailer 1' : 'Trailer'], [f.link_trailer2, 'Trailer 2'],
                        [f.link_video, f.link_video2 ? 'Vídeo 1' : 'Vídeo'], [f.link_video2, 'Vídeo 2'],
                      ] as [string | null, string][]).map(([href, l]) => href && <a key={l} href={href} target="_blank" rel="noopener noreferrer" className="pv-bt">{l}</a>)}
                    </div>
                    {f.mensagem && <div className="nf-msg"><b>Mensagem</b><p>{f.mensagem}</p></div>}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </MolduraVidro>
  )
}

function Traco({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
}
