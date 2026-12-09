"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Download,
  ExternalLink,
  FolderOpen,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { formatEuro, parseEuro } from "@/lib/money";
import {
  defaultQuoteValues,
  QUOTE_CLOSING_OPTIONS,
  QUOTE_CLOSING_TOTAL,
  type QuoteValues,
  quoteSchema,
} from "@/lib/quote-schema";
import { todayIso } from "@/lib/schema";
import {
  buttonStyles,
  Field,
  Section,
  SelectField,
  TextAreaField,
} from "./fields";

type Notice = { kind: "ok" | "error"; text: string } | null;

async function loadPdfModule() {
  return import("@/lib/pdf/build");
}

export function QuoteApp() {
  const form = useForm<QuoteValues>({
    resolver: zodResolver(quoteSchema),
    defaultValues: defaultQuoteValues(),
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
    form.setValue("quote.date", todayIso());
  }, [form]);
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const values = useWatch({ control }) as QuoteValues;

  const [notice, setNotice] = useState<Notice>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => quoteSchema.safeParse(values), [values]);
  const valid = parsed.success;

  const totalCents = useMemo(
    () =>
      (values.lines ?? []).reduce(
        (sum, l) => sum + (parseEuro(l?.amount ?? "") ?? 0),
        0,
      ),
    [values],
  );

  useEffect(() => {
    if (!parsed.success) return;
    const data = parsed.data;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setPreviewBusy(true);
      try {
        const { renderQuotePdf } = await loadPdfModule();
        const blob = await renderQuotePdf(data, window.location.origin);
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

  // Bij wisselen van type de standaard afsluitende tekst meenemen, maar een eigen tekst laten staan.
  function onModeChange(mode: "totaal" | "opties") {
    const closing = form.getValues("quote.closing").trim();
    if (mode === "opties" && closing === QUOTE_CLOSING_TOTAL) {
      form.setValue("quote.closing", QUOTE_CLOSING_OPTIONS);
    }
    if (mode === "totaal" && closing === QUOTE_CLOSING_OPTIONS) {
      form.setValue("quote.closing", QUOTE_CLOSING_TOTAL);
    }
  }

  const download = handleSubmit(async (data) => {
    setNotice(null);
    try {
      const { renderQuotePdf, quoteFileName } = await loadPdfModule();
      const blob = await renderQuotePdf(data, window.location.origin);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = quoteFileName(data);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setNotice({
        kind: "ok",
        text: `Gedownload als ${quoteFileName(data)}. Bewaar de PDF zelf, hier wordt niets opgeslagen.`,
      });
    } catch {
      setNotice({
        kind: "error",
        text: "De PDF kon niet worden gemaakt. Probeer het opnieuw.",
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
    const name = (form.getValues("customer.company") || "nieuw")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "");
    a.download = `concept-offerte-${name}.json`;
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
      const base = defaultQuoteValues(todayIso());
      reset({
        ...base,
        ...json,
        sender: { ...base.sender, ...json.sender },
        customer: { ...base.customer, ...json.customer },
        quote: { ...base.quote, ...json.quote },
      });
      setNotice({ kind: "ok", text: "Concept geopend." });
    } catch {
      setNotice({
        kind: "error",
        text: "Dit bestand is geen geldig concept van deze tool.",
      });
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  function newQuote() {
    const keep = form.getValues("sender");
    reset({ ...defaultQuoteValues(todayIso()), sender: keep });
    setNotice(null);
  }

  const lineErrors = errors.lines;
  const isOptions = values.quote?.mode === "opties";

  return (
    <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-6 lg:grid-cols-[minmax(0,640px)_minmax(0,1fr)] lg:px-8 lg:py-10">
      <div>
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-5xl font-bold leading-none tracking-tight">
            offerte.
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
                label="E-mail klant"
                autoComplete="off"
                {...register("customer.email")}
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

          <Section title="Offerte">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Datum"
                type="date"
                error={errors.quote?.date?.message}
                {...register("quote.date")}
              />
              <SelectField
                label="Soort offerte"
                {...register("quote.mode", {
                  onChange: (e) => onModeChange(e.target.value),
                })}
              >
                <option value="totaal">Eén totaalbedrag</option>
                <option value="opties">Opties om uit te kiezen</option>
              </SelectField>
              <Field
                label="Kopregel (bijvoorbeeld de website)"
                wrapperClassName="sm:col-span-2"
                placeholder="www.voorbeeld.nl"
                {...register("customer.website")}
              />
              <TextAreaField
                label="Inleiding (optioneel)"
                wrapperClassName="sm:col-span-2"
                hint="Laat een lege regel tussen alinea's."
                {...register("quote.intro")}
              />
            </div>
          </Section>

          <Section
            title={isOptions ? "Opties" : "Werkzaamheden"}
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
                  className="grid gap-3 rounded-md border border-navy/25 bg-mint-soft/40 p-3 sm:grid-cols-[minmax(0,1fr)_7rem_auto] sm:items-start"
                >
                  <Field
                    label={isOptions ? `Optie ${index + 1}` : "Omschrijving"}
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
                  <TextAreaField
                    label="Toelichting (optioneel)"
                    wrapperClassName="sm:col-span-3"
                    className="min-h-16"
                    {...register(`lines.${index}.detail`)}
                  />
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
                append({ description: "", detail: "", amount: "" })
              }
              className={`${buttonStyles.secondary} mt-3`}
            >
              <Plus size={18} aria-hidden="true" />
              {isOptions ? "Optie toevoegen" : "Regel toevoegen"}
            </button>

            {isOptions ? null : (
              <dl className="mt-5 ml-auto grid max-w-xs grid-cols-[1fr_auto] gap-x-6 text-right tabular-nums">
                <dt className="border-t-2 border-navy pt-1 text-lg font-bold">
                  Totaal
                </dt>
                <dd className="border-t-2 border-navy pt-1 text-lg font-bold">
                  {formatEuro(totalCents)}
                </dd>
              </dl>
            )}
          </Section>

          <Section title="Afsluiting">
            <div className="grid gap-4">
              <Field
                label="Opmerking onder de bedragen"
                {...register("quote.footnote")}
              />
              <TextAreaField
                label="Slottekst"
                className="min-h-28"
                {...register("quote.closing")}
              />
              <label className="flex min-h-11 items-center gap-3 text-base">
                <input
                  type="checkbox"
                  className="size-5 accent-navy"
                  {...register("quote.signature")}
                />
                Handtekening van {values.sender?.name || "jouw bedrijf"}{" "}
                automatisch plaatsen
              </label>
            </div>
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
              <Field label="Telefoon" {...register("sender.phone")} />
              <Field
                label="KVK"
                error={errors.sender?.kvk?.message}
                {...register("sender.kvk")}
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
                onClick={newQuote}
                className={buttonStyles.ghost}
              >
                Nieuwe offerte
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
        aria-label="Voorbeeld van de offerte"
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
                title="Voorbeeld van de offerte als PDF"
                src={`${previewUrl}#toolbar=0&navpanes=0`}
                className="absolute inset-0 h-full w-full"
              />
            ) : (
              <p className="p-6 text-base">
                {valid
                  ? "Voorbeeld wordt gemaakt…"
                  : "Vul de klant en minstens één regel met bedrag in. Dan verschijnt hier je offerte."}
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
