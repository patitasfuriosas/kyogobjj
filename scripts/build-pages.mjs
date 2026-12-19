// Genera la web ESTÁTICA (sin panel ni backend) en ./out para GitHub Pages.
// Uso:  NEXT_PUBLIC_BASE_PATH=/nombre-del-repo node scripts/build-pages.mjs
import { renameSync, existsSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execSync } from "node:child_process";

const hidden = ".static-hidden";
mkdirSync(hidden, { recursive: true });
const moves = [["app/api", `${hidden}/api`], ["app/admin", `${hidden}/admin`]];
const restore = () => { for (const [from, to] of moves) if (existsSync(to)) renameSync(to, from); rmSync(hidden, { recursive: true, force: true }); };
try {
  for (const [from, to] of moves) if (existsSync(from)) renameSync(from, to);
  execSync("npx next build", { stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_STATIC: "1" } });
  writeFileSync("out/.nojekyll", "");
} finally { restore(); }
