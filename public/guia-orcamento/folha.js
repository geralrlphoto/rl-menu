/* Folha para a quinta: mesas, planta e restrições numa página clara, para imprimir ou guardar em PDF */
function folhaVista() {
  soSim = folhaSo;
  try {
    const s = sala(), vem = S.g.filter(conta), nomes = nomesMesas(), c = S.casal, som = k => vem.reduce((t,g) => t + (g[k]||0), 0), gente = g => (g.a||0) + (g.c||0);
    const sem = vem.filter(g => !nomes.includes(g.m)), esp = vem.filter(g => g.veg || g.x?.trim()), dep = !folhaSo && vem.filter(g => g.e !== 'sim').reduce((t,g) => t + gente(g), 0);
    const cheias = nomes.filter(n => ocupados(n)), mais = nomes.filter(n => ocupados(n) > capDe(n));
    const nota = g => [g.veg && pl(g.veg, 'vegetariano', 'vegetarianos'), g.x?.trim() && esc(g.x.trim())].filter(Boolean).join(', ');
    const linha = g => `<li><span>${esc(g.n)}${!folhaSo && g.e !== 'sim' ? ' <i>(por confirmar)</i>' : ''}${nota(g) ? `<em>${nota(g)}</em>` : ''}</span><b>${pl(g.a||0, 'adulto', 'adultos')}${g.c ? `, ${pl(g.c, 'criança', 'crianças')}` : ''}</b></li>`;
    const nc = `${esc(c.a || 'Noivos')}${c.b ? ` e ${esc(c.b)}` : ''}`, num = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
    return `<a class="volta" href="#convidados">${ic('volta')}Convidados</a>` + titulo('Folha para a quinta', 'Com as mesas, a planta da sala, as restrições alimentares e a ementa.', `<button class="bt cheio" data-a="imprimir">Imprimir ou guardar em PDF</button>`) +
      `<div class="seg" role="group" aria-label="Quem aparece na folha"><button data-a="folha-so" data-id="" ${folhaSo ? '' : 'aria-current="true"'}>Todos os que podem vir</button><button data-a="folha-so" data-id="1" ${folhaSo ? 'aria-current="true"' : ''}>Só confirmados</button></div>
      ${sem.length ? `<p class="nota">Ainda há ${pl(sem.reduce((t,g) => t + gente(g), 0), 'pessoa', 'pessoas')} sem mesa. <a class="lk" href="#convidados/mesas">Sentar agora</a></p>` : ''}
      ${mais.length ? `<p class="nota mal">Com gente a mais: ${mais.map(nomeMesa).join(', ')}.</p>` : ''}
      <article class="papel"><header><div><h2>${nc}</h2><p>${c.data ? dataLonga(c.data) : 'Data por marcar'}${c.local ? `, ${esc(c.local)}` : ''}</p></div><p>Mesas e convidados<br>Atualizado a ${dataLonga(hoje())}</p></header>
      <div class="pn">${num(som('a') + som('c') + 2, 'pessoas, com os noivos')}${num(som('a') + 2, 'adultos, com os noivos')}${num(som('c'), som('c') === 1 ? 'criança' : 'crianças')}${num(som('veg'), som('veg') === 1 ? 'vegetariano' : 'vegetarianos')}${totalStaff() ? num(totalStaff(), totalStaff() === 1 ? 'refeição de staff, à parte' : 'refeições de staff, à parte') : ''}${num(cheias.length, cheias.length === 1 ? 'mesa ocupada' : 'mesas ocupadas')}</div>
      ${dep ? `<p class="pd">${dep === 1 ? 'Está incluída 1 pessoa que ainda não confirmou.' : `Estão incluídas ${dep} pessoas que ainda não confirmaram.`}</p>` : ''}
      <section><h3>Vegetarianos, restrições e notas</h3>${esp.length ? `<table><thead><tr><th>Convidado</th><th>Mesa</th><th>Indicação</th></tr></thead><tbody>${esp.map(g => `<tr><td>${esc(g.n)}</td><td>${nomes.includes(g.m) ? nomeMesa(g.m) : 'Sem mesa'}</td><td>${nota(g)}</td></tr>`).join('')}</tbody></table>` : '<p>Nenhuma indicada.</p>'}</section>
      <section class="pp"><h3>Planta da sala</h3><svg viewBox="0 0 ${LARG} ${s.h}" role="img" aria-label="Planta da sala"><rect class="pb" x="1" y="1" width="${LARG-2}" height="${s.h-2}"/>${s.el.map(e => `<g class="mv" transform="translate(${e.x} ${e.y})">${desenhoZona(e)}</g>`).join('')}${nomes.map(n => `<g class="mv" transform="translate(${s.pos[n].x} ${s.pos[n].y})">${desenhoNaPlanta(n, s.pos[n])}</g>`).join('')}</svg><p>Disposição de orientação, sem medidas. Em cada mesa: pessoas sentadas / lugares.</p></section>
      <section><h3>Quem fica em cada mesa</h3><div class="pm">${cheias.map(n => `<div><h4>${nomeMesa(n)}<span>${ocupados(n)} de ${capDe(n)} lugares</span></h4><ul>${n === 'Noivos' ? `<li><span>${nc}</span><b>2 adultos</b></li>` : ''}${n === 'Staff' ? staff().map(x => `<li><span>${esc(x.n)}</span><b>${pl(x.q, 'pessoa', 'pessoas')}</b></li>`).join('') : ''}${sentados(n).map(linha).join('')}</ul></div>`).join('')}${sem.length ? `<div><h4>Ainda sem mesa<span>${pl(sem.reduce((t,g) => t + gente(g), 0), 'pessoa', 'pessoas')}</span></h4><ul>${sem.map(linha).join('')}</ul></div>` : ''}</div></section>${ementaFolha()}</article>`;
  } finally { soSim = false }
}
A['folha-so'] = d => { folhaSo = !!d.id; desenhar() };
A.imprimir = () => print();
