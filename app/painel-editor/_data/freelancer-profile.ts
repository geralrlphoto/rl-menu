// ──────────────────────────────────────────────────────────────────
//  Perfil do freelancer (Editor Pro) — persistido em localStorage
//  Usado em /painel-editor/dados-pessoais e /painel-editor/tarefas
// ──────────────────────────────────────────────────────────────────

export type FreelancerProfile = {
  // Identidade
  nome: string
  username: string
  email: string
  telefone: string
  dataNascimento: string
  localizacao: string
  fusoHorario: string
  idioma: string
  foto: string   // URL externo ou dataURL (upload local)
  // Sobre Mim
  sobre: string
  experiencia: string
  projetosRealizados: string
  estilo: string
  // Especialidades (label → percentagem)
  skills: { label: string; value: number }[]
  // Preferências de Trabalho
  funcao: 'Videógrafo' | 'Fotógrafo' | 'Editor de Foto' | 'Editor de Vídeo' | 'Assistente'
  diasTrabalho: string
  horarioPreferencial: string
  comunicacao: string
  notificacoesAtivas: boolean
  disponivelNovosProjetos: boolean
  // Pagamento
  metodoPagamento: string
  iban: string
  titularConta: string
  nif: string
  moeda: string
}

// Tudo por preencher: os exemplos que aqui estavam (IBAN, NIF, telefone) chegaram a
// ser gravados em fichas reais.
export const DEFAULT_FREELANCER_PROFILE: FreelancerProfile = {
  nome: '', username: '', email: '', telefone: '', dataNascimento: '', localizacao: '',
  fusoHorario: 'Lisboa', idioma: 'Português (Portugal)', foto: '',
  sobre: '', experiencia: '', projetosRealizados: '', estilo: '',
  skills: [],
  funcao: 'Editor de Vídeo', diasTrabalho: '', horarioPreferencial: '', comunicacao: '',
  notificacoesAtivas: true, disponivelNovosProjetos: true,
  metodoPagamento: '', iban: '', titularConta: '', nif: '', moeda: 'EUR (€)',
}

// ── Identidade do editor (id do freelancer) partilhada entre páginas ──────────
// O painel principal recebe ?freelancer=<id> e memoriza-o; as sub-páginas leem-no
// daqui (URL tem prioridade; senão localStorage).
const EDITOR_ID_KEY = 'painel-editor-fl-id'
export function rememberEditorId(id: string | null): void {
  if (id && typeof window !== 'undefined') {
    try { localStorage.setItem(EDITOR_ID_KEY, id) } catch {}
  }
}
export function getEditorId(urlId?: string | null): string | null {
  if (urlId) return urlId
  if (typeof window === 'undefined') return null
  // O ?freelancer=<id> do URL manda: uma sub-página pode ser aberta directamente
  // com o id de outra pessoa e o id memorizado ficaria desactualizado.
  try {
    const doUrl = new URLSearchParams(window.location.search).get('freelancer')
    if (doUrl) { rememberEditorId(doUrl); return doUrl }
  } catch {}
  try { return localStorage.getItem(EDITOR_ID_KEY) } catch {}
  return null
}

// ── Modo admin (maquete) — admin abre o painel do editor com ?admin=1 e pode
// editar tudo. Persistido em sessionStorage (por separador) para sobreviver à
// navegação entre sub-páginas sem ter de propagar o ?admin=1 em todos os links.
const ADMIN_MODE_KEY = 'painel-editor-admin-mode'
export function rememberAdminMode(on: boolean): void {
  if (typeof window === 'undefined' || !on) return
  try { sessionStorage.setItem(ADMIN_MODE_KEY, 'true') } catch {}
}
export function isAdminMode(urlAdmin?: boolean): boolean {
  if (urlAdmin) return true
  if (typeof window !== 'undefined') {
    try { return sessionStorage.getItem(ADMIN_MODE_KEY) === 'true' } catch {}
  }
  return false
}

const STORAGE_KEY = 'painel-editor-freelancer-profile-v2'   // v2: a anterior guardava exemplos

// O perfil vive no localStorage do browser, que é partilhado por toda a gente
// que ali entre. Carimbamos o id do dono para nunca mostrar (nem gravar) os
// dados de uma pessoa na ficha de outra: sem correspondência, volta ao default
// e é a BD que preenche.
type StoredProfile = FreelancerProfile & { _owner?: string | null }

export function loadFreelancerProfile(id?: string | null): FreelancerProfile {
  if (typeof window === 'undefined') return DEFAULT_FREELANCER_PROFILE
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_FREELANCER_PROFILE
    const parsed = JSON.parse(raw) as StoredProfile
    const dono = parsed._owner ?? null
    if (dono !== (getEditorId(id) ?? null)) return DEFAULT_FREELANCER_PROFILE
    const { _owner: _dono, ...perfil } = parsed
    return { ...DEFAULT_FREELANCER_PROFILE, ...perfil }
  } catch {
    return DEFAULT_FREELANCER_PROFILE
  }
}

export function saveFreelancerProfile(p: FreelancerProfile, id?: string | null): void {
  if (typeof window === 'undefined') return
  try {
    const stored: StoredProfile = { ...p, _owner: getEditorId(id) ?? null }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
  } catch {}
}
