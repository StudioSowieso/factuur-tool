"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { calcTotals, formatEuro, parseEuro, type VatRate } from "@/lib/money";
import {
  defaultValues,
  type InvoiceValues,
  invoiceSchema,
  todayIso,
} from "@/lib/schema";
import { buttonStyles, Field, Section, SelectField } from "./fields";

type Notice = { kind: "ok" | "error"; text: string } | null;

async function loadPdfModule() {
  return import("@/lib/pdf/build");
}

export function InvoiceApp() {
  const form = useForm<InvoiceValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: defaultValues(),
    mode: "onTouched",
  });
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = form;
  useEffect(() => {
    const today = todayIso();
    form.setValue("invoice.date", today);
    form.setValue("lines.0.date", today);
  }, [form]);
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const values = useWatch({ control }) as InvoiceValues;

  const [notice, setNotice] = useState<Notice>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => invoiceSchema.safeParse(values), [values]);
  const valid = parsed.success;

  const totals = useMemo(() => {
    const cents = (values.lines ?? []).map(
      (l) => parseEuro(l?.amount ?? "") ?? 0,
    );
    return calcTotals(cents, (values.invoice?.vat ?? "21") as VatRate);
  }, [values]);

  // Live voorbeeld: alleen als alles klopt, met een korte vertraging tijdens het typen.
  useEffect(() => {
    if (!parsed.success) {
      return;
    }
    const data = parsed.data;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setPreviewBusy(true);
      try {
        const { renderInvoicePdf } = await loadPdfModule();
        const blob = await renderInvoicePdf(data, window.location.origin);
        if (cancelled) return;
        setPreviewUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(blob);
        });
      } catch {
        if (!cancelled)
          setNotice({
            kind: "error",
            text: "Het voorbeeld kon niet worden gemaakt. Probeer het opnieuw.",
          });
      } finally {
        if (!cancelled) setPreviewBusy(false);
      }
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [parsed]);

  useEffect(
    () => () => {
      setPreviewUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return null;
      });
    },
    [],
  );

  const download = handleSubmit(async (data) => {
    setNotice(null);
    try {
      const { renderInvoicePdf, pdfFileName } = await loadPdfModule();
      const blob = await renderInvoicePdf(data, window.location.origin);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = pdfFileName(data);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setNotice({
        kind: "ok",
        text: `Gedownload als ${pdfFileName(data)}. Bewaar de PDF zelf, hier wordt niets opgeslagen.`,
      });
    } catch {
      setNotice({
        kind: "error",
        text: "De PDF kon niet worden gemaakt. Probeer het opnieuw.",
      });
    }
  });

  const copyLink = handleSubmit(async (data) => {
    setNotice(null);
    try {
      const { toInvoiceData } = await loadPdfModule();
      const { paymentUrl } = await toInvoiceData(data, window.location.origin);
      await navigator.clipboard.writeText(paymentUrl);
      setNotice({
        kind: "ok",
        text: "Betaallink gekopieerd. Plak hem in een mail of app.",
      });
    } catch {
      setNotice({
        kind: "error",
        text: "Kopiëren is niet gelukt. Geef de site toegang tot het klembord en probeer opnieuw.",
      });
    }
  });

  function saveDraft() {
    const blob = new Blob([JSON.stringify(form.getValues(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `concept-factuur-${form.getValues("invoice.number") || "nieuw"}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setNotice({
      kind: "ok",
      text: "Concept bewaard als bestand. Open het later weer met “Concept openen”.",
    });
  }

  async function openDraft(file: File | undefined) {
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      const merged = { ...defaultValues(todayIso()), ...json };
      reset(merged);
      setNotice({ kind: "ok", text: "Concept geopend." });
    } catch {
      setNotice({
        kind: "error",
        text: "Dit bestand is geen geldig concept van deze tool.",
      });
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  function newInvoice() {
    const keep = form.getValues("sender");
    reset({ ...defaultValues(todayIso()), sender: keep });
    setNotice(null);
  }

  const lineErrors = errors.lines;

  return (
    <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-6 lg:grid-cols-[minmax(0,640px)_minmax(0,1fr)] lg:px-8 lg:py-10">
      <div>
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-5xl font-bold leading-none tracking-tight">
            factuur.
          </h1>
          <p className="max-w-[26ch] text-sm font-medium">
            Vul in, download de PDF en bewaar hem zelf. Er wordt niets
            opgeslagen.
          </p>
        </header>

        <form
          onSubmit={download}
          noValidate
          className="flex flex-col gap-8 rounded-lg bg-white p-5 shadow-[6px_6px_0_0_#1a4063] sm:p-8"
        >
          <Section title="Voor wie">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Bedrijf of klant"
                autoComplete="off"
                error={errors.customer?.company?.message}
                {...register("customer.company")}
              />
              <Field
                label="Contactpersoon"
                autoComplete="off"
                error={errors.customer?.contact?.message}
                {...register("customer.contact")}
              />
              <Field
                label="Adres"
                autoComplete="off"
                {...register("customer.address1")}
              />
              <Field
                label="Postcode en plaats"
                autoComplete="off"
                {...register("customer.address2")}
              />
            </div>
          </Section>

          <Section title="Factuur">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Factuurnummer"
                placeholder="2026-001"
                error={errors.invoice?.number?.message}
                {...register("invoice.number")}
              />
              <Field
                label="Factuurdatum"
                type="date"
                error={errors.invoice?.date?.message}
                {...register("invoice.date")}
              />
              <Field
                label="Projectomschrijving"
                wrapperClassName="sm:col-span-2"
                placeholder="Bijvoorbeeld: Website onderhoud december"
                {...register("invoice.project")}
              />
              <Field
                label="Betaaltermijn in dagen"
                inputMode="numeric"
                error={errors.invoice?.termDays?.message}
                {...register("invoice.termDays")}
              />
              <SelectField label="BTW" {...register("invoice.vat")}>
                <option value="21">21%</option>
                <option value="9">9%</option>
                <option value="0">0%</option>
                <option value="verlegd">Verlegd</option>
              </SelectField>
            </div>
          </Section>

          <Section
            title="Regels"
            aside={
              <span className="text-sm text-navy-soft">
                Bedragen zonder btw
              </span>
            }
          >
            <ul className="flex flex-col gap-4">
              {fields.map((field, index) => (
                <li
                  key={field.id}
                  className="grid gap-3 rounded-md border border-navy/25 bg-mint-soft/40 p-3 sm:grid-cols-[9.5rem_minmax(0,1fr)_7rem_auto] sm:items-start"
                >
                  <Field
                    label="Datum"
                    type="date"
                    error={lineErrors?.[index]?.date?.message}
                    {...register(`lines.${index}.date`)}
                  />
                  <Field
                    label="Omschrijving"
                    autoComplete="off"
                    error={lineErrors?.[index]?.description?.message}
                    {...register(`lines.${index}.description`)}
                  />
                  <Field
                    label="Bedrag in €"
                    inputMode="decimal"
                    placeholder="50"
                    error={lineErrors?.[index]?.amount?.message}
                    {...register(`lines.${index}.amount`)}
                  />
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                    className={`${buttonStyles.ghost} sm:mt-6 sm:px-2`}
                    aria-label={`Regel ${index + 1} verwijderen`}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                    <span className="sm:sr-only">Verwijderen</span>
                  </button>
                </li>
              ))}
            </ul>
            {errors.lines?.message ? (
              <p className="mt-2 text-sm font-medium text-danger">
                {errors.lines.message}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() =>
                append({
                  date: values.invoice?.date || todayIso(),
                  description: "",
                  amount: "",
                })
              }
              className={`${buttonStyles.secondary} mt-3`}
            >
              <Plus size={18} aria-hidden="true" />
              Regel toevoegen
            </button>

            <dl className="mt-5 ml-auto grid max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-1 text-right tabular-nums">
              <dt>Subtotaal</dt>
              <dd>{formatEuro(totals.subtotal)}</dd>
              <dt>
                {values.invoice?.vat === "verlegd"
                  ? "BTW verlegd"
                  : `BTW ${values.invoice?.vat ?? 21}%`}
              </dt>
              <dd>{formatEuro(totals.vatAmount)}</dd>
              <dt className="border-t-2 border-navy pt-1 text-lg font-bold">
                Te betalen
              </dt>
              <dd className="border-t-2 border-navy pt-1 text-lg font-bold">
                {formatEuro(totals.total)}
              </dd>
            </dl>
          </Section>

          <details
            className="group rounded-md border border-navy/25 p-4"
            open={Boolean(errors.sender)}
          >
            <summary className="cursor-pointer text-xl font-semibold tracking-tight">
              Jouw gegevens
              <span className="ml-2 text-sm font-normal text-navy-soft">
                (staan al ingevuld voor {values.sender?.name || "jouw bedrijf"})
              </span>
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field
                label="Bedrijfsnaam"
                error={errors.sender?.name?.message}
                {...register("sender.name")}
              />
              <Field
                label="E-mail"
                type="email"
                error={errors.sender?.email?.message}
                {...register("sender.email")}
              />
              <Field
                label="Adres"
                error={errors.sender?.address?.message}
                {...register("sender.address")}
              />
              <Field
                label="IBAN"
                error={errors.sender?.iban?.message}
                {...register("sender.iban")}
              />
              <Field
                label="KVK"
                error={errors.sender?.kvk?.message}
                {...register("sender.kvk")}
              />
              <Field
                label="BTW-nummer"
                error={errors.sender?.btw?.message}
                {...register("sender.btw")}
              />
            </div>
          </details>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className={buttonStyles.primary}
                disabled={isSubmitting}
              >
                <Download size={18} aria-hidden="true" />
                {isSubmitting ? "PDF maken…" : "Download PDF"}
              </button>
              <button
                type="button"
                onClick={copyLink}
                className={buttonStyles.secondary}
              >
                <Copy size={18} aria-hidden="true" />
                Kopieer betaallink
              </button>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <button
                type="button"
                onClick={saveDraft}
                className={buttonStyles.ghost}
              >
                <Save size={18} aria-hidden="true" />
                Concept bewaren
              </button>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className={buttonStyles.ghost}
              >
                <FolderOpen size={18} aria-hidden="true" />
                Concept openen
              </button>
              <button
                type="button"
                onClick={newInvoice}
                className={buttonStyles.ghost}
              >
                Nieuwe factuur
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                tabIndex={-1}
                aria-label="Concept-bestand kiezen"
                onChange={(e) => openDraft(e.target.files?.[0])}
              />
            </div>
            <output aria-live="polite" className="min-h-6 text-sm font-medium">
              {notice ? (
                <span className={notice.kind === "error" ? "text-danger" : ""}>
                  {notice.text}
                </span>
              ) : null}
            </output>
          </div>
        </form>
      </div>

      <aside
        className="lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)]"
        aria-label="Voorbeeld van de factuur"
      >
        <div className="flex h-full min-h-[560px] flex-col overflow-hidden rounded-lg bg-white shadow-[6px_6px_0_0_#1a4063]">
          <div className="flex items-center justify-between gap-3 border-b-2 border-navy px-4 py-2">
            <h2 className="text-lg font-semibold">Voorbeeld</h2>
            {previewUrl ? (
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 text-sm font-medium underline underline-offset-4"
              >
                Open in nieuw tabblad
                <ExternalLink size={16} aria-hidden="true" />
              </a>
            ) : null}
          </div>
          <div className="relative flex-1 bg-mint-soft">
            {previewUrl ? (
              <iframe
                title="Voorbeeld van de factuur als PDF"
                src={`${previewUrl}#toolbar=0&navpanes=0`}
                className="absolute inset-0 h-full w-full"
              />
            ) : (
              <p className="p-6 text-base">
                {valid
                  ? "Voorbeeld wordt gemaakt…"
                  : "Vul de klant, het factuurnummer en minstens één regel met bedrag in. Dan verschijnt hier je factuur."}
              </p>
            )}
            {previewBusy && previewUrl ? (
              <output className="absolute bottom-3 left-3 rounded bg-white px-2 py-1 text-sm shadow">
                Bijwerken…
              </output>
            ) : null}
          </div>
        </div>
      </aside>
    </div>
  );
}
