import {
  Document,
  Font,
  Image,
  Line,
  Link,
  Page,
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
export const MINT = "#88d29f";
export const NAVY = "#1a4063";
const YELLOW = "#e6c02e";
const INK = "#000000";
/** Donkerder variant van het mintgroen, zodat de afzendergegevens leesbaar blijven. */
export const MINT_TEXT = "#2c7d4b";
const MINT_SOFT = "#e6f5eb";
export const NAVY_SOFT = "#4a6580";
export const LINE = "#d5e3da";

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
  qrDataUrl?: string;
  logoSrc: string;
  paymentLink?: string;
  paymentLinkLabel?: string;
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
export const W = 595.28;
export const H = 841.89;
// De witte kaart, zoals op het voorbeeld
export const CARD = { x: 59, y: 42, w: 477, h: 760 };
export const PAD = 34;
// Ruimte onderaan de kaart voor de vaste voettekst (altijd op dezelfde plek).
const FOOTER_H = 52;

export const s = StyleSheet.create({
  page: {
    fontFamily: "Outfit",
    fontSize: 9,
    color: INK,
    paddingTop: CARD.y + PAD,
    paddingBottom: H - (CARD.y + CARD.h) + PAD - 4 + FOOTER_H,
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
  bottomRow: {
    flexDirection: "row",
    gap: 16,
    marginTop: 16,
    alignItems: "stretch",
  },
  payCard: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    backgroundColor: MINT_SOFT,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  qrBox: {
    flexShrink: 0,
    width: 74,
    height: 74,
    backgroundColor: "#ffffff",
    borderRadius: 8,
    padding: 5,
  },
  qr: { width: 64, height: 64 },
  payText: { flexGrow: 1, flexShrink: 1, flexBasis: 0, color: NAVY },
  payTitle: { fontWeight: 700, fontSize: 10.5, marginBottom: 3 },
  payBody: {
    fontSize: 8.5,
    lineHeight: 1.35,
    color: "#2f4a63",
    marginBottom: 3,
  },
  payLink: { color: NAVY, textDecoration: "underline" },
  payMeta: { fontSize: 7.5, color: NAVY_SOFT },
  totals: { width: 150, flexShrink: 0, flexGrow: 0 },
  totalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: LINE,
    fontSize: 9,
    color: NAVY,
  },
  totalLineLast: { borderBottomWidth: 0, paddingBottom: 7 },
  dueBox: {
    backgroundColor: NAVY,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  dueLabel: { fontSize: 8.5, color: MINT },
  dueAmount: { fontWeight: 700, color: "#ffffff", lineHeight: 1.15 },
  dueDate: { fontSize: 7.5, color: "#cfe9d8", marginTop: 2 },
  vatNote: { fontSize: 7.5, color: NAVY_SOFT, marginTop: 5 },
  bottomFixed: {
    position: "absolute",
    left: CARD.x + PAD,
    right: W - (CARD.x + CARD.w) + PAD,
    bottom: H - (CARD.y + CARD.h) + 22,
  },
  small: { fontSize: 8, textAlign: "center" },
  footer: {
    marginTop: 10,
    fontSize: 8,
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    alignItems: "baseline",
  },
  footerName: { fontWeight: 700 },
});

export function Background() {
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

/** Het originele logo (PNG met transparantie, uit de voorbeeldfactuur). */
export function Logo({ src }: { src: string }) {
  // 980 x 759 px
  return <Image src={src} style={{ width: 64, height: 49.6 }} />;
}

export function InvoiceDocument({ data }: { data: InvoiceData }) {
  const { sender, customer, totals } = data;
  const vatLabel = VAT_LABELS[data.vat];
  // Lange bedragen (bv. € 12.344,85) krijgen een kleiner lettertype zodat ze in het blok passen.
  const dueAmountSize = formatEuro(totals.total).length > 10 ? 16 : 20;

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
          <Logo src={data.logoSrc} />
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
          <View style={s.bottomRow}>
            <View style={s.payCard}>
              {data.qrDataUrl ? (
                <View style={s.qrBox}>
                  <Image src={data.qrDataUrl} style={s.qr} />
                </View>
              ) : null}
              <View style={s.payText}>
                <Text style={s.payTitle}>
                  {data.paymentLink ? "Betaal direct met iDEAL" : "Betalen"}
                </Text>
                {data.paymentLink ? (
                  <>
                    <Text style={s.payBody}>
                      Scan de QR-code met je bankapp. Het bedrag staat al
                      ingevuld.
                    </Text>
                    <Text style={s.payBody}>
                      Of ga naar{" "}
                      <Link src={data.paymentLink} style={s.payLink}>
                        {data.paymentLinkLabel}
                      </Link>
                    </Text>
                  </>
                ) : (
                  <Text style={s.payBody}>
                    Maak het bedrag over naar onderstaand IBAN onder vermelding
                    van het kenmerk.
                  </Text>
                )}
                <Text style={s.payMeta}>{formatIban(sender.iban)}</Text>
                <Text style={s.payMeta}>Kenmerk {data.number}</Text>
              </View>
            </View>

            <View style={s.totals}>
              <View style={s.totalLine}>
                <Text>Subtotaal</Text>
                <Text>{formatEuro(totals.subtotal)}</Text>
              </View>
              <View style={[s.totalLine, s.totalLineLast]}>
                <Text>{vatLabel}</Text>
                <Text>{formatEuro(totals.vatAmount)}</Text>
              </View>
              <View style={s.dueBox}>
                <Text style={s.dueLabel}>Te betalen</Text>
                <Text style={[s.dueAmount, { fontSize: dueAmountSize }]}>
                  {formatEuro(totals.total)}
                </Text>
                <Text style={s.dueDate}>Uiterlijk {data.dueDate}</Text>
              </View>
              {data.vat === "verlegd" ? (
                <Text style={s.vatNote}>BTW verlegd naar de afnemer.</Text>
              ) : null}
            </View>
          </View>
        </View>
        <View fixed style={s.bottomFixed}>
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
