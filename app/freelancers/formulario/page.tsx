'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import '../../crm/crm-vidro.css'
import './recrutamento.css'

// ── Funções disponíveis (as 3 pedidas) ───────────────────────────────────────
type Funcao = 'FOTOGRAFO' | 'VIDEOGRAFO' | 'EDITOR'

const FUNCOES: { key: Funcao; label: string; desc: string; texto: string; img: string }[] = [
  { key: 'FOTOGRAFO',  label: 'Fotógrafo',  desc: 'Fotografia de eventos', img: '/fotografia/camara.webp',
    texto: 'Casamentos e batizados contados em fotografia, do primeiro olhar à última dança.' },
  { key: 'VIDEOGRAFO', label: 'Videógrafo', desc: 'Filmagem e captação',   img: '/video/camara.webp',
    texto: 'Captar o dia com cuidado e ritmo, para um filme que os noivos vão rever a vida inteira.' },
  { key: 'EDITOR',     label: 'Editor',     desc: 'Edição de vídeo e foto', img: '/video/timeline.webp',
    texto: 'Dar forma às histórias: montagem, cor e som, com entregas a tempo.' },
]

const TIPOS_EVENTO = ['Casamentos', 'Batizados', 'Festas / Aniversários', 'Corporate', 'Moda / Retrato', 'Outros']

// Skills do Editor
const SOFTWARE_EDICAO = ['DaVinci Resolve', 'Adobe Premiere Pro', 'Final Cut Pro', 'Outro']
const SKILLS_EDITOR = ['Motion Graphics', 'VFX', 'Sound Design', 'Color Grading', 'Montagem', 'Legendagem', 'After Effects']
const TIPO_VIDEOS = ['Casamentos', 'Batizados', 'Same Day Edit', 'Trailer / Teaser', 'Filme Completo', 'Corporate', 'Redes Sociais / Reels', 'Outros']
const TEMPO_ENTREGA = ['Até 1 semana', '1–2 semanas', '2–4 semanas', '1–2 meses', 'Mais de 2 meses']

type FormState = {
  nome: string
  funcao: Funcao | ''
  telefone: string
  email: string
  instagram: string
  zona: string
  tipo_eventos: string[]
  servicos_feitos: string
  valor_servico: string
  // condicionais
  link_portfolio: string   // fotografo / editor (link_video)
  link_trailer: string     // videografo / editor (trailer 1)
  link_trailer2: string    // editor (trailer 2)
  link_video: string       // videografo / editor (video completo 1)
  link_video2: string      // editor (video completo 2)
  faz_edicao: string       // videografo
  equipamento_cameras: string // videografo
  captacao_audio: string   // videografo
  drone: string            // fotografo / videografo
  valor_drone: string
  marca_drone: string      // se drone === SIM
  valor_edicao: string     // editor
  tipo_videos: string[]               // editor: que tipo de vídeos edita
  tempo_entrega: string               // editor: tempo médio de entrega
  software_edicao: string[]           // editor
  skills_editor: Record<string, number> // editor: atributo → pontuação 0–5
  mensagem: string
}

const EMPTY: FormState = {
  nome: '', funcao: '', telefone: '', email: '', instagram: '', zona: '', tipo_eventos: [],
  servicos_feitos: '', valor_servico: '', link_portfolio: '', link_trailer: '', link_trailer2: '',
  link_video: '', link_video2: '', faz_edicao: '', equipamento_cameras: '', captacao_audio: '',
  drone: '', valor_drone: '', marca_drone: '', valor_edicao: '',
  tipo_videos: [], tempo_entrega: '', software_edicao: [], skills_editor: {}, mensagem: '',
}

// Passo do formulário: número, título e campos
function Bloco({ n, titulo, sub, children }: { n: number; titulo: string; sub: string; children: ReactNode }) {
  return (
    <section className="cv-panel rc-bloco">
      <header><span aria-hidden>{n}</span><div><h2>{titulo}</h2><p>{sub}</p></div></header>
      {children}
    </section>
  )
}

// Moldura da página. É pública: não leva a barra de atalhos da gestão.
// O fundo são as três funções em faixas; na entrada essas faixas são os próprios botões.
function Moldura({ acoes, entrada, children }: { acoes?: ReactNode; entrada?: boolean; children: ReactNode }) {
  return (
    <main className="crm-v ft rc">
      <div className="rc-fundo" aria-hidden>
        {!entrada && <div className="rc-tri">{FUNCOES.map(f => <span key={f.key} className="rc-faixa"><span className="rc-foto" style={{ backgroundImage: `url(${f.img})` }} /></span>)}</div>}
      </div>
      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo" aria-hidden>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" /></svg>
            </span>
            <div><h1>Recrutamento</h1><p>Equipa · <b>RL Photo.Video</b></p></div>
          </div>
          <div className="cv-sp" />
          {acoes}
        </header>
        {children}
      </div>
    </main>
  )
}

export default function FreelancerFormularioPage() {
  const [form, setForm]     = useState<FormState>(EMPTY)
  const [started, setStarted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [done, setDone]     = useState(false)
  const [error, setError]   = useState<string | null>(null)
  // Em /recrutamento (página pública) não aparece o link para as equipas
  const publica = usePathname()?.startsWith('/recrutamento') ?? false

  const formAtual = form
  const set = (k: keyof FormState, v: any) => setForm(p => ({ ...p, [k]: v }))
  const toggleEvento = (t: string) =>
    setForm(p => ({ ...p, tipo_eventos: p.tipo_eventos.includes(t) ? p.tipo_eventos.filter(x => x !== t) : [...p.tipo_eventos, t] }))
  const toggleArr = (key: 'software_edicao' | 'tipo_videos', v: string) =>
    setForm(p => ({ ...p, [key]: p[key].includes(v) ? p[key].filter(x => x !== v) : [...p[key], v] }))
  // Clicar na mesma bola desliga (volta a 0).
  const setSkillScore = (skill: string, n: number) =>
    setForm(p => ({ ...p, skills_editor: { ...p.skills_editor, [skill]: p.skills_editor[skill] === n ? 0 : n } }))

  // Todos os campos são obrigatórios — valida os que estão visíveis para a função escolhida.
  function getMissing(form: FormState = formAtual): string[] {
    const m: string[] = []
    const req = (cond: boolean, label: string) => { if (cond) m.push(label) }
    const empty = (s: string) => !s.trim()
    const f = form.funcao

    req(empty(form.nome), 'Nome completo')
    req(!f, 'Função pretendida')
    req(empty(form.telefone), 'Telefone / WhatsApp')
    req(empty(form.email), 'Email')
    req(empty(form.instagram), 'Instagram')
    req(empty(form.zona), 'Zona de residência')
    req(f !== 'EDITOR' && empty(form.servicos_feitos), 'Nº de eventos já realizados')
    req(empty(form.mensagem), 'Apresentação / mensagem')

    if (f === 'EDITOR') {
      req(form.tipo_videos.length === 0, 'Que tipo de vídeos editas')
      req(empty(form.valor_edicao), 'Valor edição (20 min)')
      req(empty(form.tempo_entrega), 'Tempo médio de entrega')
      req(empty(form.link_trailer), 'Link trailer 1')
      req(empty(form.link_trailer2), 'Link trailer 2')
      req(empty(form.link_video), 'Link vídeo completo 1')
      req(empty(form.link_video2), 'Link vídeo completo 2')
      req(form.software_edicao.length === 0, 'Programa de edição')
      req(!Object.values(form.skills_editor).some(v => v > 0), 'Atributos (pontuação)')
    } else if (f) {
      req(form.tipo_eventos.length === 0, 'Tipo de eventos que fazes')
      req(empty(form.valor_servico), 'Valor por serviço')
      if (f === 'FOTOGRAFO') req(empty(form.link_portfolio), 'Link portfólio')
      if (f === 'VIDEOGRAFO') {
        // Os 3 links (2 trailers + vídeo de casamento) são opcionais.
        req(empty(form.faz_edicao), 'Fazes edição de vídeo?')
        req(empty(form.equipamento_cameras), 'Máquinas / câmaras')
        req(empty(form.captacao_audio), 'Captação de áudio')
      }
      req(empty(form.drone), 'Tens drone?')
      if (form.drone === 'SIM') {
        req(empty(form.marca_drone), 'Marca do drone')
        req(empty(form.valor_drone), 'Valor do drone')
      }
    }
    return m
  }

  const missing = getMissing()
  // Progresso: campos obrigatórios desta função (com o formulário vazio) contra os que faltam
  const totalCampos = getMissing({ ...EMPTY, funcao: form.funcao, drone: form.drone }).length
  const canSubmit = missing.length === 0

  async function handleSubmit() {
    if (!canSubmit) {
      setError(`Faltam preencher: ${missing.join(', ')}.`)
      return
    }
    setSaving(true); setError(null)

    // Mapeamento dos links por função:
    //   FOTOGRAFO → portfólio no "link_video"
    //   VIDEOGRAFO → 1 trailer + 1 vídeo completo
    //   EDITOR → 2 trailers + 2 vídeos completos
    const links =
      form.funcao === 'FOTOGRAFO'
        ? { link_trailer: '', link_trailer2: '', link_video: form.link_portfolio.trim(), link_video2: '' }
        : form.funcao === 'EDITOR'
          ? { link_trailer: form.link_trailer.trim(), link_trailer2: form.link_trailer2.trim(), link_video: form.link_video.trim(), link_video2: form.link_video2.trim() }
          : { link_trailer: form.link_trailer.trim(), link_trailer2: form.link_trailer2.trim(), link_video: form.link_video.trim(), link_video2: '' }

    // Email vai na mensagem (a base não tem campo próprio de email).
    // Instagram tem agora campo dedicado na base — enviado à parte.
    const notas = [
      form.email.trim()    ? `✉ Email: ${form.email.trim()}` : '',
      form.mensagem.trim() ? `\n${form.mensagem.trim()}` : '',
    ].filter(Boolean).join('\n')

    const payload = {
      nome:            form.nome.trim(),
      funcao:          form.funcao,
      telefone:        form.telefone.trim(),
      instagram:       form.instagram.trim(),
      zona:            form.zona.trim(),
      // Editor → "que tipo de vídeos edita"; restantes → "tipo de eventos".
      tipo_eventos:    form.funcao === 'EDITOR' ? [] : form.tipo_eventos,
      tipo_videos:     form.funcao === 'EDITOR' ? form.tipo_videos : [],
      tempo_entrega:   form.funcao === 'EDITOR' ? form.tempo_entrega : '',
      servicos_feitos: form.funcao === 'EDITOR' ? '' : form.servicos_feitos,
      valor_servico:   form.funcao === 'EDITOR' ? '' : form.valor_servico.trim(),
      valor_drone:     form.valor_drone.trim(),
      valor_edicao:    form.valor_edicao.trim(),
      software_edicao: form.funcao === 'EDITOR' ? form.software_edicao : [],
      skills_editor:   form.funcao === 'EDITOR'
        ? SKILLS_EDITOR.filter(s => (form.skills_editor[s] ?? 0) > 0).map(s => `${s}: ${form.skills_editor[s]}/5`).join(' · ')
        : '',
      drone:           form.drone,
      marca_drone:     form.drone === 'SIM' ? form.marca_drone.trim() : '',
      faz_edicao:      form.faz_edicao,
      equipamento_cameras: form.funcao === 'VIDEOGRAFO' ? form.equipamento_cameras.trim() : '',
      captacao_audio:  form.funcao === 'VIDEOGRAFO' ? form.captacao_audio.trim() : '',
      link_trailer:    links.link_trailer,
      link_trailer2:   links.link_trailer2,
      link_video:      links.link_video,
      link_video2:     links.link_video2,
      mensagem:        notas,
    }

    try {
      const res = await fetch('/api/freelancers-novos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const d = await res.json()
      if (!res.ok || !d.ok) throw new Error(d.error || 'Erro ao enviar.')

      // Avisa o admin (email + sino) — fire-and-forget, não bloqueia a confirmação.
      fetch('/api/send-admin-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'nova_candidatura',
          freelancer_nome: form.nome.trim(),
          funcao: form.funcao,
          telefone: form.telefone.trim(),
          candidato_email: form.email.trim(),
          instagram: form.instagram.trim(),
          zona: form.zona.trim(),
          mensagem: form.mensagem.trim(),
        }),
      }).catch(() => {})

      setDone(true)
    } catch (e: any) {
      setError(e.message || 'Não foi possível enviar. Tenta novamente.')
    } finally {
      setSaving(false)
    }
  }

  // ── Peças do formulário ────────────────────────────────────────────────────
  type Texto = { [K in keyof FormState]: FormState[K] extends string ? K : never }[keyof FormState]
  const campo = (k: Texto, nome: string, exemplo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="rc-campo"><span>{nome}</span>
      <input value={form[k]} onChange={e => set(k, e.target.value)} placeholder={exemplo} {...extra} />
    </label>
  )
  const url = { type: 'url', inputMode: 'url' } as const
  const escolhas = (nome: string, opcoes: string[], ligado: (o: string) => boolean, escolher: (o: string) => void) => (
    <fieldset className="rc-escolhas"><legend>{nome}</legend>
      <div>{opcoes.map(o => (
        <button key={o} type="button" aria-pressed={ligado(o)} onClick={() => escolher(o)} className={`cv-chip${ligado(o) ? ' on' : ''}`}>
          {o === 'SIM' ? 'Sim' : o === 'NÃO' ? 'Não' : o}
        </button>
      ))}</div>
    </fieldset>
  )

  // ── Ecrã de confirmação ────────────────────────────────────────────────────
  if (done) {
    return (
      <Moldura>
        <section className="ft-hero">
          <h2>Candidatura enviada, obrigado</h2>
          <p>Obrigado pelo teu interesse em juntar-te à equipa RL. Vamos analisar a tua candidatura e entramos em contacto em breve.</p>
          <div className="rc-botoes"><button type="button" onClick={() => { setForm(EMPTY); setDone(false) }} className="cv-btn">Enviar outra candidatura</button></div>
        </section>
      </Moldura>
    )
  }

  // ── Ecrã de apresentação (antes do formulário) ─────────────────────────────
  if (!started) {
    const comecar = (f?: Funcao) => { if (f) set('funcao', f); setStarted(true); window.scrollTo({ top: 0 }) }
    return (
      <Moldura entrada acoes={<>
        {!publica && <Link href="/freelancers" className="cv-btn">Equipa</Link>}
        <button type="button" onClick={() => comecar()} className="cv-btn ouro">Candidatar</button>
      </>}>
        <div className="rc-capa">
          <section className="ft-hero">
            <h2>Trabalhar connosco é uma parceria</h2>
            <p>Somos uma produtora especializada em casamentos e batizados, e cada função é entregue a pessoas especializadas.</p>
            <p>Valorizamos a tua opinião tanto quanto gostamos de dar a nossa. Se procuras uma equipa que respeita o teu talento e cresce contigo, é aqui que começamos.</p>
            <p className="rc-convite">Escolhe a tua função para começar.</p>
          </section>
          <div className="rc-tri">
            {FUNCOES.map(f => (
              <button key={f.key} type="button" onClick={() => comecar(f.key)} className="rc-faixa">
                <span className="rc-foto" style={{ backgroundImage: `url(${f.img})` }} aria-hidden />
                <b>{f.label}</b>
                <small>{f.texto}</small>
                <em>Candidatar</em>
              </button>
            ))}
          </div>
        </div>

        <ul className="cv-panel rc-principios">
          {[
            ['Especialização', 'A pessoa certa para cada função.'],
            ['Opinião partilhada', 'Ouvimos-te e damos-te a nossa.'],
            ['Rigor e respeito', 'Pelo teu trabalho e pelo cliente.'],
          ].map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}
        </ul>
      </Moldura>
    )
  }

  const isFoto  = form.funcao === 'FOTOGRAFO'
  const isVideo = form.funcao === 'VIDEOGRAFO'
  const isEditor = form.funcao === 'EDITOR'
  const funcao = FUNCOES.find(f => f.key === form.funcao)
  const feitos = Math.max(0, totalCampos - missing.length)
  // A lista do que falta acompanha o que se vai preenchendo
  const aviso = !error?.startsWith('Faltam preencher') ? error : canSubmit ? null : `Faltam preencher: ${missing.join(', ')}.`
  const pct = totalCampos ? Math.round((feitos / totalCampos) * 100) : 0

  return (
    <Moldura acoes={<button type="button" onClick={() => setStarted(false)} className="cv-btn">Voltar</button>}>
      <section className="ft-hero rc-curta">
        <h2>A tua candidatura</h2>
        <p>Preenche todos os campos. Só são opcionais os que o dizem.</p>
      </section>

      <div className="rc-duas">
        <div className="rc-passos">
          <Bloco n={1} titulo="Função pretendida" sub="O que queres fazer connosco">
            <div className="rc-funcoes mini">
              {FUNCOES.map(f => (
                <button key={f.key} type="button" aria-pressed={form.funcao === f.key} onClick={() => set('funcao', f.key)} className={`rc-funcao${form.funcao === f.key ? ' on' : ''}`}>
                  <span className="rc-foto" style={{ backgroundImage: `url(${f.img})` }} aria-hidden />
                  <b>{f.label}</b>
                  <small>{f.desc}</small>
                </button>
              ))}
            </div>
          </Bloco>

          <Bloco n={2} titulo="Sobre ti" sub="Como te contactamos">
            <div className="rc-campos">
              <div className="rc-toda">{campo('nome', 'Nome completo', 'O teu nome', { autoComplete: 'name' })}</div>
              {campo('telefone', 'Telefone / WhatsApp', '9xx xxx xxx', { type: 'tel', autoComplete: 'tel' })}
              {campo('email', 'Email', 'email@exemplo.com', { type: 'email', autoComplete: 'email' })}
              {campo('instagram', 'Instagram', '@utilizador')}
              {campo('zona', 'Zona de residência', 'ex: Lisboa')}
            </div>
          </Bloco>

          <Bloco n={3} titulo="Experiência" sub={isEditor ? 'Os vídeos que editas e os teus valores' : 'Os eventos que fazes e os teus valores'}>
            {isEditor
              ? escolhas('Que tipo de vídeos editas', TIPO_VIDEOS, o => form.tipo_videos.includes(o), o => toggleArr('tipo_videos', o))
              : escolhas('Tipo de eventos que fazes', TIPOS_EVENTO, o => form.tipo_eventos.includes(o), toggleEvento)}
            <div className="rc-campos">
              {isEditor ? <>
                {campo('valor_edicao', 'Valor edição (20 min)', 'ex: 80€')}
                <label className="rc-campo"><span>Tempo médio de entrega</span>
                  <select value={form.tempo_entrega} onChange={e => set('tempo_entrega', e.target.value)}>
                    <option value="">Escolher</option>
                    {TEMPO_ENTREGA.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
              </> : <>
                {campo('servicos_feitos', 'Nº de eventos já realizados', 'ex: 30', { type: 'number', min: 0 })}
                {campo('valor_servico', 'Valor por serviço', 'ex: 250€')}
              </>}
            </div>
          </Bloco>

          {funcao && (
            <Bloco n={4} titulo={`Detalhes de ${funcao.label.toLowerCase()}`} sub="Trabalhos, equipamento e especialidades">
              {isFoto && campo('link_portfolio', 'Link portfólio', 'https://...', url)}

              {isEditor && <>
                <div className="rc-campos">
                  {campo('link_trailer', 'Link trailer 1', 'https://...', url)}
                  {campo('link_trailer2', 'Link trailer 2', 'https://...', url)}
                  {campo('link_video', 'Link vídeo completo 1', 'https://...', url)}
                  {campo('link_video2', 'Link vídeo completo 2', 'https://...', url)}
                </div>
                {escolhas('Programa de edição', SOFTWARE_EDICAO, o => form.software_edicao.includes(o), o => toggleArr('software_edicao', o))}
                <fieldset className="rc-escolhas"><legend>Especialidades: dá a tua pontuação, de 1 a 5</legend>
                  <div className="rc-notas">
                    {SKILLS_EDITOR.map(s => {
                      const nota = form.skills_editor[s] ?? 0
                      return (
                        <div key={s}><span>{s}</span>
                          <div>{[1, 2, 3, 4, 5].map(n => (
                            <button key={n} type="button" onClick={() => setSkillScore(s, n)} aria-label={`${s}: ${n} de 5`} aria-pressed={nota === n} className={n <= nota ? 'on' : ''} />
                          ))}</div>
                        </div>
                      )
                    })}
                  </div>
                </fieldset>
              </>}

              {isVideo && <>
                <p className="rc-nota">Coloca aqui alguns vídeos que tenhas feito ou participado (opcional).</p>
                <div className="rc-campos">
                  {campo('link_trailer', 'Link trailer 1', 'https://...', url)}
                  {campo('link_trailer2', 'Link trailer 2', 'https://...', url)}
                  <div className="rc-toda">{campo('link_video', 'Link completo de vídeo de casamento', 'https://...', url)}</div>
                  {campo('equipamento_cameras', 'Máquinas / câmaras', 'ex: Sony A7 IV, FX3')}
                  {campo('captacao_audio', 'Captação de áudio', 'ex: Rode Wireless, Zoom H6')}
                </div>
                {escolhas('Fazes edição de vídeo?', ['SIM', 'NÃO'], o => form.faz_edicao === o, o => set('faz_edicao', o))}
              </>}

              {(isFoto || isVideo) && <>
                {escolhas('Tens drone?', ['SIM', 'NÃO'], o => form.drone === o, o => set('drone', o))}
                {form.drone === 'SIM' && (
                  <div className="rc-campos">
                    {campo('marca_drone', 'Marca do drone', 'ex: DJI Mavic 3')}
                    {campo('valor_drone', 'Valor do drone', 'ex: 100€')}
                  </div>
                )}
              </>}
            </Bloco>
          )}

          <Bloco n={funcao ? 5 : 4} titulo="Apresentação" sub="Conta-nos um pouco sobre ti">
            <label className="rc-campo"><span>A tua mensagem</span>
              <textarea value={form.mensagem} onChange={e => set('mensagem', e.target.value)} rows={5} placeholder="A tua experiência, o teu equipamento, o que te faz gostar deste trabalho..." />
            </label>
          </Bloco>
        </div>

        {/* Resumo e envio (fixo ao lado no computador) */}
        <aside className="cv-panel rc-resumo">
          <h2>{funcao ? funcao.label : 'Escolhe uma função'}</h2>
          <p className="rc-pct"><b>{pct}%</b> preenchido</p>
          <div className="cv-bar"><i style={{ width: `${pct}%` }} /></div>
          <p>{canSubmit ? 'Está tudo preenchido. Já podes enviar.' : `Falta${missing.length > 1 ? 'm' : ''} ${missing.length} campo${missing.length > 1 ? 's' : ''}.`}</p>
          <p role="alert" className={aviso ? 'rc-erro' : ''}>{aviso}</p>
          <button type="button" onClick={handleSubmit} disabled={saving} className="cv-btn ouro">{saving ? 'A enviar…' : 'Enviar candidatura'}</button>
          <small>Ao enviar, aceitas ser contactado pela equipa RL Photo.Video.</small>
        </aside>
      </div>
    </Moldura>
  )
}
