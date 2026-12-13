// One page per search people make ("foto de formatura", "foto para advogados"...). Each one is written for its
// own audience, and the options listed are the real ones the studio offers for that occasion.

export type Faq = [question: string, answer: string]

export type Landing = {
  slug: string
  /** Studio occasion this page opens with, and whose example photos it shows. */
  occasion: string
  /** Short name for links and breadcrumbs. */
  name: string
  /** <title>, up to ~60 characters. */
  title: string
  /** Meta description, up to ~155 characters. */
  description: string
  h1: string
  lead: string
  uses: string[]
  backgrounds: string[]
  outfits: string[]
  expressions: string[]
  tips: string[]
  faq: Faq[]
}

const PRICE_FAQ: Faq = [
  'Quanto custa?',
  'A primeira foto é grátis para toda conta nova, depois de confirmar o e-mail. Depois, cada foto usa 1 crédito: 5 fotos por R$ 10 ou 10 fotos por R$ 15, pagos por Pix. Os créditos não vencem.',
]

const PRIVACY_FAQ: Faq = [
  'O que acontece com as minhas selfies?',
  'Elas são usadas só para gerar as fotos e não ficam guardadas. As fotos prontas ficam disponíveis por 48 horas para você baixar e depois são apagadas.',
]

export const LANDINGS: Landing[] = [
  {
    slug: 'foto-de-formatura',
    occasion: 'formatura',
    name: 'Foto de formatura',
    title: 'Foto de formatura com IA a partir de uma selfie | Retratto',
    description:
      'Foto de formatura de beca e faixa feita por IA a partir da sua selfie. Escolha a cor da faixa e o cenário. Pronta em segundos, a primeira é grátis.',
    h1: 'Foto de formatura com IA, a partir de uma selfie',
    lead: 'Vista a beca sem sair de casa: envie uma selfie e receba a sua foto de formatura com faixa na cor do seu curso, no salão, na biblioteca ou ao ar livre.',
    uses: [
      'Convite e lembrança de formatura',
      'Post de conquista no Instagram e no LinkedIn',
      'Presente para a família e quadro em casa',
      'Quem perdeu a sessão de fotos da turma ou se formou a distância',
    ],
    backgrounds: ['Salão de formatura', 'Fundo escuro', 'Ao ar livre', 'Biblioteca'],
    outfits: ['Beca com faixa vermelha', 'Faixa azul', 'Faixa verde', 'Faixa amarela', 'Faixa roxa', 'Faixa branca'],
    expressions: ['Sorriso aberto', 'Sorriso leve'],
    tips: [
      'Escolha a cor da faixa do seu curso: vermelha para Direito, verde para Saúde, azul para Exatas e Engenharias, por exemplo.',
      'Use uma selfie de frente, com o rosto inteiro e boa luz. Duas ou três selfies em ângulos diferentes deixam a foto mais parecida com você.',
      'Gere duas versões com fundos diferentes e fique com a sua preferida.',
    ],
    faq: [
      [
        'Posso escolher a cor da faixa?',
        'Sim. Há faixas vermelha, azul, verde, amarela, roxa e branca. Escolha a do seu curso ou a que combina com você.',
      ],
      [
        'Serve como foto oficial da formatura?',
        'É uma foto para guardar, compartilhar e presentear. Se a sua instituição exigir foto com regras próprias para documentos, confira as exigências antes.',
      ],
      ['Preciso alugar a beca?', 'Não. A beca, a faixa e o cenário são criados pela IA. Você só precisa de uma selfie.'],
      PRICE_FAQ,
      PRIVACY_FAQ,
    ],
  },
  {
    slug: 'foto-para-linkedin',
    occasion: 'linkedin',
    name: 'Foto para LinkedIn',
    title: 'Foto para LinkedIn profissional com IA | Retratto',
    description:
      'Foto de perfil para LinkedIn com cara de estúdio, feita por IA a partir de uma selfie. Blazer, camisa ou terno, fundo neutro ou escritório. A primeira é grátis.',
    h1: 'Foto profissional para o LinkedIn, feita a partir de uma selfie',
    lead: 'Perfis com foto profissional passam mais confiança para recrutadores e clientes. Envie uma selfie e receba um retrato de estúdio, com roupa e fundo de escritório.',
    uses: ['Foto de perfil do LinkedIn', 'Currículo e portfólio', 'Assinatura de e-mail', 'Perfil em sites de vagas'],
    backgrounds: ['Cinza de estúdio', 'Escritório', 'Azul', 'Branco', 'Cidade', 'Biblioteca', 'Parede de tijolos'],
    outfits: ['Blazer', 'Terno', 'Camisa social', 'Blusa social', 'Suéter'],
    expressions: ['Sorriso leve', 'Sorriso aberto', 'Sério'],
    tips: [
      'Prefira o fundo cinza ou o de escritório: são os mais discretos para recrutadores.',
      'O sorriso leve costuma funcionar melhor em perfis profissionais.',
      'Use a mesma foto no LinkedIn, no currículo e no e-mail para ser reconhecido com facilidade.',
    ],
    faq: [
      [
        'A foto fica parecida comigo?',
        'A IA mantém seus traços, tom de pele, cabelo e barba. Selfies de frente e com boa luz dão o melhor resultado.',
      ],
      ['Qual o tamanho ideal para o LinkedIn?', 'A foto sai em alta resolução e no formato retrato, que se ajusta bem ao recorte redondo do LinkedIn.'],
      PRICE_FAQ,
      PRIVACY_FAQ,
    ],
  },
  {
    slug: 'foto-para-curriculo',
    occasion: 'linkedin',
    name: 'Foto para currículo',
    title: 'Foto para currículo profissional com IA | Retratto',
    description:
      'Foto para currículo com roupa social e fundo neutro, criada por IA a partir da sua selfie. Pronta em segundos para colocar no CV. Teste grátis.',
    h1: 'Foto para currículo, pronta em segundos',
    lead: 'Uma boa foto no currículo mostra cuidado. Envie uma selfie e receba uma foto com roupa social e fundo neutro, sem precisar ir a um estúdio.',
    uses: ['Currículo em PDF ou Word', 'Cadastro em sites de vagas', 'Perfil no LinkedIn', 'Processos seletivos e estágios'],
    backgrounds: ['Cinza de estúdio', 'Branco', 'Azul', 'Escritório'],
    outfits: ['Blazer', 'Terno', 'Camisa social', 'Blusa social', 'Suéter'],
    expressions: ['Sorriso leve', 'Sorriso aberto', 'Sério'],
    tips: [
      'Para currículo, fundos lisos (cinza, branco ou azul) são os mais seguros.',
      'Escolha a roupa que você usaria na entrevista para a vaga.',
      'Se o currículo pede foto pequena, use a opção Foto 3x4, que é enquadrada só no rosto e nos ombros.',
    ],
    faq: [
      [
        'Devo colocar foto no currículo?',
        'Não é obrigatório no Brasil, mas muitas áreas valorizam, principalmente atendimento, vendas e cargos de contato com clientes. Se colocar, use uma foto profissional.',
      ],
      ['Qual roupa usar na foto do currículo?', 'A mesma que você usaria na entrevista. Blazer ou camisa social funcionam para quase todas as áreas.'],
      PRICE_FAQ,
      PRIVACY_FAQ,
    ],
  },
  {
    slug: 'foto-3x4',
    occasion: '3x4',
    name: 'Foto 3x4',
    title: 'Foto 3x4 online com IA para currículo e crachá | Retratto',
    description:
      'Foto 3x4 com fundo branco feita por IA a partir de uma selfie, para currículo, crachá e cadastros. Sem sair de casa. A primeira foto é grátis.',
    h1: 'Foto 3x4 online, com fundo branco, a partir de uma selfie',
    lead: 'Precisa de uma 3x4 para o crachá, a matrícula ou o currículo? Envie uma selfie e receba a foto enquadrada, de frente e com fundo branco.',
    uses: ['Crachá da empresa', 'Matrícula em escola, curso e academia', 'Currículo', 'Cadastros e carteirinhas'],
    backgrounds: ['Branco'],
    outfits: ['Camiseta', 'Camisa social', 'Blazer', 'Blusa social'],
    expressions: ['Neutro', 'Sorriso leve'],
    tips: [
      'Tire a selfie de frente, sem óculos escuros, boné ou filtros.',
      'Para cadastros mais formais, prefira a expressão neutra.',
      'Na hora de imprimir, ajuste o tamanho para 3 cm por 4 cm.',
    ],
    faq: [
      [
        'Serve para RG, CNH ou passaporte?',
        'Não. Documentos oficiais pedem a foto tirada pelo próprio órgão ou seguem regras específicas. A nossa 3x4 é para currículo, crachá, matrículas e cadastros.',
      ],
      ['Como imprimir no tamanho 3x4?', 'Baixe a foto e, na impressão, ajuste para 3 cm de largura por 4 cm de altura. Muitas gráficas e farmácias imprimem a partir do celular.'],
      PRICE_FAQ,
      PRIVACY_FAQ,
    ],
  },
  {
    slug: 'foto-de-perfil',
    occasion: 'casual',
    name: 'Foto de perfil',
    title: 'Foto de perfil bonita para redes sociais com IA | Retratto',
    description:
      'Foto de perfil natural para Instagram, WhatsApp e sites, criada por IA a partir da sua selfie. Café, cidade ou ao ar livre. A primeira é grátis.',
    h1: 'Foto de perfil bonita e natural, a partir de uma selfie',
    lead: 'Nem toda foto precisa ser de terno. Envie uma selfie e receba um retrato descontraído, com cara de foto tirada por um amigo fotógrafo.',
    uses: ['Instagram, WhatsApp e Facebook', 'Perfil em apps e comunidades', 'Página "sobre" do seu site', 'Perfil de autônomo e freelancer'],
    backgrounds: ['Café', 'Ao ar livre', 'Cidade', 'Parede de tijolos'],
    outfits: ['Camisa de linho', 'Camiseta', 'Jaqueta jeans', 'Suéter', 'Camisa social'],
    expressions: ['Sorriso aberto', 'Sorriso leve'],
    tips: [
      'O sorriso aberto deixa a foto mais simpática em redes sociais.',
      'Fundos ao ar livre e de café dão um ar leve e natural.',
      'Use o botão Aleatório para descobrir combinações que você não pensaria.',
    ],
    faq: [
      ['A foto parece feita por IA?', 'A ideia é parecer uma foto real, com luz natural e o seu rosto. Selfies nítidas e de frente dão o resultado mais natural.'],
      PRICE_FAQ,
      PRIVACY_FAQ,
    ],
  },
  {
    slug: 'retrato-de-estudio',
    occasion: 'estudio',
    name: 'Retrato de estúdio',
    title: 'Retrato de estúdio com IA, com cara de revista | Retratto',
    description:
      'Retrato de estúdio com luz de revista feito por IA a partir de uma selfie. Fundo escuro, cinza ou colorido. Ideal para bio, imprensa e portfólio.',
    h1: 'Retrato de estúdio com cara de revista, a partir de uma selfie',
    lead: 'Luz de estúdio, fundo limpo e enquadramento de editorial. Envie uma selfie e receba um retrato marcante para a sua bio, imprensa ou portfólio.',
    uses: ['Bio de imprensa e mídia kit', 'Portfólio e site pessoal', 'Capa de perfil e materiais de divulgação', 'Apresentações e eventos'],
    backgrounds: ['Escuro', 'Cinza de estúdio', 'Azul', 'Branco'],
    outfits: ['Gola alta', 'Terno', 'Blazer', 'Camiseta', 'Blusa social'],
    expressions: ['Sério', 'Sorriso leve'],
    tips: [
      'O fundo escuro com gola alta é a combinação mais "revista".',
      'A expressão séria funciona bem em retratos de estúdio.',
      'Para materiais claros, prefira o fundo branco ou cinza.',
    ],
    faq: [
      ['Qual a diferença para a foto de LinkedIn?', 'O retrato de estúdio tem luz mais dramática e um ar editorial. A de LinkedIn é mais neutra e corporativa.'],
      PRICE_FAQ,
      PRIVACY_FAQ,
    ],
  },
  {
    slug: 'foto-profissional-para-saude',
    occasion: 'saude',
    name: 'Foto para profissionais de saúde',
    title: 'Foto profissional para médicos, dentistas e psicólogos | Retratto',
    description:
      'Foto de jaleco para médicos, dentistas, psicólogos e nutricionistas, feita por IA a partir de uma selfie. Para Doctoralia, Instagram e site. Teste grátis.',
    h1: 'Foto profissional de jaleco para a área da saúde',
    lead: 'Pacientes escolhem quem transmite confiança. Envie uma selfie e receba uma foto de jaleco ou pijama cirúrgico, no consultório ou com fundo neutro.',
    uses: ['Perfil em Doctoralia, BoaConsulta e planos de saúde', 'Instagram profissional', 'Site da clínica ou do consultório', 'Cartão de visita e receituário'],
    backgrounds: ['Consultório', 'Branco', 'Cinza de estúdio', 'Azul'],
    outfits: ['Jaleco', 'Pijama cirúrgico'],
    expressions: ['Sorriso aberto', 'Sorriso leve'],
    tips: [
      'O consultório ao fundo deixa claro o seu trabalho logo na primeira olhada.',
      'O sorriso aberto passa acolhimento, algo que pacientes valorizam.',
      'Para sites de agendamento, use fundo neutro: ele combina com qualquer layout.',
    ],
    faq: [
      ['Para quais profissões serve?', 'Médicos, dentistas, psicólogos, nutricionistas, fisioterapeutas, enfermeiros, veterinários e outros profissionais de saúde.'],
      PRICE_FAQ,
      PRIVACY_FAQ,
    ],
  },
  {
    slug: 'foto-para-advogados',
    occasion: 'advocacia',
    name: 'Foto para advogados',
    title: 'Foto profissional para advogados com IA | Retratto',
    description:
      'Foto para advogados, contadores e consultores, com terno e biblioteca jurídica, feita por IA a partir de uma selfie. Para site, OAB e LinkedIn.',
    h1: 'Foto profissional para advogados, contadores e consultores',
    lead: 'Na advocacia, a primeira impressão conta. Envie uma selfie e receba uma foto de terno ou blazer, com biblioteca jurídica, escritório ou sala de reunião ao fundo.',
    uses: ['Site do escritório e página da equipe', 'LinkedIn e perfis jurídicos', 'Artigos, palestras e imprensa', 'Cartão de visita'],
    backgrounds: ['Biblioteca jurídica', 'Escritório', 'Sala de reunião', 'Cinza de estúdio'],
    outfits: ['Terno', 'Blazer', 'Camisa social'],
    expressions: ['Sorriso leve', 'Sério'],
    tips: [
      'A biblioteca jurídica é o cenário clássico de escritórios de advocacia.',
      'Para a página da equipe, gere todos com o mesmo fundo e mantenha o padrão visual.',
      'A expressão séria passa autoridade; o sorriso leve, proximidade.',
    ],
    faq: [
      ['Dá para padronizar as fotos de toda a equipe?', 'Sim. Cada pessoa envia a sua selfie e escolhe o mesmo fundo e a mesma roupa, e as fotos saem no mesmo estilo.'],
      PRICE_FAQ,
      PRIVACY_FAQ,
    ],
  },
  {
    slug: 'foto-para-corretor-de-imoveis',
    occasion: 'imoveis',
    name: 'Foto para corretor de imóveis',
    title: 'Foto para corretor de imóveis com IA | Retratto',
    description:
      'Foto profissional para corretores de imóveis, para portais, anúncios e redes sociais. Feita por IA a partir de uma selfie, em segundos. A primeira é grátis.',
    h1: 'Foto profissional para corretores de imóveis',
    lead: 'Quem compra um imóvel quer saber com quem está falando. Envie uma selfie e receba uma foto simpática, com apartamento, prédio ou cidade ao fundo.',
    uses: ['Perfil em ZAP, VivaReal, OLX e portais', 'Anúncios e placas', 'Instagram e WhatsApp Business', 'Site da imobiliária'],
    backgrounds: ['Apartamento', 'Fachada de prédio', 'Cidade', 'Ao ar livre'],
    outfits: ['Blazer', 'Camisa social', 'Camisa polo'],
    expressions: ['Sorriso aberto', 'Sorriso leve'],
    tips: [
      'O apartamento ao fundo mostra o seu trabalho sem precisar de legenda.',
      'O sorriso aberto aproxima: corretor simpático é corretor lembrado.',
      'Use a mesma foto em todos os portais para o cliente reconhecer você.',
    ],
    faq: [['Serve para o CRECI?', 'Para o registro oficial, siga as regras do seu conselho. A nossa foto é para portais, anúncios, redes e materiais de divulgação.'], PRICE_FAQ, PRIVACY_FAQ],
  },
  {
    slug: 'foto-profissional-para-beleza',
    occasion: 'beleza',
    name: 'Foto para profissionais da beleza',
    title: 'Foto profissional para cabeleireiros e esteticistas | Retratto',
    description:
      'Foto profissional para cabeleireiros, maquiadores e esteticistas, no salão ou com espelho iluminado. Feita por IA a partir de uma selfie. Teste grátis.',
    h1: 'Foto profissional para cabeleireiros, maquiadores e esteticistas',
    lead: 'No mundo da beleza, a sua imagem é o seu cartão de visita. Envie uma selfie e receba uma foto no salão, com espelho iluminado ou parede clara.',
    uses: ['Instagram do salão e perfil profissional', 'Agendamento online e WhatsApp Business', 'Cartão de visita e tabela de preços', 'Site e Google Meu Negócio'],
    backgrounds: ['Salão', 'Espelho iluminado', 'Parede clara'],
    outfits: ['Avental de salão', 'Jaleco de estética', 'Blusa social'],
    expressions: ['Sorriso aberto', 'Sorriso leve'],
    tips: [
      'O espelho iluminado é o cenário preferido de maquiadores.',
      'Esteticistas costumam escolher jaleco com parede clara: passa limpeza e cuidado.',
      'Gere mais de uma versão para variar as postagens do Instagram.',
    ],
    faq: [['Para quais profissões serve?', 'Cabeleireiros, barbeiros, maquiadores, manicures, designers de sobrancelha, esteticistas e outros profissionais de beleza.'], PRICE_FAQ, PRIVACY_FAQ],
  },
  {
    slug: 'foto-para-palestrante',
    occasion: 'palestra',
    name: 'Foto para palestrantes',
    title: 'Foto para palestrante, bio de evento e livro | Retratto',
    description:
      'Foto para palestrantes e autores: bio de evento, capa e orelha de livro. Palco, estante ou fundo escuro. Feita por IA a partir de uma selfie.',
    h1: 'Foto para palestrantes e autores',
    lead: 'Eventos e editoras sempre pedem uma foto. Envie uma selfie e receba um retrato no palco, com estante de livros ou fundo escuro, pronto para a bio.',
    uses: ['Bio e divulgação de eventos', 'Capa e orelha de livro', 'Site pessoal e mídia kit', 'Posts de anúncio de palestra'],
    backgrounds: ['Palco', 'Estante de livros', 'Escuro', 'Cinza de estúdio'],
    outfits: ['Blazer', 'Gola alta', 'Camisa social'],
    expressions: ['Sorriso leve', 'Sorriso aberto', 'Sério'],
    tips: [
      'O palco ao fundo deixa claro que você é palestrante.',
      'Para a orelha de livro, a estante de livros é a escolha clássica.',
      'Tenha uma versão de fundo escuro: ela se destaca em cartazes coloridos.',
    ],
    faq: [['Posso usar na capa do meu livro?', 'Sim, a foto é sua para usar em materiais de divulgação, capas e sites.'], PRICE_FAQ, PRIVACY_FAQ],
  },
  {
    slug: 'foto-profissional-para-tecnologia',
    occasion: 'tecnologia',
    name: 'Foto para quem trabalha com tecnologia',
    title: 'Foto profissional para devs e designers com IA | Retratto',
    description:
      'Foto de perfil para desenvolvedores, designers e gente de startup, com escritório tech ao fundo. Para LinkedIn e GitHub. Feita por IA a partir de uma selfie.',
    h1: 'Foto profissional para devs, designers e gente de startup',
    lead: 'Em tecnologia, ninguém precisa de terno. Envie uma selfie e receba uma foto de camiseta ou moletom, com escritório de startup ou tijolinho ao fundo.',
    uses: ['LinkedIn e GitHub', 'Página do time no site da empresa', 'Palestras e meetups', 'Perfil no Slack, Notion e Discord'],
    backgrounds: ['Escritório de startup', 'Parede de tijolos', 'Cinza de estúdio'],
    outfits: ['Camiseta', 'Moletom', 'Camisa social'],
    expressions: ['Sorriso aberto', 'Sorriso leve'],
    tips: [
      'O escritório de startup combina com vagas de tecnologia no LinkedIn.',
      'Para a página do time, padronize o fundo de todo mundo.',
      'Camiseta lisa fica melhor que estampada em foto de perfil.',
    ],
    faq: [['Dá para fazer as fotos do time inteiro?', 'Sim. Cada pessoa cria a sua conta e escolhe o mesmo fundo e a mesma roupa para manter o padrão.'], PRICE_FAQ, PRIVACY_FAQ],
  },
  {
    slug: 'foto-para-chef-de-cozinha',
    occasion: 'gastronomia',
    name: 'Foto para chefs e confeiteiros',
    title: 'Foto para chef de cozinha e confeiteiro com IA | Retratto',
    description:
      'Foto profissional para chefs, confeiteiros e donos de restaurante, de dólmã ou avental, na cozinha ou na padaria. Feita por IA a partir de uma selfie.',
    h1: 'Foto profissional para chefs, confeiteiros e donos de restaurante',
    lead: 'O cliente gosta de conhecer quem cozinha. Envie uma selfie e receba uma foto de dólmã ou avental, na cozinha profissional ou na padaria.',
    uses: ['iFood, cardápio e delivery', 'Instagram do restaurante ou da confeitaria', 'Site e Google Meu Negócio', 'Cursos e aulas de culinária'],
    backgrounds: ['Cozinha profissional', 'Padaria', 'Escuro'],
    outfits: ['Dólmã', 'Avental de cozinha'],
    expressions: ['Sorriso aberto', 'Sorriso leve'],
    tips: [
      'Dólmã na cozinha profissional é o visual clássico de chef.',
      'Confeiteiros costumam preferir avental com a padaria ao fundo.',
      'O fundo escuro destaca você em cardápios e banners.',
    ],
    faq: [['Para quem é?', 'Chefs, cozinheiros, confeiteiros, padeiros, donos de restaurante, food trucks e quem dá aulas de culinária.'], PRICE_FAQ, PRIVACY_FAQ],
  },
  {
    slug: 'foto-para-professores',
    occasion: 'educacao',
    name: 'Foto para professores',
    title: 'Foto profissional para professores com IA | Retratto',
    description:
      'Foto para professores, tutores e pesquisadores: sala de aula, biblioteca ou estante. Para Lattes, cursos online e redes. Feita por IA a partir de uma selfie.',
    h1: 'Foto profissional para professores, tutores e pesquisadores',
    lead: 'Alunos confiam em quem conhecem. Envie uma selfie e receba uma foto na sala de aula, na biblioteca ou com estante de livros ao fundo.',
    uses: ['Plataformas de cursos online', 'Currículo Lattes e sites acadêmicos', 'Página do professor na escola', 'Redes sociais e materiais de aula'],
    backgrounds: ['Sala de aula', 'Biblioteca', 'Estante de livros', 'Ao ar livre'],
    outfits: ['Blazer', 'Camisa social', 'Suéter', 'Blusa social'],
    expressions: ['Sorriso aberto', 'Sorriso leve'],
    tips: [
      'A sala de aula ao fundo funciona muito bem em plataformas de cursos.',
      'Para o Lattes e eventos acadêmicos, prefira a estante ou a biblioteca.',
      'Um sorriso aberto deixa a apresentação do curso mais acolhedora.',
    ],
    faq: [['Para quem é?', 'Professores de escola e faculdade, tutores, criadores de cursos online, pesquisadores e palestrantes acadêmicos.'], PRICE_FAQ, PRIVACY_FAQ],
  },
  {
    slug: 'foto-para-personal-trainer',
    occasion: 'fitness',
    name: 'Foto para personal trainer',
    title: 'Foto para personal trainer e nutricionista com IA | Retratto',
    description:
      'Foto profissional para personal trainers, nutricionistas e atletas, na academia ou ao ar livre. Feita por IA a partir de uma selfie. A primeira é grátis.',
    h1: 'Foto profissional para personal trainers, nutricionistas e atletas',
    lead: 'Quem contrata um personal quer ver energia. Envie uma selfie e receba uma foto de roupa esportiva, na academia ou ao ar livre.',
    uses: ['Instagram e WhatsApp Business', 'Apps de treino e consultoria online', 'Site e materiais de divulgação', 'Perfil em academias e estúdios'],
    backgrounds: ['Academia', 'Ao ar livre', 'Cinza de estúdio'],
    outfits: ['Roupa esportiva', 'Jaqueta esportiva'],
    expressions: ['Sorriso aberto', 'Sério'],
    tips: [
      'A academia ao fundo mostra o seu trabalho na primeira olhada.',
      'Ao ar livre combina com corrida, funcional e treinos em parque.',
      'O sorriso aberto passa energia e motivação.',
    ],
    faq: [['Para quem é?', 'Personal trainers, nutricionistas, fisioterapeutas esportivos, professores de academia, instrutores de yoga e pilates e atletas.'], PRICE_FAQ, PRIVACY_FAQ],
  },
  {
    slug: 'foto-profissional-agro',
    occasion: 'agro',
    name: 'Foto para o agro',
    title: 'Foto profissional para produtores e agrônomos | Retratto',
    description:
      'Foto profissional para produtores rurais, agrônomos e técnicos do campo, na lavoura, na fazenda ou no curral. Feita por IA a partir de uma selfie.',
    h1: 'Foto profissional para produtores, agrônomos e técnicos do campo',
    lead: 'O agro também precisa de boa imagem. Envie uma selfie e receba uma foto de camisa xadrez, chapéu ou colete, na lavoura, na fazenda ou no curral.',
    uses: ['LinkedIn e currículo para o agronegócio', 'Instagram da fazenda ou da revenda', 'Feiras, eventos e palestras', 'Site e cartão de visita'],
    backgrounds: ['Lavoura', 'Fazenda', 'Curral'],
    outfits: ['Camisa xadrez', 'Camisa e chapéu', 'Colete de campo'],
    expressions: ['Sorriso aberto', 'Sorriso leve'],
    tips: [
      'A lavoura ao fundo é a escolha certa para agrônomos e consultores.',
      'Para pecuária, o curral deixa claro o seu ramo.',
      'O colete de campo combina com técnicos e consultores.',
    ],
    faq: [['Para quem é?', 'Produtores rurais, pecuaristas, agrônomos, veterinários do campo, técnicos agrícolas e vendedores de insumos.'], PRICE_FAQ, PRIVACY_FAQ],
  },
]

export const landingBySlug = (slug: string) => LANDINGS.find((l) => l.slug === slug)

// Pages shown first in short link lists (footer, related pages).
export const POPULAR = ['foto-de-formatura', 'foto-para-linkedin', 'foto-para-curriculo', 'foto-3x4', 'foto-de-perfil', 'foto-para-advogados']
