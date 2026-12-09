import type { Metadata } from "next";
import { PaymentView } from "@/components/PaymentView";
import { Stripes } from "@/components/Stripes";

export const metadata: Metadata = {
  title: "Factuur betalen",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function BetaalPage() {
  return (
    <>
      <Stripes />
      <main className="mx-auto flex min-h-dvh max-w-xl items-center px-4 py-8">
        <PaymentView />
      </main>
    </>
  );
}
