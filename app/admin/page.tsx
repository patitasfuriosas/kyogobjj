"use client";
import { useCallback, useEffect, useState } from "react";
import { DAYS } from "../../lib/config";

type Cls = { id: number; name: string; weekday: number; start: string; end: string; teacher: string; capacity: number };
type Stu = { id: number; name: string; phone: string; email: string; belt: string; fee: number; active: number; notes: string };
type Pay = { student_id: number; month: string; amount: number; method: string };

const api = async (url: string, method = "GET", body?: any) => {
  const r = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) throw new Error("401");
  return r.json();
};
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const BELTS = ["Blanco", "Azul", "Morado", "Marrón", "Negro"];

export default function Admin() {
  const [auth, setAuth] = useState<boolean | null>(null);
  const [tab, setTab] = useState("cal");
  const [classes, setClasses] = useState<Cls[]>([]);
  const [students, setStudents] = useState<Stu[]>([]);

  const load = useCallback(async () => {
    try { setClasses(await api("/api/classes")); setStudents(await api("/api/students")); setAuth(true); }
    catch { setAuth(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (auth === null) return null;
  if (!auth) return <Login onOk={load} />;
  return (
    <div className="adm">
      <header>
        <h1><img src="/img/kyogo-logo.png" alt="" />Panel Kyogo</h1>
        <div className="row"><a className="btn ghost sm" href="/">Ver web</a>
          <button className="btn ghost sm" onClick={async () => { await api("/api/logout", "POST"); setAuth(false); }}>Salir</button></div>
      </header>
      <div className="tabs">
        {[["cal", "Calendario y asistencia"], ["pay", "Mensualidades"], ["stu", "Alumnos"], ["cls", "Clases"]].map(([k, l]) =>
          <button key={k} className={"chip" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === "cal" && <Calendar classes={classes} students={students} />}
      {tab === "pay" && <Payments students={students} />}
      {tab === "stu" && <Students students={students} reload={load} />}
      {tab === "cls" && <Classes classes={classes} reload={load} />}
    </div>
  );
}

function Login({ onOk }: { onOk: () => void }) {
  const [p, setP] = useState(""); const [e, setE] = useState("");
  return (
    <form className="login" onSubmit={async (ev) => { ev.preventDefault(); try { const r = await api("/api/login", "POST", { password: p }); r.error ? setE(r.error) : onOk(); } catch { setE("Contraseña incorrecta"); } }}>
      <img src="/img/kyogo-logo.png" alt="" style={{ width: 90, margin: "0 auto", borderRadius: "50%" }} />
      <h1 style={{ fontSize: "1.3rem" }}>Acceso gestión</h1>
      <input type="password" placeholder="Contraseña" value={p} onChange={(e) => setP(e.target.value)} autoFocus />
      {e && <div className="err">{e}</div>}
      <button className="btn">Entrar</button>
    </form>
  );
}

function Calendar({ classes, students }: { classes: Cls[]; students: Stu[] }) {
  const [cur, setCur] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [sel, setSel] = useState(ymd(new Date()));
  const [counts, setCounts] = useState<Record<string, number>>({});
  const month = ymd(cur).slice(0, 7);

  const loadCounts = useCallback(async () => {
    const rows = await api("/api/attendance?month=" + month);
    setCounts(Object.fromEntries(rows.map((r: any) => [`${r.class_id}|${r.date}`, r.n])));
  }, [month]);
  useEffect(() => { loadCounts(); }, [loadCounts]);

  const first = (cur.getDay() + 6) % 7; // lunes = 0
  const dim = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(first).fill(null), ...Array.from({ length: dim }, (_, i) => new Date(cur.getFullYear(), cur.getMonth(), i + 1))];
  const selDate = new Date(sel + "T12:00:00");
  const dayClasses = classes.filter((c) => c.weekday === selDate.getDay());

  return (
    <>
      <div className="panel">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: "1rem" }}>
          <button className="btn ghost sm" onClick={() => setCur(new Date(cur.getFullYear(), cur.getMonth() - 1, 1))}>←</button>
          <h3 style={{ margin: 0 }}>{cur.toLocaleDateString("es-ES", { month: "long", year: "numeric" })}</h3>
          <button className="btn ghost sm" onClick={() => setCur(new Date(cur.getFullYear(), cur.getMonth() + 1, 1))}>→</button>
        </div>
        <div className="cal">
          {["L", "M", "X", "J", "V", "S", "D"].map((d) => <div className="h" key={d}>{d}</div>)}
          {cells.map((d, i) => !d ? <div key={i} /> : (
            <div key={i} className={"d" + (ymd(d) === ymd(new Date()) ? " today" : "") + (ymd(d) === sel ? " sel" : "")} onClick={() => setSel(ymd(d))}>
              <b>{d.getDate()}</b>
              {classes.filter((c) => c.weekday === d.getDay()).map((c) => {
                const n = counts[`${c.id}|${ymd(d)}`];
                return <span key={c.id} className={"ev" + (n ? " done" : "")}>{c.start} {c.name}{n ? ` (${n})` : ""}</span>;
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="panel">
        <h3>Asistencia · {selDate.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}</h3>
        {!dayClasses.length && <p style={{ color: "var(--mut)" }}>No hay clases este día.</p>}
        {dayClasses.map((c) => <Attendance key={c.id + sel} cls={c} date={sel} students={students.filter((s) => s.active)} onChange={loadCounts} />)}
      </div>
    </>
  );
}

function Attendance({ cls, date, students, onChange }: { cls: Cls; date: string; students: Stu[]; onChange: () => void }) {
  const [present, setPresent] = useState<number[]>([]);
  useEffect(() => { api(`/api/attendance?classId=${cls.id}&date=${date}`).then(setPresent); }, [cls.id, date]);
  const toggle = async (id: number) => {
    const p = !present.includes(id);
    setPresent(p ? [...present, id] : present.filter((x) => x !== id));
    await api("/api/attendance", "POST", { classId: cls.id, studentId: id, date, present: p }); onChange();
  };
  return (
    <div style={{ marginBottom: "1.2rem" }}>
      <b>{cls.start}–{cls.end} · {cls.name}</b> <span className="tag ok">{present.length}/{cls.capacity}</span>
      <div className="row" style={{ marginTop: ".6rem" }}>
        {students.map((s) => <button key={s.id} className={"chip" + (present.includes(s.id) ? " on" : "")} onClick={() => toggle(s.id)}>{s.name}</button>)}
      </div>
    </div>
  );
}

function Payments({ students }: { students: Stu[] }) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [pays, setPays] = useState<Pay[]>([]);
  const load = useCallback(() => api("/api/payments?month=" + month).then(setPays), [month]);
  useEffect(() => { load(); }, [load]);
  const act = students.filter((s) => s.active);
  const paid = (id: number) => pays.find((p) => p.student_id === id);
  const total = pays.reduce((a, p) => a + p.amount, 0);
  const due = act.filter((s) => !paid(s.id)).reduce((a, s) => a + s.fee, 0);
  return (
    <div className="panel">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: "1rem" }}>
        <h3 style={{ margin: 0 }}>Mensualidades</h3><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
      </div>
      <div className="stats">
        <div className="stat"><b>{total}€</b><span>Cobrado</span></div>
        <div className="stat"><b>{due}€</b><span>Pendiente</span></div>
        <div className="stat"><b>{pays.length}/{act.length}</b><span>Alumnos al día</span></div>
      </div>
      <table><thead><tr><th>Alumno</th><th>Cuota</th><th>Estado</th><th>Método</th><th /></tr></thead><tbody>
        {act.map((s) => { const p = paid(s.id); return (
          <tr key={s.id}><td>{s.name}</td><td>{s.fee}€</td>
            <td><span className={"tag " + (p ? "ok" : "bad")}>{p ? "Pagado" : "Pendiente"}</span></td>
            <td>{p ? p.method : <select id={"m" + s.id} defaultValue="Efectivo"><option>Efectivo</option><option>Bizum</option><option>Transferencia</option><option>Tarjeta</option></select>}</td>
            <td style={{ textAlign: "right" }}>{p
              ? <button className="btn ghost sm" onClick={async () => { await api(`/api/payments?studentId=${s.id}&month=${month}`, "DELETE"); load(); }}>Anular</button>
              : <button className="btn sm" onClick={async () => { const m = (document.getElementById("m" + s.id) as HTMLSelectElement).value; await api("/api/payments", "POST", { studentId: s.id, month, amount: s.fee, method: m }); load(); }}>Marcar pagado</button>}</td></tr>); })}
      </tbody></table>
    </div>
  );
}

function Students({ students, reload }: { students: Stu[]; reload: () => void }) {
  const empty = { name: "", phone: "", email: "", belt: "Blanco", fee: 50, active: 1, notes: "" };
  const [f, setF] = useState<any>(empty);
  const save = async () => { if (!f.name.trim()) return; await api("/api/students", "POST", f); setF(empty); reload(); };
  return (
    <>
      <div className="panel">
        <h3>{f.id ? "Editar alumno" : "Nuevo alumno"}</h3>
        <div className="row">
          <input placeholder="Nombre" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input placeholder="Teléfono" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <select value={f.belt} onChange={(e) => setF({ ...f, belt: e.target.value })}>{BELTS.map((b) => <option key={b}>{b}</option>)}</select>
          <input type="number" style={{ width: 90 }} value={f.fee} onChange={(e) => setF({ ...f, fee: +e.target.value })} /> €/mes
          <label className="row"><input type="checkbox" checked={!!f.active} onChange={(e) => setF({ ...f, active: e.target.checked ? 1 : 0 })} />Activo</label>
          <button className="btn sm" onClick={save}>{f.id ? "Guardar" : "Añadir"}</button>
          {f.id && <button className="btn ghost sm" onClick={() => setF(empty)}>Cancelar</button>}
        </div>
      </div>
      <div className="panel"><table><thead><tr><th>Nombre</th><th>Teléfono</th><th>Cinturón</th><th>Cuota</th><th>Estado</th><th /></tr></thead><tbody>
        {students.map((s) => (
          <tr key={s.id}><td>{s.name}</td><td>{s.phone}</td><td>{s.belt}</td><td>{s.fee}€</td>
            <td><span className={"tag " + (s.active ? "ok" : "bad")}>{s.active ? "Activo" : "Baja"}</span></td>
            <td style={{ textAlign: "right" }}><button className="btn ghost sm" onClick={() => setF(s)}>Editar</button>{" "}
              <button className="btn ghost sm" onClick={async () => { if (confirm("¿Eliminar a " + s.name + "?")) { await api("/api/students?id=" + s.id, "DELETE"); reload(); } }}>✕</button></td></tr>))}
      </tbody></table></div>
    </>
  );
}

function Classes({ classes, reload }: { classes: Cls[]; reload: () => void }) {
  const empty = { name: "", weekday: 1, start: "18:00", end: "19:00", teacher: "", capacity: 20 };
  const [f, setF] = useState<any>(empty);
  const save = async () => { if (!f.name.trim()) return; await api("/api/classes", "POST", f); setF(empty); reload(); };
  return (
    <>
      <div className="panel">
        <h3>{f.id ? "Editar clase" : "Nueva clase semanal"}</h3>
        <div className="row">
          <input placeholder="Nombre (BJJ mañana, No-Gi…)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <select value={f.weekday} onChange={(e) => setF({ ...f, weekday: +e.target.value })}>{[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{DAYS[d]}</option>)}</select>
          <input type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
          <input type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
          <input placeholder="Profesor" value={f.teacher} onChange={(e) => setF({ ...f, teacher: e.target.value })} />
          <input type="number" style={{ width: 80 }} value={f.capacity} onChange={(e) => setF({ ...f, capacity: +e.target.value })} /> plazas
          <button className="btn sm" onClick={save}>{f.id ? "Guardar" : "Añadir"}</button>
          {f.id && <button className="btn ghost sm" onClick={() => setF(empty)}>Cancelar</button>}
        </div>
      </div>
      <div className="panel"><table><thead><tr><th>Día</th><th>Horario</th><th>Clase</th><th>Profesor</th><th>Plazas</th><th /></tr></thead><tbody>
        {classes.map((c) => (
          <tr key={c.id}><td>{DAYS[c.weekday]}</td><td>{c.start}–{c.end}</td><td>{c.name}</td><td>{c.teacher}</td><td>{c.capacity}</td>
            <td style={{ textAlign: "right" }}><button className="btn ghost sm" onClick={() => setF(c)}>Editar</button>{" "}
              <button className="btn ghost sm" onClick={async () => { if (confirm("¿Eliminar clase?")) { await api("/api/classes?id=" + c.id, "DELETE"); reload(); } }}>✕</button></td></tr>))}
      </tbody></table></div>
    </>
  );
}
