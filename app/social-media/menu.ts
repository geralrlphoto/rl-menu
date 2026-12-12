// Áreas da Comunicação (cartões) e barra de atalhos, partilhadas pelas páginas do departamento
import type { ItemRail } from '../crm/RailCrm'

type Cartao = { href: string; titulo: string; desc: string; img: string; icone: string }

export const CARTOES: Cartao[] = [
  { href: '/social-media/instagram', titulo: 'Instagram', desc: 'Publicações, guiões, teleponto e stories', img: '/casamentos-2028.webp', icone: 'M4 4h16v16H4zM12 16a4 4 0 100-8 4 4 0 000 8zM16.5 7.5h.01' },
  { href: '/social-media/anuncios', titulo: 'Anúncios', desc: 'Investimento, resultados e custo por lead', img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=900&q=70&auto=format&fit=crop', icone: 'M4 20h16M7 16V10M12 16V5M17 16v-4' },
  { href: '/social-media/blog', titulo: 'Blog', desc: 'Artigos prontos a copiar para o blog', img: '/eventos-hero-2026.webp', icone: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3' },
  { href: '/newsletter-admin', titulo: 'Newsletter', desc: 'Calendário editorial, envios e subscritores', img: '/testemunho-catarina-ruben-1200.webp', icone: 'M3 6h18v12H3zM3 7l9 7 9-7' },
  { href: '/social-media/12-meses-12-videos', titulo: '12 Meses 12 Vídeos', desc: 'Guiões prontos, de setembro 2026 a agosto 2027', img: '/eventos-hero-2027.webp', icone: 'M3 7h12v10H3zM15 11l6-3v8l-6-3' },
  { href: '/social-media/podcast', titulo: 'Antes do Sim', desc: 'Episódios, candidaturas e leads do podcast', img: '/prewedding-hero.webp', icone: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6' },
  { href: '/social-media/whatsapp', titulo: 'WhatsApp', desc: 'Respostas sugeridas, prontas a enviar', img: '/whatsapp-hero.webp', icone: 'M4 20l1.3-4A8 8 0 118.500 18.800z' },
  { href: '/comunicacao', titulo: 'Landing pages', desc: 'Páginas para entregar aos clientes', img: '/boas-vindas-camera.webp', icone: 'M3 5h18v14H3zM3 9h18' },
]

const MENU_GERAL = '/secao/490653af-115b-4a9b-9d88-902c1a60f9c1'
export const RAIL_COM: ItemRail[] = [
  ['/photo', 'Menu principal', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
  [MENU_GERAL, 'Menu geral', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/social-media', 'Comunicação', 'M4 10v4h4l7 5V5l-7 5zM18 9a4 4 0 010 6'],
  ...CARTOES.map((c): ItemRail => [c.href, c.titulo, c.icone]),
]
