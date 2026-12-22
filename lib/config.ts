// Datos del club: edita aquí (teléfono, dirección, precios, textos).
export const GYM = {
  name: "Kyogo BJJ Mallorca",
  short: "KYOGŌ",
  tagline: "Brazilian Jiu-Jitsu · Palma de Mallorca",
  affiliation: "Filial en Mallorca de AOC BJJ & Grappling",
  venue: "Gimnasio Es Dojo",
  instagram: "https://www.instagram.com/kyogobjjmallorca/",
  // WhatsApp en formato internacional SIN "+" ni espacios. <- PON AQUÍ EL NÚMERO REAL
  whatsapp: "34600000000",
  address: "Gimnasio Es Dojo, Plaça de Segòvia, 4, 07005 Palma de Mallorca",
  coords: { lat: 39.5852146, lng: 2.6710079 },
  mapQuery: "39.5852146,2.6710079",
  googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=39.5852146,2.6710079",
  email: "info@kyogo.example",
  schedule: "Lunes y miércoles Gi · Viernes No-Gi · mañana y tarde",
  about:
    "Jiu-jitsu brasileño sobre el tatami de Es Dojo, en Palma. Técnica, rolas y buen ambiente, con la metodología de AOC BJJ & Grappling: desde tu primera clase hasta competición.",
  facilities: [
    ["Tatami amplio", "Superficie homologada, cómoda para drilling y sparring."],
    ["Gi y No-Gi", "Lunes y miércoles con kimono (Gi), viernes sin kimono (No-Gi)."],
    ["Gis de préstamo", "Tenemos gis de todas las tallas para que pruebes sin comprar nada."],
    ["Metodología AOC", "Programa técnico de la academia AOC BJJ & Grappling."],
  ] as [string, string][],
  price: 50, // € al mes, fijo: mañana o tarde, sin límite de clases
  prices: [
    { name: "Cuota mensual", price: 50, note: "Precio fijo · mañana o tarde", featured: true,
      items: ["Todas las clases: Gi (lun y mié) y No-Gi (vie)", "Elige horario de mañana o de tarde", "Clase de prueba gratis", "Gis de todas las tallas para probar"] },
  ],
};
export const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

// Modo web estática (GitHub Pages): sin backend. Se activa con STATIC_EXPORT=1
export const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const asset = (p: string) => BASE + p;

// Horario por defecto (se usa como semilla de la BD y como horario de la web estática)
export const DEFAULT_CLASSES: [string, number, string, string, string, number][] = [
  ["BJJ Gi · mañana", 1, "09:30", "11:00", "", 25], ["BJJ Gi · mañana", 3, "09:30", "11:00", "", 25], ["BJJ No-Gi · mañana", 5, "09:30", "11:00", "", 25],
  ["BJJ Gi · tarde", 1, "19:30", "21:00", "", 30], ["BJJ Gi · tarde", 3, "19:30", "21:00", "", 30], ["BJJ No-Gi · tarde", 5, "18:30", "20:00", "", 30],
];
