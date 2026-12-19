import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";

const file = path.join(process.cwd(), "data", "esdojo.db");
fs.mkdirSync(path.dirname(file), { recursive: true });

const g = globalThis as any;
function open(): DatabaseSync {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS students(
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT DEFAULT '',
      email TEXT DEFAULT '', belt TEXT DEFAULT 'Blanco', fee REAL DEFAULT 50,
      active INTEGER DEFAULT 1, notes TEXT DEFAULT '');
    CREATE TABLE IF NOT EXISTS classes(
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, weekday INTEGER NOT NULL,
      start TEXT NOT NULL, end TEXT NOT NULL, teacher TEXT DEFAULT '', capacity INTEGER DEFAULT 20);
    CREATE TABLE IF NOT EXISTS attendance(
      class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      date TEXT NOT NULL, PRIMARY KEY(class_id, student_id, date));
    CREATE TABLE IF NOT EXISTS payments(
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      month TEXT NOT NULL, amount REAL NOT NULL, method TEXT DEFAULT 'Efectivo',
      paid_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(student_id, month));
  `);
  const n = (db.prepare("SELECT COUNT(*) c FROM classes").get() as any).c;
  if (!n) seed(db);
  return db;
}

function seed(db: DatabaseSync) {
  const c = db.prepare("INSERT INTO classes(name,weekday,start,end,teacher,capacity) VALUES(?,?,?,?,?,?)");
  [
    ["BJJ Gi · mañana", 1, "09:30", "11:00", "", 25], ["BJJ Gi · mañana", 3, "09:30", "11:00", "", 25], ["BJJ No-Gi · mañana", 5, "09:30", "11:00", "", 25],
    ["BJJ Gi · tarde", 1, "19:30", "21:00", "", 30], ["BJJ Gi · tarde", 3, "19:30", "21:00", "", 30], ["BJJ No-Gi · tarde", 5, "18:30", "20:00", "", 30],
  ].forEach((r) => c.run(...(r as any)));
  const s = db.prepare("INSERT INTO students(name,phone,email,belt,fee) VALUES(?,?,?,?,?)");
  [
    ["Carlos Ruiz", "600111222", "", "Negro", 50], ["Laura Pons", "600333444", "", "Marrón", 50],
    ["Pau Ferrer", "600555666", "", "Morado", 50], ["Aina Serra", "600777888", "", "Azul", 50],
    ["Miguel Torres", "600999000", "", "Azul", 50], ["Júlia Vidal", "611222333", "", "Blanco", 50],
  ].forEach((r) => s.run(...(r as any)));
  const month = new Date().toISOString().slice(0, 7);
  const p = db.prepare("INSERT INTO payments(student_id,month,amount,method) VALUES(?,?,?,?)");
  p.run(1, month, 50, "Bizum"); p.run(2, month, 50, "Efectivo"); p.run(3, month, 50, "Bizum");
}

export const db: DatabaseSync = g.__esdojoDb ?? (g.__esdojoDb = open());
export const all = (sql: string, ...a: any[]) => (db.prepare(sql).all(...a) as any[]).map((r) => ({ ...r }));
export const run = (sql: string, ...a: any[]) => db.prepare(sql).run(...a);
