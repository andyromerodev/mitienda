import { canCreateStore } from "../domain/store-approval";
import type { IStoreRequestRepository } from "./ports";

export type CreateStoreRequest = {
  ownerId: string;
  nombre: string;
  slug: string;
  rubro: string;
  whatsapp: string | null;
  pais: string;
  moneda: string;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
};

export type CreateStoreResult = { ok: true; slug: string } | { ok: false; error: string };

export class CreateStoreUseCase {
  constructor(
    private readonly repo: IStoreRequestRepository,
    private readonly limits: { maxPerUser: number; dailyCap: number },
  ) {}

  async execute(input: CreateStoreRequest): Promise<CreateStoreResult> {
    const pendingOrTrialCount = await this.repo.countPendingOrTrialByOwner(input.ownerId);
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const dailyNewCount = await this.repo.countCreatedSince(since);

    const check = canCreateStore({
      pendingOrTrialCount,
      maxPerUser: this.limits.maxPerUser,
      dailyNewCount,
      dailyCap: this.limits.dailyCap,
    });
    if (!check.allowed) {
      return { ok: false, error: check.message };
    }

    await this.repo.createPendingStore({
      ...input,
      estado: "pendiente",
      planId: "basico",
      planVenceEn: null,
    });

    return { ok: true, slug: input.slug };
  }
}
