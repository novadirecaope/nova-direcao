/**
 * Cria (ou redefine a senha de) um usuário administrador.
 * Uso: npm run admin:create -- --email voce@empresa.com --name "Seu Nome"
 * A senha é pedida no terminal (ou via ADMIN_PASSWORD) e nunca é salva em texto puro.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { parseArgs } from "node:util";
import { hashPassword } from "better-auth/crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  const { values } = parseArgs({
    options: { email: { type: "string" }, name: { type: "string" }, role: { type: "string", default: "ADMIN" } },
  });
  const email = values.email?.trim().toLowerCase();
  if (!email) throw new Error("Informe --email");
  const role = (values.role ?? "ADMIN").toUpperCase();
  if (!["ADMIN", "GERENTE", "ATENDENTE"].includes(role)) throw new Error("--role deve ser ADMIN, GERENTE ou ATENDENTE");

  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    const rl = createInterface({ input: stdin, output: stdout });
    password = await rl.question("Senha (mínimo 10 caracteres): ");
    rl.close();
  }
  if (!password || password.length < 10) throw new Error("A senha precisa ter pelo menos 10 caracteres.");

  const hash = await hashPassword(password);
  const existing = await db.user.findUnique({ where: { email } });
  const user =
    existing ??
    (await db.user.create({
      data: { id: randomUUID(), email, name: values.name ?? email.split("@")[0], role: role as never, emailVerified: true },
    }));
  if (existing) await db.user.update({ where: { id: user.id }, data: { role: role as never, active: true } });

  const account = await db.account.findFirst({ where: { userId: user.id, providerId: "credential" } });
  if (account) await db.account.update({ where: { id: account.id }, data: { password: hash } });
  else
    await db.account.create({
      data: { id: randomUUID(), accountId: user.id, providerId: "credential", userId: user.id, password: hash },
    });

  console.log(`${existing ? "Atualizado" : "Criado"}: ${email} (${role}). Acesse /admin/login.`);
}

main()
  .catch((e) => {
    console.error(e.message ?? e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
