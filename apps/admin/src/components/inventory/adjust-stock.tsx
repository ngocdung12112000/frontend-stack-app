"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  NativeSelect,
} from "@stackshop/ui";
import { adjustStockAction } from "@/app/(admin)/inventory/actions";
import { ADJUST_REASONS, adjustStockSchema, type AdjustStockInput } from "@/lib/schemas/inventory";
import { applyFailure, FormAlert } from "../form-utils";

export function AdjustStock({
  sku,
  warehouseId,
  available,
}: {
  sku: string;
  warehouseId: string;
  available: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useForm<AdjustStockInput>({
    resolver: zodResolver(adjustStockSchema),
    defaultValues: { sku, warehouseId, delta: undefined, reason: "Restock", note: "" },
  });

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      setError(null);
      const result = await adjustStockAction(values);
      if (!result.ok) {
        setError(applyFailure(form, result));
        return;
      }
      setOpen(false);
      router.refresh();
    }),
  );

  const change = (next: boolean) => {
    setOpen(next);
    if (next) {
      form.reset();
      setError(null);
    }
  };

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => change(true)}>
        Adjust<span className="sr-only"> {sku}</span>
      </Button>
      <Dialog open={open} onOpenChange={change}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust {sku}</DialogTitle>
            <DialogDescription>
              {available} available in {warehouseId}. Every change is written to the ledger.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={submit} className="grid gap-4" noValidate>
              <FormAlert message={error} />
              <FormField
                control={form.control}
                name="delta"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Change</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step={1}
                        inputMode="numeric"
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={Number.isFinite(field.value) ? field.value : ""}
                        onChange={(e) => field.onChange(e.target.valueAsNumber)}
                      />
                    </FormControl>
                    <FormDescription>Positive adds units, negative removes them.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason</FormLabel>
                    <FormControl>
                      <NativeSelect {...field}>
                        {ADJUST_REASONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="note"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Note (optional)</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? "Saving..." : "Save"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
