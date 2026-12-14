import NextAuth from "next-auth";
import { authOptions } from "@/backend/auth/options";

export const authHandler = NextAuth(authOptions);
