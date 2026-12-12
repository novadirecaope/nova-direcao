"use client";

import { saveContactSettings, saveHomeSettings, saveInstagramProfile, saveAnalyticsSettings, saveContentPage } from "@/features/content/actions";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";
import { FormFooter, useFormAction } from "./action-form";

type Contact = { whatsapp: string; whatsappDisplay: string; email: string; instagramUrl: string; instagramHandle: string; siteUrl: string };
type Home = { heroTitle: string; heroSubtitle: string; highlights: { title: string; text: string }[]; aboutTitle: string; aboutText: string; ctaTitle: string; ctaText: string };

export function ContactForm({ value }: { value: Contact }) {
  const { state, pending, fe, done, formAction } = useFormAction(saveContactSettings);
  return (
    <Card className="p-4 sm:p-6">
      <form action={formAction} className="grid gap-4 sm:grid-cols-2">
        <Field label="WhatsApp comercial (recebe os pedidos)" htmlFor="whatsapp" error={fe.whatsapp} hint="DDI + DDD + número, ex.: 5581997533811">
          <Input id="whatsapp" name="whatsapp" defaultValue={value.whatsapp} inputMode="numeric" required />
        </Field>
        <Field label="WhatsApp como aparece no site" htmlFor="whatsappDisplay" error={fe.whatsappDisplay}>
          <Input id="whatsappDisplay" name="whatsappDisplay" defaultValue={value.whatsappDisplay} placeholder="(81) 99753-3811" />
        </Field>
        <Field label="E-mail de contato" htmlFor="email" error={fe.email}>
          <Input id="email" name="email" type="email" defaultValue={value.email} />
        </Field>
        <Field label="Endereço do site em produção" htmlFor="siteUrl" error={fe.siteUrl} hint="Usado no link de resumo enviado no WhatsApp.">
          <Input id="siteUrl" name="siteUrl" defaultValue={value.siteUrl} placeholder="https://www.novadirecao.com.br" />
        </Field>
        <Field label="Link do Instagram" htmlFor="instagramUrl" error={fe.instagramUrl}>
          <Input id="instagramUrl" name="instagramUrl" defaultValue={value.instagramUrl} placeholder="https://www.instagram.com/..." />
        </Field>
        <Field label="Usuário do Instagram" htmlFor="instagramHandle" error={fe.instagramHandle}>
          <Input id="instagramHandle" name="instagramHandle" defaultValue={value.instagramHandle} placeholder="novadirecao" />
        </Field>
        <div className="sm:col-span-2">
          <FormFooter pending={pending} state={state} done={done} />
        </div>
      </form>
    </Card>
  );
}

export function HomeForm({ value }: { value: Home }) {
  const { state, pending, fe, done, formAction } = useFormAction(saveHomeSettings);
  return (
    <Card className="p-4 sm:p-6">
      <form action={formAction} className="grid gap-4">
        <h3 className="font-bold text-navy-900">Destaque principal (topo da página)</h3>
        <Field label="Título" htmlFor="heroTitle" error={fe.heroTitle}>
          <Input id="heroTitle" name="heroTitle" defaultValue={value.heroTitle} required maxLength={90} />
        </Field>
        <Field label="Subtítulo" htmlFor="heroSubtitle" error={fe.heroSubtitle}>
          <Textarea id="heroSubtitle" name="heroSubtitle" defaultValue={value.heroSubtitle} maxLength={300} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-line p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Número de destaque {i + 1}</p>
              <Input aria-label={`Destaque ${i + 1}: título`} name={`h${i}title`} defaultValue={value.highlights[i]?.title} maxLength={24} className="mb-2" />
              <Input aria-label={`Destaque ${i + 1}: texto`} name={`h${i}text`} defaultValue={value.highlights[i]?.text} maxLength={80} />
            </div>
          ))}
        </div>
        <h3 className="mt-2 font-bold text-navy-900">Seção “Sobre” da página inicial</h3>
        <Field label="Título" htmlFor="aboutTitle" error={fe.aboutTitle}>
          <Input id="aboutTitle" name="aboutTitle" defaultValue={value.aboutTitle} maxLength={120} />
        </Field>
        <Field label="Texto" htmlFor="aboutText" error={fe.aboutText}>
          <Textarea id="aboutText" name="aboutText" defaultValue={value.aboutText} maxLength={1200} className="min-h-32" />
        </Field>
        <h3 className="mt-2 font-bold text-navy-900">Chamada final</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Título" htmlFor="ctaTitle" error={fe.ctaTitle}>
            <Input id="ctaTitle" name="ctaTitle" defaultValue={value.ctaTitle} maxLength={90} />
          </Field>
          <Field label="Texto" htmlFor="ctaText" error={fe.ctaText}>
            <Input id="ctaText" name="ctaText" defaultValue={value.ctaText} maxLength={200} />
          </Field>
        </div>
        <FormFooter pending={pending} state={state} done={done} />
      </form>
    </Card>
  );
}

export function InstagramProfileForm({ value }: { value: { profileName: string; bio: string } }) {
  const { state, pending, fe, done, formAction } = useFormAction(saveInstagramProfile);
  return (
    <Card className="p-4 sm:p-6">
      <form action={formAction} className="grid gap-4">
        <Field label="Nome exibido" htmlFor="profileName" error={fe.profileName}>
          <Input id="profileName" name="profileName" defaultValue={value.profileName} maxLength={60} />
        </Field>
        <Field label="Bio (texto da seção Instagram)" htmlFor="bio" error={fe.bio}>
          <Textarea id="bio" name="bio" defaultValue={value.bio} maxLength={300} />
        </Field>
        <FormFooter pending={pending} state={state} done={done} />
      </form>
    </Card>
  );
}

export function AnalyticsSettingsForm({ value }: { value: { abandonmentHours: number } }) {
  const { state, pending, fe, done, formAction } = useFormAction(saveAnalyticsSettings);
  return (
    <Card className="p-4 sm:p-6">
      <form action={formAction} className="grid max-w-md gap-4">
        <Field label="Considerar carrinho abandonado após (horas)" htmlFor="abandonmentHours" error={fe.abandonmentHours} hint="Tempo sem atividade em um carrinho com itens que não virou pedido.">
          <Input id="abandonmentHours" name="abandonmentHours" type="number" min={1} max={720} defaultValue={value.abandonmentHours} />
        </Field>
        <FormFooter pending={pending} state={state} done={done} />
      </form>
    </Card>
  );
}

export function ContentPageForm({ page }: { page: { slug: string; title: string; body: string; needsValidation: boolean; published: boolean } }) {
  const { state, pending, fe, done, formAction } = useFormAction(saveContentPage);
  return (
    <Card className="p-4 sm:p-6">
      <form action={formAction} className="grid gap-4">
        <input type="hidden" name="slug" value={page.slug} />
        <Field label="Título" htmlFor="title" error={fe.title}>
          <Input id="title" name="title" defaultValue={page.title} required />
        </Field>
        <Field
          label="Texto"
          htmlFor="body"
          error={fe.body}
          hint="Formatação: ## Título, **negrito**, - item de lista. Trechos com [VALIDAR] aparecem destacados até a empresa confirmar."
        >
          <Textarea id="body" name="body" defaultValue={page.body} className="min-h-[420px] font-mono text-sm" />
        </Field>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={page.published} className="size-4 accent-navy-900" /> Publicada no site</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="needsValidation" defaultChecked={page.needsValidation} className="size-4 accent-navy-900" /> Ainda precisa de validação da empresa</label>
        </div>
        <FormFooter pending={pending} state={state} done={done} />
      </form>
    </Card>
  );
}
