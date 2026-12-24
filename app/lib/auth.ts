import "server-only";
import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const activeUser = cache((id: string) =>
  prisma.user.findUnique({
    where: { id, disabled: false, deleted: false },
    select: { id: true, name: true, email: true, role: true },
  }),
);

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      name: "Credenciales",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = LoginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.password) return null;

        if (user.disabled || user.deleted) {
          throw new Error("ACCOUNT_DISABLED");
        }

        const ok = await bcrypt.compare(password, user.password);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      const user = typeof token.id === "string" ? await activeUser(token.id) : null;
      if (!user) throw new Error("ACCOUNT_INACTIVE");
      session.user = { ...session.user, ...user };
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
