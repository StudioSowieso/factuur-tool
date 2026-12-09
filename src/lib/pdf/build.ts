import { type DocumentProps, pdf } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { createElement, type ReactElement } from "react";
import { normalizeIban } from "../iban";
import { calcTotals, parseEuro } from "../money";
import type { QuoteValues } from "../quote-schema";
import type { InvoiceValues } from "../schema";
import {
  type InvoiceData,
  InvoiceDocument,
  registerFonts,
} from "./InvoiceDocument";
import { type QuoteData, QuoteDocument } from "./QuoteDocument";

/** yyyy-mm-dd -> dd/mm/yyyy */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

/** https://pay.example.nl/abc/def -> pay.example.nl/abc/def (max ~30 tekens) */
export function shortLink(url: string): string {
  const bare = url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  return bare.length > 30 ? `${bare.slice(0, 29)}…` : bare;
}

export async function toInvoiceData(
  values: InvoiceValues,
  origin: string,
): Promise<InvoiceData> {
  const lines = values.lines.map((l) => ({
    date: formatDate(l.date),
    description: l.description,
    cents: parseEuro(l.amount) ?? 0,
  }));
  const totals = calcTotals(
    lines.map((l) => l.cents),
    values.invoice.vat,
  );
  const termDays = Number(values.invoice.termDays);
  const dueIso = addDays(values.invoice.date, termDays);
  const iban = normalizeIban(values.sender.iban);

  // Alleen met een betaallink (iDEAL/Rabo-betaalverzoek) krijgt de factuur een QR.
  // De algemene SEPA-QR wordt door de Rabo-app niet geaccepteerd.
  const paymentLink = values.invoice.paymentLink.trim();
  const qrDataUrl = paymentLink
    ? await QRCode.toDataURL(paymentLink, {
        errorCorrectionLevel: "M",
        margin: 0,
        width: 400,
        color: { dark: "#000000", light: "#ffffff" },
      })
    : undefined;

  return {
    sender: { ...values.sender, iban },
    customer: values.customer,
    number: values.invoice.number,
    date: formatDate(values.invoice.date),
    project: values.invoice.project,
    termDays,
    dueDate: formatDate(dueIso),
    vat: values.invoice.vat,
    lines,
    totals,
    qrDataUrl,
    logoSrc: `${origin}/logo-sowieso.png`,
    paymentLink: paymentLink || undefined,
    paymentLinkLabel: paymentLink ? shortLink(paymentLink) : undefined,
  };
}

export async function renderInvoicePdf(
  values: InvoiceValues,
  origin: string,
): Promise<Blob> {
  registerFonts(origin);
  const data = await toInvoiceData(values, origin);
  return pdf(
    createElement(InvoiceDocument, {
      data,
    }) as unknown as ReactElement<DocumentProps>,
  ).toBlob();
}

export function pdfFileName(values: InvoiceValues): string {
  const safe = (v: string) =>
    v
      .normalize("NFKD")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "");
  return `Factuur-${safe(values.customer.company)}_${safe(values.invoice.number)}.pdf`;
}

export function toQuoteData(values: QuoteValues, origin: string): QuoteData {
  const lines = values.lines.map((l) => ({
    description: l.description,
    detail: l.detail.trim(),
    cents: parseEuro(l.amount) ?? 0,
  }));
  return {
    sender: values.sender,
    customer: values.customer,
    date: formatDate(values.quote.date),
    mode: values.quote.mode,
    intro: values.quote.intro,
    footnote: values.quote.footnote.trim(),
    closing: values.quote.closing.trim(),
    lines,
    totalCents: lines.reduce((sum, l) => sum + l.cents, 0),
    logoSrc: `${origin}/logo-sowieso.png`,
    signatureSrc: values.quote.signature
      ? `${origin}/handtekening-sowieso.png`
      : undefined,
  };
}

export async function renderQuotePdf(
  values: QuoteValues,
  origin: string,
): Promise<Blob> {
  registerFonts(origin);
  return pdf(
    createElement(QuoteDocument, {
      data: toQuoteData(values, origin),
    }) as unknown as ReactElement<DocumentProps>,
  ).toBlob();
}

export function quoteFileName(values: QuoteValues): string {
  const safe = (v: string) =>
    v
      .normalize("NFKD")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "");
  return `Offerte-${safe(values.customer.company)}_${values.quote.date}.pdf`;
}
