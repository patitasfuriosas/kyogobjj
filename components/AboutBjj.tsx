import "./about.css";

const FLOOR = "#2a2a31";
const RED = "#e11d2e";
const WH = "#f2f2f0";

function GiDrawing() {
  return (
    <svg viewBox="0 0 220 260" role="img" aria-label="Dibujo de un kimono de jiu-jitsu (gi) con cinturón">
      <rect x="60" y="150" width="45" height="98" rx="10" fill="#e8e8e6" />
      <rect x="115" y="150" width="45" height="98" rx="10" fill="#e8e8e6" />
      <path d="M60 52h100l8 4 22 92-30 8-8-52-4 76H72l-4-76-8 52-30-8 22-92z" fill={WH} />
      <path d="M96 52l16 76 16-76" fill="none" stroke="#c9c9c4" strokeWidth="5" strokeLinejoin="round" />
      <path d="M82 52l50 84M138 52L88 136" stroke="#c9c9c4" strokeWidth="7" strokeLinecap="round" />
      <rect x="54" y="136" width="112" height="13" rx="3" fill="#0b0b0d" />
      <rect x="100" y="134" width="20" height="17" rx="3" fill="#1c1c22" />
      <path d="M106 150l-10 30M114 150l12 28" stroke="#0b0b0d" strokeWidth="7" strokeLinecap="round" />
      <g fontFamily="system-ui" fontWeight="700" fontSize="13" textAnchor="middle">
        {[[40, 100, "1"], [92, 70, "2"], [180, 142, "3"]].map(([x, y, n]) => (
          <g key={n as string}><circle cx={x as number} cy={y as number} r="11" fill={RED} /><text x={x as number} y={(y as number) + 4.5} fill="#fff">{n}</text></g>
        ))}
      </g>
    </svg>
  );
}

function NoGiDrawing() {
  return (
    <svg viewBox="0 0 220 260" role="img" aria-label="Dibujo de ropa de no-gi: camiseta ajustada (rashguard) y pantalón corto">
      <path d="M72 52h76l10 6 26 86-24 8-14-52-4 60H78l-4-60-14 52-24-8 26-86z" fill="#1d1d22" stroke="#3a3a44" strokeWidth="2" />
      <path d="M76 52q34 22 68 0" fill="none" stroke="#3a3a44" strokeWidth="3" />
      <path d="M62 110l-18 58M158 110l18 58" stroke={RED} strokeWidth="5" strokeLinecap="round" />
      <circle cx="110" cy="96" r="14" fill="none" stroke={RED} strokeWidth="3" />
      <path d="M72 152h76l14 70-50 4-2-34-2 34-50-4z" fill="#15151a" stroke="#3a3a44" strokeWidth="2" />
      <path d="M156 160l8 52" stroke={RED} strokeWidth="5" strokeLinecap="round" />
      <path d="M64 160l-8 52" stroke={RED} strokeWidth="5" strokeLinecap="round" />
      <g fontFamily="system-ui" fontWeight="700" fontSize="13" textAnchor="middle">
        {[[38, 100, "1"], [110, 36, "2"], [180, 190, "3"]].map(([x, y, n]) => (
          <g key={n as string}><circle cx={x as number} cy={y as number} r="11" fill={RED} /><text x={x as number} y={(y as number) + 4.5} fill="#fff">{n}</text></g>
        ))}
      </g>
    </svg>
  );
}

const S = { strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

function Guard() {
  return (
    <svg viewBox="0 0 300 190" role="img" aria-label="Guardia cerrada: quien está debajo rodea con las piernas a su compañero">
      <line x1="10" y1="172" x2="290" y2="172" stroke={FLOOR} strokeWidth="3" />
      {/* abajo (blanco) */}
      <circle cx="42" cy="156" r="11" fill={WH} />
      <path d="M56 160H128" stroke={WH} strokeWidth="14" {...S} />
      <path d="M128 160L168 112L196 146" stroke={WH} strokeWidth="11" {...S} />
      <path d="M62 150L150 84" stroke={WH} strokeWidth="6" {...S} />
      {/* arriba (rojo) */}
      <circle cx="160" cy="52" r="12" fill={RED} />
      <path d="M170 68L186 128" stroke={RED} strokeWidth="15" {...S} />
      <path d="M186 128L168 164L228 166" stroke={RED} strokeWidth="11" {...S} />
    </svg>
  );
}
function Mount() {
  return (
    <svg viewBox="0 0 300 190" role="img" aria-label="Montada: quien está arriba se sienta sobre el pecho de su compañero">
      <line x1="10" y1="172" x2="290" y2="172" stroke={FLOOR} strokeWidth="3" />
      <circle cx="40" cy="158" r="11" fill={WH} />
      <path d="M54 162H196" stroke={WH} strokeWidth="14" {...S} />
      <path d="M196 162H262" stroke={WH} strokeWidth="11" {...S} />
      <circle cx="82" cy="70" r="12" fill={RED} />
      <path d="M92 84L124 136" stroke={RED} strokeWidth="15" {...S} />
      <path d="M124 136L168 150L150 166" stroke={RED} strokeWidth="11" {...S} />
      <path d="M96 96L66 140" stroke={RED} strokeWidth="6" {...S} />
    </svg>
  );
}
function Side() {
  return (
    <svg viewBox="0 0 300 190" role="img" aria-label="Control lateral, visto desde arriba: quien está arriba presiona de lado el pecho de su compañero">
      <circle cx="46" cy="104" r="11" fill={WH} />
      <path d="M60 104H190" stroke={WH} strokeWidth="14" {...S} />
      <path d="M190 104L262 86M190 104L262 126" stroke={WH} strokeWidth="10" {...S} />
      <circle cx="96" cy="40" r="12" fill={RED} />
      <path d="M104 50L150 112" stroke={RED} strokeWidth="15" {...S} />
      <path d="M150 112L178 166M150 112L128 168" stroke={RED} strokeWidth="10" {...S} />
      <path d="M100 52L70 100" stroke={RED} strokeWidth="6" {...S} />
    </svg>
  );
}

const BENEFITS: [string, string][] = [
  ["Para todas las edades", "Se puede empezar de niño, de adulto o de veterano. Cada persona elige su intensidad y avanza a su ritmo: no hace falta estar en forma para empezar."],
  ["Un cuerpo en forma", "Trabajas a la vez resistencia, fuerza funcional, flexibilidad, equilibrio y coordinación, casi sin darte cuenta de que estás entrenando."],
  ["Mente despejada", "Exige tanta atención que desconectas del trabajo y del móvil. Muchos alumnos lo usan para soltar estrés y dormir mejor."],
  ["Defensa personal útil", "Aprendes a controlar y a escapar de agarres en el suelo, a mantener la calma bajo presión y a resolver problemas sin golpear."],
  ["Confianza y disciplina", "Retos pequeños y constantes: cada cinturón es fruto de la constancia. Ganas seguridad en ti mismo dentro y fuera del tatami."],
  ["Comunidad", "No se puede entrenar solo: se aprende en pareja, con respeto y buen ambiente. Es fácil hacer amistades que duran."],
];

const BELTS: [string, string, string][] = [
  ["Blanco", "#f4f4f2", ""], ["Azul", "#1f5fd1", ""], ["Morado", "#6d2fa8", ""], ["Marrón", "#6b3e1e", ""], ["Negro", "#17171b", "b-black"],
];

export default function AboutBjj() {
  return (
    <section className="block" id="bjj">
      <div className="kicker reveal">Conoce la disciplina</div>
      <h2 className="reveal">Qué es el jiu-jitsu brasileño</h2>
      <div className="about">
        <div className="lead reveal">
          <p>
            El jiu-jitsu brasileño (BJJ) es un arte marcial y deporte de combate centrado en la lucha en el suelo. Se gana controlando a tu compañero y
            rindiéndole con una llave de articulación o un estrangulamiento, sin golpes. Nació de la adaptación en Brasil del jiu-jitsu y el judo japonés
            a principios del siglo XX, y su idea central es que la técnica, la palanca y la posición permiten que una persona más pequeña controle a otra más grande.
          </p>
          <p>
            Se entrena por parejas: primero se aprende la técnica del día y después se practica "rodando" (sparring) a un ritmo que cada cual elige.
            Cuando alguien se siente atrapado, da unos golpecitos (<i>tap</i>) y el compañero suelta al instante. Por eso es seguro y apto para casi todo el mundo, empieces a la edad que empieces.
          </p>
        </div>

        <div className="facts reveal">
          <div className="fact"><b>Sin golpes</b><span>Todo se resuelve con control, palancas y estrangulaciones controladas.</span></div>
          <div className="fact"><b>Técnica &gt; fuerza</b><span>La técnica y la estrategia pesan más que el tamaño o la fuerza.</span></div>
          <div className="fact"><b>Para todos</b><span>Cada uno marca su intensidad. Sirve como defensa personal, deporte y forma física.</span></div>
        </div>

        <div className="reveal">
          <h3>Por qué practicarlo</h3>
          <div className="benefits">
            {BENEFITS.map(([t, d]) => (<div className="benefit" key={t}><b>{t}</b><span>{d}</span></div>))}
          </div>
          <p style={{ color: "var(--mut)", fontSize: ".8rem", marginTop: ".8rem" }}>
            Si tienes alguna lesión o condición médica, consúltalo con tu médico y cuéntanoslo antes de empezar.
          </p>
        </div>

        <div className="reveal">
          <h3>Tres ideas que verás desde el primer día</h3>
          <div className="pos">
            <div className="pcard"><Guard /><div><b>Guardia</b><span>Estás de espaldas pero no indefenso: con las piernas controlas la distancia y puedes atacar desde abajo.</span></div></div>
            <div className="pcard"><Mount /><div><b>Montada</b><span>Posición dominante: sentado sobre el pecho, con mucho control y opciones de finalización.</span></div></div>
            <div className="pcard"><Side /><div><b>Control lateral</b><span>Presión de lado, con el cuerpo a través del pecho de tu compañero. Base de muchas transiciones.</span></div></div>
          </div>
          <p style={{ color: "var(--mut)", fontSize: ".78rem", marginTop: ".6rem" }}>Dibujos esquemáticos: en rojo quien controla, en blanco quien está debajo.</p>
        </div>

        <div className="reveal">
          <h3>Gi y No-Gi: dos formas de entrenar lo mismo</h3>
          <div className="vs">
            <div className="vcard gi">
              <span className="tagday">Lunes y miércoles</span>
              <h3 style={{ margin: 0 }}>Gi (con kimono)</h3>
              <p style={{ color: "#d4d4d8", fontSize: ".92rem" }}>La modalidad tradicional: kimono grueso, cinturón y agarres a la tela.</p>
              <GiDrawing />
              <ul>
                <li><i>1</i>Mangas y solapas son agarres: la tela se usa para controlar y para estrangular.</li>
                <li><i>2</i>El ritmo suele ser más pausado y de ajedrez: gana quien mejor domina el agarre y la posición.</li>
                <li><i>3</i>El cinturón marca tu nivel. Es la modalidad más tradicional.</li>
              </ul>
            </div>
            <div className="vcard nogi">
              <span className="tagday">Viernes</span>
              <h3 style={{ margin: 0 }}>No-Gi (sin kimono)</h3>
              <p style={{ color: "#d4d4d8", fontSize: ".92rem" }}>Más rápido y atlético, muy parecido al grappling y a las artes marciales mixtas.</p>
              <NoGiDrawing />
              <ul>
                <li><i>1</i>Sin tela a la que agarrarse: se controlan muñecas, cuello, cabeza y cuerpo.</li>
                <li><i>2</i>Camiseta ajustada (rashguard): no se engancha ni se estira.</li>
                <li><i>3</i>Pantalón corto o mallas, sin cremalleras ni partes metálicas.</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="reveal">
          <h3>El camino de los cinturones</h3>
          <div className="belts">
            {BELTS.map(([n, c, k]) => (<div className={"belt " + k} key={n}><em>{n}</em><i style={{ background: c }} /></div>))}
          </div>
          <p style={{ color: "var(--mut)", fontSize: ".85rem", marginTop: ".8rem", maxWidth: "34rem" }}>
            Se progresa con constancia durante años. No hay prisa: cada cinturón se gana en el tatami.
          </p>
        </div>

        <div className="note reveal">
          <b>¿Y si nunca he hecho nada parecido?</b> Perfecto: la clase de prueba es gratis y tenemos gis de todas las tallas para que pruebes sin comprar nada.
          Ven con ropa cómoda, uñas cortas y sin joyas.
        </div>
      </div>
    </section>
  );
}
