import type { StoreStatus } from "../domain/store-approval";

export type NewPendingStoreInput = {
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
  estado: "pendiente";
  planId: string;
  planVenceEn: null;
};

export interface IStoreRequestRepository {
  countPendingOrTrialByOwner(ownerId: string): Promise<number>;
  countCreatedSince(since: Date): Promise<number>;
  createPendingStore(input: NewPendingStoreInput): Promise<void>;
}

export type PendingStoreSnapshot = {
  id: string;
  nombre: string;
  slug: string;
  estado: StoreStatus;
  ownerEmail: string | null;
  ownerName: string | null;
};

export interface IStoreApprovalRepository {
  approvePendingStore(storeId: string, planVenceEn: Date): Promise<PendingStoreSnapshot | null>;
  rejectPendingStore(storeId: string): Promise<PendingStoreSnapshot | null>;
}

export interface IStoreApprovalMailer {
  sendApprovedEmail(params: {
    to: string;
    ownerName: string | null;
    storeName: string;
    panelUrl: string;
  }): Promise<void>;
  sendRejectedEmail(params: {
    to: string;
    ownerName: string | null;
    storeName: string;
    reason: string;
  }): Promise<void>;
}

export interface IStoreStatusRepository {
  getStoreStatus(storeId: string): Promise<StoreStatus | null>;
  updateStoreStatus(storeId: string, estado: "activa" | "suspendida"): Promise<void>;
}
