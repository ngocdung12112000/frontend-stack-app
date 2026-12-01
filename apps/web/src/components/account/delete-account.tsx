"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
  DialogTrigger,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from "@stackshop/ui";
import { deleteAccountAction } from "@/app/account/security/actions";
import { applyFailure, FormAlert } from "@/components/auth/form-utils";
import { deleteAccountSchema, type DeleteAccountInput } from "@/lib/schemas/account";

export function DeleteAccountSection() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className="flex flex-wrap items-center gap-4">
        <p className="max-w-md text-sm text-muted-foreground">
          This signs you out everywhere and cannot be undone. Your reviews will show as
          &quot;Deleted user&quot;.
        </p>
        <DialogTrigger asChild>
          <Button variant="destructive">Delete my account</Button>
        </DialogTrigger>
      </div>
      <DialogContent>{open && <DeleteForm />}</DialogContent>
    </Dialog>
  );
}

function DeleteForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useForm<DeleteAccountInput>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      // On success the action clears the cookies and redirects to "/", so it only returns on failure.
      const result = await deleteAccountAction(values);
      if (!result.ok) {
        setFormError(applyFailure(form, result, { returnPath: "/account/security" }));
      }
    });
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>Delete your account?</DialogTitle>
        <DialogDescription>
          Your personal data and saved addresses will be removed and you will be signed out. Enter
          your password to confirm.
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          <FormAlert message={formError} />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="current-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
            <Button type="submit" variant="destructive" disabled={pending} aria-busy={pending}>
              {pending ? "Deleting..." : "Permanently delete account"}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}
