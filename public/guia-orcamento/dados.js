/* Conteúdo do PDF "Orçamento de Casamento". [nome, descrição, por pessoa?] */
const SECCOES = [
  { id:'esp', nome:'Espaço, catering e bebidas', pr:1, pct:[45,50], quando:'Fechar com 12 meses de antecedência.',
    dica:['Reservem o espaço antes de tudo o resto','A data disponível do espaço condiciona todos os outros fornecedores. Só depois de a terem fechada é que faz sentido contratar seja o que for.'],
    r:[['Espaço / quinta','Aluguer, taxas, caução e horas extra'],['Catering e serviço de mesa','Menu por pessoa e equipa de sala',1],['Menu infantil e de fornecedores','Costumam ter preço reduzido, mas contam'],['Bebidas e bar','Vinhos, espumante, bar aberto e serviço',1],['Ceia ou late night','Refeição servida ao fim da noite',1],['Prova de menu e deslocações','Provas, reuniões e visitas ao espaço']] },
  { id:'cer', nome:'Cerimónia e alianças', pr:1, pct:[3,4], quando:'Fechar com 12 meses de antecedência.',
    r:[['Conservatória ou igreja','Taxa da cerimónia e reserva da data'],['Processo e certidões','Documentação, custas e certidões'],['Celebrante ou padre','Oferta ou honorários, deslocação incluída'],['Alianças','Par de alianças, gravação e ajustes'],['Missal, almofada e detalhes','Pequenos elementos da cerimónia']] },
  { id:'fv', nome:'Fotografia e vídeo', pr:1, pct:[12,15], quando:'As agendas esgotam cedo.',
    dica:['Confirmem sempre por escrito','O número de horas de cobertura, quantos profissionais estão no dia, os prazos de entrega e o que está incluído no álbum. É aqui que nascem quase todos os mal-entendidos.'],
    r:[['Fotografia do dia','Cobertura completa, do preparativo ao fim da festa'],['Vídeo do dia','Filme de casamento, captação e edição final'],['Equipa adicional','Segundo fotógrafo ou segundo operador'],['Horas suplementares','Valor por cada hora além do contratado'],['Content creator','Conteúdo vertical em tempo real para as redes'],['Live streaming da cerimónia','Para quem não pode estar presente'],['Álbuns para os pais','Álbuns em formato reduzido para as famílias'],['Deslocação e estadia','Quilómetros e alojamento, se aplicável']] },
  { id:'nva', nome:'A noiva', pr:2, pct:[6,9], par:'nvo', quando:'Vestido, acessórios, beleza e flores.',
    r:[['Vestido de noiva','Vestido, sinal e pagamento final'],['Provas e arranjos','Contar com 2 a 3 provas até ao dia'],['Véu e acessórios de cabelo','Véu, tiara, travessas e flores'],['Sapatos','Sapatos da cerimónia e palmilhas'],['Sapatos para a festa','Segundo par, mais confortável'],['Lingerie e liga','Peças específicas para o vestido'],['Joias','Brincos, colar, pulseira e peças de família'],['Perfume','Frasco usado nos preparativos'],['Maquilhagem','Prova prévia e maquilhagem do dia'],['Cabeleireiro','Prova prévia e penteado do dia'],['Manicure e tratamentos','Unhas, pele e depilação'],['Bouquet da noiva','Ramo principal e conservação'],['Bouquet para atirar','Ramo mais pequeno, opcional'],['Ramos das madrinhas','Ramos ou pulseiras florais'],['Roupa dos preparativos','Robe, pijama ou conjunto para a manhã'],['Segundo vestido','Vestido mais leve para a festa']] },
  { id:'nvo', nome:'O noivo', pr:2, pct:[6,9], par:'nva', quando:'Tudo o que veste, calça e acompanha o noivo.',
    dica:['Reúnam tudo na véspera','Fato, sapatos, botões de punho, relógio, perfume e alianças na mesma mesa, no local dos preparativos. É assim que se fazem boas fotografias de detalhe sem atrasar a manhã.'],
    r:[['Fato','Compra ou aluguer, incluindo colete'],['Arranjos e provas do fato','Ajustes de bainhas, mangas e cintura'],['Camisa','Camisa do dia, com punho para botões'],['Sapatos','Sapatos do dia e palmilhas'],['Cinto','Cinto ou suspensórios'],['Gravata ou papillon','Incluir lenço de bolso, se usar'],['Botões de punho','Peça frequente em fotografia de detalhe'],['Relógio','Relógio do dia, oferta ou de família'],['Perfume','Frasco usado nos preparativos'],['Meias e acessórios','Meias, alfinete de lapela e pequenos detalhes'],['Boutonnière','Flor de lapela do noivo e dos padrinhos'],['Barbeiro','Corte de cabelo e barba, no próprio dia ou véspera'],['Roupa dos preparativos','Robe, pijama ou camisa personalizada'],['Segundo look para a festa','Fato mais leve ou sapatilhas'],['Ofertas para os padrinhos','Lembrança e, se aplicável, gravata igual']] },
  { id:'dec', nome:'Decoração e flores', pr:2, pct:[5,8], quando:'Fechar entre os 9 e os 6 meses.',
    r:[['Decoração da cerimónia','Arco, corredor, cadeiras e flores'],['Centros de mesa','Flores, velas e vasos'],['Mesa dos noivos','Decoração destacada da mesa principal'],['Entrada e espaços comuns','Receção, bar e zonas de fotografia'],['Iluminação decorativa','Luzes de festão, uplights e velas'],['Aluguer de peças','Vasos, castiçais, painéis e mobiliário decorativo']] },
  { id:'ani', nome:'Animação e som', pr:2, pct:[4,6], quando:'Fechar entre os 9 e os 5 meses.',
    r:[['DJ','Cobertura da festa e equipamento'],['Banda ou música ao vivo','Atuação no cocktail ou na festa'],['Música da cerimónia','Coro, quarteto ou som para a cerimónia'],['Som e microfones','Discursos, votos e ligação ao espaço'],['Pista e iluminação de pista','Aluguer de pista e efeitos de luz'],['Fogo de artifício ou efeitos','Confirmar licença e regras da quinta'],['Animação infantil','Babysitting, insuflável e kit de atividades']] },
  { id:'bol', nome:'Bolo e doçaria', pr:3, pct:[2,3], quando:'Fechar entre os 9 e os 6 meses.',
    r:[['Bolo de casamento','Bolo, andares e topo de bolo'],['Taxa de corte de bolo','Cobrada por alguns espaços'],['Mesa de sobremesas','Doçaria, candy bar e fruta'],['Doces para levar','Lembrança comestível para os convidados',1]] },
  { id:'pap', nome:'Convites e papelaria', pr:3, pct:[1,2], quando:'Fechar entre os 9 e os 5 meses.',
    r:[['Save the date','Aviso enviado com muita antecedência'],['Convites e envelopes','Impressão, lacre e acabamentos'],['Portes e envio','Correio ou entrega em mão'],['Menus e marcadores de lugar','Papelaria do dia, mesa a mesa'],['Planta de mesas e sinalética','Placa de entrada e indicações'],['Livro de honra','Livro, mesa de memórias e canetas'],['Lembranças para convidados','Oferta por convidado e embalagem',1]] },
  { id:'trn', nome:'Transportes e alojamento', pr:3, pct:[3,5], par:'log', quando:'Resolver entre os 6 e os 3 meses.',
    r:[['Carro dos noivos','Aluguer, motorista e horas de espera'],['Decoração do carro','Flores, fitas e placa'],['Transporte de convidados','Autocarro, shuttle e regresso à noite'],['Alojamento dos noivos','Noite anterior e noite de núpcias'],['Alojamento de familiares','Quartos reservados para família próxima']] },
  { id:'log', nome:'Coordenação e logística', pr:3, pct:[3,5], par:'trn', quando:'Resolver entre os 6 e os 3 meses.',
    r:[['Wedding planner','Acompanhamento de todo o processo'],['Coordenação de dia','Gestão de horários e fornecedores no próprio dia'],['Aluguer de mobiliário e loiça','Cadeiras, mesas, toalhas e loiça extra'],['Tenda, aquecimento e plano B','Alternativa em caso de chuva ou frio'],['Casas de banho e gerador','Necessário em espaços ao ar livre'],['Seguro do evento e licenças','Seguro, licença de ruído e autorizações'],['Limpeza e desmontagem','Serviço no dia seguinte, quando aplicável']] },
  { id:'ext', nome:'Extras e opcionais', pr:4, quando:'O que se decide no fim, com o resto já controlado.',
    r:[['Photobooth ou cabine','Aluguer, adereços e impressões'],['Bar extra, gin ou cocktails','Bar temático além do serviço base'],['Food truck','Comida servida na parte final da noite'],['Presentes para os pais','Lembrança entregue no dia'],['Despedida de solteiro ou solteira','Normalmente suportada pelos padrinhos'],['Tradições e momentos surpresa','Danças, homenagens e surpresas preparadas'],['Lua de mel','Orçamento à parte, não entra no total']] },
  { id:'nx', nome:'Rubricas próprias', pr:4, quando:'Acrescentem o que for vosso.', r:[] },
  { id:'imp', nome:'Fundo de imprevistos', pr:4, pct:[5,10], quando:'Só se toca no mês final.',
    dica:['Reservem 10% para imprevistos','Há sempre extras: taxas, horas suplementares, transporte, alterações de última hora. Se não usarem, fica para a lua de mel.'],
    r:[['Reserva para imprevistos','Cerca de 10% do orçamento']] },
];
const FORA_TOTAL = ['ext.6'];
const PRIORIDADES = {1:'Fechar primeiro',2:'Depois do essencial',3:'A meio do caminho',4:'Só com o que sobrar'};

const FASES = [
  { n:'12 a 10 meses antes', de:-12, ate:-10, t:[['Definir o orçamento total e o número máximo de convidados'],['Visitar e reservar o espaço, pagar o sinal','esp'],['Reservar fotografia e vídeo, as agendas esgotam cedo','fv'],['Escolher a data e tratar da documentação da cerimónia','cer']] },
  { n:'9 a 6 meses antes', de:-10, ate:-6, t:[['Escolher e encomendar o vestido, contar com 3 provas','nva'],['Fechar catering, menu e bebidas','esp'],['Contratar animação, DJ ou banda','ani'],['Fechar decoração, flores e bolo','dec']] },
  { n:'5 a 3 meses antes', de:-6, ate:-3, t:[['Enviar os convites e abrir o mapa de confirmações','pap'],['Comprar as alianças e o fato do noivo','nvo'],['Marcar prova de cabelo e maquilhagem','nva'],['Tratar de transporte e alojamento','trn']] },
  { n:'2 meses a 1 mês antes', de:-3, ate:-1, t:[['Fechar a lista definitiva de convidados'],['Fazer o plano de mesas e a papelaria do dia'],['Prova de menu e reunião de horários com os fornecedores'],['Confirmar pagamentos finais e valores em falta']] },
  { n:'Última semana', de:-1, ate:0, t:[['Enviar o horário final a todos os fornecedores'],['Preparar envelopes de pagamento e gorjetas'],['Confirmar número final de pessoas ao catering'],['Separar documentos, alianças e mala do dia seguinte']] },
];
const MOMENTOS = ['Preparativos da noiva','Preparativos do noivo','Chegada da equipa de fotografia e vídeo','Saída de casa','Chegada à cerimónia','Início da cerimónia','Fim da cerimónia e cumprimentos','Fotografias de grupo','Sessão de casal','Chegada dos convidados ao espaço','Cocktail de boas-vindas','Entrada dos noivos na sala','Início do jantar','Discursos','Corte do bolo','Primeira dança','Abertura da pista','Ceia ou late night','Fim da festa'];

const REGRAS = [
  ['Primeiro o número de convidados, depois tudo o resto','Cada pessoa a mais multiplica catering, bebidas, bolo, lembranças e mesas. Fechem a lista antes de fechar o resto.'],
  ['Reservem 10% para imprevistos','Há sempre extras: taxas, horas suplementares, transporte, alterações de última hora. Se não usarem, fica para a lua de mel.'],
  ['Paguem por prioridade, não por ordem de chegada','Fechem primeiro o que só existe uma vez e esgota cedo: espaço, catering, fotografia e vídeo. O acessório decide-se com o dinheiro que sobra.'],
];
const GLOSSARIO = [
  ['Álbum fine art','Álbum de impressão premium com páginas rígidas. Costuma ser um extra ao pacote base.'],
  ['Caução','Valor deixado como garantia do espaço, devolvido depois do evento se não houver danos.'],
  ['Chave na mão','Proposta que inclui tudo num só valor. Confirmem sempre o que fica de fora.'],
  ['Content creator','Profissional que capta conteúdo vertical em tempo real para redes sociais.'],
  ['Copo de água','O convívio e a refeição depois da cerimónia. Em Portugal é o grosso da despesa.'],
  ['Fundo de imprevistos','Reserva de cerca de 10% do orçamento que só se toca no mês final.'],
  ['Guião do dia','Documento com os horários de cada momento, partilhado com todos os fornecedores.'],
  ['Horas suplementares','Valor por cada hora além do contratado. É o extra mais comum na fatura final.'],
  ['Menu de fornecedor','Refeição dos fotógrafos, DJ e equipa. Costuma ser mais barata, mas conta na fatura.'],
  ['Planta de mesas','Distribuição dos convidados pelas mesas. Fecha-se no último mês, depois das confirmações.'],
  ['Pré-wedding','Sessão de fotografia e vídeo antes do casamento, para o convite ou para o vídeo final.'],
  ['Preço por pessoa','Valor cobrado pelo catering por cada convidado. Multiplica-se pelo número final confirmado.'],
  ['RSVP','Confirmação de presença pedida no convite. Sem RSVP fechado não há número final para o catering.'],
  ['Same Day Edit','Vídeo do próprio dia, editado durante a festa e exibido aos convidados nessa noite.'],
  ['Save the date','Aviso enviado com muita antecedência para reservarem a data, antes do convite oficial.'],
  ['Sinal','Valor pago na reserva para garantir a data. Regra geral não é devolvido se desistirem.'],
  ['Taxa de corte de bolo','Valor cobrado pelo espaço para servir um bolo que não foi comprado lá.'],
  ['Taxa de rolha','Valor cobrado pelo espaço quando levam bebidas próprias em vez das da casa.'],
  ['Trash the dress','Sessão feita depois do casamento, com o vestido, em cenário livre.'],
  ['Wedding planner','Acompanha o processo todo. Diferente da coordenação de dia, que só gere o próprio dia.'],
];

/* Estado vazio e exemplo fictício */
const vazio = () => ({ v:1, demo:false, casal:{a:'',b:'',data:'',local:'',pessoas:null,orc:null}, r:{}, proprias:{}, g:[], mesas:6, cap:10, feitas:{}, minhas:[], guiao:MOMENTOS.map(m=>({h:'',m,r:'',l:''})), resp:{}, staff:[], ementa:{}, comp:[], notas:[], rasc:'' });
const exemplo = () => {
  const s = vazio(), P=(d,v,ok)=>({d,v,ok:!!ok});
  s.demo = true;
  s.casal = {a:'Ana',b:'Miguel',data:'2027-09-18',local:'Palmela',pessoas:110,orc:28000};
  s.r = {
    'esp.0':{est:2500,real:2600,forn:'Quinta (exemplo)',cont:'',pag:[P('2026-09-20',780,1),P('2027-03-15',910),P('2027-09-10',910)]},
    'esp.1':{est:80,real:82,forn:'Catering da quinta (exemplo)',pag:[P('2026-10-05',2500,1),P('2027-04-15',3000),P('2027-09-10',3520)]},
    'esp.2':{est:350}, 'esp.3':{na:true}, 'esp.4':{est:4},
    'cer.0':{est:200}, 'cer.1':{est:150}, 'cer.2':{na:true}, 'cer.3':{est:650},
    'fv.0':{est:1800,real:1800,forn:'RL Photo Video',cont:'912 923 768',pag:[P('2026-10-12',500,1),P('2027-05-18',650),P('2027-09-11',650)]},
    'fv.1':{est:1700,real:1700,forn:'RL Photo Video',cont:'912 923 768',pag:[P('2026-10-12',400,1),P('2027-05-18',650),P('2027-09-11',650)]},
    'fv.5':{na:true},
    'nva.0':{est:1200,real:1290,forn:'Atelier (exemplo)',pag:[P('2026-12-05',390,1),P('2027-06-30',900)]},
    'nva.3':{est:110}, 'nva.8':{est:120}, 'nva.9':{est:110}, 'nva.11':{est:90},
    'nvo.0':{est:480}, 'nvo.3':{est:110},
    'dec.0':{est:450}, 'dec.1':{est:780}, 'dec.4':{est:300},
    'ani.0':{est:850,real:850,forn:'DJ (exemplo)',pag:[P('2026-12-28',250),P('2027-09-17',600)]}, 'ani.2':{est:350},
    'bol.0':{est:420}, 'pap.1':{est:240}, 'pap.6':{est:2}, 'trn.0':{est:250}, 'log.5':{est:150},
    'imp.0':{est:1600}, 'ext.6':{est:3200},
  };
  let i=0; const G=(n,a,c,e,m,x='')=>s.g.push({id:'g'+(++i),n,a,c,e,m,x,t:''});
  G('Pais da Ana',2,0,'sim','Pais');G('Pais do Miguel',2,0,'sim','Pais');G('Avó Rosa',1,0,'sim','Pais','Mobilidade reduzida');
  G('Família Marques',4,2,'sim','1');G('Tios de Setúbal',2,1,'sim','1','Sem glúten (1)');
  G('Família Ferreira',4,1,'env','');G('Primos do Porto',5,0,'env','');
  G('Amigos da faculdade',8,0,'sim','2');s.g[s.g.length-1].veg=2;G('Equipa do trabalho',6,0,'env','');
  G('Vizinhos',2,0,'nao','');G('Padrinhos',4,1,'sim','3');G('Madrinhas e pares',4,0,'sim','3');
  G('Tia Lurdes',1,0,'por','');G('Amigos de Lisboa',6,2,'por','');
  s.feitas = {'0.0':1,'0.1':1,'0.2':1,'0.3':1,'1.0':1};
  s.minhas = [{id:'m1',t:'Visita técnica à quinta com o DJ',d:'2027-01-16',ok:false}];
  const H=['10:30','11:00','11:15','14:30','14:50','15:00','16:00','16:20','16:45','17:00','17:00','19:00','19:20','21:00','23:00','23:20','23:30','01:30','04:00'];
  s.guiao.forEach((g,k)=>g.h=H[k]);
  s.staff=[{id:'s1',n:'Fotografia e vídeo',q:2},{id:'s2',n:'DJ',q:1}];
  s.ementa={entrada:'Folhado de queijo de cabra com mel',peixe:'Bacalhau com broa',carne:'Lombo de novilho com batata gratinada',massa:'Pão de ló',recheio:'Doce de ovos, Frutos vermelhos'};
  s.musicas={m:{ent2:'A Thousand Years, The Piano Guys',saida:'Signed, Sealed, Delivered, Stevie Wonder',cocktail:'Bossa nova e jazz',sala:'Can\'t Stop the Feeling!, Justin Timberlake',danca:'Perfect, Ed Sheeran (versão acústica)',ultima:'Angels, Robbie Williams'},x:[],
    sim:[{id:'ms1',t:'September, Earth, Wind & Fire'},{id:'ms2',t:'Dancing Queen, ABBA'},{id:'ms3',t:'A Minha Casinha, Xutos & Pontapés'}],nao:[{id:'mn1',t:'Músicas com coreografia'},{id:'mn2',t:'Heavy metal'}],
    notas:'Anos 80 e 90 no início da festa, música portuguesa depois da meia-noite.',lista:''};
  s.comp=[{id:'c1',n:'DJ',r:'ani.0',esc:'p1',p:[
    {id:'p1',f:'DJ (exemplo)',v:850,s:['Som e colunas','Luz de pista','6 horas de festa','Microfone sem fios'],x:''},
    {id:'p2',f:'Som e Festa (exemplo)',v:1150,s:['Som e colunas','Luz de pista','8 horas de festa','Microfone sem fios','Música da cerimónia','Fumo baixo na primeira dança'],x:'Hora extra a 120 €'},
    {id:'p3',f:'DJ Lisboa (exemplo)',v:780,s:['Som e colunas','5 horas de festa'],x:'Luz de pista à parte, 150 €'}]}];
  s.notas=[{id:'n1',t:'Perguntar à quinta: hora limite da música, taxa de rolha e plano B para chuva.',q:'2026-12-10T21:15:00'}];
  return s;
};
