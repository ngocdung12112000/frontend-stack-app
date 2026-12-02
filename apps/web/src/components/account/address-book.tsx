"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import {
  AddressFields,
  Alert,
  AlertDescription,
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
} from "@stackshop/ui";
import { SESSION_EXPIRED, refreshUrl, type ActionFailure } from "@stackshop/auth";
import {
  createAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
  updateAddressAction,
} from "@/app/account/addresses/actions";
import { applyFailure, FormAlert } from "@/components/auth/form-utils";
import { addressSchema, type AddressInput } from "@/lib/schemas/account";

export const MAX_ADDRESSES = 10;
const RETURN_PATH = "/account/addresses";

export type AddressView = AddressInput & { id: string; isDefault: boolean };

type Editing = { mode: "add" } | { mode: "edit"; address: AddressView } | null;

const empty: AddressInput = {
  recipientName: "",
  phone: "",
  line1: "",
  line2: "",
  ward: "",
  district: "",
  city: "",
  countryCode: "VN",
  postalCode: "",
};

function toInput(a: AddressView): AddressInput {
  return {
    recipientName: a.recipientName,
    phone: a.phone,
    line1: a.line1,
    line2: a.line2,
    ward: a.ward,
    district: a.district,
    city: a.city,
    countryCode: a.countryCode,
    postalCode: a.postalCode,
  };
}

export function AddressBook({ addresses }: { addresses: AddressView[] }) {
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<AddressView | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  // US-02.3 / AC-2: flip the badge immediately; the server list replaces it after revalidation.
  const [list, setDefaultOptimistic] = useOptimistic(addresses, (current, id: string) =>
    current
      .map((a) => ({ ...a, isDefault: a.id === id }))
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault)),
  );

  const atLimit = addresses.length >= MAX_ADDRESSES;

  function handleFailure(result: ActionFailure) {
    if (result.code === SESSION_EXPIRED) {
      window.location.assign(refreshUrl(RETURN_PATH));
      return;
    }
    setRowError(result.formError ?? "Something went wrong. Please try again.");
  }

  function makeDefault(id: string) {
    setRowError(null);
    startTransition(async () => {
      setDefaultOptimistic(id);
      const result = await setDefaultAddressAction(id);
      if (!result.ok) handleFailure(result);
    });
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl leading-none font-semibold">Addresses</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {addresses.length} of {MAX_ADDRESSES} saved. Checkout pre-selects your default.
          </p>
        </div>
        <Button onClick={() => setEditing({ mode: "add" })} disabled={atLimit}>
          <Plus aria-hidden="true" /> Add address
        </Button>
      </div>

      {atLimit && (
        <Alert variant="warning" role="status">
          <AlertDescription>
            You have reached the limit of {MAX_ADDRESSES} saved addresses. Delete one to add
            another.
          </AlertDescription>
        </Alert>
      )}
      <FormAlert message={rowError} />

      {list.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <MapPin className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">No saved addresses yet</p>
            <p className="text-sm text-muted-foreground">
              Add a shipping address to speed up checkout.
            </p>
            <Button onClick={() => setEditing({ mode: "add" })}>
              <Plus aria-hidden="true" /> Add your first address
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {list.map((a) => (
            <li key={a.id}>
              <Card className="h-full">
                <CardContent className="flex h-full flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">{a.recipientName}</p>
                    {a.isDefault && <Badge variant="success">Default</Badge>}
                  </div>
                  <address className="text-sm text-muted-foreground not-italic">
                    <div>{a.phone}</div>
                    <div>{a.line1}</div>
                    {a.line2 && <div>{a.line2}</div>}
                    <div>{[a.ward, a.district, a.city].filter(Boolean).join(", ")}</div>
                    <div>{[a.postalCode, a.countryCode].filter(Boolean).join(" ")}</div>
                  </address>
                  <div className="mt-auto flex flex-wrap gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditing({ mode: "edit", address: a })}
                      aria-label={`Edit address for ${a.recipientName}`}
                    >
                      <Pencil aria-hidden="true" /> Edit
                    </Button>
                    {!a.isDefault && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => makeDefault(a.id)}
                        aria-label={`Set address for ${a.recipientName} as default`}
                      >
                        <Star aria-hidden="true" /> Set as default
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleting(a)}
                      aria-label={`Delete address for ${a.recipientName}`}
                    >
                      <Trash2 aria-hidden="true" /> Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          {editing && (
            <AddressFormDialog
              key={editing.mode === "edit" ? editing.address.id : "new"}
              editing={editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          {deleting && (
            <DeleteAddressDialog
              address={deleting}
              onDone={() => setDeleting(null)}
              onFailure={handleFailure}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AddressFormDialog({
  editing,
  onDone,
}: {
  editing: NonNullable<Editing>;
  onDone: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: editing.mode === "edit" ? toInput(editing.address) : empty,
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result =
        editing.mode === "edit"
          ? await updateAddressAction(editing.address.id, values)
          : await createAddressAction(values);
      if (result.ok) return onDone();
      setFormError(applyFailure(form, result, { returnPath: RETURN_PATH }));
    });
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>{editing.mode === "edit" ? "Edit address" : "Add address"}</DialogTitle>
        <DialogDescription>
          {editing.mode === "edit"
            ? "Changes do not affect orders you have already placed."
            : "Your first address becomes the default automatically."}
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          <FormAlert message={formError} />
          <AddressFields control={form.control} />
          <DialogFooter>
            <Button type="submit" disabled={pending} aria-busy={pending}>
              {pending ? "Saving..." : editing.mode === "edit" ? "Save address" : "Add address"}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}

function DeleteAddressDialog({
  address,
  onDone,
  onFailure,
}: {
  address: AddressView;
  onDone: () => void;
  onFailure: (r: ActionFailure) => void;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <>
      <DialogHeader>
        <DialogTitle>Delete this address?</DialogTitle>
        <DialogDescription>
          {address.recipientName}, {address.line1}, {address.city}.{" "}
          {address.isDefault
            ? "This is your default address; your most recently updated address will become the default. "
            : ""}
          Past orders keep their own copy of the address.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        <Button
          variant="destructive"
          disabled={pending}
          aria-busy={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await deleteAddressAction(address.id);
              if (!result.ok) onFailure(result);
              onDone();
            })
          }
        >
          {pending ? "Deleting..." : "Delete address"}
        </Button>
      </DialogFooter>
    </>
  );
}
