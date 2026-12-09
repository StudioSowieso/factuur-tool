import { z } from "zod";
import { isValidIban } from "./iban";
import { parseEuro } from "./money";

const required = (msg: string) => z.string().trim().min(1, msg);

const euro = z
  .string()
  .trim()
  .min(1, "Vul een bedrag in")
  .refine((v) => parseEuro(v) !== null, "Gebruik een bedrag zoals 50 of 50,50");

export const invoiceSchema = z.object({
  sender: z.object({
    name: required("Vul je bedrijfsnaam in"),
    email: z.string().trim().email("Dit is geen geldig e-mailadres"),
    address: required("Vul je adres in"),
    kvk: required("Vul je KVK-nummer in"),
    btw: required("Vul je btw-nummer in"),
    iban: z
      .string()
      .refine(isValidIban, "Dit IBAN klopt niet. Controleer de cijfers."),
  }),
  customer: z.object({
    contact: z.string().trim(),
    company: required("Vul de naam van de klant in"),
    address1: z.string().trim(),
    address2: z.string().trim(),
  }),
  invoice: z.object({
    number: required("Vul een factuurnummer in"),
    date: required("Kies een factuurdatum"),
    project: z.string().trim(),
    termDays: z
      .string()
      .trim()
      .regex(/^\d{1,3}$/, "Vul een aantal dagen in, bv. 30"),
    vat: z.enum(["21", "9", "0", "verlegd"]),
    paymentLink: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || /^https:\/\/[^\s/]+\.[^\s]+$/i.test(v),
        "Plak de volledige betaallink, beginnend met https://",
      ),
  }),
  lines: z
    .array(
      z.object({
        date: required("Kies een datum"),
        description: required("Vul een omschrijving in"),
        amount: euro,
      }),
    )
    .min(1, "Voeg minstens één regel toe"),
});

export type InvoiceValues = z.infer<typeof invoiceSchema>;

/** Lokale datum als yyyy-mm-dd. Alleen aanroepen in de browser (event handler of effect). */
export function todayIso(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** `today` is leeg bij de eerste render (prerender) en wordt daarna in de browser ingevuld. */
export function defaultValues(today = ""): InvoiceValues {
  return {
    sender: {
      name: "Studio Sowieso",
      email: "hallo@studio-sowieso.nl",
      address: "6191WV, 9",
      kvk: "77443055",
      btw: "NL861008893B01",
      iban: "NL68 RABO 0354 9716 89",
    },
    customer: { contact: "", company: "", address1: "", address2: "" },
    invoice: {
      number: "",
      date: today,
      project: "",
      termDays: "30",
      vat: "21",
      paymentLink: "",
    },
    lines: [{ date: today, description: "", amount: "" }],
  };
}
