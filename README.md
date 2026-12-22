# Kyogo BJJ Mallorca – web + panel de gestión

Next.js 15 + GSAP (scroll cinematográfico) + SQLite (`node:sqlite`, requiere Node >= 22.13).

## Arrancar
    npm install
    cp .env.example .env.local   # cambia ADMIN_PASSWORD y SESSION_SECRET
    npm run dev                  # http://localhost:3000   (panel: /admin)

## Qué editar
- `lib/config.ts`: WhatsApp (formato 34600000000), dirección, precios (son de ejemplo), textos.
- Foto del interior (escena de scroll): guarda tu foto como `public/img/interior.jpg` (>=1920px). Si no existe se usa un fondo difuminado.
- Vídeo de intro (1080p): ejecuta `python3 scripts/make_intro.py`
  (necesita `ffmpeg`, `pillow` y `numpy`). Descarga tiles satélite de Google Maps desde Mallorca hasta Plaça de Segòvia, 4 (`39.5852146, 2.6710079`) y genera `public/video/intro.mp4` y `public/video/poster.jpg` (sección "Conoce el club").
- Si ya tenías datos del ejemplo anterior (judo), borra `data/esdojo.db` para que se cree de nuevo con las clases de BJJ.

## Panel /admin (contraseña por defecto: esdojo)
Calendario mensual, asistencia, mensualidades, alumnos y clases semanales.

## Publicar en GitHub Pages (solo la web, sin panel)
GitHub Pages solo sirve archivos estáticos: la web pública funciona, pero el panel `/admin` y la API necesitan un servidor Node.
1. En el repo: Settings → Pages → Source: **GitHub Actions**.
2. Haz push a `main`: el workflow `.github/workflows/pages.yml` ejecuta `npm run build:pages` y publica `out/`.
3. Para probarlo en local: `NEXT_PUBLIC_BASE_PATH=/nombre-del-repo npm run build:pages` (en PowerShell: `$env:NEXT_PUBLIC_BASE_PATH="/kyogobjj"; npm run build:pages`).
En la versión estática el horario sale de `DEFAULT_CLASSES` en `lib/config.ts`. Para el panel completo, despliega en un hosting con Node y disco (Railway, Fly.io, VPS).
