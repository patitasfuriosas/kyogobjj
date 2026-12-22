"use client";
import { useRef } from "react";
import { GYM, asset } from "../lib/config";

export default function IntroVideo() {
  const v = useRef<HTMLVideoElement>(null);
  return (
    <section className="block" id="club" style={{ paddingBottom: 0 }}>
      <div className="kicker reveal">Conoce el club</div>
      <h2 className="reveal">Dónde estamos en Palma</h2>
      <div className="vid reveal">
        <video ref={v} src={asset("/video/intro.mp4")} poster={asset("/video/poster.jpg")} autoPlay muted loop playsInline preload="metadata" />
        <div className="vid-actions">
          <button
            className="btn ghost sm"
            onClick={() => {
              if (v.current) {
                v.current.currentTime = 0;
                v.current.play().catch(() => {});
              }
            }}
          >
            ↻ Repetir
          </button>
          <a className="btn sm" href={GYM.googleMapsUrl} target="_blank" rel="noopener noreferrer">
            Ver en Google Maps
          </a>
        </div>
      </div>
    </section>
  );
}
