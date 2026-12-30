import type { ProjectEntry } from "@/content/projects";

/**
 * Original vector covers. Keys describe a subject, never an organisation.
 * Standalone SVG keeps small previews, large covers and social cards identical.
 * Every motif is centred in the middle square so a thumbnail can crop safely.
 */
const ink = "#171923";
const blue = "#3545ee";
const deep = "#2632c9";
const mist = "#e3e8ff";
const mint = "#d9f7e8";
const coral = "#ff6547";
const peach = "#ffe4dd";
const white = "#fff";

function identity() {
  return (
    <g fill="none" strokeLinecap="round">
      <path
        d="M0 141H600M0 313H600M141 0V450M459 0V450"
        stroke={mist}
        strokeOpacity=".2"
      />
      <path
        d="M127 118V63H182M418 63H473V118M127 332V387H182M418 387H473V332"
        stroke={white}
        strokeWidth="3"
      />
      <g transform="rotate(16 300 225)" stroke={white} strokeWidth="5">
        {Array.from({ length: 11 }, (_, i) => {
          const r = 12 * (i + 1);
          return (
            <path
              key={i}
              d={`M${300 - r} ${333 - i * 10} Q${300 - r + 3} 248 ${300 - r} 221 C${300 - r} ${204 - 1.35 * r} ${300 + r} ${204 - 1.35 * r} ${300 + r} 221 Q${300 + r} ${304 - i * 8} ${270 + r} ${367 - i * 9}`}
              strokeDasharray={
                i % 3 === 0
                  ? "28 12 91 15 230 18 200"
                  : i % 3 === 1
                    ? "150 14 112 20 100 18 160"
                    : "78 16 225 18 95 18 136"
              }
            />
          );
        })}
        <path d="M300 218Q300 297 274 349" />
      </g>
      <g className="bpw-scan">
        <path d="M58 239H542" stroke={deep} strokeWidth="20" />
        <path d="M58 239H542" stroke={coral} strokeWidth="6" />
        <circle cx="58" cy="239" r="9" fill={coral} />
        <circle cx="542" cy="239" r="9" fill={coral} />
      </g>
    </g>
  );
}

function clinical() {
  return (
    <g>
      <path
        d="M-5 156L335 450M-5 82L420 450M193 0L605 357M272 0L605 290"
        stroke={ink}
        strokeOpacity=".15"
        fill="none"
      />
      <g transform="rotate(-19 300 225)">
        <rect x="150" y="94" width="240" height="278" rx="23" fill={ink} />
        <path
          d="M174 150H327M174 163H283M174 318H299M174 331H329"
          stroke={mist}
          strokeWidth="4"
        />
        <rect x="198" y="75" width="238" height="281" rx="22" fill={blue} />
        <path
          d="M223 104H301M223 114H282M223 307H402M223 319H402M223 331H348"
          stroke={mist}
          strokeWidth="4"
        />
      </g>
      <g className="bpw-lift" transform="rotate(12 350 215)">
        <path
          d="M306 81H392V160H471V246H392V325H306V246H227V160H306Z"
          fill={white}
        />
        <path d="M306 246H392V325Z" fill={mist} />
        <path d="M306 160H392V81Z" fill={mint} />
        <circle cx="349" cy="203" r="24" fill={coral} />
      </g>
    </g>
  );
}

function parcel(
  x: number,
  y: number,
  top: string,
  left: string,
  right: string
) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path fill={left} d="M-72 -3L0 33V108L-72 72Z" />
      <path fill={right} d="M72 -3L0 33V108L72 72Z" />
      <path fill={top} d="M-72 -3L0 -39L72 -3L0 33Z" />
      <path fill={white} opacity=".7" d="M-45 -16L-29 -24L43 12V36L27 44V20Z" />
      <path
        stroke={white}
        opacity=".8"
        strokeWidth="3"
        d="M-60 61L-28 77M-60 52L-28 68"
      />
    </g>
  );
}

function logistics() {
  return (
    <g>
      <path
        d="M-82 240L302 48L714 254M-36 276L302 107L660 286M-20 327L302 166L604 317"
        fill="none"
        stroke={ink}
        strokeOpacity=".15"
        strokeWidth="2"
      />
      <path
        d="M-64 125L298 306L684 113M-52 192L298 367L684 174"
        fill="none"
        stroke={ink}
        strokeWidth="3"
        strokeDasharray="7 8"
      />
      <circle fill={ink} cx="298" cy="367" r="10" />
      <circle fill={ink} cx="98" cy="206" r="10" />
      <circle fill={ink} cx="505" cy="203" r="10" />
      <g transform="translate(3 15)">
        {parcel(220, 196, white, blue, deep)}
        {parcel(374, 196, mist, deep, ink)}
        {parcel(297, 235, peach, coral, "#cc361e")}
        <g className="bpw-lift">{parcel(297, 111, white, blue, deep)}</g>
      </g>
    </g>
  );
}

function motors() {
  return (
    <g transform="rotate(32 300 225)">
      <path fill={ink} d="M183 -150H417V600H183Z" />
      <path stroke={white} strokeWidth="4" d="M193 -130V600M407 -130V600" />
      <path
        stroke={white}
        strokeWidth="5"
        strokeDasharray="34 22"
        d="M300 -150V600"
        className="bpw-road"
      />
      <path
        stroke={peach}
        strokeWidth="3"
        d="M130 73V278M147 166V372M455 55V242M472 184V295"
      />
      <g transform="translate(-42 0)">
        <path
          d="M247 163Q247 132 260 112Q300 97 340 112Q353 132 353 163V314Q352 339 335 346Q300 357 265 346Q248 342 247 314Z"
          fill={white}
        />
        <path
          d="M248 211L231 220L232 231L248 224M352 211L369 220L368 231L352 224"
          fill={mist}
        />
        <path
          fill={blue}
          d="M255 173Q300 151 345 173L333 215Q300 202 267 215ZM255 311L268 272H332L345 311Q300 325 255 311M253 191L264 218V268L253 301ZM347 191L336 218V268L347 301Z"
        />
        <path
          fill={mist}
          d="M277 112L287 156H313L323 112M279 218H321V264H279Z"
        />
        <path
          d="M259 323L282 329M318 329L341 323"
          stroke={coral}
          strokeWidth="7"
        />
      </g>
    </g>
  );
}

function inventory() {
  return (
    <g transform="rotate(-31 300 225)">
      {Array.from({ length: 5 }, (_, x) => (
        <g key={x} transform={`translate(${-14 + x * 157} ${x % 2 ? 72 : 0})`}>
          {Array.from({ length: 5 }, (_, y) => (
            <g key={y} transform={`translate(0 ${-90 + y * 153})`}>
              <rect
                x="-42"
                y="-70"
                width="84"
                height="140"
                rx="42"
                fill={x === 2 && y === 2 ? coral : blue}
              />
              <path fill={white} d="M-42 0V-28A42 42 0 0 1 42 -28V0Z" />
              <path
                d="M-28 -10V-28Q-28 -55 0 -55"
                fill="none"
                stroke={mist}
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>
      ))}
      <rect
        x="243"
        y="132"
        width="114"
        height="168"
        rx="57"
        fill="none"
        stroke={ink}
        strokeWidth="3"
      />
    </g>
  );
}

function wholesale() {
  return (
    <g transform="translate(300 224) rotate(-12)">
      {[-128, 0, 128].map((x) => (
        <g transform={`translate(${x} 0)`} key={x}>
          <rect x="-56" y="-141" width="112" height="282" fill={mist} rx="10" />
          {Array.from({ length: 16 }, (_, i) => (
            <path
              key={i}
              stroke={ink}
              strokeWidth={((i * 7 + x + 132) % 5) + 1}
              d={`M${-45 + i * 6} -108V93`}
            />
          ))}
          <path stroke={ink} strokeWidth="6" d="M-43 111H-3M11 111H42" />
        </g>
      ))}
      <path d="M-222 8H235" stroke={coral} strokeWidth="8" />
      <circle cx="110" cy="9" r="64" fill={mint} stroke={ink} strokeWidth="5" />
      <path
        d="M80 9L103 33L141 -13"
        fill="none"
        stroke={blue}
        strokeWidth="13"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

function matching() {
  return (
    <g fill="none">
      {[1, 4, 5, 0, 3, 2].map((target, i) => (
        <g key={target} stroke={i === 1 ? coral : blue}>
          <path
            d={`M124 ${75 + 60 * i}C330 ${75 + 60 * i} 270 ${75 + 60 * target} 476 ${75 + 60 * target}`}
            strokeWidth={i === 1 ? 12 : 4}
          />
          <circle
            cx="124"
            cy={75 + 60 * i}
            r="19"
            fill={white}
            strokeWidth="5"
          />
          <rect
            x="457"
            y={56 + 60 * target}
            height="38"
            width="38"
            rx="6"
            strokeWidth="5"
            fill={i === 1 ? coral : mist}
          />
        </g>
      ))}
    </g>
  );
}

function print() {
  return (
    <g transform="rotate(12 300 225)">
      <path
        d="M244 64L106 129L155 220L199 200V386H401V200L445 220L494 129L356 64Q300 139 244 64"
        fill={white}
      />
      <path
        d="M232 73Q300 157 368 73M199 370H401M126 122L172 209M474 122L428 209"
        stroke={mist}
        strokeWidth="6"
        fill="none"
      />
      <circle cx="300" cy="237" r="75" fill={coral} />
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d={`M232 ${185 + i * 16}Q300 ${232 + i * 16} 368 ${185 + i * 16}`}
          stroke={ink}
          strokeWidth="6"
          fill="none"
        />
      ))}
    </g>
  );
}

function magnify(accent: string) {
  return (
    <g transform="rotate(-12 300 225)">
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M${95 + i * 5} ${93 + i * 58}H${457 - (i % 2) * 92}`}
          stroke={white}
          strokeWidth="22"
          strokeLinecap="round"
        />
      ))}
      <path
        d="M344 279L470 391"
        stroke={ink}
        strokeWidth="44"
        strokeLinecap="round"
      />
      <circle cx="267" cy="208" r="121" fill={ink} />
      <circle cx="267" cy="208" r="104" fill={white} />
      <path
        d="M220 155H303M190 207H337M220 259H303"
        stroke={accent}
        strokeWidth="33"
        strokeLinecap="round"
      />
    </g>
  );
}

function layers(accent: string) {
  return (
    <g>
      {[ink, accent, white].map((fill, i) => (
        <g key={i} transform={`translate(300 ${311 - i * 88})`}>
          <path d="M-193 0L0 -92L193 0L0 92Z" fill={fill} />
          <path
            d="M-107 0L0 -51L107 0L0 51Z"
            stroke={i === 2 ? blue : mist}
            strokeWidth="3"
            fill="none"
          />
          <circle cx="0" cy="0" r="15" fill={coral} />
        </g>
      ))}
    </g>
  );
}

function protect(check: boolean) {
  return (
    <g>
      <path d="M300 47L465 103Q465 321 300 405Q135 321 135 103Z" fill={white} />
      <path
        d="M300 73L442 121Q442 306 300 379Q158 306 158 121Z"
        fill={check ? deep : ink}
      />
      {check ? (
        <path
          d="M230 215L281 266L367 166"
          fill="none"
          stroke={mint}
          strokeWidth="26"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path d="M280 227A49 49 0 1 1 320 227L332 290H268Z" fill={coral} />
      )}
    </g>
  );
}

function aperture() {
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          fill={i === 2 ? coral : i % 2 ? white : mint}
          transform={`rotate(${i * 45} 300 225)`}
          d="M300 54A171 171 0 0 1 419 104L369 222L267 110Z"
        />
      ))}
      <circle cx="300" cy="225" r="51" fill={ink} />
      <circle cx="300" cy="225" r="17" fill={white} />
    </g>
  );
}

function artwork(key: string) {
  switch (key) {
    case "identity":
      return [blue, identity()] as const;
    case "clinical":
      return [mint, clinical()] as const;
    case "logistics":
      return [peach, logistics()] as const;
    case "motors":
      return [coral, motors()] as const;
    case "inventory":
      return [mist, inventory()] as const;
    case "wholesale":
      return [ink, wholesale()] as const;
    case "integration":
      return [mint, matching()] as const;
    case "relay":
      return [peach, matching()] as const;
    case "matching":
      return [mist, matching()] as const;
    case "print":
      return [blue, print()] as const;
    case "seo":
      return [peach, magnify(blue)] as const;
    case "sourcing":
      return [blue, magnify(coral)] as const;
    case "search":
      return [mint, magnify(blue)] as const;
    case "compliance":
      return [mint, protect(true)] as const;
    case "authentication":
      return [peach, protect(false)] as const;
    case "editorial":
      return [
        ink,
        <g key="editorial" transform="rotate(-9 300 225)">
          <rect x="196" y="73" width="272" height="332" fill={coral} rx="20" />
          <rect x="160" y="45" width="268" height="330" fill={white} rx="20" />
          <path d="M190 87H338M190 112H282" stroke={ink} strokeWidth="14" />
          <path
            d="M190 287H390M190 310H390M190 333H305"
            stroke={blue}
            strokeWidth="9"
          />
          <path d="M190 140H397V258H190Z" fill={mist} />
          <circle cx="330" cy="175" r="23" fill={coral} />
          <path d="M190 258L257 164L320 232L355 191L397 258" fill={blue} />
          <g className="bpw-lift">
            <path d="M421 205H522L455 310H354Z" fill={mint} />
            <path
              d="M419 224H481M406 244H467M393 264H438"
              stroke={ink}
              strokeWidth="7"
            />
          </g>
        </g>,
      ] as const;
    case "media":
      return [blue, aperture()] as const;
    case "clipdesk":
      return [coral, aperture()] as const;
    case "kept":
      return [mist, layers(blue)] as const;
    case "perkly":
      return [
        blue,
        <g key="prompt">
          <circle cx="300" cy="225" r="187" fill="none" stroke={mist} strokeDasharray="4 9" strokeWidth="2" />
          <path d="M160 128h216a34 34 0 0 1 34 34v98a34 34 0 0 1-34 34H240l-62 51v-51h-18a34 34 0 0 1-34-34v-98a34 34 0 0 1 34-34Z" fill={white} />
          <path d="M180 189h122m-122 46h76" stroke={ink} strokeWidth="16" strokeLinecap="round" />
          <path d="M390 162q7 94 104 100-97 9-104 102-9-93-104-102 95-6 104-100Z" fill={coral} />
          <path d="M451 74q4 42 47 46-43 4-47 46-4-42-47-46 43-4 47-46Z" fill={mint} />
        </g>,
      ] as const;
    case "cloud":
      return [blue, layers(mint)] as const;
    case "mobile":
      return [mint, layers(blue)] as const;
    case "architecture":
      return [mist, layers(blue)] as const;
    case "website":
      return [coral, layers(mist)] as const;
    default:
      return [peach, layers(coral)] as const;
  }
}

export function ProjectIllustration({
  project,
  width = "100%",
  height = "100%",
}: {
  project: Pick<ProjectEntry, "art">;
  width?: string | number;
  height?: string | number;
}) {
  const [background, subject] = artwork(project.art);
  return (
    <svg
      viewBox="0 0 600 450"
      width={width}
      height={height}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="600" height="450" fill={background} />
      {subject}
    </svg>
  );
}
