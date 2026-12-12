# Nova Direção — site, catálogo e painel

Site institucional e comercial da Nova Direção: catálogo com busca por nome, código e veículo, carrinho que gera o pedido pelo WhatsApp (sem pagamento online) e painel administrativo em `/admin` com pedidos, catálogo, métricas, relatórios e conteúdo.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Prisma 7 + PostgreSQL · Better Auth · Zod · Recharts · ExcelJS · Supabase Storage. Hospedagem recomendada: **Vercel** (aplicação) + **Supabase** (banco e imagens).

---

## Sumário

1. [Como funciona](#como-funciona)
2. [Rodando localmente](#rodando-localmente)
3. [Variáveis de ambiente](#variáveis-de-ambiente)
4. [Publicação (Supabase + Vercel)](#publicação-supabase--vercel)
5. [Primeiro administrador e usuários](#primeiro-administrador-e-usuários)
6. [Produtos de exemplo](#produtos-de-exemplo)
7. [Integrações opcionais](#integrações-opcionais)
8. [Métricas, privacidade e LGPD](#métricas-privacidade-e-lgpd)
9. [Segurança](#segurança)
10. [Scripts](#scripts)
11. [Estrutura do código](#estrutura-do-código)
12. [Pendências da empresa](#pendências-da-empresa)

---

## Como funciona

**Pedido pelo WhatsApp.** O cliente monta o carrinho e toca em "Finalizar pedido pelo WhatsApp". Antes de abrir o WhatsApp, o servidor:

1. recalcula todos os preços a partir do banco (o navegador não define preços);
2. grava o pedido com número único (`ND-000123`), itens, observações e origem da visita;
3. monta a mensagem e o link `wa.me` para o número configurado no painel.

O pedido aparece em **Painel → Pedidos** com o status "Novo pedido". A equipe acompanha o atendimento (Aguardando atendimento, Em negociação, Aguardando pagamento) e, ao marcar **Venda concluída**, informa o valor real da venda. Por isso o painel separa *pedidos e valor potencial* de *vendas e faturamento confirmados*.

Produtos sem preço aparecem como "Sob consulta" e entram no pedido sem valor.

**Papéis do painel**

| Papel | Acesso |
|---|---|
| Administrador | Tudo, inclusive usuários, configurações e auditoria |
| Gerente | Pedidos, catálogo, conteúdo, métricas e relatórios |
| Atendente | Pedidos e consulta ao catálogo |

---

## Rodando localmente

Requisitos: Node.js 20.9 ou mais novo e um PostgreSQL 15+ (local ou um projeto Supabase).

```bash
npm install                 # também gera o cliente do Prisma
cp .env.example .env        # preencha pelo menos DATABASE_URL e BETTER_AUTH_SECRET
npm run db:migrate          # cria as tabelas e as extensões unaccent/pg_trgm
npm run db:seed             # categorias, unidades, páginas e produtos de EXEMPLO
npm run admin:create -- --email voce@empresa.com.br --name "Seu Nome"
npm run dev
```

- Site: http://localhost:3000
- Painel: http://localhost:3000/admin

Sem Supabase configurado, as imagens enviadas no painel ficam na pasta `.uploads/` (apenas para desenvolvimento).

> Use a porta 3000 ou ajuste `BETTER_AUTH_URL`: o login do painel só aceita requisições vindas desse endereço.

---

## Variáveis de ambiente

| Variável | Obrigatória | Para que serve |
|---|---|---|
| `DATABASE_URL` | Sim | Conexão usada pela aplicação. No Supabase, use o **pooler** (porta 6543) com `?pgbouncer=true`. |
| `DIRECT_URL` | Sim (Supabase) | Usada pelas migrations. Na Vercel, use o **Session pooler** (porta 5432 no host `*.pooler.supabase.com`); a conexão *Direct* do Supabase é só IPv6 e não funciona lá. |
| `BETTER_AUTH_SECRET` | Sim | Chave que assina as sessões do painel. Gere com `openssl rand -base64 32`. Nunca reutilize entre ambientes. |
| `BETTER_AUTH_URL` | Sim | Endereço público do site, ex.: `https://www.novadirecao.com.br`. |
| `NEXT_PUBLIC_SITE_URL` | Sim | Mesmo endereço. Usado em SEO (sitemap, Open Graph) e no link de resumo enviado no WhatsApp. |
| `SUPABASE_URL` | Sim em produção | URL do projeto Supabase (Project Settings → API). |
| `SUPABASE_SERVICE_ROLE_KEY` | Sim em produção | Chave *service_role* (Project Settings → API). Fica só no servidor; nunca a coloque em variável `NEXT_PUBLIC_`. |
| `SUPABASE_STORAGE_BUCKET` | Não | Nome do bucket de imagens. Padrão: `midia`. |
| `NEXT_PUBLIC_GTM_ID` | Não | ID do Google Tag Manager (`GTM-XXXXXXX`). O GA4 é configurado dentro do GTM. |
| `INSTAGRAM_ACCESS_TOKEN` | Não | Token de longa duração da API do Instagram, para importar os posts automaticamente. |
| `SETUP_TOKEN` | Na implantação | Código da tela `/admin/primeiro-acesso`, que cria o primeiro administrador pelo navegador. Pode ser removido depois. |
| `CRON_SECRET` | Recomendado | Protege as tarefas agendadas. Gere com `openssl rand -base64 32`. |

O arquivo `.env.example` traz todas elas com comentários. O `.env` real **não** vai para o repositório.

---

## Publicação (Supabase + Vercel)

### 1. Supabase (banco e imagens)

1. Crie um projeto em [supabase.com](https://supabase.com), escolhendo a região **South America (São Paulo)**.
2. Em **Project Settings → Database → Connection string**, copie:
   - a conexão do **Transaction pooler** (porta 6543) para `DATABASE_URL`, acrescentando `?pgbouncer=true` no final;
   - a conexão do **Session pooler** (porta 5432) para `DIRECT_URL`.
3. Em **Storage**, crie um bucket chamado `midia` e marque-o como **Public** (as imagens do catálogo são públicas). Os envios são feitos pelo servidor com a chave *service_role*, então não é preciso criar políticas de escrita.
4. Em **Project Settings → API**, copie a *Project URL* (`SUPABASE_URL`) e a chave *service_role* (`SUPABASE_SERVICE_ROLE_KEY`).

### 2. Criar as tabelas

No seu computador, com `DATABASE_URL` e `DIRECT_URL` do Supabase no `.env`:

```bash
npm run db:deploy     # aplica as migrations (prisma migrate deploy)
npm run db:seed       # opcional: categorias, unidades, páginas e produtos de exemplo
```

O seed pode ser executado mais de uma vez sem duplicar dados.

### 3. Vercel (aplicação)

1. Em [vercel.com](https://vercel.com), **Add New → Project** e importe o repositório `nova-direcao`.
2. Em **Environment Variables**, cadastre as variáveis da tabela acima para *Production* (e *Preview*, se quiser um ambiente de testes com outro banco).
3. Em **Settings → Build & Development**, defina o *Build Command* como:
   ```
   npm run db:deploy && npm run build
   ```
   Assim, novas migrations são aplicadas automaticamente a cada publicação.
4. Faça o deploy. O build consulta o banco para gerar as páginas, então as variáveis do banco precisam estar configuradas antes.
5. Em **Settings → Domains**, adicione o domínio da empresa e siga as instruções de DNS. Depois atualize `BETTER_AUTH_URL` e `NEXT_PUBLIC_SITE_URL` com o domínio final e faça um novo deploy.
6. No painel do site, em **Conteúdo → Página inicial e contatos**, preencha "Endereço do site em produção".

### 4. Tarefas agendadas

O arquivo `vercel.json` registra duas tarefas (a Vercel envia o `CRON_SECRET` automaticamente):

| Rota | Quando | O que faz |
|---|---|---|
| `/api/cron/instagram` | Todo dia, 6h (Brasília) | Renova o token do Instagram e importa posts novos |
| `/api/cron/limpeza` | Dia 1 de cada mês | Apaga eventos de navegação, visitas e carrinhos sem pedido com mais de 25 meses |

---

## Primeiro administrador e usuários

O cadastro público está desativado. Há duas formas de criar o primeiro administrador:

**Pelo navegador (mais simples):** com `SETUP_TOKEN` definido na Vercel, abra `https://SEU-DOMINIO/admin/primeiro-acesso`, informe o código, seu nome, e-mail e senha. A tela só existe enquanto não houver nenhum usuário; depois disso responde "não encontrada". Se quiser, remova o `SETUP_TOKEN` depois.

**Pelo terminal**, apontando para o banco de produção:

```bash
npm run admin:create -- --email voce@empresa.com.br --name "Seu Nome"
```

A senha é pedida no terminal (mínimo de 10 caracteres) e guardada com hash; ela nunca aparece em logs. O mesmo comando redefine a senha de um usuário existente. Para criar sem interação (por exemplo em CI), use a variável `ADMIN_PASSWORD`.

Os demais usuários são criados pelo administrador em **Painel → Usuários**, escolhendo o papel e uma senha inicial. Ali também é possível desativar um acesso (as sessões abertas são encerradas na hora) e redefinir senhas. O sistema impede que o último administrador ativo seja removido.

---

## Produtos de exemplo

O seed cria 8 produtos marcados como **exemplo** (código `EX-...`), só para visualizar o catálogo durante a implantação. Eles aparecem com a etiqueta "Exemplo", não entram no sitemap e não são indexados pelo Google.

Antes de divulgar o site, apague-os em **Painel → Produtos → Excluir todos os exemplos**. O painel mostra um aviso enquanto houver produtos de exemplo.

---

## Integrações opcionais

### Google Tag Manager / GA4

1. Crie um contêiner Web no [Google Tag Manager](https://tagmanager.google.com) e copie o ID (`GTM-XXXXXXX`) para `NEXT_PUBLIC_GTM_ID`.
2. Dentro do GTM, adicione a tag do Google Analytics 4 com o seu ID de métricas (`G-XXXXXXX`).
3. O site envia ao `dataLayer` os eventos `nd_page_view`, `nd_product_view`, `nd_search`, `nd_add_to_cart`, `nd_checkout_start`, `nd_whatsapp_click`, entre outros, que podem virar gatilhos no GTM.

O GTM só é carregado para quem aceitar **cookies de marketing** no aviso de privacidade.

### Instagram

Sem configuração, a seção do Instagram mostra o link do perfil (definido em Conteúdo) e os posts cadastrados manualmente em **Conteúdo → Instagram**.

Para importar os posts automaticamente:

1. A conta do Instagram precisa ser **profissional** (Empresa ou Criador de conteúdo).
2. Em [developers.facebook.com](https://developers.facebook.com), crie um app do tipo *Business* e adicione o produto **Instagram** com a opção **API com login do Instagram**.
3. Em *Generate access tokens*, adicione a conta da empresa e gere o token com a permissão `instagram_business_basic`.
4. Copie o token para `INSTAGRAM_ACCESS_TOKEN` e faça um novo deploy.
5. Em **Conteúdo → Instagram**, clique em "Sincronizar agora".

O token vale 60 dias e é renovado automaticamente pelo cron diário (o valor renovado fica salvo no banco). As imagens são copiadas para o Supabase Storage, porque os links da Meta expiram. Posts ocultados no painel continuam ocultos nas próximas sincronizações.

### Limite de requisições

As rotas públicas (`/api/orders`, `/api/track`, `/api/cart`) e o login têm limite de requisições por IP, em memória. Em produção com muitas instâncias o limite vale por instância, o que é suficiente para o porte atual.

---

## Métricas, privacidade e LGPD

- Na primeira visita, o aviso de cookies oferece **Aceitar todos**, **Recusar opcionais** e **Personalizar** (estatística e marketing separados). O visitante pode mudar a escolha pelo link "Preferências de cookies" no rodapé.
- **Sem consentimento de estatística, nada de navegação é registrado.** O carrinho e o pedido continuam funcionando normalmente; o pedido só não fica ligado à visita.
- Visitantes são identificados apenas por um código aleatório gerado no navegador. Nenhum dado pessoal é inferido; nome e telefone existem apenas quando o próprio cliente os informa no pedido.
- Carrinhos abandonados são listados de forma anônima.
- Eventos repetidos (recarregar a página, clique duplo, reenvio) são descartados no servidor, e acessos de robôs e da equipe logada no painel não entram nas métricas.
- Dados de navegação são apagados após 25 meses (permite comparar com o ano anterior). Pedidos não são apagados automaticamente.
- Exportações de relatórios com dados de clientes ficam registradas na auditoria.

A Política de Privacidade e a Política de Trocas e Garantia foram criadas com trechos marcados como **[VALIDAR]**, que aparecem destacados no site. Elas precisam ser revisadas pela empresa (e, idealmente, por um advogado) e editadas em **Conteúdo → Páginas**.

---

## Segurança

- RLS ligado em todas as tabelas: a API pública do Supabase não lê nem grava dados; só a aplicação (via Prisma) acessa o banco.
- Senhas com hash (scrypt, via Better Auth); cadastro público desativado; limite de 5 tentativas de login a cada 5 minutos.
- Todas as rotas do painel e as Server Actions verificam sessão e permissão no servidor, não só no menu.
- Validação de dados com Zod no servidor em todos os formulários e APIs.
- Preços e totais sempre recalculados no servidor.
- Anti-spam no envio de pedidos: campo isca, tempo mínimo de preenchimento e limite por IP.
- Uploads aceitam só imagens (JPG, PNG, WebP, AVIF, até 8 MB), que são reprocessadas e convertidas para WebP.
- Cabeçalhos de segurança (HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy).
- Registro de auditoria das alterações feitas no painel (**Painel → Usuários → Ver auditoria**).
- CSV exportado protegido contra injeção de fórmulas.

---

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Ambiente de desenvolvimento |
| `npm run build` / `npm start` | Build e servidor de produção |
| `npm run lint` / `npm run typecheck` | Verificações de código |
| `npm run db:migrate` | Cria uma migration a partir do schema (desenvolvimento) |
| `npm run db:deploy` | Aplica migrations pendentes (produção) |
| `npm run db:seed` | Dados iniciais e produtos de exemplo |
| `npm run db:studio` | Interface visual do banco |
| `npm run admin:create` | Cria ou redefine um administrador |

---

## Estrutura do código

```
prisma/              schema, migrations e seed
scripts/             create-admin
src/app/(site)/      páginas públicas (home, catálogo, produto, carrinho, pedido, institucionais)
src/app/admin/       painel (login e áreas protegidas)
src/app/api/         pedidos, rastreamento, carrinho, uploads, relatórios, cron, auth
src/components/      UI do site, da home, do catálogo e do painel
src/features/        regras de negócio por área (catalog, orders, cart, analytics, content, reports, users, instagram)
src/server/          banco, autenticação, permissões, auditoria, storage, limites
src/proxy.ts         redireciona /admin para o login quando não há sessão
```

---

## Pendências da empresa

Itens que dependem de informação da Nova Direção (nada disso foi inventado no site):

- Logo em SVG ou PNG com fundo transparente (hoje a logo é exibida como selo com fundo azul).
- Endereços completos, CEP, telefones e horários da fábrica e da loja (**Conteúdo → Unidades**).
- Perfil do Instagram e, se desejado, token da API.
- Domínio do site.
- Fotos reais dos produtos e da empresa.
- Regras de troca, garantia e prazos (**Conteúdo → Páginas**).
- Lista de produtos com códigos, aplicações e preços (ou "sob consulta").
- E-mails e papéis das pessoas que vão usar o painel.
