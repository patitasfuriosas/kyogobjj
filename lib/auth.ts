import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const secret = () => process.env.SESSION_SECRET || "dev-secret";
const password = () => process.env.ADMIN_PASSWORD || "esdojo";
const token = () => createHmac("sha256", secret()).update("admin:" + password()).digest("hex");

export function checkPassword(p: string) {
  const a = Buffer.from(p), b = Buffer.from(password());
  return a.length === b.length && timingSafeEqual(a, b);
}
export async function setSession() {
  (await cookies()).set("esdojo_admin", token(), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 14 });
}
export async function clearSession() { (await cookies()).delete("esdojo_admin"); }
export async function isAdmin() {
  const c = (await cookies()).get("esdojo_admin")?.value;
  if (!c) return false;
  const a = Buffer.from(c), b = Buffer.from(token());
  return a.length === b.length && timingSafeEqual(a, b);
}
export const unauthorized = () => Response.json({ error: "No autorizado" }, { status: 401 });
