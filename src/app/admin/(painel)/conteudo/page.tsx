import { requirePermission } from "@/server/permissions";
import { getSetting } from "@/features/content/settings";
import { ContactForm, HomeForm } from "@/components/admin/content/settings-forms";

export const metadata = { title: "Conteúdo" };

export default async function ContentHomePage() {
  await requirePermission("content.manage");
  const [home, contact] = await Promise.all([getSetting("home"), getSetting("contact")]);
  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-lg font-bold">Contatos e WhatsApp</h2>
        <ContactForm value={contact} />
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold">Textos da página inicial</h2>
        <HomeForm value={home} />
      </section>
    </div>
  );
}
