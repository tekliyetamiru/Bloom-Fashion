import { z } from "zod";
import { ethiopianPhone } from "../phone";

export const passwordSchema = z
  .string()
  .min(8, "At least 8 characters")
  .max(72, "At most 72 characters")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/\d/, "Include a number");

const email = z.string().trim().toLowerCase().email("Enter a valid email").max(254);

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  email,
  phone: z.preprocess((v) => (v === "" ? undefined : v), ethiopianPhone.optional()),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(200),
  next: z.string().optional(),
});

export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(10).max(200), password: passwordSchema });
