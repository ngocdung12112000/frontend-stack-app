import { z } from "zod";

/**
 * F02 schemas, shared by the client forms and the Server Actions. Limits mirror the identity
 * validators (BR-03, BR-04); the API stays the authority and its field errors are mapped back.
 */
const E164 = /^\+[1-9]\d{6,14}$/;
const PHONE_MESSAGE = "Use international format with a country code, e.g. +84901234567";

const optionalText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} must be at most ${max} characters`);

export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required")
    .max(100, "Name must be at most 100 characters"),
  /** Empty clears the phone number. */
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || E164.test(v), PHONE_MESSAGE),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const addressSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(1, "Recipient name is required")
    .max(100, "Name must be at most 100 characters"),
  phone: z.string().trim().min(1, "Phone is required").regex(E164, PHONE_MESSAGE),
  line1: z
    .string()
    .trim()
    .min(1, "Address line 1 is required")
    .max(200, "Address line must be at most 200 characters"),
  line2: optionalText(200, "Address line"),
  ward: optionalText(100, "Ward"),
  district: optionalText(100, "District"),
  city: z
    .string()
    .trim()
    .min(1, "City is required")
    .max(100, "City must be at most 100 characters"),
  countryCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, "Choose a country"),
  postalCode: optionalText(20, "Postal code"),
});
export type AddressInput = z.infer<typeof addressSchema>;

export const addressIdSchema = z.object({ id: z.uuid() });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Enter your password to confirm").max(128),
});
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

/** Empty optional text becomes null so a PUT clears the field. */
export const blankToNull = (v: string) => (v === "" ? null : v);
