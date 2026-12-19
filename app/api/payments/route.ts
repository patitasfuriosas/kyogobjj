import { all, run } from "../../../lib/db";
import { isAdmin, unauthorized } from "../../../lib/auth";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const month = new URL(req.url).searchParams.get("month") || new Date().toISOString().slice(0, 7);
  return Response.json(all("SELECT * FROM payments WHERE month=?", month));
}
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const b = await req.json();
  run("INSERT OR REPLACE INTO payments(student_id,month,amount,method) VALUES(?,?,?,?)", b.studentId, b.month, b.amount, b.method ?? "Efectivo");
  return Response.json({ ok: true });
}
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const u = new URL(req.url).searchParams;
  run("DELETE FROM payments WHERE student_id=? AND month=?", Number(u.get("studentId")), u.get("month"));
  return Response.json({ ok: true });
}
