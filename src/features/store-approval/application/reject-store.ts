import { validateRejectionReason } from "../domain/store-approval";
import type { ApprovalActionResult } from "./approve-store";
import type { IStoreApprovalMailer, IStoreApprovalRepository } from "./ports";

export class RejectStoreUseCase {
  constructor(
    private readonly repo: IStoreApprovalRepository,
    private readonly mailer: IStoreApprovalMailer,
  ) {}

  async execute(storeId: string, rawReason: string): Promise<ApprovalActionResult> {
    const validated = validateRejectionReason(rawReason);
    if (!validated.ok) {
      return { error: validated.error };
    }

    const rejected = await this.repo.rejectPendingStore(storeId);
    if (!rejected) {
      return { ok: "La tienda ya fue revisada." };
    }

    if (rejected.ownerEmail) {
      try {
        await this.mailer.sendRejectedEmail({
          to: rejected.ownerEmail,
          ownerName: rejected.ownerName,
          storeName: rejected.nombre,
          reason: validated.reason,
        });
      } catch {
        return { ok: "Rechazada, pero no se pudo enviar el correo.", warning: true };
      }
    }

    return { ok: "Tienda rechazada." };
  }
}
