import { notFound } from "next/navigation";
import { getContentPage } from "@/features/content/pages";
import { PageHero } from "./page-hero";
import { Markdown } from "./markdown";

export async function ContentPageView({ slug, text }: { slug: string; text?: string }) {
  const page = await getContentPage(slug);
  if (!page) notFound();
  return (
    <>
      <PageHero title={page.title} text={text} crumbs={[{ label: page.title }]} />
      <div className="container-site py-12 sm:py-16">
        <article className="mx-auto max-w-3xl">
          <Markdown>{page.body}</Markdown>
          <p className="mt-12 border-t border-line pt-6 text-xs text-ink-soft">Atualizado em {page.updatedAt.toLocaleDateString("pt-BR", { timeZone: "America/Recife" })}</p>
        </article>
      </div>
    </>
  );
}
