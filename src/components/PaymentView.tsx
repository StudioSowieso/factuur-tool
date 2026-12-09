"use client";

import { Check, Copy } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { buildEpcPayload } from "@/lib/epc";
import { formatIban } from "@/lib/iban";
import { formatEuro } from "@/lib/money";
import { decodePayment, type PaymentPayload } from "@/lib/payment-link";
import { buttonStyles } from "./fields";

function CopyRow({
  label,
  value,
  copyValue,
}: {
  label: string;
  value: string;
  copyValue?: string;
}) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(copyValue ?? value);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch {
      /* klembord geweigerd: de tekst blijft zichtbaar en te selecteren */
    }
  }
  return (
    <div className="flex items-center justify-between gap-3 border-t border-navy/25 py-3">
      <div className="min-w-0">
        <dt className="text-sm text-navy-soft">{label}</dt>
        <dd className="break-words text-lg font-semibold tabular-nums">
          {value}
        </dd>
      </div>
      <button type="button" onClick={copy} className={buttonStyles.secondary}>
        {done ? (
          <Check size={18} aria-hidden="true" />
        ) : (
          <Copy size={18} aria-hidden="true" />
        )}
        {done ? "Gekopieerd" : "Kopieer"}
        <span className="sr-only"> {label}</span>
      </button>
    </div>
  );
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

export function PaymentView() {
  const [state, setState] = useState<
    "loading" | "invalid" | { payload: PaymentPayload; qr: string }
  >("loading");

  useEffect(() => {
    let cancelled = false;
    async function run() {
      const payload = decodePayment(window.location.hash);
      if (!payload) {
        setState("invalid");
        return;
      }
      const qr = await QRCode.toDataURL(
        buildEpcPayload({
          name: payload.n,
          iban: payload.i,
          cents: payload.a,
          reference: payload.r,
        }),
        { errorCorrectionLevel: "M", margin: 1, width: 360 },
      );
      if (!cancelled) setState({ payload, qr });
    }
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "loading") {
    return <p className="rounded-lg bg-white p-6">Betaalgegevens laden…</p>;
  }

  if (state === "invalid") {
    return (
      <div className="rounded-lg bg-white p-6 shadow-[6px_6px_0_0_#1a4063]">
        <h1 className="text-2xl font-bold">Deze betaallink werkt niet</h1>
        <p className="mt-2">
          De link is niet compleet. Vraag degene die de factuur stuurde om de
          link nog eens te sturen, of betaal met de IBAN en het factuurnummer op
          de factuur.
        </p>
      </div>
    );
  }

  const { payload, qr } = state;
  return (
    <section className="w-full rounded-lg bg-white p-6 shadow-[6px_6px_0_0_#1a4063] sm:p-8">
      <h1 className="text-3xl font-bold leading-tight">
        Factuur {payload.f} van {payload.n}
      </h1>
      <p className="mt-1 text-5xl font-bold tabular-nums">
        {formatEuro(payload.a)}
      </p>
      <p className="mt-1">Uiterlijk betalen op {formatDate(payload.d)}</p>

      <div className="mt-6 flex flex-col items-center gap-3 rounded-md bg-mint-soft p-5 sm:flex-row sm:items-center sm:gap-6">
        {/* biome-ignore lint/performance/noImgElement: data-URL van de QR-code, geen optimalisatie nodig */}
        <img
          src={qr}
          width={180}
          height={180}
          alt={`QR-code om ${formatEuro(payload.a)} over te maken aan ${payload.n}`}
          className="rounded bg-white p-1"
        />
        <p>
          Open de app van je bank, kies <strong>Betalen</strong> en scan deze
          code. Bedrag, IBAN en kenmerk staan dan al klaar.
        </p>
      </div>

      <dl className="mt-6">
        <CopyRow
          label="IBAN"
          value={formatIban(payload.i)}
          copyValue={payload.i}
        />
        <CopyRow label="Op naam van" value={payload.n} />
        <CopyRow
          label="Bedrag"
          value={formatEuro(payload.a)}
          copyValue={(payload.a / 100).toFixed(2).replace(".", ",")}
        />
        <CopyRow label="Kenmerk" value={payload.r} />
      </dl>
    </section>
  );
}
