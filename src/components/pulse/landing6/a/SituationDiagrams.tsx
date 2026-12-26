import type { ReactNode } from "react";
import type { SituationId } from "./data";
import { at, Box, cx, Head, k, Line, Mark, Mono, Text } from "./kit";

/*
  Six small drawings, 360 by 200 each: for every situation, what goes wrong
  and what the studio does instead. The pair shares its parts, so the contrast
  is in the picture: the same requests bend one path and are parked beside the
  other; the boxes missing from one drawing are present in the next.
*/

const REQUESTS = ["+ feature", "+ redesign", "+ one more"];

function Shapes({ x, y, d }: { x: number; y: number; d: number }) {
  return (
    <g className={cx(k.barDark, k.fade)} style={at(d)}>
      <circle cx={x + 4.5} cy={y} r={4.5} />
      <path d={`M${x + 13} ${y + 4.5}l5.5-9.5 5.5 9.5z`} />
      <rect x={x + 29} y={y - 4} width={8} height={8} rx={1.5} transform={`rotate(45 ${x + 33} ${y})`} />
    </g>
  );
}

function IdeaWrong() {
  return (
    <>
      <Line dash d="M62 100H292" at={0.1} />
      <Box x={10} y={86} w={52} label="Idea" />
      <Box x={292} y={86} w={58} label="Release" tone="ghost" d={0.15} />
      <Mono x={350} y={130} anchor="end" d={1.5}>NOT REACHED</Mono>
      <Line tone="coral" thick d="M62 100C92 100 92 58 124 56S152 148 188 148 216 76 250 56 296 34 316 28" at={0.3} t={1.5} />
      <Box x={93} y={31} w={62} h={20} r={10} label={REQUESTS[0]} tone="coral" d={0.6} />
      <Box x={154} y={153} w={68} h={20} r={10} label={REQUESTS[1]} tone="coral" d={0.95} />
      <Box x={194} y={25} w={70} h={20} r={10} label={REQUESTS[2]} tone="coral" d={1.3} />
      <Mark x={327} y={24} kind="ask" r={8} d={1.7} />
    </>
  );
}

function IdeaInstead({ meter }: { meter: string }) {
  return (
    <>
      <Box x={10} y={64} w={52} label="Idea" d={1.2} />
      <Line tone="blue" thick d="M62 78H104" at={1.3} t={0.4} />
      <Mono x={140} y={54} anchor="middle" d={1.6}>FIXED PRICE</Mono>
      <Box x={104} y={64} w={72} label="Scope v1" tone="blue" d={1.5} />
      <Line tone="blue" thick d="M176 78H270" at={1.7} t={0.7} />
      <g className={k.fade} style={at(2)}>
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} className={cx(k.ln, k.blue)} d={`M${186 + i * 8.2} 73v10`} />
        ))}
      </g>
      <Mono x={223} y={54} anchor="middle" d={2}>{meter.toUpperCase()}</Mono>
      <Box x={270} y={64} w={82} label="In production" tone="mint" d={2.3} />
      <Mark x={352} y={64} kind="tick" r={6} d={2.5} />
      <Line dash d="M140 92V132" at={2.5} />
      <Box x={104} y={132} w={248} h={56} r={8} tone="tint" d={2.5} />
      <Mono x={116} y={149} d={2.7}>NEXT VERSION, PRICED SEPARATELY</Mono>
      <Box x={116} y={157} w={62} h={20} r={10} label={REQUESTS[0]} d={2.8} />
      <Box x={183} y={157} w={68} h={20} r={10} label={REQUESTS[1]} d={2.9} />
      <Box x={256} y={157} w={70} h={20} r={10} label={REQUESTS[2]} d={3} />
    </>
  );
}

function StalledWrong() {
  return (
    <>
      <Mono x={10} y={24}>BUILD</Mono>
      <Text x={350} y={24} anchor="end" className={k.tCoral} d={0.9}>stalled near the finish</Text>
      {Array.from({ length: 10 }, (_, i) =>
        i < 8 ? (
          <rect key={i} className={cx(k.barDark, k.fade)} x={10 + i * 34.4} y={32} width={30.4} height={8} rx={2} style={at(0.1 + i * 0.07)} />
        ) : (
          <rect key={i} className={cx(k.boxGhostCoral, k.fade)} x={10 + i * 34.4} y={32} width={30.4} height={8} rx={2} style={at(0.9)} />
        ),
      )}
      <Box x={10} y={94} w={70} label="Staging" d={0.5} />
      <Mark x={80} y={94} kind="tick" r={6} d={0.7} />
      <Line d="M80 108H150" at={0.7} t={0.5} />
      <g className={k.pop} style={at(1)}>
        <circle className={k.boxCoral} cx={172} cy={108} r={22} />
        <circle className={cx(k.ln, k.coral)} cx={172} cy={102} r={5} />
        <path className={cx(k.ln, k.coral)} d="M161 119c2-9 20-9 22 0" />
      </g>
      <Text x={172} y={150} anchor="middle" d={1.1}>one person</Text>
      <Mono x={172} y={164} anchor="middle" d={1.2}>CHECKLIST IN THEIR HEAD</Mono>
      <Line dash tone="coral" d="M194 108H270" at={1.3} />
      <Mark x={232} y={108} kind="cross" d={1.5} />
      <Box x={270} y={94} w={80} label="Production" tone="ghost" d={1.3} />
      <Mono x={350} y={138} anchor="end" d={1.6}>NEVER RELEASED</Mono>
    </>
  );
}

function StalledInstead() {
  return (
    <>
      <Box x={10} y={22} w={78} label="Repository" d={1.2} />
      <Line tone="blue" thick d="M88 36H120" at={1.3} t={0.3} />
      <Box x={120} y={22} w={100} label="Written report" tone="blue" d={1.5} />
      <Mono x={232} y={33} d={1.7}>KEEP, REPAIR</Mono>
      <Mono x={232} y={45} d={1.7}>OR REBUILD</Mono>
      <Line tone="blue" thick d="M170 50V104" at={1.7} t={0.4} />
      <Box x={10} y={104} w={70} label="Staging" d={1.9} />
      <Line tone="blue" thick d="M80 118H122" at={2} t={0.3} />
      <Box x={122} y={104} w={96} label="Release path" tone="blue" d={2.1} />
      <Line tone="blue" thick d="M218 118H267" at={2.3} t={0.3} />
      <Head x={268} y={118} tone="blue" d={2.5} />
      <Box x={270} y={104} w={80} label="Production" tone="mint" d={2.5} />
      <Mark x={350} y={104} kind="tick" r={6} d={2.7} />
      <Line d="M310 132C310 170 45 170 45 136" at={2.7} t={0.9} />
      <Head x={45} y={134} turn={-90} d={3.4} />
      <Text x={178} y={184} anchor="middle" className={k.soft} d={3.2}>A rollback you can trigger yourself</Text>
    </>
  );
}

function AiWrong() {
  return (
    <>
      <Mono x={10} y={32}>DEMO DATA</Mono>
      <g className={cx(k.barDark, k.fade)} style={at(0.1)}>
        <rect x={10} y={42} width={8} height={8} rx={2} />
        <rect x={23} y={42} width={8} height={8} rx={2} />
        <rect x={36} y={42} width={8} height={8} rx={2} />
      </g>
      <Line d="M54 46H120" at={0.2} t={0.4} />
      <Box x={120} y={28} w={64} h={104} label="Model" d={0.3} />
      <Line d="M184 46H204" at={0.5} t={0.2} />
      <Mark x={215} y={46} kind="tick" r={6} d={0.6} />
      <Mark x={232} y={46} kind="tick" r={6} d={0.7} />
      <Mark x={249} y={46} kind="tick" r={6} d={0.8} />
      <Text x={263} y={49.5} className={k.mute} d={0.9}>demo passes</Text>
      <Mono x={10} y={100} d={0.9}>REAL DATA</Mono>
      <Shapes x={10} y={114} d={1} />
      <Line d="M56 114H120" at={1} t={0.4} />
      <Line d="M184 114H204" at={1.2} t={0.2} />
      <Mark x={215} y={114} kind="tick" r={6} d={1.3} />
      <Mark x={232} y={114} kind="cross" r={6} d={1.4} />
      <Mark x={249} y={114} kind="ask" r={6} d={1.5} />
      <Line tone="coral" thick d="M260 114H296" at={1.6} t={0.3} />
      <Head x={297} y={114} tone="coral" d={1.8} />
      <Box x={300} y={100} w={50} label="User" d={1.8} />
      <Box x={120} y={154} w={104} h={26} label="No evaluation" tone="ghostCoral" d={1.9} />
      <Box x={234} y={154} w={92} h={26} label="No fallback" tone="ghostCoral" d={2} />
    </>
  );
}

function AiInstead() {
  return (
    <>
      <Mono x={10} y={36} d={1.2}>REAL DATA</Mono>
      <Shapes x={10} y={60} d={1.3} />
      <Line tone="blue" thick d="M56 60H84" at={1.4} t={0.3} />
      <Mono x={84} y={36} d={1.7}>CONTRACT, LATENCY BUDGET</Mono>
      <Box x={84} y={46} w={62} label="Model" tone="blue" d={1.6} />
      <Line tone="blue" thick d="M146 60H176" at={1.8} t={0.3} />
      <Box x={176} y={46} w={84} label="Evaluation" tone="blue" d={2} />
      <Line tone="blue" thick d="M260 60H295" at={2.2} t={0.3} />
      <Head x={296} y={60} tone="blue" d={2.4} />
      <Box x={298} y={46} w={52} label="User" tone="mint" d={2.4} />
      <Mark x={350} y={46} kind="tick" r={6} d={2.6} />
      <Line d="M115 74V128H176" at={2.5} t={0.5} />
      <Mono x={122} y={104} d={2.8}>SLOW OR WRONG</Mono>
      <Box x={176} y={114} w={84} label="Fallback" d={2.9} />
      <Line d="M260 128H324V78" at={3} t={0.5} />
      <Head x={324} y={77} turn={-90} d={3.4} />
      <Text x={180} y={178} anchor="middle" className={k.soft} d={3.3}>Model switched off: the product still works</Text>
    </>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg className={k.svg} viewBox="0 0 360 200" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export function SituationDrawing({ id, side, meter }: { id: SituationId; side: "wrong" | "instead"; meter: string }) {
  if (id === "idea") return <Frame>{side === "wrong" ? <IdeaWrong /> : <IdeaInstead meter={meter} />}</Frame>;
  if (id === "stalled") return <Frame>{side === "wrong" ? <StalledWrong /> : <StalledInstead />}</Frame>;
  return <Frame>{side === "wrong" ? <AiWrong /> : <AiInstead />}</Frame>;
}
