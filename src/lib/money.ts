/** Bedragen worden altijd als gehele centen verwerkt, nooit als floats. */

/** "50", "50,5", "1.250,75", "€ 50" -> centen, of null als het geen geldig bedrag is. */
export function parseEuro(input: string): number | null {
  const cleaned = input.replace(/[€\s]/g, "");
  if (!cleaned) return null;
  // Nederlandse notatie: punt = duizendtal, komma = decimaal. Ook "50.50" accepteren.
  let normalized = cleaned;
  if (cleaned.includes(",")) {
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, "");
  }
  if (!/^-?\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number.parseFloat(normalized) * 100);
}

/** Centen -> "€ 50" of "€ 50,50" (zoals op de voorbeeldfactuur). */
export function formatEuro(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100);
  const rest = abs % 100;
  const grouped = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const body =
    rest === 0 ? grouped : `${grouped},${String(rest).padStart(2, "0")}`;
  return `${negative ? "-" : ""}€ ${body}`;
}

/** Centen -> "50.50" voor in de SEPA-QR. */
export function toDecimalString(cents: number): string {
  const abs = Math.abs(cents);
  return `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

export type VatRate = "21" | "9" | "0" | "verlegd";

export const VAT_LABELS: Record<VatRate, string> = {
  "21": "BTW 21%",
  "9": "BTW 9%",
  "0": "BTW 0%",
  verlegd: "BTW verlegd",
};

export function calcTotals(lineCents: number[], vat: VatRate) {
  const subtotal = lineCents.reduce((sum, c) => sum + c, 0);
  const pct = vat === "21" ? 21 : vat === "9" ? 9 : 0;
  const vatAmount = Math.round((subtotal * pct) / 100);
  return { subtotal, vatAmount, total: subtotal + vatAmount };
}
