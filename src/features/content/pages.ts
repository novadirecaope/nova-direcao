import "server-only";
import { db } from "@/server/db";

export async function getContentPage(slug: string) {
  return db.contentPage.findFirst({ where: { slug, published: true } });
}
