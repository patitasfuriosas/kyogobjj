"use client";
import { useMemo, useState } from "react";
import { DAYS, GYM } from "../lib/config";

type Cls = { id: number; name: string; weekday: number; start: string; end: string; teacher: string; capacity: number };

function nextDate(weekday: number) {
  const d = new Date(); const diff = (weekday - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + diff); return d;
}
const fmt = (d: Date) => d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

export default function Schedule({ classes }: { classes: Cls[] }) {
  const days = useMemo(() => [1, 2, 3, 4, 5, 6, 0].filter((w) => classes.some((c) => c.weekday === w)), [classes]);
  const [day, setDay] = useState(days[0] ?? 1);

  const book = (c: Cls) => {
    const msg = `Hola, quiero reservar plaza en la clase de ${c.name} del ${fmt(nextDate(c.weekday))} a las ${c.start}. Mi nombre es: `;
    window.open(`https://wa.me/${GYM.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <>
      <div className="days">
        {days.map((w) => (<button key={w} className={"chip" + (w === day ? " on" : "")} onClick={() => setDay(w)}>{DAYS[w]}</button>))}
      </div>
      <div className="cls">
        {classes.filter((c) => c.weekday === day).map((c) => (
          <div className="card" key={c.id}>
            <div><div className="time">{c.start} – {c.end}</div><small>{c.name}{c.teacher ? " · " + c.teacher : ""} · {c.capacity} plazas</small></div>
            <button className="btn wa sm" onClick={() => book(c)}>Reservar por WhatsApp</button>
          </div>
        ))}
      </div>
    </>
  );
}
