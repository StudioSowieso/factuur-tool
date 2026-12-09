import { type DocumentProps, pdf } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { createElement, type ReactElement } from "react";
import { buildEpcPayload } from "../epc";
import { normalizeIban } from "../iban";
import { calcTotals, parseEuro } from "../money";
import { buildPaymentUrl } from "../payment-link";
import type { InvoiceValues } from "../schema";
import {
  type InvoiceData,
  InvoiceDocument,
  registerFonts,
} from "./InvoiceDocument";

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
  const reference = `Factuur ${values.invoice.number}`;
  const iban = normalizeIban(values.sender.iban);

  const epc = buildEpcPayload({
    name: values.sender.name,
    iban,
    cents: totals.total,
    reference,
  });
  const qrDataUrl = await QRCode.toDataURL(epc, {
    errorCorrectionLevel: "M",
    margin: 0,
    width: 400,
    color: { dark: "#000000", light: "#ffffff" },
  });

  const paymentUrl = buildPaymentUrl(origin, {
    v: 1,
    n: values.sender.name,
    i: iban,
    a: totals.total,
    r: reference,
    f: values.invoice.number,
    d: dueIso,
  });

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
    paymentUrl,
    paymentUrlLabel: `${origin.replace(/^https?:\/\//, "")}/betaal`,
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
