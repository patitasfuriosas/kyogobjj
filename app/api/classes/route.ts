import { all, run } from "../../../lib/db";
import { isAdmin, unauthorized } from "../../../lib/auth";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return Response.json(all("SELECT * FROM classes ORDER BY weekday, start"));
}
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const b = await req.json();
  if (b.id) run("UPDATE classes SET name=?,weekday=?,start=?,end=?,teacher=?,capacity=? WHERE id=?", b.name, b.weekday, b.start, b.end, b.teacher ?? "", b.capacity ?? 20, b.id);
  else run("INSERT INTO classes(name,weekday,start,end,teacher,capacity) VALUES(?,?,?,?,?,?)", b.name, b.weekday, b.start, b.end, b.teacher ?? "", b.capacity ?? 20);
  return Response.json({ ok: true });
}
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  run("DELETE FROM classes WHERE id=?", Number(new URL(req.url).searchParams.get("id")));
  return Response.json({ ok: true });
}
