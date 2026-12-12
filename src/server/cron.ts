import "server-only";
import type { NextRequest } from "next/server";

/** A Vercel envia "Authorization: Bearer <CRON_SECRET>" nas chamadas de cron. */
export function cronAuthorized(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret) && req.headers.get("authorization") === `Bearer ${secret}`;
}
