// Textos, atalhos e fotos dos menus em vidro (Geral e Finanças)
import type { ItemRail } from '../../crm/RailCrm'
import type { CapaMenu } from './MenuVidro'

export const ID_GERAL = '490653af-115b-4a9b-9d88-902c1a60f9c1'
export const ID_FINANCAS = '657aa823-19f0-4bc8-a1a1-a0a712f6d6e0'

const GERAL = `/secao/${ID_GERAL}`
const FINANCAS = `/secao/${ID_FINANCAS}`
// Fotos ligadas pelo link do Unsplash: não ocupam espaço nem egress
const unsplash = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&q=70&auto=format&fit=crop`

const MENU: ItemRail = ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z']
const QUADRO = 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'
const EURO = 'M17 7a5 5 0 00-9 3v4a5 5 0 009 3M5 11h8M5 14h8'

export const CAPA_FINANCAS: CapaMenu = {
  nome: 'Finanças', sub: ['Gestão', 'Operação'], ativo: FINANCAS,
  titulo: 'O dinheiro do estúdio, num só sítio',
  texto: 'Pagamentos dos noivos, receitas e despesas, e orçamentos.',
  fundo: unsplash('1621280336935-ed7cae618aac', 1800),
  rail: [
    MENU,
    [FINANCAS, 'Menu Finanças', QUADRO],
    ['/financas', 'Pagamentos Noivos', EURO],
    ['/financas-gerais', 'Finanças Gerais', 'M4 20h16M7 16V10M12 16V5M17 16v-4'],
    ['/registar-pagamento', 'Registar Pagamento', 'M3 6h18v12H3zM3 10h18M7 15h3'],
    ['/media/financas', 'Finanças RL PROD', 'M3 7h12v10H3zM15 11l6-3v8l-6-3'],
    ['/orcamento-deslocacao', 'Orçamento de Deslocação', 'M12 21s-6-5-6-11a6 6 0 0112 0c0 6-6 11-6 11zM12 12a2 2 0 100-4 2 2 0 000 4z'],
    ['/orcamento-servico', 'Orçamento Serviço', 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01'],
  ],
}

export const CAPA_GERAL: CapaMenu = {
  nome: 'Menu geral', sub: ['Gestão', 'Estúdio'], ativo: GERAL,
  titulo: 'O dia a dia do estúdio, num só sítio',
  texto: 'Casamentos, clientes e equipa, a um clique.',
  fundo: '/eventos-hero-2027.webp',
  rail: [
    MENU,
    [GERAL, 'Menu geral', QUADRO],
    ['/casamentos', 'Casamentos', 'M12 20s-7-4-7-10a4 4 0 017-3 4 4 0 017 3c0 6-7 10-7 10z'],
    ['/tarefas', 'Tarefas', 'M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2'],
    ['/calendario', 'Calendário', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
    ['/crm', 'CRM', 'M3 20a6 6 0 0112 0M9 11a4 4 0 100-8 4 4 0 000 8zM21 20a6 6 0 00-4-6M15 3a4 4 0 010 8'],
    ['/freelancers', 'Freelancers', 'M4 21a8 8 0 0116 0M12 12a4 4 0 100-8 4 4 0 000 8z'],
    [FINANCAS, 'Menu Finanças', EURO],
  ],
}

export function fotoFinancas(label: string) {
  const k = label.toUpperCase()
  if (k.includes('NOIVOS')) return unsplash('1562249004-1f7289c19c49')        // alianças
  if (k.includes('REGISTAR')) return unsplash('1556742031-c6961e8560b0')      // terminal de pagamento
  if (k.includes('RL PROD')) return unsplash('1612548403247-aa2873e9422d')    // câmara de vídeo no tripé
  if (k.includes('DESLOCA')) return unsplash('1603638725730-233a04d9dca4')    // estrada à noite
  if (k.includes('SERVI')) return unsplash('1580707221190-bd94d9087b7f')      // câmara de fotógrafo
  if (k.includes('FINAN')) return unsplash('1642043175009-5997b3a078d8')      // calculadora e papéis
  return unsplash('1791288382317-235ad88a81f9')                               // cartões
}

// Menu geral: nome bem escrito (no Supabase estão em maiúsculas e sem acentos), descrição e foto
const CARTOES: Array<[chave: string, nome: string, desc: string, foto: string]> = [
  ['RELATORIO', 'Relatório pós-casamento', 'Balanço de cada casamento', unsplash('1551288049-bebda4e38f71')],
  ['CASAMENTOS', 'Casamentos', 'Gestão dos eventos do ano', '/eventos-hero-2026.webp'],
  ['TAREFAS', 'Tarefas', 'O que há para fazer', unsplash('1484480974693-6ca0a78fb36b')],
  ['SCRIPT', 'Script de reunião', 'Guião para reuniões com noivos', unsplash('1434030216411-0b793f4b4173')],
  ['CALENDARIO', 'Calendário', 'Agenda de toda a operação', unsplash('1506784365847-bbad939e9335')],
  ['FUNIL', 'Funil de crescimento', 'Da atração do casal à recomendação', unsplash('1460925895917-afdab827c52f')],
  ['FORMULARIOS', 'Formulários', 'Todos os formulários dos noivos', unsplash('1450101499163-c8848c66ca85')],
  ['NEWSLETTER', 'Newsletter', 'Campanhas e subscritores', unsplash('1557200134-90327ee9fafa')],
  ['CRM', 'CRM', 'Leads, contactos e propostas', '/crm-analises/sala.webp'],
  ['COMUNICACAO', 'Comunicação', 'Redes sociais, blog e anúncios', '/whatsapp-hero.webp'],
  ['FREELANCERS', 'Freelancers', 'Membros e equipa externa', '/boas-vindas-camera.webp'],
  ['OBJECTIVOS', 'Objetivos', 'Metas e indicadores do estúdio', unsplash('1506784983877-45594efa4cbe')],
]

export function cartaoGeral<T extends { label: string; desc: string }>(item: T): T & { foto: string } {
  const k = item.label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  const c = CARTOES.find(([chave]) => k.includes(chave))
  // Página nova no Supabase que ainda não está nesta lista: fica com o nome e a descrição que tiver
  return c ? { ...item, label: c[1], desc: c[2], foto: c[3] } : { ...item, foto: '/eventos-hero-2027.webp' }
}
