import Link from "next/link";

const base =
  "inline-flex min-h-11 items-center rounded-md px-4 py-2 text-base font-semibold border-2 border-navy";

export function SiteNav({ current }: { current: "factuur" | "offerte" }) {
  return (
    <nav
      aria-label="Kies een document"
      className="mx-auto flex max-w-[1400px] gap-2 px-4 pt-6 lg:px-8"
    >
      <Link
        href="/"
        aria-current={current === "factuur" ? "page" : undefined}
        className={`${base} ${current === "factuur" ? "bg-navy text-white" : "bg-white text-navy hover:bg-mint-soft"}`}
      >
        Factuur
      </Link>
      <Link
        href="/offerte"
        aria-current={current === "offerte" ? "page" : undefined}
        className={`${base} ${current === "offerte" ? "bg-navy text-white" : "bg-white text-navy hover:bg-mint-soft"}`}
      >
        Offerte
      </Link>
    </nav>
  );
}
