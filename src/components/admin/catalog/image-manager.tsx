"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { reorderImages, updateImageAlt, deleteProductImage } from "@/features/catalog/actions";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Img = { id: string; url: string; alt: string | null };

export function ImageManager({ productId, images: initial }: { productId: string; images: Img[] }) {
  const router = useRouter();
  const [images, setImages] = useState(initial);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    for (const file of Array.from(files)) {
      setUploading((n) => n + 1);
      const fd = new FormData();
      fd.set("file", file);
      fd.set("target", "product");
      fd.set("id", productId);
      try {
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const json = await res.json();
        if (!res.ok) setError(`${file.name}: ${json.error ?? "falha no envio"}`);
        else setImages((all) => [...all, json.image]);
      } catch {
        setError(`${file.name}: falha de conexão`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (input.current) input.current.value = "";
    router.refresh();
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= images.length) return;
    const next = [...images];
    [next[i], next[j]] = [next[j], next[i]];
    setImages(next);
    start(async () => { await reorderImages(productId, next.map((x) => x.id)); });
  }

  function remove(id: string) {
    setImages((all) => all.filter((x) => x.id !== id));
    start(async () => { await deleteProductImage(id); router.refresh(); });
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-sans text-base font-semibold">Imagens</h2>
          <p className="text-xs text-ink-soft">A primeira é a imagem principal. JPG, PNG ou WebP até 8 MB; convertidas para WebP automaticamente.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((img, i) => (
          <div key={img.id} className={cn("overflow-hidden rounded-xl border bg-white", i === 0 ? "border-navy-900 ring-2 ring-navy-900/10" : "border-line")}>
            <div className="relative aspect-square bg-surface">
              <Image src={img.url} alt={img.alt ?? ""} fill sizes="200px" className="object-cover" />
              {i === 0 ? <span className="absolute left-2 top-2 rounded bg-navy-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Principal</span> : null}
            </div>
            <div className="space-y-2 p-2">
              <input
                defaultValue={img.alt ?? ""}
                placeholder="Texto alternativo"
                aria-label="Texto alternativo da imagem"
                onBlur={(e) => { if (e.target.value !== (img.alt ?? "")) start(async () => { await updateImageAlt(img.id, e.target.value); }); }}
                className="w-full rounded-md border border-line px-2 py-1.5 text-xs focus:border-navy-900 focus:outline-none"
              />
              <div className="flex items-center justify-between">
                <div className="flex">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="grid size-8 place-items-center rounded-md text-ink-soft hover:bg-surface disabled:opacity-30" aria-label="Mover para a esquerda"><ArrowUp className="size-4 -rotate-90" /></button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} className="grid size-8 place-items-center rounded-md text-ink-soft hover:bg-surface disabled:opacity-30" aria-label="Mover para a direita"><ArrowDown className="size-4 -rotate-90" /></button>
                </div>
                <button type="button" onClick={() => remove(img.id)} className="grid size-8 place-items-center rounded-md text-ink-soft hover:bg-brand-red-soft hover:text-brand-red-dark" aria-label="Excluir imagem"><Trash2 className="size-4" /></button>
              </div>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}
          className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-navy-200 text-sm text-ink-soft transition hover:border-navy-900 hover:bg-navy-50 hover:text-navy-900"
        >
          {uploading > 0 ? <LoaderCircle className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
          {uploading > 0 ? `Enviando ${uploading}...` : "Adicionar fotos"}
        </button>
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => upload(e.target.files)} />
      {error ? <p role="alert" className="mt-3 text-sm text-brand-red-dark">{error}</p> : null}
    </Card>
  );
}
