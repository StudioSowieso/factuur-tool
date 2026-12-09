import { normalizeIban } from "./iban";
import { toDecimalString } from "./money";

export type EpcInput = {
  name: string;
  iban: string;
  cents: number;
  /** Vrije omschrijving, bv. "Factuur 2026-001". Max 140 tekens. */
  reference: string;
};

/**
 * SEPA-QR (EPC069-12, ook bekend als GiroCode / "Betaal met QR").
 * De Rabo-app en alle andere Nederlandse bankapps lezen dit en vullen
 * naam, IBAN, bedrag en omschrijving zelf in.
 */
export function buildEpcPayload({
  name,
  iban,
  cents,
  reference,
}: EpcInput): string {
  return [
    "BCD",
    "002",
    "1",
    "SCT",
    "", // BIC is optioneel binnen SEPA
    name.slice(0, 70),
    normalizeIban(iban),
    `EUR${toDecimalString(cents)}`,
    "", // purpose
    "", // gestructureerde referentie
    reference.slice(0, 140),
  ].join("\n");
}
