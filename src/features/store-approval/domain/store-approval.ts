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

/** Throws if a member tries to access panel pages or actions for a pending store. */
export function assertPanelMemberAccess(estado: StoreStatus, options?: { allowPending?: boolean }): void {
  if (!options?.allowPending && !isPanelAccessible(estado)) {
    throw new Error("Tu tienda está pendiente de aprobación.");
  }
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

/** Checks whether an admin can suspend or reactivate a store directly. */
export function canChangeStoreStatus(currentStatus: StoreStatus): { ok: true } | { ok: false; error: string } {
  if (currentStatus === "pendiente") {
    return { ok: false, error: "Apruébala o recházala primero." };
  }
  return { ok: true };
}

/** Computes the trial expiration date starting from approval time. */
export function computeTrialExpiration(trialDays: number, now: Date = new Date()): Date {
  return new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);
}

/** Validates and trims the admin rejection reason. */
export function validateRejectionReason(
  rawReason: string,
): { ok: false; error: string } | { ok: true; reason: string } {
  const reason = rawReason.trim();
  if (!reason) {
    return { ok: false, error: "Ingresa el motivo del rechazo." };
  }
  return { ok: true, reason };
}
