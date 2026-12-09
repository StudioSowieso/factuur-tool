"use client";

import dynamic from "next/dynamic";

/** Het formulier draait alleen in de browser: het gebruikt de klok en willekeurige id's. */
const QuoteApp = dynamic(() => import("./QuoteApp").then((m) => m.QuoteApp), {
  ssr: false,
  loading: () => (
    <p className="mx-auto max-w-xl p-8 text-lg font-medium">
      Offerteformulier laden…
    </p>
  ),
});

export function QuoteAppLoader() {
  return <QuoteApp />;
}
