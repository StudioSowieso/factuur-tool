import { InvoiceAppLoader } from "@/components/InvoiceAppLoader";
import { SiteNav } from "@/components/SiteNav";
import { Stripes } from "@/components/Stripes";

export default function Home() {
  return (
    <>
      <Stripes />
      <main>
        <SiteNav current="factuur" />
        <InvoiceAppLoader />
      </main>
    </>
  );
}
