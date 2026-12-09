"use client";

import dynamic from "next/dynamic";

/** Het formulier draait alleen in de browser: het gebruikt de klok en willekeurige id's. */
const InvoiceApp = dynamic(
  () => import("./InvoiceApp").then((m) => m.InvoiceApp),
  {
    ssr: false,
    loading: () => (
      <p className="mx-auto max-w-xl p-8 text-lg font-medium">
        Factuurformulier laden…
      </p>
    ),
  },
);

export function InvoiceAppLoader() {
  return <InvoiceApp />;
}
