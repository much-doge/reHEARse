import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { getPool } from "@/adapters/db/client";

export async function admitPublicRequest(
  action: "login" | "register" | "teaser",
  headers: Pick<Headers, "get">,
  email?: string,
) {
  // Only enable behind an ingress that overwrites this header on every request.
  const ip = process.env.TRUST_CF_CONNECTING_IP === "true" ? headers.get("cf-connecting-ip") : null;
  const secret = process.env.PUBLIC_LIMIT_SECRET || process.env.DATABASE_URL;
  if (!secret) throw new Error("Missing public limit configuration");
  const digest = (value: string) => createHmac("sha256", secret).update(action + ":" + value).digest("hex");
  const result = await getPool().query(
    "SELECT admit_public_request_v1($1,$2,$3) AS admitted",
    [action, email ? digest(email.trim().toLowerCase()) : null,
      ip && isIP(ip) ? digest(ip) : null],
  );
  return result.rows[0]?.admitted === true;
}
