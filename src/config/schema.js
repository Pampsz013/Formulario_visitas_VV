// Para adicionar um equipamento, basta incluir um item em SECTIONS.
// Os campos aparecem no formulário e ficam disponíveis no modelo como {{id.campo}}.
const f = (key, label, type = 'text', options, showIf) => ({ key, label, type, options, showIf });

const YN = ['Sim', 'Não'];
const ST = ['OK', 'Atenção', 'Falha'];
const APROVACAO = ['Sim', 'Não', 'Necessita aprovação TI cliente'];

export const HEADER = [
  f('unidade', 'Unidade'),
  f('tecnico', 'Técnico responsável'),
  f('data', 'Data', 'date'),
  f('chegada', 'Chegada', 'time'),
  f('saida', 'Saída', 'time'),
  f('acomp', 'Responsável que acompanhou'),
  f('milCel', 'Milvus instalado no celular corporativo', 'pills', ['Sim', 'Não', 'Não possui']),
];

export const SECTIONS = [
  { id: 'comp', title: 'Computador / notebook', ask: 'A unidade possui computador ou notebook?', fields: [
    f('ident', 'Identificação'), f('esp', 'Especificações'),
    f('tipo', 'Tipo', 'pills', ['Desktop', 'Notebook']),
    f('func', 'Funcionamento', 'pills', ['OK', 'Atenção', 'Necessita reparo', 'Necessita troca', 'Necessita upgrade']),
    f('milvus', 'Milvus instalado', 'pills', APROVACAO),
    f('av', 'Antivírus instalado', 'pills', APROVACAO),
  ] },
  { id: 'imp', title: 'Impressora', ask: 'A unidade possui impressora?', fields: [
    f('mod', 'Equipamento / modelo'), f('sn', 'Número de série'),
    f('impr', 'Impressão funcionando', 'pills', YN),
    f('scan', 'Scanner funcionando', 'pills', ['Sim', 'Não', 'Não possui']),
    f('com', 'Comunicação', 'pills', ['USB', 'Cabo de rede', 'Wi-Fi']),
    f('toner', 'Toner / tinta', 'pills', ['OK', 'Atenção', 'Necessita reposição', 'Não possui']),
  ] },
  { id: 'net', title: 'Internet', ask: 'A unidade possui internet?', fields: [
    f('tipo', 'Tipo de internet', 'pills', ['Starlink', 'Logic Pro', 'Cliente', 'Outro']),
    f('func', 'Internet funcionando', 'pills', YN),
    f('ap', 'Possui AP / roteador', 'pills', ['Sim', 'Não', 'Não possui']),
    f('wifi', 'Wi-Fi funcionando', 'pills', YN),
    f('est', 'Estado físico / instalação', 'pills', ST),
  ] },
  { id: 'cel', title: 'Celular corporativo', ask: 'A unidade possui celular corporativo?', fields: [
    f('find', 'App FIND instalado?', 'pills', YN),
    f('linha', 'Linha vinculada?', 'pills', YN),
    f('email', 'E-mail para rastreamento dos aparelhos configurado?', 'pills', YN),
  ] },
  { id: 'pto', title: 'Tablet de ponto', ask: 'A unidade possui tablet de ponto?', fields: [
    f('func', 'Funcionamento', 'pills', ST),
    f('car', 'Carregador', 'pills', [...ST, 'Não possui']),
    f('app', 'Aplicativo de ponto', 'pills', ST),
  ] },
  { id: 'psq', title: 'Tablet de pesquisa', ask: 'A unidade possui tablet de pesquisa?', fields: [
    f('func', 'Funcionamento', 'pills', ST),
    f('car', 'Carregador', 'pills', [...ST, 'Não possui']),
    f('app', 'Aplicativo de pesquisa', 'pills', [...ST, 'Desatualizado']),
    f('tot', 'Possui totem / suporte', 'pills', YN),
  ] },
  { id: 'rack', title: 'Rack', ask: 'A unidade possui rack?', fields: [
    f('org', 'Rack organizado', 'pills', ['Sim', 'Atenção', 'Não']),
    f('ele', 'Ligação elétrica adequada', 'pills', ST),
    f('cab', 'Cabos organizados', 'pills', ['Sim', 'Atenção', 'Não']),
  ] },
  { id: 'cftv', title: 'CFTV / câmeras', ask: 'A unidade possui CFTV ou câmeras?', fields: [
    f('mod', 'Modelo'), f('qtd', 'Quantidade'),
    f('tipo', 'Tipo', 'pills', ['Wi-Fi', 'IP', 'Analógicas', 'Outro']),
    f('img', 'Imagem funcionando', 'pills', ST),
    f('grav', 'Gravação funcionando', 'pills', ST),
    f('rem', 'Acesso remoto', 'pills', [...ST, 'Não possui']),
    f('prob', 'Câmeras com problema', 'pills', YN),
  ] },
];

export const CLOSING = [
  f('pend', 'Pendências ou ações realizadas', 'textarea'),
  f('corr', 'Pendência corrigida', 'pills', YN),
  f('motivo', 'Se não, qual o motivo?', 'textarea', undefined, { key: 'corr', equals: 'Não' }),
  f('sit', 'Situação da unidade após a preventiva', 'pills', ['Sem pendências', 'Com pendências', 'Necessita nova visita técnica']),
  f('subst', 'Necessita substituição de equipamento', 'pills', YN),
  f('substEq', 'Equipamento para substituição', 'text', undefined, { key: 'subst', equals: 'Sim' }),
  f('obsg', 'Observações gerais', 'textarea'),
];
