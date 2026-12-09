import { z } from "zod";
import { parseEuro } from "./money";

const required = (msg: string) => z.string().trim().min(1, msg);

export const QUOTE_FOOTNOTE = "Alle bedragen zijn exclusief btw.";
export const QUOTE_CLOSING_TOTAL =
  "We hopen dat we een passend voorstel hebben gedaan. Als er nog vragen zijn, dat horen wij dat uiteraard graag. Wij nodigen jullie graag uit om deze offerte getekend te retourneren aan ons (digitaal).";
export const QUOTE_CLOSING_OPTIONS =
  "We hopen dat dit een passend voorstel is. Mocht je nog vragen hebben, laat het dan gerust weten! Als je akkoord gaat, ontvangen we de getekende offerte graag (digitaal). De optie die niet van toepassing is mag je doorstrepen.";

export const quoteSchema = z.object({
  sender: z.object({
    name: required("Vul je bedrijfsnaam in"),
    email: z.string().trim().email("Dit is geen geldig e-mailadres"),
    phone: z.string().trim(),
    kvk: required("Vul je KVK-nummer in"),
  }),
  customer: z.object({
    company: required("Vul de naam van de klant in"),
    address1: z.string().trim(),
    address2: z.string().trim(),
    email: z.string().trim(),
    website: z.string().trim(),
  }),
  quote: z.object({
    date: required("Kies een datum"),
    /** "totaal": één totaalbedrag onderaan. "opties": genummerde opties zonder totaal. */
    mode: z.enum(["totaal", "opties"]),
    intro: z.string(),
    footnote: z.string(),
    closing: z.string(),
    signature: z.boolean(),
  }),
  lines: z
    .array(
      z.object({
        description: required("Vul een omschrijving in"),
        detail: z.string(),
        amount: z
          .string()
          .trim()
          .min(1, "Vul een bedrag in")
          .refine(
            (v) => parseEuro(v) !== null,
            "Gebruik een bedrag zoals 50 of 50,50",
          ),
      }),
    )
    .min(1, "Voeg minstens één regel toe"),
});

export type QuoteValues = z.infer<typeof quoteSchema>;

export function defaultQuoteValues(today = ""): QuoteValues {
  return {
    sender: {
      name: "Studio Sowieso",
      email: "hallo@studio-sowieso.nl",
      phone: "+316 1497 9328",
      kvk: "72795484",
    },
    customer: {
      company: "",
      address1: "",
      address2: "",
      email: "",
      website: "",
    },
    quote: {
      date: today,
      mode: "totaal",
      intro: "",
      footnote: QUOTE_FOOTNOTE,
      closing: QUOTE_CLOSING_TOTAL,
      signature: true,
    },
    lines: [{ description: "", detail: "", amount: "" }],
  };
}
