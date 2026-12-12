# Nova Direção — site, catálogo e painel

Site institucional e comercial da Nova Direção com catálogo, carrinho que gera pedidos pelo WhatsApp e painel administrativo em `/admin`.

> Em desenvolvimento por etapas. Documentação completa (deploy, variáveis, integrações) será concluída na etapa final.

## Rodando localmente

```bash
npm install
cp .env.example .env        # preencha DATABASE_URL e BETTER_AUTH_SECRET
npm run db:migrate          # cria as tabelas
npm run db:seed             # categorias, unidades, páginas e produtos DEMONSTRATIVOS
npm run admin:create -- --email voce@empresa.com --name "Seu Nome"
npm run dev
```

Site em http://localhost:3000 e painel em http://localhost:3000/admin.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Motion · Prisma 7 + PostgreSQL · Better Auth · Zod · Recharts · Supabase Storage.
