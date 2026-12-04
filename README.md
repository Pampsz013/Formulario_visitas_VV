# Visita preventiva

Aplicação web para padronizar e registrar visitas de manutenção preventiva em unidades da DTI VV Refeições.

O sistema permite cadastrar informações da unidade e do técnico, avaliar computadores, impressoras, internet, celulares, tablets, racks e câmeras, anexar fotos e coletar as assinaturas do técnico e do responsável da unidade. Ao finalizar, o usuário pode visualizar o relatório na tela e baixá-lo como um documento HTML.

## Para que o projeto é utilizado

- Registrar visitas técnicas em campo.
- Documentar o estado dos equipamentos e identificar pendências.
- Registrar ações realizadas, observações e necessidades de substituição.
- Acompanhar visitas realizadas por técnicos.
- Centralizar fotos, assinaturas e dados das visitas.
- Gerar um relatório padronizado, com modelo personalizável em Markdown ou HTML.

## Principais funcionalidades

- Cadastro completo da visita com dados gerais e horários.
- Avaliação dos equipamentos por unidade.
- Captura ou envio de fotos por seção do formulário.
- Assinatura do técnico e do responsável da unidade.
- Criação de relatório a partir de um modelo com marcadores.
- Personalização e restauração do modelo de relatório.
- Controle de usuários ativos e perfis de administrador e técnico.
- Armazenamento centralizado das visitas e dos arquivos.
- Visualização própria das visitas para técnicos e visão geral para administradores.

## Stack utilizada

| Tecnologia | Uso no projeto |
|---|---|
| React 18 | Interface e componentes da aplicação |
| Vite 5 | Servidor de desenvolvimento e geração da versão de produção |
| Tailwind CSS 4 | Estilização por meio do plugin integrado ao Vite |
| JavaScript / JSX | Desenvolvimento da interface e das regras de negócio |
| Supabase | Autenticação, banco PostgreSQL, armazenamento de arquivos e funções |
| Supabase Storage | Armazenamento privado de fotos e assinaturas |
| Supabase Edge Functions | Convite seguro de novos usuários |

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
2. Em **Nova visita**, informe a unidade, o técnico e o período da visita.
3. Responda às perguntas dos equipamentos presentes na unidade.
4. Adicione fotos e observações quando necessário.
5. Informe pendências e a situação final da unidade.
6. Colete as assinaturas do técnico e do responsável.
7. Salve a visita e visualize ou baixe o relatório.
8. Consulte registros anteriores em **Visitas salvas**.

Administradores também podem gerenciar usuários, perfis e ativações na aba **Acessos**.

Na aba **Modelo**, o relatório pode ser personalizado com Markdown ou HTML. Os principais marcadores disponíveis são:

| Marcador | Resultado |
|---|---|
| `{{unidade}}`, `{{tecnico}}`, `{{data}}`, `{{pend}}` | Dados gerais da visita |
| `{{comp.func}}`, `{{imp.sn}}`, `{{net.tipo}}` | Campos específicos de um equipamento |
| `{{secao:comp}}` | Conteúdo completo de uma seção |
| `{{secoes}}` | Todas as seções de equipamentos |
| `{{fotos:comp}}`, `{{fotos:pend}}` | Fotos de uma seção |
| `{{assinatura}}` | Assinaturas do técnico e do responsável |
| `{{assinatura_tecnico}}` | Assinatura do técnico |
| `{{assinatura_responsavel}}` | Assinatura do responsável |

Scripts e atributos de eventos são removidos do modelo por segurança.

## Estrutura principal

```text
src/
  components/              Interface, formulário e relatórios
  config/schema.js         Campos e equipamentos do formulário
  config/defaultTemplate.js Modelo padrão do relatório
  hooks/                   Autenticação e carregamento de dados
  lib/report.js            Processamento e download do relatório
  lib/storage.js           Visitas, imagens e modelo no Supabase
  lib/supabase.js          Configuração do cliente Supabase
supabase/
  migrations/              Estrutura inicial do banco
  functions/invite-user/   Função para convidar usuários
```

## Supabase

O Supabase fornece a infraestrutura central do projeto:

- **Auth:** autentica usuários e controla os convites.
- **PostgreSQL:** salva os perfis e os dados das visitas.
- **Row Level Security:** limita o acesso aos registros conforme o perfil do usuário.
- **Storage:** guarda as fotos e assinaturas no bucket privado `visit-assets`.
- **Edge Functions:** permite que administradores convidem novos usuários sem expor a chave de serviço no navegador.

Técnicos ativos podem criar e editar suas próprias visitas. Administradores podem consultar todas as visitas e gerenciar os usuários.

### Configuração inicial

1. Crie um projeto no Supabase.
2. Copie a URL do projeto e a chave publicável para o `.env.local`.
3. No SQL Editor, execute:

   ```text
   supabase/migrations/20261203150000_create_initial_schema.sql
   ```

4. Em **Authentication > Providers**, desative o cadastro público, caso exista. Os usuários devem ser criados por convite.
5. Configure a URL de redirecionamento do Auth para o endereço da aplicação:

   ```text
   Desenvolvimento: http://localhost:5173
   Produção: https://seu-dominio.com
   ```

6. Convide a primeira conta pelo painel do Supabase ou pela aba **Acessos** após publicar a Edge Function.
7. Promova a conta inicial a administradora no SQL Editor:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = lower('email-do-administrador');
   ```

### Publicação da função de convites

Com a [Supabase CLI](https://supabase.com/docs/guides/cli) instalada:

```bash
supabase link --project-ref seu-project-ref
supabase functions deploy invite-user
supabase secrets set APP_ORIGIN=https://seu-dominio.com
```

Para desenvolvimento local, use `APP_ORIGIN=http://localhost:5173`.

A função utiliza as variáveis `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` fornecidas pelo ambiente gerenciado do Supabase. Elas não devem ser copiadas para o código do frontend.

### Migração de visitas antigas

Visitas guardadas anteriormente apenas no `localStorage` não são importadas automaticamente para o Supabase. Elas permanecem no navegador onde foram criadas.

Antes de alterar o navegador, limpar dados do site ou trocar a configuração de armazenamento, mantenha uma cópia das visitas antigas e confirme se elas precisam ser migradas.
