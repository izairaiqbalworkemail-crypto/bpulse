import type { CSSProperties, ReactNode } from "react";

/**
 * The studio's illustration set. One hand throughout: a 2.25px round line,
 * 6 to 10px corners, flat fills from the brand palette on a warm paper tone,
 * and a soft offset shadow instead of gradients. Every part that moves is
 * marked with `data-a` (plays once) or `data-loop` (the hero); the styles
 * live in art.module.css, so each drawing is also a valid standalone SVG.
 */

const INK = "#171923";
const BLUE = "#3545EE";
const WHITE = "#FFFFFF";
const PAPER = "#FFFFFF";
const CORAL = "#FF6547";
const MINT = "#C9D1FF";
const MIST = "#E3E8FF";

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const line = (stroke: string = INK, width = 2.25) => ({
  fill: "none" as const,
  stroke,
  strokeWidth: width,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});
const solid = (fill: string, stroke: string = INK) => ({
  fill,
  stroke,
  strokeWidth: 2.25,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
});

function Svg({ name, w, h, title, children }: { name: string; w: number; h: number; title: string; children: ReactNode }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title} data-art={name}>
      {children}
    </svg>
  );
}

/** A drawn stroke: appears by being drawn. */
function Draw({ dPath, at = 0, stroke = INK, width, dash }: { dPath: string; at?: number; stroke?: string; width?: number; dash?: string }) {
  return dash ? (
    <path d={dPath} {...line(stroke, width)} strokeDasharray={dash} data-a="fade" style={d(at)} />
  ) : (
    <path d={dPath} {...line(stroke, width)} pathLength={1} data-a="draw" style={d(at)} />
  );
}

/** A small browser window, the shorthand for "your product" across the set. */
function Browser({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children?: ReactNode }) {
  return (
    <g>
      <rect x={x + 5} y={y + 6} width={w} height={h} rx={9} fill={INK} opacity={0.16} />
      <rect x={x} y={y} width={w} height={h} rx={9} {...solid(WHITE)} />
      <path d={`M${x} ${y + 18}H${x + w}`} {...line()} />
      <circle cx={x + 11} cy={y + 9.5} r={2} fill={CORAL} />
      <circle cx={x + 19} cy={y + 9.5} r={2} fill={INK} opacity={0.3} />
      <circle cx={x + 27} cy={y + 9.5} r={2} fill={INK} opacity={0.3} />
      {children}
    </g>
  );
}

function Phone({ x, y, w, h, r = 11, children }: { x: number; y: number; w: number; h: number; r?: number; children?: ReactNode }) {
  return (
    <g>
      <rect x={x + 4} y={y + 5} width={w} height={h} rx={r} fill={INK} opacity={0.16} />
      <rect x={x} y={y} width={w} height={h} rx={r} {...solid(WHITE)} />
      {children}
    </g>
  );
}

/* ── 2. Three situations ── */
export function NapkinSketch() {
  return (
    <Svg name="idea-on-a-napkin" w={200} h={150} title="A product idea sketched on a napkin, with nobody to build it">
      <path d="M150 112a26 26 0 1 1 18-8" {...line(CORAL, 2)} opacity={0.6} pathLength={1} data-a="draw" style={d(700)} />
      <g transform="rotate(-7 96 76)">
        <rect x={41} y={27} width={118} height={104} rx={3} fill={INK} opacity={0.12} />
        <rect x={36} y={20} width={118} height={104} rx={3} {...solid(PAPER)} data-a="pop" />
        <rect x={43} y={27} width={104} height={90} rx={1} {...line(INK, 1.25)} strokeDasharray="1 5" opacity={0.45} />
        <Draw dPath="M56 42h40v30H56z" at={150} stroke={BLUE} />
        <Draw dPath="M62 52h28M62 60h18" at={350} stroke={BLUE} width={2} />
        <Draw dPath="M100 57c10-6 16-6 24 0m-6-6 6 6-7 5" at={500} stroke={INK} width={2} />
        <Draw dPath="M128 46a12 12 0 1 0 .1 0M124 84l5 4 8-9" at={650} stroke={BLUE} />
        <Draw dPath="M56 88h50M56 98h34" at={800} stroke={INK} width={2} />
      </g>
      <g data-a="pop" style={d(900)} transform="rotate(28 150 60)">
        <rect x={146} y={18} width={11} height={66} rx={3} {...solid(BLUE)} />
        <path d="M146 84l5.5 12 5.5-12z" {...solid(WHITE)} />
      </g>
    </Svg>
  );
}

export function StuckBar() {
  return (
    <Svg name="stuck-at-ninety" w={200} h={150} title="A progress bar stopped just short of the end while the months go by">
      {[0, 1, 2].map((i) => (
        <g key={i} data-a="pop" style={d(500 + i * 160)} transform={`rotate(${-8 + i * 7} ${128 + i * 20} 40)`}>
          <rect x={112 + i * 20} y={14} width={34} height={38} rx={5} {...solid(WHITE)} />
          <path d={`M${112 + i * 20} 26h34`} {...line()} />
          <rect x={113.2 + i * 20} y={15.2} width={31.6} height={10} rx={4} fill={CORAL} />
          <path d={`M${120 + i * 20} 36h18M${120 + i * 20} 43h10`} {...line(INK, 2)} opacity={0.35} />
        </g>
      ))}
      <rect x={21} y={70} width={168} height={62} rx={9} fill={INK} opacity={0.12} />
      <rect x={16} y={64} width={168} height={62} rx={9} {...solid(WHITE)} />
      <path d="M30 82h54" {...line(INK, 2)} opacity={0.35} />
      <rect x={30} y={96} width={140} height={16} rx={8} {...solid(MIST)} />
      <g data-a="fill" style={d(150)}>
        <path d="M38 97.2h110v13.6H38a6.8 6.8 0 0 1 0-13.6z" fill={BLUE} />
      </g>
      <path d="M148 96v16" {...line()} />
      <path d="M159 112v14" {...line(INK, 1.25)} data-a="draw" pathLength={1} style={d(1100)} />
      <circle cx={159} cy={129} r={2.6} fill={INK} data-a="pop" style={d(1300)} />
    </Svg>
  );
}

export function DemoAndInbox() {
  return (
    <Svg name="demo-meets-real-users" w={200} h={150} title="A polished demo beside a pile of real messages that went wrong">
      <g data-a="pop">
        <rect x={15} y={34} width={76} height={88} rx={9} fill={INK} opacity={0.12} />
        <rect x={10} y={28} width={76} height={88} rx={9} {...solid(WHITE)} />
        <path d="M48 44c1.5 8 4 10.5 12 12-8 1.5-10.5 4-12 12-1.5-8-4-10.5-12-12 8-1.5 10.5-4 12-12z" {...solid(BLUE)} />
        <path d="M24 84h48M24 94h30" {...line(INK, 2)} opacity={0.35} />
        <circle cx={70} cy={100} r={8} {...solid(MINT)} />
        <path d="M66 100l3 3 5-6" {...line(INK, 2)} />
      </g>
      {[
        { x: 112, y: 22, r: 6, at: 350 },
        { x: 104, y: 58, r: -5, at: 520 },
        { x: 116, y: 94, r: 4, at: 690 },
      ].map((m) => (
        <g key={m.y} data-a="drop" style={d(m.at)}>
          <g transform={`rotate(${m.r} ${m.x + 38} ${m.y + 16})`}>
            <rect x={m.x} y={m.y} width={78} height={32} rx={8} {...solid(PAPER)} />
            <path d={`M${m.x + 10} ${m.y + 12}h34M${m.x + 10} ${m.y + 21}h22`} {...line(INK, 2)} opacity={0.4} />
            <circle cx={m.x + 62} cy={m.y + 16} r={8} fill={CORAL} stroke={INK} strokeWidth={2.25} />
            <path d={`M${m.x + 62} ${m.y + 11.5}v5.5M${m.x + 62} ${m.y + 20.5}v.2`} {...line(WHITE, 2.25)} />
          </g>
        </g>
      ))}
    </Svg>
  );
}

/* ── 3. The pen that writes the margin notes ── */
export function Pen() {
  return (
    <Svg name="margin-pen" w={64} h={64} title="A pen">
      <g transform="rotate(42 32 32)">
        <rect x={26} y={2} width={12} height={40} rx={3} {...solid(BLUE)} />
        <path d="M26 12h12" {...line()} />
        <path d="M26 42l6 14 6-14z" {...solid(WHITE)} />
        <path d="M30.5 52l1.5 4 1.5-4z" fill={INK} />
      </g>
    </Svg>
  );
}

/* ── 4. What we build ── */
export function AiInProduct() {
  return (
    <Svg name="ai-inside-a-product" w={320} h={210} title="An AI suggestion inside an app, with controls to accept or correct it">
      <g data-a="pop">
        <Browser x={24} y={20} w={272} h={172}>
          <path d="M96 38v154" {...line(INK, 1.5)} opacity={0.2} />
          <path d="M40 58h40M40 72h28M40 86h36M40 100h24" {...line(INK, 2)} opacity={0.3} />
        </Browser>
      </g>
      <g data-a="pop" style={d(200)}>
        <rect x={112} y={52} width={168} height={22} rx={6} fill={INK} opacity={0.08} />
        <path d="M122 63h90" {...line(INK, 2)} opacity={0.4} />
      </g>
      <g data-a="pop" style={d(380)}>
        <rect x={112} y={84} width={168} height={66} rx={8} {...solid(MIST, BLUE)} />
        <path d="M128 96c1 5.5 2.5 7 8 8-5.5 1-7 2.5-8 8-1-5.5-2.5-7-8-8 5.5-1 7-2.5 8-8z" fill={BLUE} />
      </g>
      <Draw dPath="M146 100h118" at={600} stroke={BLUE} width={2.25} />
      <Draw dPath="M146 112h96" at={760} stroke={BLUE} width={2.25} />
      <Draw dPath="M146 124h70" at={920} stroke={BLUE} width={2.25} />
      <g data-a="pop" style={d(1150)}>
        <rect x={112} y={160} width={58} height={22} rx={11} {...solid(MINT)} />
        <path d="M134 171l4 4 8-9" {...line(INK, 2.25)} />
      </g>
      <g data-a="pop" style={d(1280)}>
        <rect x={178} y={160} width={58} height={22} rx={11} {...solid(WHITE)} />
        <path d="M198 176l3-9 8-8 5 5-8 8z" {...line(INK, 2)} />
      </g>
    </Svg>
  );
}

export function WebAcrossScreens() {
  return (
    <Svg name="web-app-across-screens" w={320} h={210} title="One web application laid out on a wide screen and a narrow one">
      <g data-a="pop">
        <Browser x={16} y={22} w={228} h={150} />
      </g>
      <g data-a="pop" style={d(180)}>
        <rect x={30} y={52} width={200} height={30} rx={5} fill={BLUE} />
        <path d="M42 67h60" {...line(WHITE, 2.25)} />
        <rect x={188} y={60} width={32} height={14} rx={7} fill={CORAL} />
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} data-a="pop" style={d(340 + i * 130)}>
          <rect x={30 + i * 69} y={92} width={62} height={66} rx={6} {...solid(i === 1 ? MINT : PAPER)} />
          <path d={`M${40 + i * 69} 108h30M${40 + i * 69} 118h20`} {...line(INK, 2)} opacity={0.4} />
          <path d={`M${40 + i * 69} 146v-${10 + i * 6}M${52 + i * 69} 146v-${22 - i * 5}M${64 + i * 69} 146v-${14 + i * 4}`} {...line(INK, 2.25)} />
        </g>
      ))}
      <g data-a="slide" style={d(800)}>
        <Phone x={222} y={74} w={78} h={122} r={12}>
          <rect x={231} y={86} width={60} height={22} rx={4} fill={BLUE} />
          <path d="M238 97h28" {...line(WHITE, 2.25)} />
          <rect x={231} y={116} width={60} height={30} rx={5} {...solid(MINT)} />
          <path d="M239 140v-12M250 140v-18M261 140v-9" {...line(INK, 2.25)} />
          <rect x={231} y={154} width={60} height={30} rx={5} {...solid(PAPER)} />
          <path d="M239 166h30M239 175h20" {...line(INK, 2)} opacity={0.4} />
        </Phone>
      </g>
    </Svg>
  );
}

export function PhoneApps() {
  return (
    <Svg name="one-app-two-phones" w={320} h={210} title="The same app on an iPhone and an Android phone">
      {[0, 1].map((i) => {
        const x = 62 + i * 108;
        return (
          <g key={i} data-a="pop" style={d(i * 220)}>
            <g transform={`rotate(${i ? 5 : -5} ${x + 44} 105)`}>
              <Phone x={x} y={16} w={88} h={178} r={i ? 9 : 18}>
                {i ? <circle cx={x + 44} cy={28} r={3} fill={INK} /> : <rect x={x + 30} y={24} width={28} height={8} rx={4} fill={INK} />}
                <rect x={x + 10} y={42} width={68} height={58} rx={6} fill={i ? MINT : MIST} stroke={INK} strokeWidth={2.25} />
                <g data-a="pop" style={d(500 + i * 220)}>
                  <path d={`M${x + 44} 86c-9-10-12-15-12-20a12 12 0 0 1 24 0c0 5-3 10-12 20z`} {...solid(CORAL)} />
                  <circle cx={x + 44} cy={66} r={4} fill={WHITE} stroke={INK} strokeWidth={2} />
                </g>
                <path d={`M${x + 12} 114h44M${x + 12} 126h30`} {...line(INK, 2)} opacity={0.4} />
                <g data-a="pop" style={d(720 + i * 220)}>
                  <rect x={x + 10} y={148} width={68} height={24} rx={i ? 6 : 12} fill={BLUE} />
                  <path d={`M${x + 28} 160h32`} {...line(WHITE, 2.25)} />
                </g>
              </Phone>
            </g>
          </g>
        );
      })}
    </Svg>
  );
}

/* ── 5. A place with people in it: Lahore's arches and a shared table ── */
export function LahoreLine() {
  const arch = (x: number, w: number, h: number) =>
    `M${x} 120V${120 - h + w * 0.55}c0-${w * 0.3} ${w * 0.2}-${w * 0.42} ${w / 2}-${w * 0.55} ${w * 0.3} ${w * 0.13} ${w / 2} ${w * 0.25} ${w / 2} ${w * 0.55}V120`;
  return (
    <Svg name="lahore-skyline" w={1200} h={124} title="A line drawing of Lahore: minarets, a dome and a row of pointed arches">
      <g opacity={0.9}>
        <Draw dPath="M0 120H1200" at={0} width={2} />
        {/* arcade */}
        {[0, 1, 2, 3, 4].map((i) => (
          <Draw key={i} dPath={arch(60 + i * 58, 44, 62)} at={150 + i * 90} width={2} />
        ))}
        <Draw dPath="M46 120V46h318v74M46 58h318" at={100} width={2} />
        {/* minaret */}
        <Draw dPath="M420 120V30h22v90M414 30h34M424 30V18h14v12M431 18c-7-5-7-11 0-16 7 5 7 11 0 16M420 62h22M420 90h22" at={500} width={2} />
        {/* the great dome */}
        <Draw dPath="M500 120V78h180v42M512 78c-8-34 30-48 78-66 48 18 86 32 78 66M590 12V2M540 120V98c0-8 6-12 10-14 4 2 10 6 10 14v22M620 120V98c0-8 6-12 10-14 4 2 10 6 10 14v22" at={700} width={2} />
        <Draw dPath="M738 120V30h22v90M732 30h34M742 30V18h14v12M749 18c-7-5-7-11 0-16 7 5 7 11 0 16M738 62h22M738 90h22" at={900} width={2} />
        {/* the low city */}
        <Draw dPath="M820 120V84h50v36M836 84V70h18v14M900 120V60h60v60M912 74h10M938 74h10M912 92h10M938 92h10M990 120V92h44v28M1060 120V72c0-10 8-16 16-20 8 4 16 10 16 20v48M1120 120V96h50v24" at={1050} width={2} />
      </g>
    </Svg>
  );
}

/* ── 6. The published price, on a tag ── */
export function PriceTag({ label }: { label: string }) {
  return (
    <Svg name="price-tag" w={180} h={150} title="A price tag on a string">
      <Draw dPath="M92 4c-22 10-30 24-22 40" at={0} width={2} />
      <g data-a="swing" style={d(150)}>
        <path d="M49 37l48-13 56 56a9 9 0 0 1 0 13l-36 36a9 9 0 0 1-13 0L48 73z" fill={INK} opacity={0.14} transform="translate(5 6)" />
        <path d="M44 34l50-12 58 58a9 9 0 0 1 0 13l-38 38a9 9 0 0 1-13 0L43 73z" {...solid(CORAL)} />
        <circle cx={66} cy={48} r={7} {...solid(WHITE)} />
        <text x={104} y={92} textAnchor="middle" transform="rotate(45 104 86)" fontFamily="Geist, system-ui, sans-serif" fontSize={25} fontWeight={700} fill={WHITE} style={{ fontVariantNumeric: "tabular-nums" }}>
          {label}
        </text>
      </g>
    </Svg>
  );
}

/* ── 7. The letter, sent ── */
export function LetterSent() {
  const LIGHT = "#F8F9FC";
  return (
    <Svg name="letter-sent" w={420} h={300} title="A written read leaving its envelope on the way to you">
      <path d="M40 60C120 4 250 8 300 86" {...line(LIGHT, 2)} strokeDasharray="1 9" opacity={0.55} data-a="fade" style={d(900)} />
      <path d="M40 60C120 4 250 8 300 86" {...line(CORAL, 3.5)} pathLength={1} strokeDasharray="0.12 1" strokeDashoffset={0.12} data-loop="out" />
      <g data-a="pop">
        <path d="M112 150h236v118a10 10 0 0 1-10 10H122a10 10 0 0 1-10-10z" {...solid(BLUE, LIGHT)} />
        <path d="M112 150l118-66 118 66" {...solid("#2632C9", LIGHT)} />
      </g>
      <g data-a="rise" style={d(350)}>
        <rect x={144} y={74} width={172} height={150} rx={5} {...solid(PAPER, INK)} />
        <path d="M162 98h64" {...line(INK, 2.5)} />
        <Draw dPath="M162 118h136" at={700} stroke={INK} width={2} />
        <Draw dPath="M162 132h120" at={850} stroke={INK} width={2} />
        <Draw dPath="M162 146h130" at={1000} stroke={INK} width={2} />
        <Draw dPath="M162 166l6 6 11-12" at={1200} stroke="#3545EE" width={2.75} />
        <path d="M188 168h80" {...line(INK, 2)} opacity={0.5} />
      </g>
      <g data-a="pop">
        <path d="M112 150l118 72 118-72v118a10 10 0 0 1-10 10H122a10 10 0 0 1-10-10z" {...solid(BLUE, LIGHT)} />
        <path d="M114 274l92-66M346 274l-92-66" {...line(LIGHT)} />
      </g>
      <g data-a="pop" style={d(1350)}>
        <circle cx={332} cy={236} r={17} {...solid(CORAL, LIGHT)} />
        <path d="M324 236l6 6 11-12" {...line(WHITE, 2.75)} />
      </g>
    </Svg>
  );
}
