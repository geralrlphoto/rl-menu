// ──────────────────────────────────────────────────────────────────
//  Perfil do freelancer (Editor Pro) — persistido em localStorage
//  Usado em /painel-fotografo/dados-pessoais e /painel-fotografo/tarefas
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

// Tudo por preencher: os valores de exemplo que aqui estavam (IBAN, NIF, morada)
// apareciam como se fossem do membro e podiam ser gravados na ficha dele.
export const DEFAULT_FREELANCER_PROFILE: FreelancerProfile = {
  nome: '', username: '', email: '', telefone: '', dataNascimento: '', localizacao: '',
  fusoHorario: 'Lisboa', idioma: 'Português (Portugal)', foto: '',
  sobre: '', experiencia: '', projetosRealizados: '', estilo: '',
  skills: [],
  funcao: 'Fotógrafo', diasTrabalho: '', horarioPreferencial: '', comunicacao: '',
  notificacoesAtivas: true, disponivelNovosProjetos: true,
  metodoPagamento: '', iban: '', titularConta: '', nif: '', moeda: 'EUR (€)',
}

// ── Id do fotógrafo carregado ── o dashboard abre com ?freelancer=<id>, mas as
// sub-páginas navegam sem query. Guardamos o id para elas o lerem e poderem
// gravar na BD (foto de perfil, etc.) em vez de ficarem só no localStorage.
const FOTOGRAFO_ID_KEY = 'painel-fotografo-fl-id'
export function rememberFotografoId(id: string | null): void {
  if (id && typeof window !== 'undefined') {
    try { localStorage.setItem(FOTOGRAFO_ID_KEY, id) } catch {}
  }
}
export function getFotografoId(urlId?: string | null): string | null {
  if (urlId) return urlId
  if (typeof window === 'undefined') return null
  // O ?freelancer=<id> do URL manda: uma sub-página pode ser aberta directamente
  // com o id de outra pessoa e o id memorizado ficaria desactualizado.
  try {
    const doUrl = new URLSearchParams(window.location.search).get('freelancer')
    if (doUrl) { rememberFotografoId(doUrl); return doUrl }
  } catch {}
  try { return localStorage.getItem(FOTOGRAFO_ID_KEY) } catch {}
  return null
}

// ── Modo admin ── o admin abre o painel com ?admin=1 e vê as ações de gestão
// (criar projeto, menu de três pontos). Guardado em sessionStorage para
// sobreviver à navegação entre sub-páginas.
const ADMIN_MODE_KEY = 'painel-fotografo-admin-mode'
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
