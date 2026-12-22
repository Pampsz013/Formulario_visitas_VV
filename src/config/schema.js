export const INVENTORY_TYPES = [
  'PC / Notebook',
  'Impressora',
  'Nobreak',
  'Switch',
  'Servidor',
  'AP / Roteador',
  'Outro',
];

export const CHECKLIST_SECTIONS = [
  {
    id: 'satisfacao',
    number: 4,
    title: 'APP DE PESQUISA DE SATISFAÇÃO — ATUALIZAÇÃO',
    items: [
      ['appInstalado', 'App instalado e versão atual', 'Verificar se o app está instalado no dispositivo e na versão mais recente'],
      ['appAtualizado', 'Atualização do app realizada', 'Executar atualização via loja ou pacote fornecido pelo TI'],
      ['login', 'Login e acesso validados', 'Confirmar que o acesso com as credenciais da unidade está funcionando'],
      ['formulario', 'Formulário de pesquisa carregando', 'Testar abertura e exibição correta das perguntas'],
      ['envio', 'Envio de resposta testado', 'Realizar envio de resposta de teste e confirmar recebimento no painel'],
      ['dispositivo', 'Dispositivo dedicado identificado', 'Confirmar qual tablet/dispositivo está alocado para a pesquisa'],
      ['carregador', 'Carregador e suporte físico ok', 'Verificar se o dispositivo está fixado e carregando corretamente'],
    ].map(([id, label, description]) => ({ id, label, description })),
  },
  {
    id: 'sistemas',
    number: 5,
    title: 'SISTEMAS UTILIZADOS — PADRONIZAÇÃO',
    items: [
      ['windows', 'Windows', 'Atualizações, antivírus e política de senha'],
      ['office', 'Office', 'Licença/ativação e funcionamento'],
      ['anydesk', 'AnyDesk', 'Instalado e configurado para acesso remoto'],
      ['genial', 'Genial', 'Acesso e funcionamento correto'],
      ['email', 'E-mail corporativo', 'Configuração e testes de envio/recebimento'],
    ].map(([id, label, description]) => ({ id, label, description })),
  },
  {
    id: 'rede',
    number: 6,
    title: 'REDE DE COMUNICAÇÃO',
    items: [
      ['internet', 'Internet', 'Testes de conexão Cliente × V.V — rota e estabilidade'],
      ['wifi', 'Wi-Fi / APs', 'Cobertura e desempenho (quando aplicável)'],
      ['switches', 'Switches', 'Portas ativas, LEDs, aquecimento e organização de cabos'],
      ['roteador', 'Roteador', 'Status, logs básicos, link(s) WAN, reinícios não planejados'],
    ].map(([id, label, description]) => ({ id, label, description })),
  },
  {
    id: 'cftv',
    number: 7,
    title: 'MONITORAMENTO CFTV',
    items: [
      ['dvr', 'DVR / NVR', 'Status: gravação, espaço em disco, data/hora correta'],
      ['cameras', 'Câmeras', 'Imagem, foco, alimentação e pontos cegos'],
      ['acessoRemoto', 'Acesso remoto', 'Funcionamento e credenciais seguras (quando aplicável)'],
    ].map(([id, label, description]) => ({ id, label, description })),
  },
  {
    id: 'telefonia',
    number: 8,
    title: 'TELEFONIA',
    items: [
      ['aparelhos', 'Aparelhos corporativos', 'Inventariar e etiquetar os dispositivos da unidade'],
      ['find', 'App FIND instalado', 'Validar rastreamento nos aparelhos corporativos'],
      ['linhas', 'Linhas vinculadas à unidade', 'Confirmar quais números/linhas estão associados à UAN'],
      ['emailsTi', 'E-mails corporativos (TI)', 'Padronização e vinculação nos celulares corporativos'],
    ].map(([id, label, description]) => ({ id, label, description })),
  },
  {
    id: 'dispositivosMoveis',
    number: 9,
    title: 'DISPOSITIVOS MÓVEIS E CONTEÚDO',
    items: [
      ['notebooks', 'Notebooks / PCs móveis', 'Estado geral e performance básica'],
      ['drive', 'Sincronização Google Drive', 'Configurar/validar sincronização e controle de conteúdo'],
      ['usoPessoal', 'Política de uso pessoal', 'Não permitir uso de equipamentos pessoais para atividades da empresa'],
    ].map(([id, label, description]) => ({ id, label, description })),
  },
];

export const PROCEDURES = [
  'Formatação: prazo de entrega 48h | Checklist de programas conforme lista padrão do TI',
  'Solicitações de serviço TI (acesso à rede, e-mail, sistemas): usar formulário específico',
  'Prazo para liberação: 24h após entrega do formulário preenchido',
  'Prazo para aquisição de equipamentos: 4 dias úteis',
];

export const CHECKLIST_STATUSES = ['OK', 'N/A', 'Pendente'];
