"use client";

import { formDataOf } from "@/components/admin/content/action-form";
import { startTransition, useActionState, useState } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { updateOrderStatus } from "@/features/orders/actions";
import { ORDER_STATUSES, STATUS_LABEL, type OrderStatusKey } from "@/features/orders/status";
import type { ActionResult } from "@/lib/action-result";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

export function OrderStatusForm({ orderId, status, confirmedSale }: { orderId: string; status: OrderStatusKey; confirmedSale: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(updateOrderStatus, { ok: true });
  const [selected, setSelected] = useState<OrderStatusKey>(status);
  const fe = state.ok ? {} : (state.fieldErrors ?? {});
  return (
    <form onSubmit={(e) => { e.preventDefault(); const fd = formDataOf(e); startTransition(() => action(fd)); }} className="space-y-4">
      <input type="hidden" name="orderId" value={orderId} />
      <Field label="Status" htmlFor="status">
        <Select id="status" name="status" value={selected} onChange={(e) => setSelected(e.target.value as OrderStatusKey)}>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </Select>
      </Field>
      {selected === "VENDA_CONCLUIDA" ? (
        <Field label="Valor real da venda (R$)" htmlFor="saleValue" error={fe.saleValue} hint="Valor efetivamente faturado, com descontos e frete, se houver.">
          <Input id="saleValue" name="saleValue" defaultValue={confirmedSale} inputMode="decimal" placeholder="0,00" required />
        </Field>
      ) : null}
      <Field label="Anotação (opcional)" htmlFor="note">
        <Textarea id="note" name="note" maxLength={500} className="min-h-20" placeholder="Ex.: cliente pediu prazo de entrega" />
      </Field>
      {!state.ok ? <p className="text-sm text-brand-red-dark">{state.error}</p> : null}
      {state.ok && state.message ? <p className="flex items-center gap-2 text-sm text-cta"><CheckCircle2 className="size-4" /> {state.message}</p> : null}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin" /> : null} Atualizar pedido</Button>
    </form>
  );
}
