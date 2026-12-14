import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your name (at least 2 characters).").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(120),
  password: z.string().min(10, "Use at least 10 characters.").max(100),
});
