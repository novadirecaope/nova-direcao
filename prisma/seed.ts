/**
 * Dados iniciais. Idempotente: pode rodar mais de uma vez.
 * Produtos criados aqui são DEMONSTRATIVOS (isDemo = true), aparecem com selo
 * "Exemplo" no site e podem ser apagados de uma vez pelo painel.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const categories = [
  ["Caixas de direção hidráulica", "caixas-de-direcao-hidraulica"],
  ["Caixas de direção mecânica", "caixas-de-direcao-mecanica"],
  ["Caixas de direção elétrica", "caixas-de-direcao-eletrica"],
  ["Bombas de direção", "bombas-de-direcao"],
  ["Reservatórios", "reservatorios"],
  ["Kits e reparos", "kits-e-reparos"],
  ["Óleos hidráulicos", "oleos-hidraulicos"],
  ["Outros componentes", "outros-componentes"],
] as const;

const demoProducts = [
  { code: "EX-CDH-001", name: "Caixa de direção hidráulica (exemplo)", cat: "caixas-de-direcao-hidraulica", price: 189000, cond: "REMANUFATURADO", apps: [["Volkswagen", "Gol G5", 2009, 2013]] },
  { code: "EX-CDH-002", name: "Caixa de direção hidráulica (exemplo 2)", cat: "caixas-de-direcao-hidraulica", price: 215000, cond: "NOVO", apps: [["Fiat", "Strada", 2014, 2020]] },
  { code: "EX-CDM-001", name: "Caixa de direção mecânica (exemplo)", cat: "caixas-de-direcao-mecanica", price: 98000, cond: "NOVO", apps: [["Chevrolet", "Celta", 2006, 2015]] },
  { code: "EX-CDE-001", name: "Caixa de direção elétrica (exemplo)", cat: "caixas-de-direcao-eletrica", price: null, cond: "NOVO", apps: [["Hyundai", "HB20", 2013, 2019]] },
  { code: "EX-BDH-001", name: "Bomba de direção hidráulica (exemplo)", cat: "bombas-de-direcao", price: 72000, cond: "REMANUFATURADO", apps: [["Ford", "Ka", 2008, 2013]] },
  { code: "EX-RES-001", name: "Reservatório de fluido (exemplo)", cat: "reservatorios", price: 8900, cond: "NOVO", apps: [["Volkswagen", "Fox", 2010, 2016]] },
  { code: "EX-KIT-001", name: "Kit de reparo para caixa hidráulica (exemplo)", cat: "kits-e-reparos", price: 15900, cond: "NOVO", apps: [["Fiat", "Palio", 2004, 2012]] },
  { code: "EX-OLE-001", name: "Óleo hidráulico ATF 1L (exemplo)", cat: "oleos-hidraulicos", price: 4500, cond: "NOVO", apps: [] },
] as const;

const policyBody = `> **Atenção:** este texto é uma estrutura inicial. Os trechos marcados com [VALIDAR] precisam ser confirmados pela Nova Direção antes da publicação. Nenhuma regra comercial ou jurídica foi definida pelo desenvolvedor.

## Condições para solicitação de troca
- Prazo para solicitar troca: [VALIDAR — prazo em dias a partir do recebimento]
- Estado da peça para troca: [VALIDAR — ex.: sem sinais de instalação, na embalagem original]

## Procedimento para devolução
1. Entre em contato pelos canais de atendimento informando o número do pedido.
2. [VALIDAR — envio ou entrega na loja; quem arca com o frete]
3. [VALIDAR — prazo de análise técnica e forma de reembolso ou substituição]

## Garantia dos produtos
- Prazo de garantia: [VALIDAR — por tipo de produto e condição (novo/remanufaturado)]
- Cobertura: [VALIDAR]

## Produtos com sinais de mau uso
[VALIDAR — descrever o que caracteriza mau uso e como afeta a garantia]

## Peças danificadas por instalação incorreta
[VALIDAR — ex.: exigência de instalação por profissional qualificado]

## Comprovante de compra
Para qualquer solicitação de troca ou garantia é necessário apresentar o comprovante de compra. [VALIDAR — documentos aceitos]

## Canais de atendimento
- WhatsApp: (81) 99753-3811
- Loja física: Candeias, Jaboatão dos Guararapes/PE — [VALIDAR endereço completo]
`;

const privacyBody = `> **Atenção:** estrutura inicial a ser revisada pela Nova Direção e, de preferência, por assessoria jurídica. [VALIDAR]

## Quais dados coletamos
- **Pedidos:** produtos, quantidades, observações e, se você informar, nome e telefone. Usados para atender sua solicitação pelo WhatsApp.
- **Navegação (somente com seu consentimento):** páginas e produtos visitados, buscas e ações no carrinho, associados a um identificador anônimo. Não coletamos nome, e-mail ou documento nesse processo.

## Cookies
- **Necessários:** guardam o carrinho e sua escolha de consentimento. Sempre ativos.
- **Análise:** medem o uso do site para melhorar o catálogo. Ativados só se você aceitar.
- **Marketing:** ferramentas como Google Analytics/Tag Manager, quando configuradas. Ativadas só se você aceitar.

Você pode alterar sua escolha a qualquer momento pelo link "Preferências de cookies" no rodapé.

## Retenção
Eventos de navegação são apagados após 25 meses. [VALIDAR prazo de guarda dos pedidos]

## Seus direitos (LGPD)
Você pode solicitar acesso, correção ou exclusão dos seus dados pelo WhatsApp (81) 99753-3811. [VALIDAR canal e encarregado (DPO)]
`;

const aboutBody = `A Nova Direção é uma empresa especializada no segmento de direção automotiva, com mais de 20 anos de experiência no mercado.

Possuímos conhecimento técnico, estrutura e capacidade de atendimento para atender clientes em todo o território nacional.

## Nossa estrutura
- **Fábrica** localizada em Itapevi, São Paulo.
- **Loja física** localizada em Candeias, Jaboatão dos Guararapes, Pernambuco, na região metropolitana do Recife.

## O que fazemos
Trabalhamos com soluções em direção automotiva, oferecendo produtos e componentes para oficinas, distribuidores, lojistas e consumidores.

## Nossa missão
Oferecer qualidade, confiança, segurança e atendimento especializado.
`;

async function main() {
  for (const [i, [name, slug]] of categories.entries()) {
    await db.category.upsert({ where: { slug }, update: {}, create: { name, slug, sortOrder: i } });
  }

  const brand = await db.brand.upsert({
    where: { slug: "marca-exemplo" },
    update: {},
    create: { name: "Marca exemplo", slug: "marca-exemplo" },
  });

  for (const p of demoProducts) {
    const category = await db.category.findUniqueOrThrow({ where: { slug: p.cat } });
    const slug = p.code.toLowerCase();
    const exists = await db.product.findUnique({ where: { code: p.code } });
    if (exists) continue;
    await db.product.create({
      data: {
        code: p.code,
        name: p.name,
        slug,
        categoryId: category.id,
        brandId: brand.id,
        priceCents: p.price,
        condition: p.cond,
        isDemo: true,
        featured: true,
        shortDescription: "Produto demonstrativo para configuração inicial. Substitua pelos produtos reais no painel.",
        description:
          "Este é um produto de EXEMPLO criado para testar o catálogo, o carrinho e o envio de pedidos. Ele não representa um produto real da Nova Direção e deve ser excluído antes da publicação.",
        warranty: "[Exemplo] Informar a garantia real no painel.",
        applications: {
          create: p.apps.map(([make, model, yearFrom, yearTo]) => ({ make, model, yearFrom, yearTo })),
        },
      },
    });
  }

  const units = [
    { name: "Fábrica", kind: "FABRICA", city: "Itapevi", state: "SP", sortOrder: 0 },
    { name: "Loja física", kind: "LOJA", district: "Candeias", city: "Jaboatão dos Guararapes", state: "PE", sortOrder: 1 },
  ];
  if ((await db.unit.count()) === 0) await db.unit.createMany({ data: units });

  const pages = [
    { slug: "sobre", title: "Sobre a Nova Direção", body: aboutBody, needsValidation: false, published: true },
    { slug: "politica-de-trocas-e-garantia", title: "Política de Trocas e Garantia", body: policyBody, needsValidation: true, published: true },
    { slug: "privacidade", title: "Política de Privacidade e Cookies", body: privacyBody, needsValidation: true, published: true },
  ];
  for (const page of pages) {
    await db.contentPage.upsert({ where: { slug: page.slug }, update: {}, create: page });
  }

  console.log("Seed concluído: categorias, produtos demonstrativos, unidades e páginas.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
