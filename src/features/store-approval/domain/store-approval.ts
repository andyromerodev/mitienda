export type StoreStatus = "pendiente" | "prueba" | "activa" | "vencida" | "suspendida";

export type CanCreateStoreInput = {
  pendingOrTrialCount: number;
  maxPerUser: number;
  dailyNewCount: number;
  dailyCap: number;
};

export type CanCreateStoreResult =
  | { allowed: true }
  | { allowed: false; reason: "user_limit" | "daily_limit"; message: string };

const DAILY_CAP_MESSAGE =
  "Hoy ya se crearon muchas tiendas gratuitas. Si te interesa, escríbenos por WhatsApp al +51 938 179 890 (botón verde abajo) o vuelve a intentarlo en 24 horas.";

/** Checks whether a user can request a new store given per-user and platform daily limits. */
export function canCreateStore(input: CanCreateStoreInput): CanCreateStoreResult {
  if (input.pendingOrTrialCount >= input.maxPerUser) {
    return {
      allowed: false,
      reason: "user_limit",
      message: "Ya tienes una tienda en revisión o en prueba.",
    };
  }
  if (input.dailyNewCount >= input.dailyCap) {
    return {
      allowed: false,
      reason: "daily_limit",
      message: DAILY_CAP_MESSAGE,
    };
  }
  return { allowed: true };
}

/** Returns true when a store is waiting for platform owner approval. */
export function isStorePending(estado: StoreStatus): boolean {
  return estado === "pendiente";
}

/** Returns true when the store panel and API endpoints are unlocked for members. */
export function isPanelAccessible(estado: StoreStatus): boolean {
  return estado !== "pendiente";
}

/** Returns true when a store's storefront and products are publicly visible. */
export function isStorePubliclyVisible(
  store: { estado: StoreStatus; planVenceEn: Date | null },
  now: Date = new Date(),
): boolean {
  if (store.estado === "pendiente" || store.estado === "suspendida") return false;
  if (!store.planVenceEn) return false;
  return store.planVenceEn.getTime() > now.getTime();
}

export type ApproveTransitionResult =
  | { changed: false }
  | { changed: true; nextStatus: "prueba"; planVenceEn: Date };

/** Computes the state transition when an admin approves a pending store. */
export function approveStoreTransition(
  currentStatus: StoreStatus,
  trialDays: number,
  now: Date = new Date(),
): ApproveTransitionResult {
  if (currentStatus !== "pendiente") return { changed: false };
  const planVenceEn = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);
  return { changed: true, nextStatus: "prueba", planVenceEn };
}

export type RejectTransitionResult =
  | { ok: false; error: string }
  | { ok: true; changed: false }
  | { ok: true; changed: true; reason: string };

/** Validates and computes the transition when an admin rejects a pending store. */
export function rejectStoreTransition(currentStatus: StoreStatus, rawReason: string): RejectTransitionResult {
  const reason = rawReason.trim();
  if (!reason) {
    return { ok: false, error: "Ingresa el motivo del rechazo." };
  }
  if (currentStatus !== "pendiente") {
    return { ok: true, changed: false };
  }
  return { ok: true, changed: true, reason };
}
