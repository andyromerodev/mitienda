import "server-only";
import { correoTiendaAprobada, correoTiendaRechazada, enviarCorreo } from "@/lib/correo";
import type { IStoreApprovalMailer } from "../application/ports";

export class BrevoStoreApprovalMailerImpl implements IStoreApprovalMailer {
  async sendApprovedEmail(params: {
    to: string;
    ownerName: string | null;
    storeName: string;
    panelUrl: string;
  }): Promise<void> {
    const { asunto, html, texto } = correoTiendaAprobada(
      params.ownerName ?? "",
      params.storeName,
      params.panelUrl,
    );
    await enviarCorreo({
      para: params.to,
      nombre: params.ownerName ?? undefined,
      asunto,
      html,
      texto,
    });
  }

  async sendRejectedEmail(params: {
    to: string;
    ownerName: string | null;
    storeName: string;
    reason: string;
  }): Promise<void> {
    const { asunto, html, texto } = correoTiendaRechazada(
      params.ownerName ?? "",
      params.storeName,
      params.reason,
    );
    await enviarCorreo({
      para: params.to,
      nombre: params.ownerName ?? undefined,
      asunto,
      html,
      texto,
    });
  }
}
