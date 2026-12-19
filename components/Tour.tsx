"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { GYM, asset } from "../lib/config";

gsap.registerPlugin(ScrollTrigger);

/**
 * Efecto "scrollytelling": una escena fija (pin) cuyo avance está ligado al scroll (scrub).
 * La cámara hace zoom hacia la puerta de la entrada y se funde con el interior del dojo,
 * mientras van apareciendo los textos de cada escena.
 */
export default function Tour({ interior = asset("/img/interior-placeholder.jpg") }: { interior?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(root);
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root.current, start: "top top", end: "+=520%", pin: true, scrub: 0.8, anticipatePin: 1,
          onUpdate: (s) => setStep(Math.min(3, Math.floor(s.progress * 4.0))),
        },
      });
      // 0 → 1.6 : zoom a la puerta (el punto de origen es la puerta del gimnasio)
      tl.fromTo(q(".layer.a"), { scale: 1 }, { scale: 7.5, transformOrigin: "44% 50%", duration: 2, ease: "power2.in" }, 0)
        .to(q(".s1"), { opacity: 0, y: -60, duration: 0.5 }, 0)
        .to(q(".hint"), { opacity: 0, duration: 0.2 }, 0)
        .to(q(".dark"), { opacity: 0.85, duration: 1, ease: "power1.in" }, 0.9)       // atravesamos la puerta (oscuro)
        .fromTo(q(".layer.b"), { opacity: 0, scale: 1.35 }, { opacity: 1, scale: 1, duration: 1.2 }, 1.6)
        .to(q(".layer.a"), { opacity: 0, duration: 0.4 }, 1.9)
        .to(q(".dark"), { opacity: 0.35, duration: 1 }, 2.2)
        // Escena 2: sobre nosotros
        .fromTo(q(".s2"), { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.6 }, 2.5)
        .to(q(".layer.b"), { scale: 1.12, duration: 2.2 }, 2.6)
        .to(q(".s2"), { opacity: 0, y: -50, duration: 0.5 }, 3.9)
        // Escena 3: instalaciones
        .fromTo(q(".s3"), { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.6 }, 4.3)
        .fromTo(q(".s3 .facs div"), { opacity: 0, x: -30 }, { opacity: 1, x: 0, stagger: 0.15, duration: 0.5 }, 4.5)
        .to(q(".dark"), { opacity: 0.7, duration: 0.8 }, 4.4)
        .to(q(".s3"), { opacity: 0, y: -50, duration: 0.5 }, 6.0)
        // Escena 4: llamada a la acción
        .fromTo(q(".s4"), { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.6, pointerEvents: "auto" }, 6.4)
        .to({}, { duration: 0.8 });
      return () => { tl.scrollTrigger?.kill(); tl.kill(); };
    });
    mm.add("(prefers-reduced-motion: reduce)", () => {
      gsap.set(root.current!.querySelectorAll(".scene"), { opacity: 1, position: "relative" });
    });
    return () => mm.revert();
  }, []);

  return (
    <div className="tour" ref={root} id="inicio">
      <div className="stage">
        <img className="layer b" src={interior} alt="Interior del tatami de Kyogo BJJ" />
        <img className="layer a" src={asset("/img/entrada.jpg")} alt="Entrada del gimnasio Es Dojo, Palma" />
        <div className="dark" />
        <div className="shade" />
      </div>

      <div className="scene s1">
        <div className="eyebrow">{GYM.tagline}</div>
        <h1>Kyogō<br /><span>BJJ Mallorca</span></h1>
        <p style={{ marginTop: "1.2rem" }}>Empuja la puerta. Te enseñamos el tatami.</p>
      </div>
      <div className="hint">Desliza para entrar<i /></div>

      <div className="scene s2">
        <div className="eyebrow">01 · Quiénes somos</div>
        <h2>Bienvenido <span>al tatami</span></h2>
        <p>{GYM.about}</p>
        <p style={{ marginTop: ".8rem", color: "#a1a1aa", fontSize: ".9rem" }}>{GYM.affiliation}</p>
      </div>

      <div className="scene s3">
        <div className="eyebrow">02 · Instalaciones</div>
        <h2>Todo para <span>rodar</span></h2>
        <div className="facs">
          {GYM.facilities.map(([t, d]) => (<div key={t}><b>{t}</b><span>{d}</span></div>))}
        </div>
      </div>

      <div className="scene s4" style={{ pointerEvents: "none" }}>
        <div className="eyebrow">03 · Tu primera clase</div>
        <h2>Prueba <span>gratis</span></h2>
        <p>Clase de prueba gratis. Tenemos gis de todas las tallas: reserva por WhatsApp y ven con ropa cómoda, nosotros ponemos el resto.</p>
        <div className="row" style={{ marginTop: "1.5rem", pointerEvents: "auto" }}>
          <a className="btn" href="#horarios">Ver horarios y reservar</a>
          <a className="btn ghost" href="#precios">50 €/mes</a>
        </div>
      </div>

      <div className="progress">{[0, 1, 2, 3].map((i) => <i key={i} className={i === step ? "on" : ""} />)}</div>
    </div>
  );
}
