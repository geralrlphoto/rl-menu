'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseAdmin'
import MolduraVidro from '../MolduraVidro'
import './nova.css'

type Opcao = string | [valor: string, nome: string]
const COMO_CHEGOU: Opcao[] = [['', 'Selecionar'], 'Instagram', 'Facebook', ['Instagram/Facebook', 'Instagram ou Facebook'], ['WebSite', 'Site'], 'Casamentos.pt', 'Indicação', 'Newsletter']
const STATUS: Opcao[] = ['Por Contactar', 'Contactado', 'Agendar Reunião', 'Reunião Agendada', 'Negociação', 'Follow Up 1', 'Follow Up 2', 'Follow Up 3', 'Fechou', ['NÃO FECHOU', 'Não fechou'], 'Sem resposta', 'Encerrado', 'Cancelado']
const PRIORIDADE: Opcao[] = ['Alta', ['Médio', 'Média'], 'Baixa']
const EVENTO: Opcao[] = ['Casamento', 'Batizado', 'Evento', 'Casamento e Batizado', ['bodas de prata', 'Bodas de prata']]
const CERIMONIA: Opcao[] = [['', 'Selecionar'], 'Religiosa', 'Civil', 'Outra']
const SERVICOS: Opcao[] = [['', 'Selecionar'], ['SERVIÇO DE FOTOGRAFIA', 'Fotografia'], ['SERVIÇO DE VIDEO', 'Vídeo'], ['SERVIÇO DE FOTOGRAFIA + VIDEO', 'Fotografia e vídeo'], ['Sessão de Pré-Wedding - Fotografia', 'Pré-wedding, fotografia'], ['Sessão de Pré-Wedding - Vídeo', 'Pré-wedding, vídeo'], 'Drone', ['Álbum Impresso', 'Álbum impresso'], 'Same Day Edit']

export default function NovaLeadPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState('')
  const [form, setForm] = useState({
    nome: '',
    contato: '',
    email: '',
    status: 'Por Contactar',
    lead_prioridade: 'Médio',
    tipo_evento: 'Casamento',
    data_casamento: '',
    data_entrada: new Date().toISOString().split('T')[0],
    local_casamento: '',
    orcamento: '',
    como_chegou: '',
    mensagem: '',
    tipo_cerimonia: '',
    servicos: '',
  })

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  // Vindo do WhatsApp (botão Criar lead em /social-media/whatsapp): ?nome=…&contato=…&mensagem=…
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const vindo: Record<string, string> = {}
    for (const k of ['nome', 'contato', 'mensagem', 'como_chegou'] as const) {
      const v = q.get(k)
      if (v) vindo[k] = v
    }
    if (Object.keys(vindo).length) setForm(f => ({ ...f, ...vindo }))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErro('')
    const { error } = await supabase.from('crm_contacts').insert([form])
    if (!error) {
      router.push('/crm')
    } else {
      setErro('Não foi possível guardar: ' + error.message)
      setSaving(false)
    }
  }

  const texto = (k: keyof typeof form, nome: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, toda = false) => (
    <label className={toda ? 'toda' : undefined}>
      <span>{nome}</span>
      <input {...extra} value={form[k]} onChange={e => set(k, e.target.value)} className="pv-campo" />
    </label>
  )
  const lista = (k: keyof typeof form, nome: string, opcoes: Opcao[], toda = false) => (
    <label className={toda ? 'toda' : undefined}>
      <span>{nome}</span>
      <select value={form[k]} onChange={e => set(k, e.target.value)} className="pv-campo">
        {/* valor vindo do link que não está na lista */}
        {!opcoes.some(o => (Array.isArray(o) ? o[0] : o) === form[k]) && <option value={form[k]}>{form[k]}</option>}
        {opcoes.map(o => { const [v, n] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{n}</option> })}
      </select>
    </label>
  )

  return (
    <MolduraVidro classe="nl" ativo="/crm/nova" fundo="/crm-hero.webp" icone="M12 5v14M5 12h14" titulo="Nova Lead" sub="Registar um contacto no CRM">
      <form onSubmit={handleSubmit}>
        <div className="nl-col">
          <section className="cv-panel">
            <h2 className="pv-h3">Contacto</h2>
            <div className="pv-campos">
              {texto('nome', 'Nome', { required: true, placeholder: 'Ex.: Ana e João' }, true)}
              {texto('contato', 'Telefone', { type: 'tel', placeholder: '912 345 678' })}
              {texto('email', 'Email', { type: 'email', placeholder: 'email@exemplo.com' })}
              {lista('como_chegou', 'Como chegou até nós', COMO_CHEGOU, true)}
            </div>
          </section>
          <section className="cv-panel">
            <h2 className="pv-h3">Mensagem do cliente</h2>
            <textarea value={form.mensagem} onChange={e => set('mensagem', e.target.value)} rows={7} aria-label="Mensagem do cliente" placeholder="O que o cliente escreveu" className="pv-campo" />
          </section>
        </div>
        <div className="nl-col">
          <section className="cv-panel">
            <h2 className="pv-h3">Evento</h2>
            <div className="pv-campos">
              {lista('tipo_evento', 'Tipo de evento', EVENTO)}
              {lista('tipo_cerimonia', 'Cerimónia', CERIMONIA)}
              {texto('data_casamento', 'Data do evento', { type: 'date' })}
              {texto('orcamento', 'Orçamento (€)', { placeholder: 'Ex.: 2500' })}
              {texto('local_casamento', 'Local', { placeholder: 'Ex.: Quinta das Rosas, Lisboa' }, true)}
              {lista('servicos', 'Serviço', SERVICOS, true)}
            </div>
          </section>
          <section className="cv-panel">
            <h2 className="pv-h3">Estado da lead</h2>
            <div className="pv-campos">
              {lista('status', 'Estado', STATUS)}
              {lista('lead_prioridade', 'Prioridade', PRIORIDADE)}
              {texto('data_entrada', 'Data de entrada', { type: 'date' }, true)}
            </div>
          </section>
        </div>
        <div className="nl-fim">
          {erro && <p className="pv-nota mau" role="alert">{erro}</p>}
          <Link href="/crm" className="cv-btn">Cancelar</Link>
          <button type="submit" disabled={saving} className="cv-btn ouro">{saving ? 'A guardar…' : 'Criar lead'}</button>
        </div>
      </form>
    </MolduraVidro>
  )
}
