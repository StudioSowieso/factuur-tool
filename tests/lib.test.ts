import { describe, expect, it } from "vitest";
import { buildEpcPayload } from "../src/lib/epc";
import { formatIban, isValidIban } from "../src/lib/iban";
import { calcTotals, formatEuro, parseEuro } from "../src/lib/money";
import { decodePayment, encodePayment } from "../src/lib/payment-link";

describe("money", () => {
  it("parseert Nederlandse bedragen", () => {
    expect(parseEuro("50")).toBe(5000);
    expect(parseEuro("50,5")).toBe(5050);
    expect(parseEuro("1.250,75")).toBe(125075);
    expect(parseEuro("€ 75")).toBe(7500);
    expect(parseEuro("1.250")).toBe(125000);
    expect(parseEuro("abc")).toBeNull();
    expect(parseEuro("")).toBeNull();
    expect(parseEuro("1,234")).toBeNull();
  });
  it("formatteert zoals de voorbeeldfactuur", () => {
    expect(formatEuro(5000)).toBe("€ 50");
    expect(formatEuro(5050)).toBe("€ 50,50");
    expect(formatEuro(125075)).toBe("€ 1.250,75");
  });
  it("rekent het voorbeeld na: 285 + 21% btw = 344,85 (het voorbeeld rondde af op 345)", () => {
    const t = calcTotals([5000, 5000, 7500, 5000, 5000, 1000], "21");
    expect(t).toEqual({ subtotal: 28500, vatAmount: 5985, total: 34485 });
  });
  it("verlegd en 0% hebben geen btw", () => {
    expect(calcTotals([10000], "verlegd").vatAmount).toBe(0);
    expect(calcTotals([10000], "0").total).toBe(10000);
  });
});

describe("iban", () => {
  it("valideert het IBAN van Studio Sowieso", () => {
    expect(isValidIban("NL68 RABO 0354 9716 89")).toBe(true);
  });
  it("wijst een foutief IBAN af", () => {
    expect(isValidIban("NL68 RABO 0354 9716 88")).toBe(false);
  });
  it("formatteert in blokken van 4", () => {
    expect(formatIban("nl68rabo0354971689")).toBe("NL68 RABO 0354 9716 89");
  });
});

describe("epc", () => {
  it("bouwt een geldige EPC069-12 payload", () => {
    const p = buildEpcPayload({
      name: "Studio Sowieso",
      iban: "NL68 RABO 0354 9716 89",
      cents: 34485,
      reference: "Factuur 2026-001",
    });
    expect(p.split("\n")).toEqual([
      "BCD",
      "002",
      "1",
      "SCT",
      "",
      "Studio Sowieso",
      "NL68RABO0354971689",
      "EUR344.85",
      "",
      "",
      "Factuur 2026-001",
    ]);
  });
});

describe("payment-link", () => {
  it("encodeert en decodeert, ook met speciale tekens", () => {
    const payload = {
      v: 1 as const,
      n: "Café Zoë",
      i: "NL68RABO0354971689",
      a: 34485,
      r: "Factuur 2026-001",
      f: "2026-001",
      d: "2027-01-08",
    };
    expect(decodePayment(`#${encodePayment(payload)}`)).toEqual(payload);
  });
  it("geeft null bij rommel", () => {
    expect(decodePayment("#niet-geldig")).toBeNull();
    expect(decodePayment("")).toBeNull();
  });
});

describe("offerte", () => {
  it("accepteert een offerte met bedragen en weigert een leeg bedrag", async () => {
    const { defaultQuoteValues, quoteSchema } = await import(
      "../src/lib/quote-schema"
    );
    const v = defaultQuoteValues("2026-12-09");
    v.customer.company = "SAM";
    v.lines = [{ description: "Menu aanpassen", detail: "", amount: "25" }];
    expect(quoteSchema.safeParse(v).success).toBe(true);
    v.lines[0].amount = "";
    expect(quoteSchema.safeParse(v).success).toBe(false);
  });
});
