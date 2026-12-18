// main.ts — STORMLIGHT KEEPER entry point for make.fun.
// Copies the playable game and its screenshots into the output directory,
// then writes the dossier the scorer rebuilds and compares byte for byte.
import { cpSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Start from a clean slate so repeated runs stay byte-identical.
for (const name of ['game', 'screenshots']) {
  const target = join(outDir, name);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}
mkdirSync(outDir, { recursive: true });

// The game is plain static files: index.html plus modular sources under src/.
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });

// Four renders: cover battle, title + campaign map, boon draft, victory.
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// Caps exactly as the bounty gate states them; only text_max_bytes shapes bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const dossier = buildDossier(outDir, caps);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`stormlight-keeper: dossier written (${dossier.length} bytes) to ${outDir}`);
