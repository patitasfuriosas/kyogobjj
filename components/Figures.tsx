// Ilustraciones esquemáticas de posiciones de BJJ (figuras con extremidades cónicas).
type P = [number, number];
const WHITE = { main: "#f2f2f0", far: "#b4b4b0", belt: "#0b0b0d" };
const RED = { main: "#e11d2e", far: "#8f1220", belt: "#0b0b0d" };
type Pal = typeof WHITE;

function Limb({ a, b, ra, rb, fill }: { a: P; b: P; ra: number; rb: number; fill: string }) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  const pts = [[a[0] + nx * ra, a[1] + ny * ra], [b[0] + nx * rb, b[1] + ny * rb], [b[0] - nx * rb, b[1] - ny * rb], [a[0] - nx * ra, a[1] - ny * ra]]
    .map((p) => p.join(",")).join(" ");
  return (<g fill={fill}><polygon points={pts} /><circle cx={a[0]} cy={a[1]} r={ra} /><circle cx={b[0]} cy={b[1]} r={rb} /></g>);
}
function Chain({ pts, radii, fill }: { pts: P[]; radii: number[]; fill: string }) {
  return (<>{pts.slice(0, -1).map((p, i) => <Limb key={i} a={p} b={pts[i + 1]} ra={radii[i]} rb={radii[i + 1]} fill={fill} />)}</>);
}

type Pose = { head: P; shoulder: P; hip: P; knee: P; foot: P; knee2: P; foot2: P; elbow: P; hand: P; elbow2: P; hand2: P };

function Fig({ pose, pal, headR = 11 }: { pose: Pose; pal: Pal; headR?: number }) {
  const { head, shoulder, hip, knee, foot, knee2, foot2, elbow, hand, elbow2, hand2 } = pose;
  return (
    <g>
      {/* lado lejano (más oscuro) */}
      <Chain pts={[shoulder, elbow2, hand2]} radii={[6.5, 5.2, 4.2]} fill={pal.far} />
      <Chain pts={[hip, knee2, foot2]} radii={[10, 7.5, 5]} fill={pal.far} />
      <Chain pts={[head, shoulder]} radii={[headR, 5]} fill={pal.main} />
      <Limb a={shoulder} b={hip} ra={13} rb={12} fill={pal.main} />
      <circle cx={head[0]} cy={head[1]} r={headR} fill={pal.main} />
      {/* lado cercano */}
      <Chain pts={[hip, knee, foot]} radii={[11, 8, 5.5]} fill={pal.main} />
      <Chain pts={[shoulder, elbow, hand]} radii={[7, 5.6, 4.6]} fill={pal.main} />
    </g>
  );
}

const Floor = ({ y = 178 }: { y?: number }) => <line x1="8" y1={y} x2="292" y2={y} stroke="#2a2a31" strokeWidth="3" strokeLinecap="round" />;
const wrap = (label: string, kids: React.ReactNode) => (
  <svg viewBox="0 0 300 200" role="img" aria-label={label}>{kids}</svg>
);

// Guardia cerrada: el de abajo (blanco) rodea con las piernas la cintura del de arriba (rojo).
export function Guard() {
  const bottom: Pose = { head: [34, 164], shoulder: [58, 166], hip: [134, 166], knee: [172, 122], foot: [196, 146], knee2: [168, 130], foot2: [192, 120],
    elbow: [100, 132], hand: [146, 88], elbow2: [96, 140], hand2: [152, 98] };
  const top: Pose = { head: [146, 46], shoulder: [152, 70], hip: [172, 128], knee: [150, 168], foot: [212, 170], knee2: [140, 168], foot2: [206, 172],
    elbow: [134, 104], hand: [112, 150], elbow2: [128, 108], hand2: [106, 154] };
  return wrap("Guardia cerrada: quien está debajo rodea con las piernas la cintura de su compañero",
    <><Floor /><Fig pose={top} pal={RED} /><Fig pose={bottom} pal={WHITE} /></>);
}

// Montada: el de arriba (rojo) sentado sobre el pecho del de abajo (blanco).
export function Mount() {
  const bottom: Pose = { head: [34, 164], shoulder: [58, 166], hip: [146, 166], knee: [200, 168], foot: [254, 170], knee2: [198, 160], foot2: [252, 164],
    elbow: [70, 142], hand: [92, 126], elbow2: [64, 150], hand2: [90, 136] };
  const top: Pose = { head: [84, 62], shoulder: [96, 88], hip: [112, 138], knee: [142, 164], foot: [176, 172], knee2: [134, 160], foot2: [172, 168],
    elbow: [84, 118], hand: [60, 150], elbow2: [92, 120], hand2: [72, 152] };
  return wrap("Montada: quien está arriba se sienta sobre el pecho de su compañero",
    <><Floor /><Fig pose={bottom} pal={WHITE} /><Fig pose={top} pal={RED} /></>);
}

// Control lateral (vista desde arriba): el de arriba (rojo) cruza el pecho del de abajo (blanco).
export function Side() {
  const bottom: Pose = { head: [40, 110], shoulder: [62, 110], hip: [160, 110], knee: [214, 98], foot: [262, 88], knee2: [214, 122], foot2: [262, 132],
    elbow: [84, 84], hand: [106, 70], elbow2: [86, 134], hand2: [110, 146] };
  const top: Pose = { head: [88, 42], shoulder: [98, 68], hip: [116, 134], knee: [130, 164], foot: [142, 194], knee2: [104, 162], foot2: [92, 194],
    elbow: [76, 88], hand: [54, 96], elbow2: [120, 92], hand2: [140, 118] };
  return wrap("Control lateral, visto desde arriba: quien está arriba cruza el pecho de su compañero",
    <><Fig pose={bottom} pal={WHITE} /><Fig pose={top} pal={RED} /></>);
}
