/** Decoratieve banen uit de huisstijl, vast achter de pagina. */
export function Stripes() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="xMidYMid slice"
    >
      <title>Decoratie</title>
      <g fill="none" strokeLinecap="butt" strokeWidth="26">
        <polyline points="-20,160 20,150 150,420" stroke="#1a4063" />
        <line x1="-20" y1="640" x2="120" y2="580" stroke="#1a4063" />
        <line x1="760" y1="-20" x2="660" y2="110" stroke="#e6c02e" />
        <line x1="990" y1="280" x2="1040" y2="320" stroke="#e6c02e" />
        <line x1="1040" y1="560" x2="940" y2="800" stroke="#1a4063" />
        <line x1="-20" y1="880" x2="110" y2="920" stroke="#e6c02e" />
        <line x1="130" y1="960" x2="60" y2="1040" stroke="#e6c02e" />
      </g>
    </svg>
  );
}
