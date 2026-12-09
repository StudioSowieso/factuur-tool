// Kopieert het lettertype Outfit (SIL OFL) uit het npm-pakket naar public/fonts,
// zodat de PDF-generator het in de browser kan laden. Zo hoeven er geen binaire bestanden in git.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";

const from = "node_modules/@fontsource/outfit/files";
const to = "public/fonts";
mkdirSync(to, { recursive: true });
for (const weight of [400, 500, 600, 700]) {
  const file = `outfit-latin-${weight}-normal.woff`;
  if (!existsSync(`${from}/${file}`))
    throw new Error(`Ontbreekt: ${from}/${file}`);
  copyFileSync(`${from}/${file}`, `${to}/${file}`);
}
