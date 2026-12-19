import { all, run } from "../../../lib/db";
import { isAdmin, unauthorized } from "../../../lib/auth";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return Response.json(all("SELECT * FROM students ORDER BY active DESC, name"));
}
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const b = await req.json();
  if (b.id) run("UPDATE students SET name=?,phone=?,email=?,belt=?,fee=?,active=?,notes=? WHERE id=?", b.name, b.phone ?? "", b.email ?? "", b.belt ?? "Blanco", b.fee ?? 0, b.active ? 1 : 0, b.notes ?? "", b.id);
  else run("INSERT INTO students(name,phone,email,belt,fee,active,notes) VALUES(?,?,?,?,?,?,?)", b.name, b.phone ?? "", b.email ?? "", b.belt ?? "Blanco", b.fee ?? 0, b.active === false ? 0 : 1, b.notes ?? "");
  return Response.json({ ok: true });
}
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  run("DELETE FROM students WHERE id=?", Number(new URL(req.url).searchParams.get("id")));
  return Response.json({ ok: true });
}
