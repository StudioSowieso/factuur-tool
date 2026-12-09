/**
 * De betaalpagina is stateless: alle gegevens zitten in het #-deel van de link.
 * Dat deel wordt nooit naar een server gestuurd en er wordt niets opgeslagen.
 */
export type PaymentPayload = {
  v: 1;
  /** naam van de ontvanger */
  n: string;
  /** IBAN */
  i: string;
  /** bedrag in centen */
  a: number;
  /** omschrijving / kenmerk */
  r: string;
  /** factuurnummer */
  f: string;
  /** uiterste betaaldatum (yyyy-mm-dd) */
  d: string;
};

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export function encodePayment(payload: PaymentPayload): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
}

export function decodePayment(hash: string): PaymentPayload | null {
  try {
    const raw = hash.replace(/^#/, "");
    if (!raw) return null;
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(raw)));
    if (
      data?.v !== 1 ||
      typeof data.n !== "string" ||
      typeof data.i !== "string" ||
      typeof data.a !== "number" ||
      !Number.isInteger(data.a) ||
      typeof data.r !== "string" ||
      typeof data.f !== "string" ||
      typeof data.d !== "string"
    ) {
      return null;
    }
    return data as PaymentPayload;
  } catch {
    return null;
  }
}

export function buildPaymentUrl(
  origin: string,
  payload: PaymentPayload,
): string {
  return `${origin}/betaal#${encodePayment(payload)}`;
}
