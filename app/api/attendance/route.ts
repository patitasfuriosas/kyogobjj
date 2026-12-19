import { all, run } from "../../../lib/db";
import { isAdmin, unauthorized } from "../../../lib/auth";
export const dynamic = "force-dynamic";

// GET ?classId&date -> ids presentes | GET ?month=YYYY-MM -> conteos por clase/fecha
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const u = new URL(req.url).searchParams;
  if (u.get("month")) return Response.json(all("SELECT class_id, date, COUNT(*) n FROM attendance WHERE date LIKE ? GROUP BY class_id, date", u.get("month") + "%"));
  return Response.json(all("SELECT student_id FROM attendance WHERE class_id=? AND date=?", Number(u.get("classId")), u.get("date")).map((r) => r.student_id));
}
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const { classId, studentId, date, present } = await req.json();
  if (present) run("INSERT OR IGNORE INTO attendance(class_id,student_id,date) VALUES(?,?,?)", classId, studentId, date);
  else run("DELETE FROM attendance WHERE class_id=? AND student_id=? AND date=?", classId, studentId, date);
  return Response.json({ ok: true });
}
