/* Dados de demonstração. As datas são relativas ao dia em que o protótipo é aberto,
   para que os prazos (RF16/RF17) sempre façam sentido na demonstração. */
(function (LP) {
  const DAY = 86400000;

  function daysAgo(n, hour) {
    const d = new Date();
    d.setHours(hour == null ? 10 : hour, 15, 0, 0);
    return new Date(d.getTime() - n * DAY).toISOString();
  }

  LP.DAY = DAY;
  LP.daysAgo = daysAgo;

  LP.CATEGORIAS = [
    { id: 'eletronicos', nome: 'Eletrônicos', cor: '#DDEBFF', tinta: '#2D5FA8' },
    { id: 'documentos', nome: 'Documentos', cor: '#FFF1D6', tinta: '#9A6512' },
    { id: 'roupas', nome: 'Roupas', cor: '#F6E3F3', tinta: '#8A3A80' },
    { id: 'garrafas', nome: 'Garrafas', cor: '#DDF4F1', tinta: '#1E7A70' },
    { id: 'material', nome: 'Material escolar', cor: '#E8F7D6', tinta: '#3C7A1E' },
    { id: 'outros', nome: 'Outros', cor: '#ECEFEA', tinta: '#4F5E53' }
  ];

  LP.CAT_PALETA = [
    { cor: '#DDEBFF', tinta: '#2D5FA8' },
    { cor: '#FFF1D6', tinta: '#9A6512' },
    { cor: '#F6E3F3', tinta: '#8A3A80' },
    { cor: '#DDF4F1', tinta: '#1E7A70' },
    { cor: '#E8F7D6', tinta: '#3C7A1E' },
    { cor: '#E5E7FF', tinta: '#3B429F' },
    { cor: '#FFE4E6', tinta: '#A62C46' }
  ];

  LP.LOCAIS_GRUPOS = [
    {
      grupo: 'Subsolo',
      locais: ['SB01', 'SB02 (CA)', 'Hall Subsolo (Ping-Pong)']
    },
    {
      grupo: 'Térreo',
      locais: ['Biblioteca', 'CI T06', 'CI T07', 'Aquário', 'Hall do CI', 'CI T03 (Auditório)']
    },
    {
      grupo: '1º andar',
      locais: [
        'CI 101', 'CI 102', 'CI 103', 'CI 104',
        'CI 105', 'CI 106', 'CI 107', 'CI 108'
      ]
    },
    {
      grupo: '2º andar',
      locais: ['2º andar']
    },
    {
      grupo: '3º andar',
      locais: ['CI 304', 'CI 306', 'CI 307', 'CI 308', 'CI 310']
    },
    {
      grupo: 'Áreas comuns e outros',
      locais: ['Escada', 'Área externa', 'Outro local']
    }
  ];

  LP.LOCAIS = LP.LOCAIS_GRUPOS.reduce(function (acc, g) {
    return acc.concat(g.locais);
  }, []);

  LP.CONFIG_PADRAO = {
    prazoDias: 90,
    horario: 'Segunda a sexta, 8h às 12h e 14h às 18h',
    localRetirada: 'Secretaria do CI, 1º andar',
    criterios: [
      'Documento com foto',
      'Nome marcado no item',
      'Descreveu um detalhe único',
      'Desbloqueou o aparelho'
    ],
    destinatarios: [],
    categorias: JSON.parse(JSON.stringify(LP.CATEGORIAS)),
    ultimaVerificacao: null
  };

  /* Contas da secretaria já cadastradas (perfil gestor, RF02). */
  LP.CONTAS_GESTOR = [
    { nome: 'Maria Fulana', email: 'secretaria@academico.ufpb.br', matricula: 'SIAPE 1234567', setor: 'Secretaria do CI', senha: 'secretaria' }
  ];

  LP.USUARIOS = {
    aluno: { nome: 'Gives Andrade', email: 'gives.andrade@academico.ufpb.br', matricula: '20240012345', perfil: 'usuario' },
    gestor: { nome: 'Maria Fulana', email: 'maria.fulana@academico.ufpb.br', matricula: 'SIAPE 1234567', perfil: 'gestor', setor: 'Secretaria do CI' }
  };

  function log(acao, de, para, quem, dias, hora) {
    return { acao: acao, de: de, para: para, quem: quem, em: daysAgo(dias, hora) };
  }

  /* status: disponivel | solicitado | devolvido | abandonado | destinado */
  LP.seedItens = function () {
    return [
      {
        id: 'LP-0042', nome: 'Garrafa verde Hyddra', categoria: 'garrafas',
        foto: 'temp/LeP_5.jpg',
        descricao: 'Garrafa térmica verde-musgo da marca Hyddra com tampa preta de rosca com alça e base protetora de silicone preta. Estava vazia.',
        local: 'Hall do CI', achadoEm: daysAgo(1, 9), entrada: daysAgo(1, 11),
        status: 'disponivel', cadastradoPor: { nome: 'Pedro Lima', matricula: '20230045678' },
        log: [log('Item cadastrado', null, 'Disponível', 'Pedro Lima', 1, 11)]
      },
      {
        id: 'LP-0041', nome: 'Mochila Tática de Calouro Betinha', categoria: 'outros',
        foto: 'temp/LeP_15.jpg',
        descricao: 'Mochila tática verde-oliva com corda enrolada no topo, garrafa metálica no bolso lateral e vários bottons de programação na frente (JS, React, GitHub, Python e outros).',
        local: 'CI 105', achadoEm: daysAgo(2, 14), entrada: daysAgo(2, 15),
        status: 'disponivel', cadastradoPor: { nome: 'Bruno Alves', matricula: '20230022110' },
        log: [log('Item cadastrado', null, 'Disponível', 'Bruno Alves', 2, 15)]
      },
      {
        id: 'LP-0040', nome: 'Carregador de celular HMASTON', categoria: 'eletronicos',
        foto: 'temp/LeP_6.jpg',
        descricao: 'Carregador de celular branco da marca H\'MASTON com cabo branco acoplado e selo da Anatel no plugue.',
        local: 'Biblioteca', achadoEm: daysAgo(3, 16), entrada: daysAgo(3, 17),
        status: 'solicitado', cadastradoPor: { nome: 'Maria Fulana', matricula: 'SIAPE 1234567' },
        solicitacao: { nome: 'Gives Andrade', matricula: '20240012345', email: 'gives.andrade@academico.ufpb.br', em: daysAgo(0, 8), estado: 'pendente' },
        log: [
          log('Item cadastrado', null, 'Disponível', 'Maria Fulana', 3, 17),
          log('Retirada solicitada', 'Disponível', 'Solicitado', 'Gives Andrade', 0, 8)
        ]
      },
      {
        id: 'LP-0039', nome: 'Carteira de estudante', categoria: 'documentos', sensivel: true,
        descricao: 'Carteira estudantil da UFPB dentro de uma capinha transparente. Para retirar, informe o nome completo impresso.',
        local: 'Aquário', achadoEm: daysAgo(4, 12), entrada: daysAgo(4, 13),
        status: 'disponivel', cadastradoPor: { nome: 'Lara Mendes', matricula: '20230011223' },
        log: [log('Item cadastrado', null, 'Disponível', 'Lara Mendes', 4, 13)]
      },
      {
        id: 'LP-0038', nome: 'Mochila do Pokémon de Veterano Sigma', categoria: 'outros',
        foto: 'temp/LeP_14.jpg',
        descricao: 'Mochila azul com detalhes e zíperes amarelos, estampa do Ash e Pikachu com logotipo Pokémon na frente e bolsos laterais telados.',
        local: 'SB02 (CA)', achadoEm: daysAgo(5, 11), entrada: daysAgo(5, 13),
        status: 'disponivel', cadastradoPor: { nome: 'Maria Fulana', matricula: 'SIAPE 1234567' },
        log: [log('Item cadastrado', null, 'Disponível', 'Maria Fulana', 5, 13)]
      },
      {
        id: 'LP-0037', nome: 'Controle de PS5 DualSense', categoria: 'eletronicos',
        foto: 'temp/LeP_1.jpg',
        descricao: 'Controle sem fio PlayStation 5 (DualSense) branco e preto, em bom estado.',
        local: 'Hall Subsolo (Ping-Pong)', achadoEm: daysAgo(6, 15), entrada: daysAgo(6, 16),
        status: 'disponivel', cadastradoPor: { nome: 'Maria Fulana', matricula: 'SIAPE 1234567' },
        log: [log('Item cadastrado', null, 'Disponível', 'Maria Fulana', 6, 16)]
      },
      {
        id: 'LP-0036', nome: 'Blusão preto com capuz', categoria: 'roupas',
        foto: 'temp/LeP_7.jpg',
        descricao: 'Blusão preto com capuz e estampa branca e vermelha nas costas (Linkin Park / Grande Prêmio de São Paulo).',
        local: 'CI T03 (Auditório)', achadoEm: daysAgo(9, 18), entrada: daysAgo(8, 9),
        status: 'disponivel', cadastradoPor: { nome: 'Maria Fulana', matricula: 'SIAPE 1234567' },
        log: [log('Item cadastrado', null, 'Disponível', 'Maria Fulana', 8, 9)]
      },
      {
        id: 'LP-0035', nome: 'Molho de chaves com chaveiro One Piece', categoria: 'outros',
        foto: 'temp/LeP_3.jpg',
        descricao: 'Molho de chaves com um chaveiro emborrachado vermelho com alça do anime One Piece e outro chaveiro preto em formato de controle.',
        local: 'Escada', achadoEm: daysAgo(12, 15), entrada: daysAgo(12, 16),
        status: 'solicitado', cadastradoPor: { nome: 'Caio Ferreira', matricula: '20230099887' },
        solicitacao: { nome: 'Ana Beatriz Costa', matricula: '20220054321', email: 'ana.costa@academico.ufpb.br', em: daysAgo(1, 14), estado: 'aprovada' },
        log: [
          log('Item cadastrado', null, 'Disponível', 'Caio Ferreira', 12, 16),
          log('Retirada solicitada', 'Disponível', 'Solicitado', 'Ana Beatriz Costa', 1, 14),
          log('Solicitação aprovada', 'Solicitado', 'Solicitado', 'Maria Fulana', 1, 15)
        ]
      },
      {
        id: 'LP-0034', nome: 'Mouse sem fio G903', categoria: 'eletronicos',
        foto: 'temp/LeP_4.jpg',
        descricao: 'Mouse gamer sem fio Logitech G903 Lightspeed preto, sem o receptor USB.',
        local: 'CI 306', achadoEm: daysAgo(16, 10), entrada: daysAgo(16, 11),
        status: 'solicitado', cadastradoPor: { nome: 'Maria Fulana', matricula: 'SIAPE 1234567' },
        solicitacao: { nome: 'Rafael Nunes', matricula: '20210076543', email: 'rafael.nunes@academico.ufpb.br', em: daysAgo(0, 10), estado: 'pendente' },
        log: [
          log('Item cadastrado', null, 'Disponível', 'Maria Fulana', 16, 11),
          log('Retirada solicitada', 'Disponível', 'Solicitado', 'Rafael Nunes', 0, 10)
        ]
      },
      {
        id: 'LP-0033', nome: 'Brinquedo Pokémon lagarto azul', categoria: 'outros',
        foto: 'temp/LeP_9.jpg',
        descricao: 'Miniatura colecionável do Pokémon Totodile feita em impressão 3D, azul-turquesa com detalhe amarelo no peito e olhos vermelhos.',
        local: '2º andar', achadoEm: daysAgo(24, 13), entrada: daysAgo(24, 15),
        status: 'disponivel', cadastradoPor: { nome: 'Maria Fulana', matricula: 'SIAPE 1234567' },
        log: [log('Item cadastrado', null, 'Disponível', 'Maria Fulana', 24, 15)]
      },
      {
        id: 'LP-0032', nome: 'Caderno de anotações Tilibra 80 folhas', categoria: 'material',
        foto: 'temp/LeP_2.jpg',
        descricao: 'Caderno de anotações Tilibra de 80 folhas com espiral branco, linha Neon Kori, capa branca com listras coloridas.',
        local: 'CI 108', achadoEm: daysAgo(85, 11), entrada: daysAgo(85, 12),
        status: 'disponivel', cadastradoPor: { nome: 'Júlia Prado', matricula: '20230033445' },
        log: [log('Item cadastrado', null, 'Disponível', 'Júlia Prado', 85, 12)]
      },
      {
        id: 'LP-0031', nome: 'Pasta cinza', categoria: 'material',
        foto: 'temp/LeP_10.jpg',
        descricao: 'Pasta plástica cinza fumê translúcida com abas e elástico preto para fechamento, formato A4.',
        local: 'CI T06', achadoEm: daysAgo(94, 15), entrada: daysAgo(94, 16),
        status: 'disponivel', cadastradoPor: { nome: 'Maria Fulana', matricula: 'SIAPE 1234567' },
        log: [log('Item cadastrado', null, 'Disponível', 'Maria Fulana', 94, 16)]
      },
      {
        id: 'LP-0030', nome: 'Fone de ouvido', categoria: 'eletronicos',
        foto: 'temp/LeP_8.jpg',
        descricao: 'Lado avulso de fone de ouvido intra-auricular sem fio preto da marca BEESEV, com borrachinha amarela e sem estojo.',
        local: 'SB01', achadoEm: daysAgo(99, 10), entrada: daysAgo(99, 11),
        status: 'disponivel', cadastradoPor: { nome: 'Maria Fulana', matricula: 'SIAPE 1234567' },
        log: [log('Item cadastrado', null, 'Disponível', 'Maria Fulana', 99, 11)]
      },
      {
        id: 'LP-0028', nome: 'Boné preto da marca Oracle', categoria: 'roupas',
        foto: 'temp/LeP_11.jpg',
        descricao: 'Boné preto de tecido com o logotipo "ORACLE" bordado em relevo preto na parte frontal, em bom estado.',
        local: 'Área externa', achadoEm: daysAgo(106, 17), entrada: daysAgo(106, 18),
        status: 'disponivel', cadastradoPor: { nome: 'Tiago Moura', matricula: '20230066778' },
        log: [log('Item cadastrado', null, 'Disponível', 'Tiago Moura', 106, 18)]
      },
      {
        id: 'LP-0026', nome: 'Garrafa Tupperware azul de 500ml', categoria: 'garrafas',
        foto: 'temp/LeP_12.jpg',
        descricao: 'Garrafa plástica azul translúcida da marca Tupperware de 500 ml com tampa flip-top azul. Conteúdo descartado na entrada.',
        local: 'CI 308', achadoEm: daysAgo(113, 12), entrada: daysAgo(113, 13),
        status: 'disponivel', cadastradoPor: { nome: 'Maria Fulana', matricula: 'SIAPE 1234567' },
        log: [log('Item cadastrado', null, 'Disponível', 'Maria Fulana', 113, 13)]
      },
      {
        id: 'LP-0024', nome: 'Caderno You 96 folhas com elástico', categoria: 'material',
        foto: 'temp/LeP_13.jpg',
        descricao: 'Caderno You de 96 folhas pautadas com espiral branco e elástico marrom para fechamento, quase sem uso.',
        local: 'CI 103', achadoEm: daysAgo(119, 9), entrada: daysAgo(119, 10),
        status: 'disponivel', cadastradoPor: { nome: 'Maria Fulana', matricula: 'SIAPE 1234567' },
        log: [log('Item cadastrado', null, 'Disponível', 'Maria Fulana', 119, 10)]
      }
    ];
  };
})(window.LP);
