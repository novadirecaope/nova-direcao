"use client";

import { useState } from "react";
import { KeyRound, Pencil, Plus } from "lucide-react";
import { createUser, updateUser, resetUserPassword } from "@/features/users/actions";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { FormFooter, useFormAction } from "@/components/admin/content/action-form";

export type UserItem = { id: string; name: string; email: string; role: string; active: boolean; createdAt: string; lastSeen: string | null };

const ROLE_LABEL: Record<string, string> = { ADMIN: "Administrador", GERENTE: "Gerente", ATENDENTE: "Atendente" };
const ROLE_HINT = "Administrador: tudo, inclusive usuários e configurações. Gerente: pedidos, catálogo, conteúdo, métricas e relatórios. Atendente: pedidos e consulta ao catálogo.";

function RoleSelect({ id, defaultValue }: { id: string; defaultValue?: string }) {
  return (
    <Select id={id} name="role" defaultValue={defaultValue ?? "ATENDENTE"}>
      <option value="ATENDENTE">Atendente</option>
      <option value="GERENTE">Gerente</option>
      <option value="ADMIN">Administrador</option>
    </Select>
  );
}

export function UserEditor({ users, meId }: { users: UserItem[]; meId: string }) {
  const [mode, setMode] = useState<{ id: string; kind: "edit" | "password" } | "new" | null>(null);
  const close = () => setMode(null);
  return (
    <div className="space-y-3">
      {mode === "new" ? <NewUserForm onClose={close} /> : <Button onClick={() => setMode("new")}><Plus className="size-4" /> Novo usuário</Button>}
      <Card className="divide-y divide-line overflow-hidden">
        {users.map((u) => (
          <div key={u.id} className="p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-navy-900">{u.name} {u.id === meId ? <span className="text-xs font-normal text-ink-soft">(você)</span> : null}</p>
                <p className="truncate text-sm text-ink-soft">{u.email}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge tone="navy">{ROLE_LABEL[u.role] ?? u.role}</Badge>
                  {u.active ? <Badge tone="green">Ativo</Badge> : <Badge tone="gray">Desativado</Badge>}
                  <Badge tone="neutral">Último acesso: {u.lastSeen ?? "nunca"}</Badge>
                </div>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => setMode({ id: u.id, kind: "edit" })} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-ink-soft hover:bg-surface hover:text-navy-900"><Pencil className="size-4" /> Editar</button>
                <button type="button" onClick={() => setMode({ id: u.id, kind: "password" })} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-ink-soft hover:bg-surface hover:text-navy-900"><KeyRound className="size-4" /> Senha</button>
              </div>
            </div>
            {mode !== "new" && mode?.id === u.id ? (
              <div className="mt-3">{mode.kind === "edit" ? <EditUserForm user={u} onClose={close} /> : <PasswordForm user={u} onClose={close} />}</div>
            ) : null}
          </div>
        ))}
      </Card>
    </div>
  );
}

function NewUserForm({ onClose }: { onClose: () => void }) {
  const { state, pending, fe, done, formAction } = useFormAction(createUser);
  return (
    <Card className="p-4 sm:p-5">
      <form action={formAction} className="grid gap-3 sm:grid-cols-2">
        <Field label="Nome" htmlFor="nu-name" error={fe.name}><Input id="nu-name" name="name" required autoFocus /></Field>
        <Field label="E-mail (login)" htmlFor="nu-email" error={fe.email}><Input id="nu-email" name="email" type="email" required autoComplete="off" /></Field>
        <Field label="Papel" htmlFor="nu-role" error={fe.role} hint={ROLE_HINT}><RoleSelect id="nu-role" /></Field>
        <Field label="Senha inicial" htmlFor="nu-pass" error={fe.password} hint="Mínimo de 10 caracteres. Combine com a pessoa a troca após o primeiro acesso."><Input id="nu-pass" name="password" type="password" minLength={10} required autoComplete="new-password" /></Field>
        <div className="sm:col-span-2"><FormFooter pending={pending} state={state} done={done} label="Criar usuário"><Button type="button" variant="ghost" onClick={onClose}>Fechar</Button></FormFooter></div>
      </form>
    </Card>
  );
}

function EditUserForm({ user, onClose }: { user: UserItem; onClose: () => void }) {
  const { state, pending, fe, done, formAction } = useFormAction(updateUser, onClose);
  return (
    <form action={formAction} className="grid gap-3 rounded-xl border border-line bg-surface/60 p-4 sm:grid-cols-3">
      <input type="hidden" name="id" value={user.id} />
      <Field label="Nome" htmlFor={`eu-n-${user.id}`} error={fe.name}><Input id={`eu-n-${user.id}`} name="name" defaultValue={user.name} required /></Field>
      <Field label="Papel" htmlFor={`eu-r-${user.id}`} error={fe.role}><RoleSelect id={`eu-r-${user.id}`} defaultValue={user.role} /></Field>
      <label className="flex items-center gap-2.5 self-end pb-3 text-sm"><input type="checkbox" name="active" defaultChecked={user.active} className="size-4 accent-navy-900" /> Acesso ativo</label>
      <div className="sm:col-span-3"><FormFooter pending={pending} state={state} done={done} label="Salvar"><Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button></FormFooter></div>
    </form>
  );
}

function PasswordForm({ user, onClose }: { user: UserItem; onClose: () => void }) {
  const { state, pending, fe, done, formAction } = useFormAction(resetUserPassword);
  return (
    <form action={formAction} className="grid gap-3 rounded-xl border border-line bg-surface/60 p-4 sm:grid-cols-2">
      <input type="hidden" name="id" value={user.id} />
      <Field label={`Nova senha para ${user.name}`} htmlFor={`pw-${user.id}`} error={fe.password}><Input id={`pw-${user.id}`} name="password" type="password" minLength={10} required autoComplete="new-password" /></Field>
      <div className="sm:col-span-2"><FormFooter pending={pending} state={state} done={done} label="Redefinir senha"><Button type="button" variant="ghost" onClick={onClose}>Fechar</Button></FormFooter></div>
    </form>
  );
}
