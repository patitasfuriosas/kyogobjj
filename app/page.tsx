import Tour from "../components/Tour";
import Schedule from "../components/Schedule";
import Reveal from "../components/Reveal";
import { GYM, STATIC, asset, DEFAULT_CLASSES } from "../lib/config";
import fs from "node:fs";
import path from "node:path";
import IntroVideo from "../components/IntroVideo";

export default async function Home() {
  if (!STATIC) await (await import("next/server")).connection(); // render dinámico (lee la BD en cada visita)
  const classes = STATIC
    ? DEFAULT_CLASSES.map((c, i) => ({ id: i + 1, name: c[0], weekday: c[1], start: c[2], end: c[3], teacher: c[4], capacity: c[5] }))
    : (await import("../lib/db")).all("SELECT * FROM classes ORDER BY weekday, start");
  const has = (f: string) => fs.existsSync(path.join(process.cwd(), "public", f));
  const interior = asset(has("img/interior.jpg") ? "/img/interior.jpg" : "/img/interior-placeholder.jpg");
  const hasVideo = has("video/intro.mp4");
  const wa = `https://wa.me/${GYM.whatsapp}?text=${encodeURIComponent("Hola, quiero información sobre Kyogo BJJ Mallorca")}`;
  return (
    <>
      <nav className="nav">
        <a className="brand" href="#inicio"><img src={asset("/img/kyogo-logo.png")} alt="" />KYOGŌ</a>
        <ul><li><a href="#horarios">Horarios</a></li><li><a href="#precios">Precios</a></li><li><a href="#ubicacion">Ubicación</a></li><li><a href={GYM.instagram} target="_blank">Instagram</a></li>{!STATIC && <li><a href="/admin">Acceso</a></li>}</ul>
      </nav>

      <Tour interior={interior} />

      {hasVideo && <IntroVideo />}

      <section className="block" id="horarios">
        <div className="kicker reveal">Reserva tu plaza</div>
        <h2 className="reveal">Horarios de clases</h2>
        <div className="reveal"><Schedule classes={classes} /></div>
        <p className="reveal" style={{ color: "var(--mut)", marginTop: "1.2rem", fontSize: ".85rem" }}>
          La reserva se confirma por WhatsApp. Pulsa el botón y se abrirá un mensaje ya preparado.
        </p>
      </section>

      <section className="block" id="precios">
        <div className="kicker reveal">Cuotas</div>
        <h2 className="reveal">Precio</h2>
        <div className="prices" style={{ maxWidth: 480 }}>
          {GYM.prices.map((p) => (
            <div key={p.name} className={"plan reveal" + (p.featured ? " feat" : "")}>
              <h3>{p.name}</h3>
              <div className="p">{p.price}€<small> /mes · fijo</small></div>
              <small style={{ color: "var(--mut)" }}>{p.note}</small>
              <ul>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
              <a className="btn wa sm" href={wa} target="_blank">Reservar clase de prueba gratis</a>
            </div>
          ))}
        </div>
      </section>

      <section className="block" id="ubicacion">
        <div className="kicker reveal">Dónde estamos</div>
        <h2 className="reveal">Ubicación</h2>
        <div className="loc reveal">
          <dl>
            <div>
              <dt>Dirección</dt>
              <dd>
                {GYM.address}
                <br />
                <a href={GYM.googleMapsUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--red2)", fontSize: ".85rem", fontFamily: "ui-monospace, monospace" }}>
                  {GYM.coords.lat.toFixed(6)}° N, {GYM.coords.lng.toFixed(6)}° E ↗
                </a>
              </dd>
            </div>
            <div><dt>Afiliación</dt><dd>{GYM.affiliation}</dd></div>
            <div><dt>Horario</dt><dd>{GYM.schedule}</dd></div>
            <div><dt>Contacto</dt><dd>{GYM.email}<br />WhatsApp: +{GYM.whatsapp}</dd></div>
            <a className="btn wa" href={wa} target="_blank">Escríbenos por WhatsApp</a>
            <a className="btn ghost" href={GYM.instagram} target="_blank">@kyogobjjmallorca en Instagram</a>
          </dl>
          <iframe loading="lazy" title="Mapa" src={`https://www.google.com/maps?q=${encodeURIComponent(GYM.mapQuery)}&z=18&output=embed`} />
        </div>
      </section>

      {has("img/interior.jpg") && (
        <section className="block" style={{ paddingTop: 0 }}>
          <div className="team reveal"><img src={interior} alt="Equipo Kyogo BJJ Mallorca" /></div>
        </section>
      )}

      <footer>© {new Date().getFullYear()} {GYM.name} · {GYM.affiliation} · <a href={GYM.instagram} target="_blank">Instagram</a></footer>
      <a className="wa-float" href={wa} target="_blank" aria-label="WhatsApp">
        <svg viewBox="0 0 32 32"><path d="M16 3C9 3 3.3 8.6 3.3 15.5c0 2.4.7 4.7 1.9 6.600L3 29l7.100-2.100A12.800 12.800 0 0 0 16 28c7 0 12.700-5.600 12.700-12.500S23 3 16 3zm0 23c-2 0-3.900-.6-5.500-1.600l-.4-.2-4.200 1.200 1.300-4-.3-.4a10.300 10.300 0 0 1-1.600-5.500C5.300 9.800 10.100 5.200 16 5.200s10.700 4.600 10.700 10.300S21.900 26 16 26zm5.900-7.700c-.3-.2-1.900-.9-2.200-1s-.5-.2-.7.200-.8 1-1 1.200-.4.200-.7.100a8.600 8.600 0 0 1-4.300-3.700c-.3-.6.300-.5.900-1.700.1-.2 0-.4 0-.5l-1-2.300c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.100-.8.400-.3.300-1 1-1 2.500s1.100 2.900 1.200 3.100c.2.200 2.200 3.300 5.300 4.600 2 .8 2.700.9 3.700.7.600-.1 1.900-.8 2.200-1.500.3-.7.300-1.400.2-1.500-.1-.1-.3-.2-.6-.4z"/></svg>
      </a>
      <Reveal />
    </>
  );
}
