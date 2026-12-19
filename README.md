# Kyogo BJJ Mallorca – web + panel de gestión

Next.js 15 + GSAP (scroll cinematográfico) + SQLite (`node:sqlite`, requiere Node >= 22.13).

## Arrancar
    npm install
    cp .env.example .env.local   # cambia ADMIN_PASSWORD y SESSION_SECRET
    npm run dev                  # http://localhost:3000   (panel: /admin)

## Qué editar
- `lib/config.ts`: WhatsApp (formato 34600000000), dirección, precios (son de ejemplo), textos.
- Foto del interior (escena de scroll): guarda tu foto como `public/img/interior.jpg` (>=1920px). Si no existe se usa un fondo difuminado.
- Vídeo de intro: pon fotos del club en `public/img/club/` y ejecuta `python3 scripts/make_intro.py`
  (necesita ffmpeg y `pip install pillow`). Genera `public/video/intro.mp4` y `poster.jpg`, que aparecen en la sección "Conoce el club".
- Si ya tenías datos del ejemplo anterior (judo), borra `data/esdojo.db` para que se cree de nuevo con las clases de BJJ.

## Panel /admin (contraseña por defecto: esdojo)
Calendario mensual, asistencia, mensualidades, alumnos y clases semanales.
