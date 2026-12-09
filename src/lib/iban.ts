export function normalizeIban(input: string): string {
  return input.replace(/\s+/g, "").toUpperCase();
}

/** "NL68RABO0354971689" -> "NL68 RABO 0354 9716 89" */
export function formatIban(input: string): string {
  return normalizeIban(input)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

/** Controle volgens ISO 13616 (mod 97). */
export function isValidIban(input: string): boolean {
  const iban = normalizeIban(input);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const char of rearranged) {
    const value = /\d/.test(char) ? char : String(char.charCodeAt(0) - 55);
    for (const digit of value) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder === 1;
}
