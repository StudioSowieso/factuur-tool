import type { Metadata } from "next";
import { QuoteAppLoader } from "@/components/QuoteAppLoader";
import { SiteNav } from "@/components/SiteNav";
import { Stripes } from "@/components/Stripes";

export const metadata: Metadata = {
  title: "Offerte maken — Studio Sowieso",
  description:
    "Maak een offerte en download hem als PDF. Er wordt niets opgeslagen.",
  robots: { index: false, follow: false },
};

export default function QuotePage() {
  return (
    <>
      <Stripes />
      <main>
        <SiteNav current="offerte" />
        <QuoteAppLoader />
      </main>
    </>
  );
}
