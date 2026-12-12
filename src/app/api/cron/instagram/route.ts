import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { cronAuthorized } from "@/server/cron";
import { instagramCron } from "@/features/instagram/sync";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!cronAuthorized(req)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    const result = await instagramCron();
    revalidatePath("/", "layout");
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
