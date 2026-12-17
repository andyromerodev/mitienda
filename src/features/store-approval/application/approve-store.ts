import { computeTrialExpiration } from "../domain/store-approval";
import type { IStoreApprovalMailer, IStoreApprovalRepository } from "./ports";

export type ApprovalActionResult = { ok: string; warning?: boolean } | { error: string };

export class ApproveStoreUseCase {
  constructor(
    private readonly repo: IStoreApprovalRepository,
    private readonly mailer: IStoreApprovalMailer,
    private readonly config: {
      trialDays: number;
      panelUrlForSlug: (slug: string) => string;
    },
  ) {}

  async execute(storeId: string, now: Date = new Date()): Promise<ApprovalActionResult> {
    const planVenceEn = computeTrialExpiration(this.config.trialDays, now);
    const approved = await this.repo.approvePendingStore(storeId, planVenceEn);
    if (!approved) {
      return { ok: "La tienda ya fue revisada." };
    }

    if (approved.ownerEmail) {
      try {
        await this.mailer.sendApprovedEmail({
          to: approved.ownerEmail,
          ownerName: approved.ownerName,
          storeName: approved.nombre,
          panelUrl: this.config.panelUrlForSlug(approved.slug),
        });
      } catch {
        return { ok: "Aprobada, pero no se pudo enviar el correo.", warning: true };
      }
    }

    return { ok: "Tienda aprobada." };
  }
}
