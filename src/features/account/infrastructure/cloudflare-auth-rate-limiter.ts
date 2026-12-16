import "server-only";
import { permitirIngresoCliente, permitirRegistroCliente } from "@/lib/limites";
import type { IAuthRateLimiter } from "../application/ports";

export const cloudflareAuthRateLimiter: IAuthRateLimiter = {
  allowLogin: permitirIngresoCliente,
  allowSignup: permitirRegistroCliente,
};
