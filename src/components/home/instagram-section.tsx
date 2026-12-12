import Image from "next/image";
import { SectionHeading } from "@/components/site/section-heading";
import { Reveal } from "@/components/site/reveal";
import { InstagramIcon } from "@/components/site/icons";

type Post = { id: string; imageUrl: string; caption: string | null; permalink: string };

export function InstagramSection({ profileName, bio, handle, url, posts }: { profileName: string; bio: string; handle: string; url: string; posts: Post[] }) {
  return (
    <section className="bg-surface py-20 sm:py-24">
      <div className="container-site">
        <SectionHeading eyebrow="Instagram" title="Acompanhe a Nova Direção" align="center" />
        <Reveal className="mx-auto flex max-w-3xl flex-col items-center gap-5 rounded-3xl border border-line bg-white p-6 text-center shadow-[var(--shadow-card)] sm:flex-row sm:p-8 sm:text-left">
          <div className="rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[3px]">
            <Image src="/brand/icon-512.png" alt="Nova Direção" width={96} height={96} className="size-20 rounded-full border-4 border-white sm:size-24" />
          </div>
          <div className="flex-1">
            <p className="font-display text-xl font-bold">{profileName}</p>
            {handle ? <p className="text-sm text-ink-soft">{handle}</p> : null}
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{bio}</p>
          </div>
          {url ? (
            <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#d62976] to-[#4f5bd5] px-5 text-sm font-semibold text-white transition hover:opacity-90">
              <InstagramIcon className="size-4" /> Seguir no Instagram
            </a>
          ) : null}
        </Reveal>
        {posts.length > 0 ? (
          <div className="mt-8 grid grid-cols-3 gap-1.5 sm:gap-3 lg:grid-cols-6">
            {posts.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.04}>
                <a href={p.permalink} target="_blank" rel="noopener noreferrer" className="group relative block aspect-square overflow-hidden rounded-lg sm:rounded-xl">
                  <Image src={p.imageUrl} alt={p.caption?.slice(0, 100) ?? "Publicação da Nova Direção no Instagram"} fill sizes="(min-width:1024px) 16vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                  <span className="absolute inset-0 grid place-items-center bg-navy-900/0 text-white opacity-0 transition group-hover:bg-navy-900/50 group-hover:opacity-100"><InstagramIcon className="size-6" /></span>
                </a>
              </Reveal>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
