import type { PaymentMode } from "@prisma/client";

export interface ChapaCreds {
  mode: PaymentMode;
  publicKey: string;
  secretKey: string;
  encryptionKey: string;
  webhookSecret: string;
}

/** Server-only. Never import this file from client components. */
export function getChapaCreds(mode: PaymentMode): ChapaCreds {
  const p = mode === "DEMO" ? "CHAPA_DEMO" : "CHAPA_LIVE";
  const creds: ChapaCreds = {
    mode,
    publicKey: process.env[`${p}_PUBLIC_KEY`] ?? "",
    secretKey: process.env[`${p}_SECRET_KEY`] ?? "",
    encryptionKey: process.env[`${p}_ENCRYPTION_KEY`] ?? "",
    webhookSecret: process.env[`${p}_WEBHOOK_SECRET`] ?? "",
  };
  if (!creds.secretKey) {
    throw new Error(`Chapa ${mode} secret key is not configured (set ${p}_SECRET_KEY).`);
  }
  return creds;
}
