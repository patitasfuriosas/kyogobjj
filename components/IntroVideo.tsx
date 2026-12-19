"use client";
import { useRef, useState } from "react";

export default function IntroVideo() {
  const v = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  return (
    <section className="block" id="club" style={{ paddingBottom: 0 }}>
      <div className="kicker reveal">Conoce el club</div>
      <h2 className="reveal">Así se rueda en Kyogō</h2>
      <div className="vid reveal">
        <video ref={v} src="/video/intro.mp4" poster="/video/poster.jpg" autoPlay muted loop playsInline preload="metadata" />
        <button className="btn ghost sm" onClick={() => { const m = !muted; setMuted(m); if (v.current) v.current.muted = m; }}>
          {muted ? "🔇 Activar sonido" : "🔊 Silenciar"}
        </button>
      </div>
    </section>
  );
}
