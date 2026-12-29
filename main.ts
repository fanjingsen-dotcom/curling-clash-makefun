// Curling Clash entrypoint, written for the make.fun curling bounty.
// The playable game lives in game/ as plain static files (index.html plus
// ES modules, canvas rendering, no network requests, no external assets).
// This program stages game/ and screenshots/ into the output directory and
// writes dossier.json with the vendored make.fun library so the judge can
// read a summary of the entry.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Local play: node serve.ts, then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ENTRY_NAME = 'Curling Clash';
const ENTRY_BLURB =
  'Draw, takeout, sweep: drag back to aim, release to throw, hold to sweep. ' +
  'Three ends against an AI skip, real house scoring, hammer passes to the team that did not score.';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function stageFolder(name: string): boolean {
  const source = join(rootDir, name);
  if (!existsSync(source)) return false;
  cpSync(source, join(outputDir, name), { recursive: true });
  return true;
}

mkdirSync(outputDir, { recursive: true });
const stagedGame = stageFolder('game');
const stagedShots = stageFolder('screenshots');
if (!stagedGame) {
  console.error(`${ENTRY_NAME}: game/ folder is missing beside main.ts`);
  process.exit(1);
}
if (!stagedShots) {
  console.error(`${ENTRY_NAME}: screenshots/ folder is missing beside main.ts`);
  process.exit(1);
}

// Caps mirror the bounty gate: dossier text budget, at most four
// screenshots of 256 KiB each, and generous ceilings for the game tree.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, gateCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`${ENTRY_NAME} staged into ${outputDir}`);
  console.log(ENTRY_BLURB);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`${ENTRY_NAME}: dossier refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
