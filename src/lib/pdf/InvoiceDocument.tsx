import {
  Document,
  Font,
  Image,
  Line,
  Link,
  Page,
  Path,
  Polyline,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import { formatIban } from "../iban";
import { formatEuro, VAT_LABELS, type VatRate } from "../money";

/* Huisstijl uit de voorbeeldfactuur */
const MINT = "#88d29f";
const NAVY = "#1a4063";
const YELLOW = "#e6c02e";
const INK = "#000000";
/** Donkerder variant van het mintgroen, zodat de afzendergegevens leesbaar blijven. */
const MINT_TEXT = "#2c7d4b";

export type InvoiceData = {
  sender: {
    name: string;
    email: string;
    address: string;
    kvk: string;
    btw: string;
    iban: string;
  };
  customer: {
    contact: string;
    company: string;
    address1: string;
    address2: string;
  };
  number: string;
  date: string; // dd/mm/yyyy
  project: string;
  termDays: number;
  dueDate: string; // dd/mm/yyyy
  vat: VatRate;
  lines: { date: string; description: string; cents: number }[];
  totals: { subtotal: number; vatAmount: number; total: number };
  qrDataUrl: string;
  paymentUrl: string;
  paymentUrlLabel: string;
};

let fontsRegistered = false;
export function registerFonts(baseUrl = "") {
  if (fontsRegistered) return;
  Font.register({
    family: "Outfit",
    fonts: [400, 500, 600, 700].map((weight) => ({
      src: `${baseUrl}/fonts/outfit-latin-${weight}-normal.woff`,
      fontWeight: weight,
    })),
  });
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

// A4 in punten
const W = 595.28;
const H = 841.89;
// De witte kaart, zoals op het voorbeeld
const CARD = { x: 59, y: 42, w: 477, h: 760 };
const PAD = 34;

const s = StyleSheet.create({
  page: {
    fontFamily: "Outfit",
    fontSize: 9,
    color: INK,
    paddingTop: CARD.y + PAD,
    paddingBottom: H - (CARD.y + CARD.h) + PAD - 4,
    paddingLeft: CARD.x + PAD,
    paddingRight: W - (CARD.x + CARD.w) + PAD,
    lineHeight: 1.35,
  },
  bg: { position: "absolute", top: 0, left: 0, width: W, height: H },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  title: { fontSize: 32, fontWeight: 700, letterSpacing: -0.5, lineHeight: 1 },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
  },
  senderBlock: { alignItems: "flex-end", color: MINT_TEXT, fontSize: 8.5 },
  voor: {
    fontWeight: 700,
    fontSize: 10,
    letterSpacing: 0.6,
    marginTop: 12,
    marginBottom: 3,
  },
  customer: { fontSize: 10 },
  rule: {
    borderBottomWidth: 1,
    borderBottomColor: INK,
    marginTop: 12,
    marginBottom: 10,
  },
  thRow: { flexDirection: "row", marginBottom: 6 },
  th: { fontWeight: 700, fontSize: 8.5, letterSpacing: 0.3 },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: INK },
  firstRow: { borderTopWidth: 1, borderTopColor: INK },
  cell: { paddingVertical: 5.5, paddingHorizontal: 6, fontSize: 8.5 },
  cDate: { width: 88 },
  cDesc: {
    flexGrow: 1,
    flexShrink: 1,
    borderLeftWidth: 1,
    borderLeftColor: INK,
  },
  cPrice: {
    width: 64,
    borderLeftWidth: 1,
    borderLeftColor: INK,
    borderRightWidth: 1,
    borderRightColor: INK,
  },
  totalRow: { flexDirection: "row", justifyContent: "flex-end" },
  totalLabel: {
    flexGrow: 1,
    textAlign: "right",
    paddingVertical: 6.5,
    paddingRight: 14,
    fontSize: 9.5,
  },
  payBox: { marginTop: 4, flexDirection: "row", gap: 16, alignItems: "center" },
  qr: { width: 78, height: 78 },
  payText: { flexGrow: 1, flexShrink: 1, fontSize: 8.5 },
  payTitle: { fontWeight: 700, fontSize: 10, marginBottom: 3 },
  small: { fontSize: 8, textAlign: "center", marginTop: 10 },
  footer: {
    marginTop: 10,
    fontSize: 8,
    flexDirection: "row",
    gap: 16,
    alignItems: "baseline",
  },
  footerName: { fontWeight: 700 },
});

function Background() {
  return (
    <Svg style={s.bg} viewBox={`0 0 ${W} ${H}`} fixed>
      <Rect x={0} y={0} width={W} height={H} fill={MINT} />
      {/* diagonale banen, vrij naar het voorbeeld */}
      <Polyline
        points="0,94 14,87 60,170"
        stroke={NAVY}
        strokeWidth={15}
        fill="none"
      />
      <Line x1={0} y1={318} x2={64} y2={288} stroke={NAVY} strokeWidth={16} />
      <Line x1={450} y1={0} x2={400} y2={60} stroke={YELLOW} strokeWidth={16} />
      <Line
        x1={534}
        y1={155}
        x2={W}
        y2={200}
        stroke={YELLOW}
        strokeWidth={16}
      />
      <Line x1={W} y1={428} x2={540} y2={546} stroke={NAVY} strokeWidth={16} />
      <Line x1={540} y1={707} x2={W} y2={742} stroke={NAVY} strokeWidth={14} />
      <Line x1={0} y1={632} x2={60} y2={650} stroke={YELLOW} strokeWidth={14} />
      <Line x1={58} y1={680} x2={20} y2={H} stroke={YELLOW} strokeWidth={14} />
      <Rect
        x={CARD.x}
        y={CARD.y}
        width={CARD.w}
        height={CARD.h}
        fill="#ffffff"
      />
    </Svg>
  );
}

/** Logo: vierkant met de naam in het midden, open aan de zijkanten. */
function Logo() {
  return (
    <View
      style={{
        width: 62,
        height: 62,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg
        width={62}
        height={62}
        viewBox="0 0 62 62"
        style={{ position: "absolute" }}
      >
        <Path d="M1 22 V1 H61 V22" stroke={INK} strokeWidth={1.2} fill="none" />
        <Path
          d="M1 40 V61 H61 V40"
          stroke={INK}
          strokeWidth={1.2}
          fill="none"
        />
      </Svg>
      <Text
        style={{
          fontSize: 8,
          fontWeight: 600,
          letterSpacing: 3.4,
          marginLeft: 3,
        }}
      >
        sowieso
      </Text>
    </View>
  );
}

export function InvoiceDocument({ data }: { data: InvoiceData }) {
  const { sender, customer, totals } = data;
  const vatLabel = VAT_LABELS[data.vat];

  return (
    <Document
      title={`Factuur ${data.number} ${customer.company}`.trim()}
      author={sender.name}
      subject={data.project || `Factuur ${data.number}`}
      language="nl-NL"
    >
      <Page size="A4" style={s.page}>
        <Background />

        <View style={s.header}>
          <Text style={s.title}>factuur.</Text>
          <Logo />
        </View>

        <View style={s.metaRow}>
          <View style={{ fontSize: 10 }}>
            <Text>Datum: {data.date}</Text>
            <Text>Factuurnummer: {data.number}</Text>
            {data.project ? (
              <Text>Projectomschrijving: {data.project}</Text>
            ) : null}
          </View>
          <View style={s.senderBlock}>
            <Text>{sender.name}</Text>
            <Text>{sender.email}</Text>
            <Text>{sender.address}</Text>
            <Text>KVK: {sender.kvk}</Text>
            <Text>BTW: {sender.btw}</Text>
          </View>
        </View>

        <Text style={s.voor}>VOOR:</Text>
        <View style={s.customer}>
          {customer.contact ? <Text>{customer.contact}</Text> : null}
          <Text>{customer.company}</Text>
          {customer.address1 ? <Text>{customer.address1}</Text> : null}
          {customer.address2 ? <Text>{customer.address2}</Text> : null}
        </View>

        <View style={s.rule} />

        <View style={s.thRow}>
          <Text style={[s.th, s.cDate, { paddingHorizontal: 6 }]}>
            FACTUURDATUM
          </Text>
          <Text style={[s.th, { flexGrow: 1, paddingHorizontal: 6 }]}>
            OMSCHRIJVING
          </Text>
          <Text style={[s.th, { width: 64, paddingHorizontal: 6 }]}>PRIJS</Text>
        </View>

        {data.lines.map((line, i) => (
          <View
            key={`${line.date}-${line.description}-${line.cents}-${i}`}
            style={[s.row, i === 0 ? s.firstRow : {}]}
            wrap={false}
          >
            <Text style={[s.cell, s.cDate]}>{line.date}</Text>
            <Text style={[s.cell, s.cDesc]}>{line.description}</Text>
            <Text style={[s.cell, s.cPrice]}>{formatEuro(line.cents)}</Text>
          </View>
        ))}

        <View wrap={false}>
          <View style={s.totalRow}>
            <Text style={s.totalLabel}>Subtotaal</Text>
            <Text style={[s.cell, s.cPrice, s.row]}>
              {formatEuro(totals.subtotal)}
            </Text>
          </View>
          <View style={s.totalRow}>
            <Text style={[s.totalLabel, { fontSize: 8.5 }]}>{vatLabel}</Text>
            <Text style={[s.cell, s.cPrice, s.row]}>
              {formatEuro(totals.vatAmount)}
            </Text>
          </View>
          <View style={s.totalRow}>
            <Text style={[s.totalLabel, { fontWeight: 700 }]}>TE BETALEN</Text>
            <Text style={[s.cell, s.cPrice, s.row, { fontWeight: 700 }]}>
              {formatEuro(totals.total)}
            </Text>
          </View>
          {data.vat === "verlegd" ? (
            <Text style={{ fontSize: 8, marginTop: 6, textAlign: "right" }}>
              BTW verlegd naar de afnemer.
            </Text>
          ) : null}
        </View>

        <View wrap={false}>
          <View style={s.rule} />

          <View style={s.payBox}>
            <Image src={data.qrDataUrl} style={s.qr} />
            <View style={s.payText}>
              <Text style={s.payTitle}>Betaal direct met je bankapp</Text>
              <Text>
                Scan de QR-code. Bedrag, IBAN en kenmerk staan al ingevuld.
              </Text>
              <Text style={{ marginTop: 3 }}>
                Of open de betaalpagina:{" "}
                <Link
                  src={data.paymentUrl}
                  style={{ color: NAVY, textDecoration: "underline" }}
                >
                  {data.paymentUrlLabel}
                </Link>
              </Text>
              <Text style={{ marginTop: 3 }}>
                Uiterlijk betalen op {data.dueDate}
              </Text>
            </View>
          </View>

          <Text style={s.small}>
            Gelieve de betaling binnen {data.termDays} dagen te voldoen op
            rekening {formatIban(sender.iban)}
            {"\n"}onder vermelding van uw bedrijfsnaam + het factuurnummer (
            {data.number})
          </Text>

          <View style={s.footer}>
            <Text style={s.footerName}>{sender.name.toLowerCase()}</Text>
            <Text>KVK {sender.kvk}</Text>
            <Text>BTW {sender.btw}</Text>
            <Text>IBAN {formatIban(sender.iban)}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
