import { CheckCircle2, CircleDashed } from "lucide-react";
import { requirePermission } from "@/server/permissions";
import { getSetting } from "@/features/content/settings";
import { PageHeader } from "@/components/admin/page-header";
import { AnalyticsSettingsForm } from "@/components/admin/content/settings-forms";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Configurações" };

export default async function SettingsPage() {
  await requirePermission("settings.manage");
  const analytics = await getSetting("analytics");
  const env = (k: string) => Boolean(process.env[k]);
  const integrations = [
    { name: "Banco de dados (PostgreSQL)", ok: env("DATABASE_URL"), detail: "DATABASE_URL e DIRECT_URL" },
    { name: "Armazenamento de imagens (Supabase Storage)", ok: env("SUPABASE_URL") && env("SUPABASE_SERVICE_ROLE_KEY"), detail: "SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e SUPABASE_STORAGE_BUCKET" },
    { name: "Google Tag Manager", ok: env("NEXT_PUBLIC_GTM_ID"), detail: "NEXT_PUBLIC_GTM_ID (o GA4 é configurado dentro do GTM). Só carrega com consentimento de marketing." },
    { name: "Instagram (API da Meta)", ok: env("INSTAGRAM_ACCESS_TOKEN"), detail: "INSTAGRAM_ACCESS_TOKEN" },
    { name: "Tarefas agendadas (cron)", ok: env("CRON_SECRET"), detail: "CRON_SECRET (sincroniza o Instagram e apaga dados antigos)" },
  ];
  return (
    <>
      <PageHeader title="Configurações" description="Parâmetros do painel e situação das integrações." />
      <div className="space-y-8">
        <section>
          <h2 className="mb-3 text-lg font-bold">Métricas</h2>
          <AnalyticsSettingsForm value={analytics} />
        </section>
        <section>
          <h2 className="mb-3 text-lg font-bold">Integrações</h2>
          <Card className="divide-y divide-line">
            {integrations.map((i) => (
              <div key={i.name} className="flex items-start gap-3 p-4">
                {i.ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" /> : <CircleDashed className="mt-0.5 size-5 shrink-0 text-ink-soft" />}
                <div>
                  <p className="font-medium">{i.name} <span className={i.ok ? "text-sm text-emerald-700" : "text-sm text-ink-soft"}>· {i.ok ? "configurado" : "não configurado"}</span></p>
                  <p className="text-sm text-ink-soft">Variáveis: {i.detail}. Os valores ficam no painel da hospedagem (Vercel) e nunca aparecem aqui.</p>
                </div>
              </div>
            ))}
          </Card>
        </section>
      </div>
    </>
  );
}
