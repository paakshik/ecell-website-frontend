import { z } from "zod";

/**
 * Client-side validation rules that mirror the backend Zod schemas.
 * Use these before submitting, so users get fast feedback.
 */

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address");

export const httpUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid URL")
  .refine((value) => /^https?:\/\//i.test(value), "Enter a valid http(s) URL");

export const loginFormSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const signupDetailsSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name is too long"),
    email: emailSchema,
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit OTP");

export const blogFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Please enter a blog title")
    .max(200, "Title is too long"),
  intro: z.string().trim().min(1, "Please write a brief introduction"),
  content: z.string().trim().min(1, "Please write the main content"),
  tag: z.string().trim().max(50, "Tag is too long").optional(),
});

export const webinarFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(150, "Title is too long"),
  date: z
    .string()
    .min(1, "Date is required")
    .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date"),
  time: z.string().trim().max(100).optional().nullable(),
  venue: z.string().trim().max(200).optional().nullable(),
  description: z.string().trim().max(5000, "Description is too long"),
  tags: z.array(z.string().trim().min(1).max(50)).max(20, "Too many tags"),
});

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form and try again";
}
