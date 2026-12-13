import type { IllustrationName } from "./illustration-catalog";

const brand = "var(--primary)";
const onBrand = "var(--primary-foreground)";
const ink = "#141923";
const white = "#fffef9";
const steel = "#b4c1cf";

const metals = {
  "badge-gold": { place: "1", light: "#fff3b0", face: "#f3b944", shade: "#a9610d" },
  "badge-silver": { place: "2", light: "#f8fdff", face: "#c2d1de", shade: "#76879e" },
  "badge-bronze": { place: "3", light: "#ffdab1", face: "#df925c", shade: "#8c462c" },
} as const;

// Geometric numerals stay the same across platforms, including at avatar size.
const digits: Record<string, string> = {
  0: "M0 5 5 0H17L22 5V29L17 34H5L0 29ZM8 7V27H14V7Z",
  1: "M2 7 12 0H18V34H9V10L2 15Z",
  2: "M0 0H17L22 5V16L8 25V27H22V34H0V21L14 12V7H0Z",
  3: "M0 0H17L22 5V14L19 17 22 20V29L17 34H0V27H14V21H5V14H14V7H0Z",
  5: "M0 0H22V7H8V13H17L22 18V29L17 34H0V27H14V20H0Z",
};

function Numeral({ number }: { number: string }) {
  const width = number.length * 25 - 3;
  return (
    <g transform={`translate(64 61) skewX(-7) scale(${number.length === 3 ? 0.92 : 1.23}) translate(${-width / 2} -17)`}>
      {Array.from(number, (digit, i) => <path key={i} transform={`translate(${i * 25})`} d={digits[digit]} fillRule="evenodd" />)}
    </g>
  );
}

function Medal({ metal }: { metal: (typeof metals)[keyof typeof metals] }) {
  return (
    <>
      <path fill={brand} stroke={ink} strokeWidth="3" d="M18 5H47L64 32 81 5H110L79 55H49Z" />
      <path fill={onBrand} d="M28 7H33L54 41H49ZM95 7H100L79 41H74Z" />
      <path fill={ink} opacity=".4" d="M47 7 64 32 53 49Z" />
      <path fill={metal.shade} stroke={ink} strokeWidth="3" d="M40 36H88L108 55V98L80 122H48L20 98V55Z" />
      <path fill={metal.face} d="M42 37H86L106 56V93L79 115H49L22 93V56Z" />
      <path fill={metal.light} d="M22 56 42 37H86L81 45H46ZM32 60V89L22 93V56ZM79 115H49L52 106H76Z" />
      <path fill={metal.shade} d="M86 37 106 56 96 60 81 45ZM96 89 106 93 79 115 76 106Z" />
      <path fill={ink} d="M46 44H82L97 59V89L76 107H52L31 89V59Z" />
      <g fill={metal.face} transform="translate(0 7)"><Numeral number={metal.place} /></g>
      <path fill={metal.light} d="M42 78 49 87 55 89 48 89ZM86 78 79 87 73 89 80 89ZM64 91 69 96 64 101 59 96Z" />
    </>
  );
}

function Emblem({ name }: { name: IllustrationName }) {
  switch (name) {
    case "achievement-lessons-25":
    case "achievement-lessons-50":
    case "achievement-lessons-100":
      return <Numeral number={name.split("-")[2]} />;
    case "achievement-first-lesson":
      return <>
        <path d="M49 36 64 51 79 36 92 43 102 62 90 69 84 58V86H44V58L38 69 26 62 36 43Z" />
        <path fill={steel} d="M44 56V85H52ZM84 56V85H76ZM53 38H75L64 49Z" />
        <path fill={ink} d="M45 38 50 35 64 50 78 35 83 38 64 60Z" />
        <path fill={brand} stroke={ink} strokeWidth="2" d="M42 66H86V75H42ZM62 71 70 74 60 90 52 87Z" />
      </>;
    case "achievement-streak":
      return <>
        <path d="M66 28 82 49 83 59 91 50 94 70 83 85 66 92 45 87 34 73 37 56 46 65 47 50Z" />
        <path fill={steel} d="M66 28 58 61 46 72 45 87 34 73 37 56 46 65 47 50Z" />
        <path fill={ink} d="M69 47 54 69H64L58 85 79 60H68Z" />
      </>;
    case "achievement-perfect-month":
      return <>
        <path d="M34 41H94V84H34Z" />
        <path fill={steel} d="M34 41H94V53H34Z" />
        <path stroke={ink} strokeWidth="6" d="M37 55H91M46 64 59 76 81 61" fill="none" />
        <path stroke={white} strokeWidth="6" d="M48 33V47M80 33V47" />
      </>;
    case "achievement-first-graduation":
      return <>
        <path d="M41 48 64 30 87 48 82 53 64 40 46 53ZM28 56H100V70H28ZM57 65 44 83 53 90 66 71 79 90 88 83 71 65Z" />
        <path d="M52 53H76L72 73H56Z" fill={steel} stroke={ink} strokeWidth="4" />
        <path stroke={ink} strokeWidth="3" d="M49 77 60 85M77 85 87 78" />
      </>;
    case "achievement-one-year":
      return <>
        <Numeral number="1" />
        {[false, true].map((flip) => <path key={String(flip)} transform={flip ? "translate(128) scale(-1 1)" : undefined}
          d="M57 88 40 83 32 73 45 76 36 66 33 53 43 60 43 47 51 37 50 51 46 60 48 72 53 81Z" />)}
      </>;
    case "achievement-first-event":
      return <>
        <path d="M42 33H49V90H42ZM52 36H71V57H52ZM71 43H94L87 55 94 67H71Z" />
        <path fill={steel} d="M71 57 52 57 71 67Z" />
      </>;
    case "achievement-first-medal":
      return <>
        <path fill="none" stroke={steel} strokeWidth="6" d="M44 44H30L36 59 49 66M84 44H98L92 59 79 66" />
        <path d="M41 35H87L82 60 68 73V80H82V87H46V80H60V73L46 60Z" />
        <path fill={ink} d="M64 41 68 48 76 49 70 55 71 63 64 59 57 63 58 55 52 49 60 48Z" />
      </>;
    case "badge-participation":
      return <>
        <path d="M64 30 73 50 96 53 79 68 83 90 64 79 45 90 49 68 32 53 55 50Z" />
        <path fill={steel} d="M64 30V62L32 53 49 68 45 90 64 62 83 90 79 68 96 53 64 62Z" />
      </>;
    case "badge-exam-approved":
      return <>
        <path d="M37 34H91V54L84 60V41H44V78H79L88 85H37Z" fill={steel} />
        <path fill="none" stroke={white} strokeWidth="9" d="M48 55 63 69 97 38" />
        <path d="M79 81 91 68 103 81 91 94Z" />
      </>;
    case "badge-seminar-attendance":
      return <>
        <path d="M30 43 61 51V86L30 77ZM98 43 67 51V86L98 77Z" />
        <path fill={steel} d="M37 35 61 45 37 40ZM91 35 67 45 91 40Z" />
        <path stroke={ink} strokeWidth="4" d="M37 55 55 60M37 64 55 69M91 55 73 60M91 64 73 69" />
      </>;
  }
}

export function DojangInsignia({ name }: { name: IllustrationName }) {
  const metal = Object.hasOwn(metals, name) ? metals[name as keyof typeof metals] : undefined;
  return (
    <svg viewBox="0 0 128 128" className="size-full" aria-hidden="true" focusable="false">
      {metal ? <Medal metal={metal} /> : <>
        <path stroke="var(--primary-text)" strokeWidth="3" fill={ink} d="M64 5 116 25 109 92 64 123 19 92 12 25Z" />
        <path fill={brand} d="M64 7 114 26 107 91 64 121 21 91 14 26Z" />
        <path fill={white} opacity=".34" d="M14 26 64 7 114 26 102 32 64 20 26 32 21 91Z" />
        <path fill={ink} opacity=".32" d="M114 26 107 91 64 121 64 110 99 85Z" />
        <path fill={ink} d="M64 17 105 32 99 86 64 111 29 86 23 32Z" />
        <path fill="#232b39" d="M64 17 105 32 29 86 23 32Z" />
        <path stroke={onBrand} fill="none" strokeWidth="2.5" d="M19 39 18 30 30 26M109 39 110 30 98 26" />
        <path stroke={brand} fill="none" strokeWidth="4" d="M46 20 64 29 82 20M47 91 64 101 81 91" />
        <g fill={white}><Emblem name={name} /></g>
      </>}
    </svg>
  );
}
