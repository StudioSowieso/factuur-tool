# Factuurtool Studio Sowieso

Maak een factuur, download hem als PDF en bewaar hem zelf. **Er wordt niets opgeslagen**: geen database, geen account.

## Wat het doet

- Formulier met klant, factuurnummer, regels en btw (21%, 9%, 0% of verlegd). Bedragen worden exact in centen berekend.
- Live voorbeeld van de PDF in de huisstijl van Studio Sowieso.
- **Betaal-QR** op de factuur (SEPA / EPC069-12). De Rabo-app en andere bankapps vullen IBAN, bedrag en kenmerk zelf in.
- **Betaalpagina** per factuur (`/betaal#…`) met QR en kopieerknoppen. Alle gegevens zitten in de link zelf, achter de `#`, dus er gaat niets naar een server.
- "Concept bewaren" slaat de ingevulde factuur op als `.json`-bestand op je eigen computer, "Concept openen" laadt hem weer.

## Lokaal draaien

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # unit tests (bedragen, IBAN, QR, betaallink)
npm run lint     # Biome
npm run build
```

## Aanpassen

- Standaard afzendergegevens: `src/lib/schema.ts` (`defaultValues`).
- Opmaak van de PDF: `src/lib/pdf/InvoiceDocument.tsx`.
- Lettertype: Outfit (SIL OFL), via `@fontsource/outfit`. `scripts/copy-fonts.mjs` kopieert het bij dev en build naar `public/fonts`.

## Stack

Next.js, TypeScript, Tailwind CSS, React Hook Form + Zod, `@react-pdf/renderer`, `qrcode`, Biome, Vitest, Vercel.
