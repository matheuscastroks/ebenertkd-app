import { SelectField, SelectItem } from "@/components/ui/select";
import { Suspense } from "react";
import { createAcademyItemAction, setAcademyItemStatusAction } from "@/app/actions/academy-items";
import { PortalShell } from "@/components/dashboard/portal-shell";
import { FormSubmitButton } from "@/components/shared/form-submit-button";
import { OperationToast } from "@/components/shared/operation-toast";
import { ResponsiveDialog } from "@/components/shared/responsive-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { InlineRowsSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { listAcademyItems } from "@/features/academy/items-service";
import type { Profile } from "@/features/auth/types";
import { requireProfile } from "@/lib/auth/session";
import { ROUTES } from "@/lib/navigation/routes";

type Item = Awaited<ReturnType<typeof listAcademyItems>>[number];
type ItemQuery = { saved?: string; error?: string };

const deliveryDate = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo"
});

function NewItemDialog() {
  return (
    <ResponsiveDialog
      trigger={<Button className="min-h-11">Cadastrar item</Button>}
      title="Cadastrar item"
      description="Registre um objeto encontrado ou um item que precisa ser entregue."
    >
      <form action={createAcademyItemAction} className="space-y-4">
        <Field>
          <FieldLabel htmlFor="academy-item-kind">Tipo</FieldLabel>
          <SelectField id="academy-item-kind" name="kind" defaultValue="found" className="min-h-11">
            <SelectItem value="found">Achado</SelectItem>
            <SelectItem value="delivery">Entrega</SelectItem>
          </SelectField>
        </Field>
        <Field>
          <FieldLabel htmlFor="academy-item-description">Descrição do item</FieldLabel>
          <Textarea id="academy-item-description" name="description" rows={3} minLength={3} maxLength={255} required />
        </Field>
        <Field>
          <FieldLabel htmlFor="academy-item-holder">Responsável ou destinatário (opcional)</FieldLabel>
          <Input id="academy-item-holder" name="holder_name" maxLength={128} className="min-h-11" />
        </Field>
        <FormSubmitButton className="min-h-11 w-full" pendingLabel="Cadastrando…">Salvar item</FormSubmitButton>
      </form>
    </ResponsiveDialog>
  );
}

function ItemStatusDialog({ item }: { item: Item }) {
  const delivered = item.status === "delivered";
  const label = delivered ? "Corrigir entrega" : "Marcar como entregue";
  return (
    <ResponsiveDialog
      trigger={<Button variant="outline" className="min-h-11" aria-label={label + " · " + item.description}>{label}</Button>}
      title={label}
      description={delivered ? "O item voltará aos pendentes. A entrega anterior ficará no histórico de auditoria." : "A data e quem fez o registro ficarão na lista de entregues."}
    >
      <form action={setAcademyItemStatusAction} className="space-y-4">
        <input type="hidden" name="item_id" value={item.$id} />
        <input type="hidden" name="status" value={delivered ? "pending" : "delivered"} />
        <p className="text-sm font-medium break-words">{item.description}</p>
        <FormSubmitButton className="min-h-11 w-full" pendingLabel="Registrando…">
          {delivered ? "Voltar para pendentes" : "Confirmar entrega"}
        </FormSubmitButton>
      </form>
    </ResponsiveDialog>
  );
}

function ItemsGroup({ items, status }: { items: Item[]; status: Item["status"] }) {
  const delivered = status === "delivered";
  return (
    <section aria-labelledby={status + "-items"} className="space-y-2">
      <h2 id={status + "-items"} className="px-1 font-semibold">{delivered ? "Entregues" : "Pendentes"}</h2>
      {items.length ? (
        <ul className="divide-y divide-border rounded-xl bg-card">
          {items.map(item => (
            <li key={item.$id} className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1.5">
                <StatusBadge tone="neutral">{item.kind === "found" ? "Achado" : "Entrega"}</StatusBadge>
                <h3 className="text-sm font-medium break-words">{item.description}</h3>
                {item.holder_name ? <p className="text-sm break-words text-muted-foreground">Responsável ou destinatário · {item.holder_name}</p> : null}
                {delivered && item.delivered_at ? (
                  <p className="text-sm text-muted-foreground">
                    Entregue em <time dateTime={item.delivered_at}>{deliveryDate.format(new Date(item.delivered_at))}</time>
                    {item.deliveredBy ? " · Registrado por " + item.deliveredBy : null}
                  </p>
                ) : null}
              </div>
              <ItemStatusDialog item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-card p-4 text-sm text-muted-foreground">
          {delivered ? "Nenhum item entregue." : "Nenhum item pendente."}
        </p>
      )}
    </section>
  );
}

async function ItemsContent({ admin, searchParams }: { admin: Profile; searchParams: Promise<ItemQuery> }) {
  const [items, query] = await Promise.all([listAcademyItems(admin), searchParams]);
  const successTitle = query.saved === "created" ? "Item cadastrado" : query.saved === "delivered" ? "Entrega registrada" : query.saved === "reopened" ? "Entrega corrigida" : null;
  return (
    <>
      {successTitle ? <OperationToast tone="success" title={successTitle} clearParams={["saved"]} /> : null}
      {query.error ? (
        <OperationToast
          tone="error"
          title={query.error === "create" ? "Não foi possível cadastrar o item" : "Não foi possível atualizar a entrega"}
          description="Confira os dados e tente novamente."
          clearParams={["error"]}
        />
      ) : null}
      <ItemsGroup items={items.filter(item => item.status === "pending")} status="pending" />
      <ItemsGroup items={items.filter(item => item.status === "delivered")} status="delivered" />
    </>
  );
}

export default async function AcademyItemsPage({ searchParams }: { searchParams: Promise<ItemQuery> }) {
  const admin = await requireProfile("admin");
  return (
    <PortalShell
      profile={admin}
      back={{ label: "Turmas", href: ROUTES.adminClasses }}
      title="Achados e entregas"
      subtitle="Acompanhe os itens que aguardam retirada ou entrega."
      headerActions={<NewItemDialog />}
    >
      <div className="mx-auto w-full min-w-0 max-w-3xl space-y-6">
        <Suspense fallback={<InlineRowsSkeleton rows={4} label="Carregando itens…" />}>
          <ItemsContent admin={admin} searchParams={searchParams} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
