# Visita preventiva

Aplicação web para registrar ordens de serviço de manutenção corretiva e preventiva de TI nas unidades da DTI VV Refeições. O formulário e o relatório seguem o padrão FOR_TI_05, Revisão 01.

O sistema permite registrar os dados da visita, inventariar os equipamentos, preencher as listas de verificação, documentar pendências e coletar as assinaturas do técnico e do responsável da unidade. O relatório pode ser visualizado, baixado como HTML ou impresso/salvo como PDF.

## Para que o projeto é utilizado

- Registrar visitas técnicas em campo.
- Documentar o estado dos equipamentos e identificar pendências.
- Registrar ações realizadas, observações e necessidades de substituição.
- Acompanhar visitas realizadas por técnicos.
- Centralizar assinaturas e dados das visitas.
- Gerar uma ordem de serviço padronizada em quatro páginas, pronta para impressão ou exportação em PDF.

## Principais funcionalidades

- Cadastro completo da visita com dados gerais e horários.
- Aba separada para relatórios de visita técnica, com anexos e assinaturas.
- Registro dos dados da visita, incluindo endereço, data, horários e responsáveis.
- Assinatura do técnico e do responsável da unidade.
- Inventário de patrimônio com identificação, marca/modelo, número de série, local, IP e status.
- Listas de verificação com status OK, N/A ou Pendente e campo de observações/ações.
- Cabeçalho, tabelas, prazos e assinaturas no padrão FOR_TI_05.
- Dashboard geral com filtros e gráficos de visitas, status e pendências.
- Abas de inventário agrupado por unidade e lista dedicada de pendências no dashboard.
- Navegação lateral no desktop e menu adaptado para celulares, com formulário responsivo.
- Detalhamento dos dados, inventário e respostas de cada ordem de serviço.
- Controle de usuários ativos e perfis de administrador e técnico.
- Acesso restrito aos próprios relatórios técnicos para técnicos e visão de todos para administradores.
- Armazenamento centralizado das visitas e dos arquivos.
- Visualização própria das visitas para técnicos e visão geral para administradores.

## Stack utilizada

| Tecnologia | Uso no projeto |
|---|---|
| React 18 | Interface e componentes da aplicação |
| Recharts | Gráficos do dashboard |
| Vite 5 | Servidor de desenvolvimento e geração da versão de produção |
| Tailwind CSS 4 | Estilização por meio do plugin integrado ao Vite |
| JavaScript / JSX | Desenvolvimento da interface e das regras de negócio |
| Supabase | Autenticação, banco PostgreSQL, armazenamento de arquivos e funções |
| Supabase Storage | Armazenamento privado de fotos e assinaturas |
| Supabase Edge Functions | Convites e atualização protegida de contas |

## Como executar

Pré-requisitos:

- Node.js 18 ou superior
- npm
- Um projeto configurado no Supabase

Na pasta do projeto, instale as dependências:

```bash
npm install
```

Crie o arquivo `.env.local` na raiz do projeto:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sua_chave_publicavel
```

Use apenas a chave publicável ou anônima no frontend. Nunca utilize a chave `service_role` em uma variável `VITE_*`.

Inicie a aplicação:

```bash
npm run dev
```

Acesse `http://localhost:5173`.

Para gerar os arquivos de produção:

```bash
npm run build
```

A saída será criada na pasta `dist/`.

## Uso da aplicação

1. Faça login com uma conta ativa.
2. Em **Nova OS**, informe os dados da visita e o inventário de patrimônio.
3. Preencha as listas de verificação e as observações/ações de cada item.
4. Registre pendências, ações corretivas e recomendações.
5. Colete as assinaturas do técnico e do responsável da unidade.
6. Salve a ordem de serviço e visualize, baixe ou imprima o relatório.
7. Consulte registros anteriores em **Visitas salvas**.
8. Em **Relatórios técnicos**, registre e consulte relatórios no padrão FOR_TI_XX. O envio fica aguardando aprovação; somente administradores podem aprovar e assinar ou devolver com pendências. O técnico corrige e reenvia relatórios devolvidos. Após aprovados, ficam finalizados.
9. Acesse **Dashboard** para filtrar ordens de serviço e consultar a visão geral, o inventário agrupado por unidade e uma lista dedicada de pendências. O dashboard mostra apenas as contagens de relatórios técnicos aguardando aprovação e aprovados; não carrega seus detalhes ou anexos.

Administradores também podem criar logins por convite, alterar permissões, ativar ou desativar contas e editar nome, e-mail e senha na aba **Logins**. Gerentes têm os privilégios operacionais de administrador, incluindo consulta e aprovação de relatórios técnicos, mas não acessam nem administram logins. As alterações diretas de e-mail e senha passam por uma Edge Function que verifica a função administrativa. Os relatórios técnicos usam uma tabela e um bucket de arquivos separados; as regras do banco permitem que administradores e gerentes aprovem e assinem relatórios.

O dashboard considera apenas ordens salvas com o formato novo. Visitas antigas continuam disponíveis em **Visitas salvas**, mas não entram nos indicadores.

## Estrutura principal

```text
src/
  components/              Interface, formulários e relatórios
  components/Dashboard.jsx Indicadores, gráficos e detalhes das OS
  config/schema.js         Listas de verificação e opções do inventário
  hooks/                   Autenticação e carregamento de dados
  lib/report.js            Geração e download da ordem de serviço
  lib/technicalReport.js   Modelo e geração do relatório técnico
  lib/storage.js           Visitas, relatórios técnicos e anexos no Supabase
  lib/supabase.js          Configuração do cliente Supabase
supabase/
  migrations/              Estrutura e políticas do banco
  functions/invite-user/   Função para convidar usuários
  functions/update-user/   Função protegida para editar contas
```

## Supabase

O Supabase fornece a infraestrutura central do projeto:

- **Auth:** autentica usuários e controla os convites.
- **PostgreSQL:** salva os perfis e os dados das visitas.
- **Row Level Security:** limita o acesso aos registros conforme o perfil do usuário.
- **Storage:** guarda as fotos e assinaturas no bucket privado `visit-assets`.
- **Relatórios técnicos:** usa a tabela `technical_visit_reports` e o bucket privado `technical-report-assets`, com acesso restrito por proprietário ou perfil administrativo.
- **Edge Functions:** permite que administradores convidem usuários e atualizem e-mail e senha sem expor a chave de serviço no navegador.

Técnicos ativos podem criar e editar suas próprias visitas. Na área de relatórios técnicos, cada técnico consulta os próprios registros; administradores e gerentes podem consultar todos e excluir relatórios de qualquer status, inclusive aprovados. A aprovação, a devolução para ajustes e a assinatura gerencial são exclusivas de administradores e gerentes. Relatórios aprovados ficam finalizados, e relatórios devolvidos podem ser corrigidos e reenviados. No dashboard aparecem somente contagens sujeitas às mesmas regras de acesso; conteúdo e anexos permanecem na aba de relatórios.

### Configuração inicial

1. Crie um projeto no Supabase.
2. Copie a URL do projeto e a chave publicável para o `.env.local`.
3. No SQL Editor, execute as migrações em ordem cronológica:

   ```text
   supabase/migrations/20261203150000_create_initial_schema.sql
   supabase/migrations/20261229141800_allow_active_users_read_all_visits.sql
   supabase/migrations/20261230150000_create_technical_visit_reports.sql
   supabase/migrations/20261230160000_technical_report_approval_workflow.sql
   supabase/migrations/20261230170000_technical_report_status_index.sql
   supabase/migrations/20261230180000_admin_delete_technical_reports.sql
   supabase/migrations/20261230190000_manager_role_permissions.sql
   ```

4. Em **Authentication > Providers**, desative o cadastro público, caso exista. Os usuários devem ser criados por convite.
5. Configure a URL de redirecionamento do Auth para o endereço da aplicação:

   ```text
   Desenvolvimento: http://localhost:5173
   Produção: https://seu-dominio.com
   ```

6. Convide a primeira conta pelo painel do Supabase ou pela aba **Logins** após publicar as Edge Functions.
7. Promova a conta inicial a administradora no SQL Editor:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = lower('email-do-administrador');
   ```

### Publicação das funções de contas

Com a [Supabase CLI](https://supabase.com/docs/guides/cli) instalada:

```bash
supabase link --project-ref seu-project-ref
supabase functions deploy invite-user
supabase functions deploy update-user
supabase secrets set "APP_ORIGIN=https://seu-dominio.com,http://localhost:5173"
```

`APP_ORIGIN` aceita uma lista de origens separadas por vírgula. Use os endereços exatos da aplicação (protocolo, domínio e porta, sem caminho ou barra final) e cadastre-os também nas URLs de redirecionamento do Auth. Por exemplo: `https://seu-dominio.com,http://localhost:5173`.

As funções utilizam as variáveis `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` fornecidas pelo ambiente gerenciado do Supabase. Elas não devem ser copiadas para o código do frontend.

### Migração de visitas antigas

Visitas guardadas anteriormente apenas no `localStorage` não são importadas automaticamente para o Supabase. Elas permanecem no navegador onde foram criadas.

Antes de alterar o navegador, limpar dados do site ou trocar a configuração de armazenamento, mantenha uma cópia das visitas antigas e confirme se elas precisam ser migradas.
