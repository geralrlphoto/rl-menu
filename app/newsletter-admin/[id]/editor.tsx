'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Moldura, { CATEGORIAS } from '../Moldura'

type Section = { num: string; title: string; body: string }

export default function NewsletterEditor({ initialData, activeSubscribers }: { initialData: any; activeSubscribers: number }) {
  const router = useRouter()
  const [data, setData] = useState({
    ...initialData,
    sections: (initialData.sections || []) as Section[],
  })
  const [saving, setSaving] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [previewKey, setPreviewKey] = useState(0)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState<any>(null)
  const [adminKey, setAdminKey] = useState('')
  const [testMode, setTestMode] = useState(false)
  const [testEmail, setTestEmail] = useState('ruimngpro@gmail.com')
  const [splitMode, setSplitMode] = useState(false)
  const [toast, setToast] = useState('')

  const isLocked = data.status === 'sent' || data.status === 'sending'

  function update(patch: any) {
    setData((d: any) => ({ ...d, ...patch }))
  }

  function updateSection(i: number, patch: Partial<Section>) {
    const s = [...data.sections]
    s[i] = { ...s[i], ...patch }
    update({ sections: s })
  }

  function addSection() {
    const num = String(data.sections.length + 1).padStart(2, '0')
    update({ sections: [...data.sections, { num, title: '', body: '' }] })
  }

  function removeSection(i: number) {
    update({ sections: data.sections.filter((_: any, idx: number) => idx !== i) })
  }

  async function save() {
    setSaving(true)
    try {
      const r = await fetch(`/api/newsletter-update?id=${data.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: data.title, subject: data.subject, preview_text: data.preview_text,
          hero_image_url: data.hero_image_url, intro: data.intro, sections: data.sections,
          cta_label: data.cta_label, cta_url: data.cta_url, category: data.category,
        }),
      })
      if (!r.ok) throw new Error((await r.json()).error || 'Erro')
      setToast('Guardado')
      setPreviewKey(k => k + 1)
      setTimeout(() => setToast(''), 2000)
    } catch (e: any) {
      alert('Erro a guardar: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  async function approveAndSend() {
    setSending(true)
    try {
      sessionStorage.setItem('nl_admin_key', adminKey)
      await save()
      const r = await fetch('/api/newsletter-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
        body: JSON.stringify({
          newsletter_id: data.id,
          ...(testMode ? { test_email: testEmail } : {}),
          ...(!testMode && splitMode ? { split_mode: true } : {}),
        }),
      })
      const result = await r.json()
      if (!r.ok) throw new Error(result.error || 'Erro')
      setSent(result)
    } catch (e: any) {
      alert('Erro: ' + e.message)
    } finally {
      setSending(false)
    }
  }

  const isComplete = data.intro && data.sections.length > 0 && data.sections.every((s: Section) => s.title && s.body)
  const campo = (k: string) => ({
    value: data[k] || '', disabled: isLocked, className: 'nl-campo',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => update({ [k]: e.target.value }),
  })
  const temNumeros = data.delivered_count || data.unique_opens || data.total_clicks || isLocked

  return (
    <Moldura titulo={isLocked ? 'Newsletter enviada' : 'Editar newsletter'} sub={<b>{data.title}</b>} acoes={<>
      {toast && <span className="nl-toast" role="status">{toast} ✓</span>}
      <Link href="/newsletter-admin" className="cv-btn">Voltar</Link>
      {!isLocked && <>
        <button type="button" onClick={save} disabled={saving} className="cv-btn">{saving ? 'A guardar…' : 'Guardar'}</button>
        <button type="button" onClick={() => { setTestMode(true); setShowConfirm(true) }} disabled={!isComplete} className="cv-btn">Enviar teste</button>
        <button type="button" onClick={() => { setTestMode(false); setShowConfirm(true) }} disabled={!isComplete} className="cv-btn ouro">Aprovar e enviar</button>
      </>}
    </>}>
      {data.status === 'sending' && <p className="nl-aviso nl-bloco">A primeira metade já foi enviada. A segunda sai amanhã às 8h.</p>}
      {!isLocked && !isComplete && <p className="nl-aviso nl-bloco">Para enviar, faltam a introdução ou o título e o texto de alguma secção.</p>}

      {temNumeros ? (
        <section className="cv-panel nl-bloco">
          <h2 className="cv-h2">Resultados {!isLocked && <small>inclui os testes</small>}</h2>
          <div className="nl-stats">
            {([
              ['Destinatários', (data.sent_to_count || 0) + (isLocked ? 0 : (data.delivered_count || 0))], ['Entregues', data.delivered_count],
              ['Aberturas únicas', data.unique_opens], ['Cliques', data.total_clicks], ['No Instagram', data.ig_clicks], ['No site', data.share_clicks], ['Devolvidos', data.bounced_count],
            ] as [string, number | null][]).map(([l, v]) => <div key={l} className="cv-tile"><p className="cv-tl">{l}</p><p className="cv-tv">{v || 0}</p></div>)}
          </div>
        </section>
      ) : null}

      <div className="nl-editor">
        <div>
          <section className="cv-panel nl-campos">
            <h2 className="cv-h2">Email</h2>
            <Campo nome="Assunto"><input {...campo('subject')} /></Campo>
            <Campo nome="Texto de pré-visualização" nota="Aparece na caixa de entrada, a seguir ao assunto"><input {...campo('preview_text')} /></Campo>
            <div className="nl-dois">
              <Campo nome="Título interno"><input {...campo('title')} /></Campo>
              <Campo nome="Categoria">
                <select {...campo('category')}>
                  <option value="">Sem categoria</option>
                  {Object.entries(CATEGORIAS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                </select>
              </Campo>
            </div>
            <Campo nome="Imagem de topo (link)"><input {...campo('hero_image_url')} placeholder="https://…" /></Campo>
            <Campo nome="Introdução"><textarea {...campo('intro')} rows={4} /></Campo>
          </section>

          <section className="cv-panel nl-campos">
            <h2 className="cv-h2">Secções <small>{data.sections.length}</small></h2>
            {data.sections.map((s: Section, i: number) => (
              <div key={i} className="nl-sec">
                <div>
                  <input value={s.num} onChange={e => updateSection(i, { num: e.target.value })} className="nl-campo num" aria-label="Número da secção" disabled={isLocked} />
                  <input value={s.title} onChange={e => updateSection(i, { title: e.target.value })} className="nl-campo" aria-label="Título da secção" placeholder="Título da secção" disabled={isLocked} />
                  {!isLocked && <button type="button" onClick={() => removeSection(i)} aria-label={`Remover a secção ${s.num}`}>✕</button>}
                </div>
                <textarea value={s.body} onChange={e => updateSection(i, { body: e.target.value })} rows={4} className="nl-campo" aria-label="Texto da secção" placeholder="Texto da secção" disabled={isLocked} />
              </div>
            ))}
            {!isLocked && <button type="button" onClick={addSection} className="cv-btn">Adicionar secção</button>}
          </section>

          <section className="cv-panel nl-campos">
            <h2 className="cv-h2">Botão do email</h2>
            <div className="nl-dois">
              <Campo nome="Texto"><input {...campo('cta_label')} /></Campo>
              <Campo nome="Link"><input {...campo('cta_url')} /></Campo>
            </div>
          </section>
        </div>

        <section className="cv-panel nl-ver">
          <div className="nl-ver-cab">
            <div><h2 className="cv-h2">Como chega ao subscritor</h2><p>{isLocked ? 'A foto muda de envio para envio.' : 'Mostra o que está guardado. Atualiza quando guardas.'}</p></div>
            <button type="button" onClick={() => setPreviewKey(k => k + 1)} className="cv-btn">Trocar foto</button>
          </div>
          <iframe key={previewKey} src={`/api/newsletter-preview/${data.id}?v=${previewKey}`} title="Pré-visualização do email" />
        </section>
      </div>

      {showConfirm && (
        <div className="nl-fundo" onClick={() => !sending && !sent && setShowConfirm(false)}>
          <div className="nl-janela" role="dialog" aria-modal="true" aria-label={testMode ? 'Enviar teste' : 'Confirmar envio'} onClick={e => e.stopPropagation()}>
            {!sent ? <>
              <h2>{testMode ? 'Enviar um teste' : 'Confirmar o envio'}</h2>
              {testMode ? <>
                <p>«{data.subject}» vai só para o email que escolheres. Os {activeSubscribers} subscritores não recebem nada.</p>
                <Campo nome="Email de teste"><input type="email" value={testEmail} onChange={e => setTestEmail(e.target.value)} className="nl-campo" /></Campo>
              </> : <>
                <p>«{data.subject}» vai para <b>{activeSubscribers} subscritores ativos</b>. Depois de enviar não dá para voltar atrás.</p>
                <label className={`nl-opcao ${splitMode ? 'on' : ''}`}>
                  <input type="checkbox" checked={splitMode} onChange={e => setSplitMode(e.target.checked)} />
                  <span><b>Enviar em 2 dias</b>Hoje recebem cerca de {Math.ceil(activeSubscribers / 2)} e amanhã às 8h os outros {Math.floor(activeSubscribers / 2)}.</span>
                </label>
              </>}
              <Campo nome="Chave de administrador"><input type="password" value={adminKey} onChange={e => setAdminKey(e.target.value)} className="nl-campo" autoFocus /></Campo>
              <div className="nl-botoes">
                <button type="button" onClick={() => setShowConfirm(false)} disabled={sending} className="cv-btn">Cancelar</button>
                <button type="button" onClick={approveAndSend} disabled={sending || !adminKey} className="cv-btn ouro">{sending ? 'A enviar…' : testMode ? 'Enviar teste' : 'Enviar agora'}</button>
              </div>
            </> : <>
              <h2>{sent.batch === 1 ? 'Primeira metade enviada' : 'Newsletter enviada'}</h2>
              {sent.batch === 1
                ? <p>Seguiu hoje para <b>{sent.sent}</b> subscritores. Os outros {sent.total - sent.sent} recebem amanhã às 8h, sem teres de fazer nada.</p>
                : <p>Seguiu para <b>{sent.sent}</b> de {sent.total} subscritores.{sent.failed > 0 && ` Falharam ${sent.failed}.`}</p>}
              <div className="nl-botoes"><button type="button" onClick={() => { router.push('/newsletter-admin'); router.refresh() }} className="cv-btn ouro">Voltar às newsletters</button></div>
            </>}
          </div>
        </div>
      )}
    </Moldura>
  )
}

function Campo({ nome, nota, children }: { nome: string; nota?: string; children: React.ReactNode }) {
  return <label className="nl-etq"><span>{nome}{nota && <small>{nota}</small>}</span>{children}</label>
}
