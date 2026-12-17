import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getAuth } from "@/lib/auth";
import type { AuthenticatedAccount, IAccountDeletionGateway } from "../application/ports";

export const betterAuthAccountDeletionGateway: IAccountDeletionGateway = {
  async hasStoreMembership(userId: string): Promise<boolean> {
    const rows = await db()
      .select({ usuarioId: schema.miembros.usuarioId })
      .from(schema.miembros)
      .where(eq(schema.miembros.usuarioId, userId))
      .limit(1);
    return rows.length > 0;
  },

  async verifyPassword(email: string, password: string, headers: Headers): Promise<boolean> {
    return (await this.authenticate(email, password, headers)) !== null;
  },

  async authenticate(email: string, password: string, headers: Headers): Promise<AuthenticatedAccount | null> {
    try {
      const res = await getAuth().api.signInEmail({
        body: { email, password },
        headers,
        asResponse: true,
      });
      if (!res.ok) return null;
      const body = (await res.json()) as { token?: unknown; user?: { id?: unknown } };
      if (typeof body.user?.id !== "string" || !body.user.id) return null;
      return {
        userId: body.user.id,
        sessionToken: typeof body.token === "string" && body.token ? body.token : undefined,
      };
    } catch {
      return null;
    }
  },

  async clearSession(headers: Headers, sessionToken?: string): Promise<Response | undefined> {
    if (sessionToken) {
      await db().delete(schema.session).where(eq(schema.session.token, sessionToken)).catch(() => {});
    }
    try {
      return await getAuth().api.signOut({
        headers,
        asResponse: true,
      });
    } catch {
      return undefined;
    }
  },

  async deleteUserAndClearSession(userId: string, headers: Headers): Promise<Response | undefined> {
    await db().delete(schema.user).where(eq(schema.user.id, userId));
    return this.clearSession(headers);
  },
};
