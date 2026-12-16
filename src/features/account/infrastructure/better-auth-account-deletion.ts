import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getAuth } from "@/lib/auth";
import type { IAccountDeletionGateway } from "../application/ports";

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
    try {
      const res = await getAuth().api.signInEmail({
        body: { email, password },
        headers,
        asResponse: true,
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async deleteUserAndClearSession(userId: string, headers: Headers): Promise<Response | undefined> {
    await db().delete(schema.user).where(eq(schema.user.id, userId));
    try {
      return await getAuth().api.signOut({
        headers,
        asResponse: true,
      });
    } catch {
      return undefined;
    }
  },
};
