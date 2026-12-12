import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { getSetting } from "@/features/content/settings";
import { getInstagramToken, instagramConfigured } from "@/features/instagram/sync";
import { InstagramProfileForm } from "@/components/admin/content/settings-forms";
import { InstagramPostEditor } from "@/components/admin/content/list-editors";
import { InstagramSyncButton } from "@/components/admin/content/sync-button";
import { Card } from "@/components/ui/card";
import { TIMEZONE } from "@/lib/dates";

export const metadata = { title: "Instagram" };
const fmt = (s?: string | null) => (s ? new Date(s).toLocaleString("pt-BR", { timeZone: TIMEZONE, dateStyle: "short", timeStyle: "short" }) : "—");

export default async function InstagramAdminPage() {
  await requirePermission("content.manage");
  const [profile, contact, posts, syncRow, token] = await Promise.all([
    getSetting("instagram"),
    getSetting("contact"),
    db.instagramPost.findMany({ orderBy: [{ sortOrder: "asc" }, { postedAt: "desc" }] }),
    db.siteSetting.findUnique({ where: { key: "instagramSync" } }),
    getInstagramToken(),
  ]);
  const configured = instagramConfigured();
  const sync = syncRow?.value as { at?: string; created?: number } | undefined;

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-lg font-bold">Integração automática (API da Meta)</h2>
        <Card className="p-4 sm:p-6">
          {configured ? (
            <div className="space-y-3 text-sm">
              <p>Status: <strong className="text-emerald-700">configurada</strong>. Os posts novos são importados todo dia às 6h e o token é renovado automaticamente.</p>
              <p className="text-ink-soft">Última sincronização: {fmt(sync?.at)} · Token válido até: {fmt(token?.expiresAt)}</p>
              <InstagramSyncButton />
            </div>
          ) : (
            <div className="space-y-2 text-sm text-ink-soft">
              <p><strong className="text-ink">Ainda não configurada.</strong> Para importar os posts automaticamente é preciso uma conta profissional do Instagram e um token de acesso da Meta (variável INSTAGRAM_ACCESS_TOKEN). O passo a passo está no README do projeto.</p>
              <p>Enquanto isso, adicione posts manualmente abaixo. O link do perfil ({contact.instagramUrl || "não informado"}) é editado em “Página inicial e contatos”.</p>
            </div>
          )}
        </Card>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold">Perfil exibido no site</h2>
        <InstagramProfileForm value={profile} />
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold">Posts exibidos</h2>
        <InstagramPostEditor
          items={posts.map((p) => ({ id: p.id, source: p.source, imageUrl: p.imageUrl, caption: p.caption, permalink: p.permalink, postedAt: p.postedAt ? p.postedAt.toLocaleDateString("en-CA", { timeZone: TIMEZONE }) : null, sortOrder: p.sortOrder, visible: p.visible }))}
        />
      </section>
    </div>
  );
}
