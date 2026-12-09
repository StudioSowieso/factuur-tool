import { InvoiceAppLoader } from "@/components/InvoiceAppLoader";
import { Stripes } from "@/components/Stripes";

export default function Home() {
  return (
    <>
      <Stripes />
      <main>
        <InvoiceAppLoader />
      </main>
    </>
  );
}
