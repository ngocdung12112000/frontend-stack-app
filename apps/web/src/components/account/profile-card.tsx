"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck, MailWarning, Pencil } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from "@stackshop/ui";
import { updateProfileAction } from "@/app/account/actions";
import { applyFailure, FormAlert } from "@/components/auth/form-utils";
import { profileSchema, type ProfileInput } from "@/lib/schemas/account";

export type ProfileView = {
  fullName: string;
  email: string;
  phone: string;
  roles: string;
  emailConfirmed: boolean;
  memberSince: string;
};

export function ProfileCard({ profile }: { profile: ProfileView }) {
  const [open, setOpen] = useState(false);
  const rows: [string, string][] = [
    ["Name", profile.fullName || "Not set"],
    ["Email", profile.email],
    ["Phone", profile.phone || "Not set"],
    ["Roles", profile.roles || "Customer"],
    ["Member since", profile.memberSince],
  ];

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div className="grid gap-1.5">
          <h2 className="text-xl leading-none font-semibold">Profile</h2>
          <CardDescription className="flex items-center gap-2">
            {profile.emailConfirmed ? (
              <>
                <BadgeCheck className="size-4 text-emerald-600" aria-hidden="true" /> Email
                confirmed
              </>
            ) : (
              <>
                <MailWarning className="size-4 text-amber-600" aria-hidden="true" /> Email not
                confirmed yet
              </>
            )}
          </CardDescription>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Pencil aria-hidden="true" /> Edit profile
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit profile</DialogTitle>
              <DialogDescription>
                Update your name and phone number. Leave the phone empty to remove it.
              </DialogDescription>
            </DialogHeader>
            <ProfileForm
              initial={{ fullName: profile.fullName, phone: profile.phone }}
              onDone={() => setOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-sm font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function ProfileForm({ initial, onDone }: { initial: ProfileInput; onDone: () => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: initial,
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = await updateProfileAction(values);
      if (result.ok) return onDone();
      setFormError(applyFailure(form, result, { returnPath: "/account" }));
    });
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <FormAlert message={formError} />
        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full name</FormLabel>
              <FormControl>
                <Input autoComplete="name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl>
                <Input type="tel" autoComplete="tel" placeholder="+84901234567" {...field} />
              </FormControl>
              <FormDescription>International format with a country code.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="submit" disabled={pending} aria-busy={pending}>
            {pending ? "Saving..." : "Save changes"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
