import type { IllustrationName } from "./illustration-catalog";

const ink = "#16202c";
const slate = "#354358";
const fold = "#b9c8d4";
const paper = "#fffef9";
const accent = "var(--primary)";
const accentInk = "var(--primary-text)";

type Athlete = { female?: boolean; tan?: boolean; child?: boolean };

function Head({ female, tan, child }: Athlete) {
  const skin = tan ? "#bf7752" : "#f2b783";
  const shade = tan ? "#8f4c36" : "#ce7953";
  const light = tan ? "#df986a" : "#ffdab1";
  return (
    <g fill={ink}>
      {female && <>
        <path d="M-10 13Q-30 2-35 25L-40 38L-34 36L-45 52L-29 48L-34 54Q-16 50-17 28Z" />
        <path fill={slate} d="M-24 14L-32 33L-29 31L-38 46Q-25 41-24 14" />
        <path fill={accent} d="M-27 12L-22 9L-16 17L-22 19Z" />
      </>}
      <path fill={shade} d="M-10 39H10L12 56L0 69L-12 56Z"/>
      <path d="M-10 44L10 43L11 49L-5 57L-10 52Z" opacity=".55" />
      <path stroke={ink} strokeWidth="1.7" fill={skin} d="M-18 24L-23 22L-24 27L-20 34L-16 35L-14 41L-5 48L3 50L15 42L19 34L22 33L25 26L23 22L19 24L18 9L-6 4L-19 14Z"/>
      <path fill={shade} d="M-18 22L-10 14L-14 30L-11 39L-3 47L3 49L-5 47L-14 40L-17 33Z"/>
      <path fill={light} d="M-6 23L-1 14L11 12L17 20L15 34L10 40L4 43L-5 39L-8 31Z"/>
      <path fill={shade} d="M2 29L-1 35L4 35L1 33Z"/>
      {female ?
        <path d="M-21 31L-23 16Q-22-4-3-4Q20-7 23 16L19 31L15 18L10 10L0 19L2 14L-13 22L-15 33L-18 24Z"/> :
        <path d={child ? "M-19 29L-24 17L-21 8L-26 7L-13 2L-14-4L-2-1L6-8L10-3L25 4L21 8L25 19L18 29L16 17L10 12L7 20L2 15L-11 21L-9 16L-17 23Z" : "M-18 29L-23 19L-22 9L-26 7L-15 1L-17-4L-5-2L10-10L8-5L25-3L20 3L26 12L20 28L16 19L16 10L10 15L11 10L-6 17L-2 12L-15 18Z"}/>}
      <path fill={slate} d={female ? "M-19 16Q-15-1 6 0L-6 6L1 5L-14 13L-10 8Z" : "M-17 10L-5 1L-7 6L8-3L5 1L17-1L2 7L5 4Z"}/>
      <path d="M-14 24L-10 21L-2 24L-2 26L-10 24ZM5 24L13 21L16 23L12 23.5L5 26Z"/>
      <path fill={paper} d="M-13 28L-8 26L-3 29L-7 32L-11 31ZM6 29L12 26L15 28L12 31L8 32Z"/>
      <path d="M-14 26L-9 25L-3 28L-7 27L-7 31L-10 31L-11 27ZM5 28L12 25L16 26L13 27L12 31L9 31L9 27Z"/>
      <path d={child ? "M-5 38H9L5 43L0 43Z" : "M-5 38L2 39L9 37L6 40L1 41Z"}/>
      {child && <path fill={paper} d="M-3 38H8L6 40H-1Z"/>}
    </g>
  );
}

function AthleteBust({ female, tan, child }: Athlete) {
  return (
    <g strokeLinejoin="miter">
      <path d="M-57 115L-46 69L-14 54H14L45 68L57 115Z" fill={paper} stroke={ink} strokeWidth="3"/>
      <path fill={fold} d="M-55 113L-45 73L-26 65L-38 80L-31 76L-39 102L-26 91L-22 112ZM55 113L43 71L40 95L29 77L38 110ZM-20 61L-12 62L4 89L20 66L15 85L3 101Z"/>
      <path fill={ink} d="M-44 110L-30 81L-37 112ZM32 84L48 108L41 106ZM-24 71L-16 70L-9 78Z"/>
      <Head female={female} tan={tan} child={child}/>
      <path fill={ink} d="M-21 57L-11 50L0 67L11 50L21 57L0 93Z"/>
      <path fill={slate} d="M-19 57L-13 54L-1 73L-5 79ZM17 57L12 55L-2 79L0 84Z"/>
      <path fill={accent} d="M-21 57L0 92L21 57L23 58L0 98L-23 58Z"/>
      <path fill={ink} d="M14 79H28V90L21 96L14 90Z"/>
      <path fill={accent} d="M16 81H26V89L21 93L16 89Z"/>
      <path fill={paper} d="M17 83L21 86L25 83L21 90Z"/>
      <path fill={ink} d="M-39 113L-38 101L0 105L38 101L39 113L0 117Z"/>
      <path fill={slate} stroke={ink} strokeWidth="2" d="M-8 107L2 101L9 108L-1 116Z"/>
      <path stroke={accent} strokeWidth="2" d="M-31 104L-32 112M-27 105L-28 113"/>
    </g>
  );
}

export function DojangPortrait({ female }: { female: boolean }) {
  return (
    <svg aria-hidden="true" className="size-full" viewBox="-38 -12 76 87" preserveAspectRatio="xMidYMid slice">
      <path d="M-38-12H38V75H-38Z" fill={paper}/>
      <path d="M-38-12H38V75H-38Z" fill={accent} opacity=".22"/>
      <path d="M-38 55L38 12V75H-38Z" fill={accent}/>
      <AthleteBust female={female} />
    </svg>
  );
}

function Skyline() {
  return <>
    <circle cx="120" cy="106" r="88" fill={accent}/>
    <path fill={paper} opacity=".34" d="M44 65H116L61 69H98L30 72ZM160 47H217L181 51H204L151 54ZM147 90H222L202 94H231L171 97Z"/>
    <path fill={accentInk} d="M6 150L39 99L50 114L85 68L122 129L164 79L196 128L209 113L239 160L175 190L55 178Z"/>
    <path fill={paper} opacity=".68" d="M49 118L85 68L63 116L76 100L60 133ZM134 118L164 79L156 107L166 96L159 119ZM21 138L39 99L31 127Z"/>
    <path fill={ink} d="M11 137Q42 143 67 119Q93 143 122 137L114 145L68 141L18 145ZM31 145H37V173H31ZM97 145H103V173H97ZM16 159Q44 162 67 144Q91 162 119 159L111 167H21Z"/>
  </>;
}

function Family() {
  return <>
    <g transform="translate(77 54) rotate(-5) scale(1.21)"><AthleteBust tan/></g>
    <g transform="translate(167 71) rotate(6) scale(-1.07 1.07)"><AthleteBust female/></g>
    <g transform="translate(120 106) scale(.86)"><AthleteBust child/></g>
  </>;
}

function ClassRoster() {
  return <>
    <g transform="translate(138 53) scale(-1.23 1.23)"><AthleteBust female tan/></g>
    <g transform="translate(67 82) scale(1.06)"><AthleteBust child/></g>
    <g transform="translate(160 122) rotate(-8)">
      <path fill={accent} stroke={ink} strokeWidth="5" d="M0 0H60V83H0Z"/>
      <path fill={paper} d="M5 6H55V77H5Z"/>
      <path fill={ink} d="M14-4H24V-9H36V-4H46V13H14Z"/>
      {[24, 41, 58].map(y => <g key={y} transform={`translate(11 ${y})`}>
        <path stroke={ink} strokeWidth="4" d="M0 3L5 8L13-2"/>
        <path stroke={ink} strokeWidth="4" d="M18 4H38"/>
      </g>)}
    </g>
  </>;
}

function Kicker() {
  return <g stroke={ink} strokeWidth="3" fill={paper}>
    <path d="M70 102L40 97L32 79L22 87L26 118L69 125ZM82 145L81 185L66 214L97 217L119 151Z"/>
    <path fill="#f0ac73" d="M71 214L67 220L47 224L45 229H86L89 216ZM23 91L16 78L18 67L29 64L36 75L30 85ZM189 66L204 52L207 40L205 25L210 19L217 25L220 39L220 57L224 66L221 72L212 72L206 70L199 79Z"/>
    <path fill="#c77a51" stroke="none" d="M198 63L212 53L217 34L216 60L221 67L213 69L208 65L203 71ZM49 227L76 223L85 226Z"/>
    <path strokeWidth="1.5" d="M206 28L210 24M210 30L214 26M52 224V229M56 223V229"/>
    <path d="M62 95L96 84L120 126L106 153L63 153L67 134L49 107ZM99 128L144 87L188 57L207 81L151 126L109 155Z"/>
    <path fill={fold} stroke="none" d="M100 146L144 112L165 96L157 111L199 77L203 81L109 152ZM71 147L87 124L75 134L67 111L70 131ZM85 168L101 157L84 200L103 178L95 215L76 212ZM29 99L41 111L55 108L60 120L29 115Z"/>
    <g transform="translate(64 54) rotate(-13) scale(.77)" stroke="none"><Head female/></g>
    <path fill={ink} d="M58 96L67 89L83 103L86 88L92 85L90 118ZM65 144L109 130L114 140L60 155L55 184L48 181L52 154L25 168L20 161Z"/>
    <path stroke={accent} strokeWidth="4" d="M52 175L57 176M25 159L29 165"/>
    <path d="M68 104L89 120L120 91L134 110L95 144L57 123"/>
    <path d="M73 123L94 133L121 111L101 133L95 141Z" fill={fold} stroke="none"/>
    <path fill="#f0ac73" d="M120 92L127 78L141 76L148 87L131 104Z"/>
    <path stroke={accent} strokeWidth="5" d="M70 107L59 119M192 85L178 67"/>
  </g>;
}

function Laurel() {
  return <g fill={accentInk}>
    {[1, -1].map(direction => <g key={direction} transform={`translate(120 0) scale(${direction} 1)`}>
      <path d="M3 222Q102 211 99 109Q97 201 3 218Z"/>
      {[0, 1, 2, 3, 4].map(i => <path key={i} transform={`rotate(${i * 15} 0 120)`} d="M99 122L90 97L99 106L103 86L109 99Z"/>)}
    </g>)}
  </g>;
}

function Emblem({ name }: { name: IllustrationName }) {
  switch (name) {
    case "empty-agenda":
      return <>
        <path d="M-44-35H44V35H-44Z" fill={paper} stroke={ink} strokeWidth="5"/>
        <path d="M-41-33H41V-14H-41Z" fill={accent}/>
        <path d="M-24-45V-23M24-45V-23" stroke={ink} strokeWidth="7"/>
        <path d="M-15 8L-5 19L16-2" fill="none" stroke={ink} strokeWidth="7"/>
      </>;
    case "empty-documents":
    case "event-seminar":
      return <>
        <path d="M-44-32L0-24L44-32V28L0 36L-44 28Z" fill={paper} stroke={ink} strokeWidth="5"/>
        <path d="M0-24V34M-34-14L-9-9M-34-3L-9 2M-34 8L-16 12M9-9L34-14M9 2L34-3" stroke={slate} strokeWidth="4"/>
        <path d="M23-27V0L30-8L37-2V-29Z" fill={accent}/>
      </>;
    case "event-belt-exam":
      return <>
        <path d="M-52-23L0-15L52-23V-3L17 4L40 36L22 44L0 9L-21 44L-39 36L-17 4L-52-3Z" fill={ink} stroke={paper} strokeWidth="3"/>
        <path fill={slate} stroke={paper} strokeWidth="2" d="M-15-8L-1-20L16-7L2 8Z"/>
        <path stroke={accent} strokeWidth="5" d="M-34 30L-18 38M-29 23L-14 31"/>
      </>;
    case "empty-achievements":
    case "event-championship":
      return <>
        <path stroke={paper} strokeWidth="9" fill={accent} d="M-31-34L-17-2H13L35-34H16L2-12L-9-34Z"/>
        <path stroke={ink} strokeWidth="4" fill={accent} d="M-31-34L-17-2H13L35-34H16L2-12L-9-34Z"/>
        <path fill={paper} stroke={ink} strokeWidth="5" d="M-23 4L0-9L23 4V31L0 44L-23 31Z"/>
        <path fill={ink} d="M0 0L6 12L19 13L9 22L12 35L0 28L-12 35L-9 22L-19 13L-6 12Z"/>
      </>;
    default:
      return <>
        <path fill={paper} stroke={ink} strokeWidth="4" d="M-28 38V-39L27-31L11-15L29 0L-28-6Z"/>
        <path fill={accent} d="M-23-33L14-28L2-16L13-6L-23-10Z"/>
        <path fill={paper} d="M-19-27L-10-21L-1-25L-10-14Z"/>
      </>;
  }
}

export function DojangScene({ name }: { name: IllustrationName }) {
  const family = name === "empty-family" || name === "empty-classes";
  const kick = name === "event-championship" || name === "empty-journey";
  const social = name === "event-social";
  const seminar = name === "event-seminar";
  return (
    <svg aria-hidden="true" className="size-full" viewBox="0 0 240 240" fill="none">
      <Skyline/>
      {family ? (name === "empty-classes" ? <ClassRoster/> : <Family/>) : kick ?
        <Kicker/> : social ?
          <>
            <g transform="translate(79 76) rotate(-6) scale(1.12)"><AthleteBust female/></g>
            <g transform="translate(166 61) rotate(6) scale(-1.24 1.24)"><AthleteBust tan/></g>
            <path fill={accentInk} d="M38 44L46 28L52 30L46 48ZM15 52L20 43L33 51L30 57ZM23 83L12 75L26 71Z"/>
          </> :
          <g transform={seminar ? "translate(143 45) scale(-1.45 1.45)" : "translate(95 49) scale(1.45)"}>
            <AthleteBust female={seminar || name === "empty-agenda" || name === "event-other"} tan={name === "empty-achievements" || seminar} child={name === "empty-documents"}/>
          </g>}
      {!kick && <>
        <path fill={ink} d="M5 186L148 193L234 178L214 194L236 192L179 207L39 203L58 199Z"/>
        <path fill={accent} d="M27 210L194 200L165 208L213 208L70 218L90 213Z"/>
      </>}
      {name === "empty-achievements" && <Laurel/>}
      {!family && !social && <g transform={kick ? "translate(163 179) scale(.91)" : seminar ? "translate(58 165) rotate(7)" : "translate(173 163) rotate(-7)"}><Emblem name={name}/></g>}
    </svg>
  );
}
