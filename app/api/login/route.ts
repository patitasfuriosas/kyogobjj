import { checkPassword, setSession } from "../../../lib/auth";
export async function POST(req: Request) {
  const { password } = await req.json().catch(() => ({}));
  if (!password || !checkPassword(String(password))) return Response.json({ error: "Contraseña incorrecta" }, { status: 401 });
  await setSession();
  return Response.json({ ok: true });
}
