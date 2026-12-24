import { parseClientId } from "../domain/product-input";

export type CreateOnce = {
  clientId: string | null;
  /** True when a row with this id is visible to the store (and, for variants, to the product). */
  exists: (id: string) => Promise<boolean>;
  /** Inserts the row; returns its id, or null when the client id is already taken. */
  insert: (id: string | null) => Promise<string | null>;
};

/** Creates a row unless the same client request already did. */
export async function createOnce({ clientId, exists, insert }: CreateOnce): Promise<string> {
  if (clientId && (await exists(clientId))) return clientId;
  const created = await insert(clientId);
  if (created) return created;
  // Either a concurrent request won, or the id belongs to a row we cannot see.
  if (clientId && (await exists(clientId))) return clientId;
  throw new Error("Ya existe un registro con ese identificador.");
}

/** Echoes the client id in a successful write response. */
export async function withClientId(response: Response, rawClientId: unknown): Promise<Response> {
  const parsed = parseClientId(rawClientId);
  if (!response.ok || !parsed.ok || !parsed.id) return response;
  const body = (await response.json()) as Record<string, unknown>;
  return Response.json({ ...body, id: parsed.id }, { status: response.status, headers: response.headers });
}
