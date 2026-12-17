import { canChangeStoreStatus } from "../domain/store-approval";
import type { ApprovalActionResult } from "./approve-store";
import type { IStoreStatusRepository } from "./ports";

export class ChangeStoreStatusUseCase {
  constructor(private readonly repo: IStoreStatusRepository) {}

  async execute(storeId: string, nextStatus: "activa" | "suspendida"): Promise<ApprovalActionResult> {
    const currentStatus = await this.repo.getStoreStatus(storeId);
    if (!currentStatus) {
      return { error: "Tienda no encontrada." };
    }
    const check = canChangeStoreStatus(currentStatus);
    if (!check.ok) {
      return { error: check.error };
    }
    await this.repo.updateStoreStatus(storeId, nextStatus);
    return { ok: nextStatus === "suspendida" ? "Tienda suspendida." : "Tienda reactivada." };
  }
}
