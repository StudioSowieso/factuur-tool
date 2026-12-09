import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { formatEuro } from "../money";
import {
  Background,
  s as base,
  CARD,
  H,
  Logo,
  MINT_TEXT,
  NAVY_SOFT,
  PAD,
} from "./InvoiceDocument";

export type QuoteData = {
  sender: { name: string; email: string; phone: string; kvk: string };
  customer: {
    company: string;
    address1: string;
    address2: string;
    email: string;
    website: string;
  };
  date: string; // dd/mm/yyyy
  mode: "totaal" | "opties";
  intro: string;
  footnote: string;
  closing: string;
  lines: { description: string; detail: string; cents: number }[];
  totalCents: number;
  logoSrc: string;
  signatureSrc?: string;
};

const q = StyleSheet.create({
  page: {
    paddingBottom: H - (CARD.y + CARD.h) + PAD - 4,
  },
  subject: { fontWeight: 700, fontSize: 10, marginBottom: 8 },
  para: { fontSize: 9, marginBottom: 6 },
  row: { flexDirection: "row", paddingVertical: 2.5, fontSize: 9 },
  num: { width: 14 },
  desc: { flexGrow: 1, flexShrink: 1, paddingRight: 12 },
  amount: { width: 56, textAlign: "right" },
  detail: { fontSize: 8, color: NAVY_SOFT, marginLeft: 14, marginRight: 70 },
  totalRule: {
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    marginTop: 6,
    marginBottom: 4,
    marginLeft: "62%",
  },
  note: { fontSize: 9, marginTop: 12 },
  sign: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  signRow: { flexDirection: "row", alignItems: "flex-end", height: 40 },
  signLabel: { fontSize: 9, marginBottom: 2 },
  signature: { width: 36, height: 44, marginLeft: 8, marginBottom: -4 },
  signLine: { fontSize: 9, marginBottom: 20 },
});

/** Splitst vrije tekst in alinea's op lege regels, losse regeleinden blijven staan. */
function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function QuoteDocument({ data }: { data: QuoteData }) {
  const { sender, customer } = data;
  return (
    <Document
      title={`Offerte ${customer.company}`.trim()}
      author={sender.name}
      subject={`Offerte ${customer.company}`.trim()}
      language="nl-NL"
    >
      <Page size="A4" style={[base.page, q.page]}>
        <Background />

        <View style={base.header}>
          <Text style={base.title}>offerte.</Text>
          <Logo src={data.logoSrc} />
        </View>

        <View style={base.metaRow}>
          <View style={{ fontSize: 10 }}>
            <Text>Datum: {data.date}</Text>
          </View>
          <View style={base.senderBlock}>
            <Text>{sender.name}</Text>
            <Text>{sender.email}</Text>
            {sender.phone ? <Text>{sender.phone}</Text> : null}
            <Text>KVK: {sender.kvk}</Text>
          </View>
        </View>

        <Text style={base.voor}>VOOR:</Text>
        <View style={base.customer}>
          <Text>{customer.company}</Text>
          {customer.address1 ? <Text>{customer.address1}</Text> : null}
          {customer.address2 ? <Text>{customer.address2}</Text> : null}
          {customer.email ? <Text>{customer.email}</Text> : null}
        </View>

        <View style={[base.rule, { marginTop: 14 }]} />

        {customer.website ? (
          <Text style={q.subject}>{customer.website}</Text>
        ) : null}

        {paragraphs(data.intro).map((p) => (
          <Text key={p} style={q.para}>
            {p}
          </Text>
        ))}

        <View style={{ marginTop: 4 }}>
          {data.lines.map((line, i) => (
            <View key={`${line.description}-${i}`} wrap={false}>
              <View style={q.row}>
                {data.mode === "opties" ? (
                  <Text style={q.num}>{i + 1}.</Text>
                ) : null}
                <Text style={q.desc}>{line.description}</Text>
                <Text style={q.amount}>{formatEuro(line.cents)}</Text>
              </View>
              {line.detail ? <Text style={q.detail}>{line.detail}</Text> : null}
            </View>
          ))}
          {data.mode === "totaal" ? (
            <View wrap={false}>
              <View style={q.totalRule} />
              <View style={[q.row, { fontWeight: 700 }]}>
                <Text style={q.desc}>Totaal</Text>
                <Text style={q.amount}>{formatEuro(data.totalCents)}</Text>
              </View>
            </View>
          ) : null}
        </View>

        <View wrap={false}>
          {data.footnote ? <Text style={q.note}>{data.footnote}</Text> : null}
          {data.closing ? (
            <Text style={[q.para, { marginTop: 10 }]}>{data.closing}</Text>
          ) : null}

          <View style={[base.rule, { marginTop: 14 }]} />
          <Text style={q.para}>
            Ondergetekenden verklaren hiermee akkoord te gaan met de in deze
            offerte genoemde afspraken.
          </Text>
          <View style={q.sign}>
            <View>
              <Text style={q.signLine}>Datum:</Text>
              <Text style={q.signLine}>Naam:</Text>
            </View>
            <View style={{ width: "50%" }}>
              <Text style={q.signLine}>Datum: {data.date}</Text>
              <View style={q.signRow}>
                <Text style={[q.signLabel, { color: MINT_TEXT }]}>
                  {sender.name}:
                </Text>
                {data.signatureSrc ? (
                  <Image src={data.signatureSrc} style={q.signature} />
                ) : null}
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
