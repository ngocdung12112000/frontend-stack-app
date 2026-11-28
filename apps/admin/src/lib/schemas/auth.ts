import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .max(256, "Email is too long")
    .pipe(z.email("Enter a valid email address")),
  // No policy check on login: never reveal the rules to someone guessing.
  password: z.string().min(1, "Password is required").max(128, "Password is too long"),
});
export type LoginInput = z.infer<typeof loginSchema>;
