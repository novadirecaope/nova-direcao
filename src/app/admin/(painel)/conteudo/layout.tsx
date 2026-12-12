import { requirePermission } from "@/server/permissions";
import { PageHeader } from "@/components/admin/page-header";
import { ContentTabs } from "@/components/admin/content/content-tabs";

export default async function ContentLayout({ children }: { children: React.ReactNode }) {
  await requirePermission("content.manage");
  return (
    <>
      <PageHeader title="Conteúdo do site" description="Tudo o que for salvo aqui é publicado no site em instantes." />
      <ContentTabs />
      {children}
    </>
  );
}
