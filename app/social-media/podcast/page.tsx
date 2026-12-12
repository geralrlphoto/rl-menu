import fs from 'node:fs'
import path from 'node:path'
import FichaNoPainel from './FichaNoPainel'
import GestaoPodcast from './GestaoPodcast'
import PlanoScript from './PlanoScript'
import RailCrm from '../../crm/RailCrm'
import { RAIL_COM } from '../menu'
import '../../crm/crm-vidro.css'
import './podcast-vidro.css'

/* ============================================================
   /social-media/podcast — o plano do podcast "Antes do Sim".

   Em vidro, sobre a sala de um podcast (podcast-vidro.css). Em cima está
   a gestão dos episódios; em baixo, recolhido, o plano do programa.

   O plano vem do ficheiro `_design/podcast.html`: esta página lê-o e
   injecta as três peças, o <style>, o corpo e o <script>. A letra e os
   tons são acertados com o portal em podcast-vidro.css.

   Para mudar o design, substitui-se o ficheiro. Os episódios estão no
   array EPS, lá dentro.

   Dentro do painel lateral de cada episódio há duas fichas, a do
   convidado e a dos potenciais convidados (FichaNoPainel).

   A gestão dos episódios, as candidaturas e os leads vivem nas
   sub-páginas: /episodios, /candidaturas e /leads, e os atalhos para
   elas vivem no canto inferior direito, fora do design.
   ============================================================ */

export const metadata = {
  title: 'Antes do Sim · Gestão do podcast · RL Photo.Video',
}

// Sala de podcast com mesa e dois microfones (Unsplash, licença livre); a cor é acertada no CSS
const SALA = 'https://images.unsplash.com/photo-1668537338628-85b9970bf17f?w=2000&q=75&auto=format&fit=crop'

function lerDesign() {
  const ficheiro = path.join(process.cwd(), 'app', 'social-media', 'podcast', '_design', 'podcast.html')
  const html = fs.readFileSync(ficheiro, 'utf8')

  const estilo = /<style>([\s\S]*?)<\/style>/i.exec(html)?.[1] ?? ''
  const script = /<script>([\s\S]*?)<\/script>/i.exec(html)?.[1] ?? ''
  const corpo = (/<body[^>]*>([\s\S]*?)<\/body>/i.exec(html)?.[1] ?? '')
    .replace(/<script>[\s\S]*?<\/script>/gi, '')
    // No ficheiro original o logótipo ligava para "RL Photo.Video.html", o
    // ficheiro que estava ao lado no computador. Dentro da aplicação isso não
    // vai a lado nenhum: passa a voltar para a Social Media. É a única
    // alteração ao design, e é feita aqui para o ficheiro ficar intacto.
    .replace(/href="RL Photo\.Video\.html"/g, 'href="/social-media"')
    // Por baixo dos botões do topo: a página de apresentação para os
    // convidados (public/podcast/apresentacao), para abrir ou copiar o link.
    .replace(
      /(<a class="btn btn--ghost" href="#convidado">[\s\S]*?<\/a>\s*<\/div>)/,
      `$1
    <div class="hero__row r pod-apresentacao" style="margin-top:14px">
      <a class="btn btn--ghost" href="/podcast/apresentacao" target="_blank" rel="noopener"><span class="fill"></span><span class="dot"></span>Página de apresentação ↗</a>
      <button type="button" class="btn btn--ghost" onclick="(function(b){var u=location.origin+'/podcast/apresentacao';var ok=function(){var t=b.lastChild.textContent;b.lastChild.textContent='Link copiado';setTimeout(function(){b.lastChild.textContent=t},1800)};if(navigator.clipboard){navigator.clipboard.writeText(u).then(ok,function(){prompt('Copie o link:',u)})}else{prompt('Copie o link:',u)}})(this)"><span class="fill"></span><span class="dot"></span>Copiar link</button>
    </div>`,
    )
    .trim()

  return { estilo, script, corpo }
}

export default function PlanoPodcastPage() {
  const { estilo, script, corpo } = lerDesign()

  return (
    <main className="crm-v ft pv">
      <style dangerouslySetInnerHTML={{ __html: estilo }} />
      <div className="pv-sala" aria-hidden><span style={{ backgroundImage: `url(${SALA})` }} /></div>
      <RailCrm ativo="/social-media/podcast" itens={RAIL_COM} />

      <div className="cv-wrap">
        {/* Gestão: convidados, mensagens e gravações de cada episódio. */}
        <GestaoPodcast />

        {/* O plano do programa, recolhido para consulta. */}
        <details className="cv-panel pod-plano">
          <summary>
            <div><b>Plano do programa</b><small>Porquê um podcast, guião, temporada, convites, divulgação e produção</small></div>
            <span className="gp-mais" aria-hidden><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg></span>
          </summary>
          <div dangerouslySetInnerHTML={{ __html: corpo }} />
        </details>
      </div>
      <PlanoScript codigo={script} />

      {/* As fichas do convidado e dos potenciais, dentro do painel lateral
          que o plano abre em cada episódio. */}
      <FichaNoPainel />
    </main>
  )
}
