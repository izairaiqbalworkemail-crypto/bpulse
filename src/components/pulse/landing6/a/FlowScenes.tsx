import type { ReactNode } from "react";
import type { FlowStep } from "./data";
import s from "./Flow.module.css";
import { at, Bars, Box, cx, Head, k, Line, Mark, Mono, Text } from "./kit";

/* Four scenes, 360 by 250: one per step. Each redraws when its step is shown. */

function Brief({ meter }: { meter: string }) {
  const words = meter.toUpperCase().split(" ");
  return (
    <>
      <Box x={10} y={58} w={120} h={104} r={10} />
      <Text x={22} y={78} d={0.1}>Your brief</Text>
      <path className={cx(k.ln, k.fade)} d="M10 88H130" style={at(0.1)} />
      <Bars x={22} y={102} widths={[96, 84, 90, 52]} gap={12} d={0.2} step={0.12} />
      <Line tone="blue" thick d="M130 110H223" at={0.8} t={0.6} />
      <Head x={224} y={110} tone="blue" d={1.3} />
      <g className={k.pop} style={at(1)}>
        <circle className={k.boxBlue} cx={178} cy={84} r={11} />
        <path className={cx(k.ln, k.blue)} d="M178 78v6.5l4 2.5" />
      </g>
      <Mono x={178} y={130} anchor="middle" d={1.1}>{words.slice(0, 2).join(" ")}</Mono>
      <Mono x={178} y={142} anchor="middle" d={1.1}>{words.slice(2).join(" ")}</Mono>
      <Box x={226} y={22} w={124} h={206} r={10} tone="blue" d={1.3} />
      <Text x={238} y={42} d={1.4}>Written reply</Text>
      <path className={cx(k.ln, k.fade)} d="M226 52H350" style={at(1.4)} />
      {["WHAT WE THINK", "WE WOULD LOOK AT", "WE COULD NOT TELL"].map((label, i) => (
        <g key={label}>
          <Mono x={238} y={74 + i * 52} d={1.6 + i * 0.35}>{label}</Mono>
          <Bars x={238} y={84 + i * 52} widths={[[100, 76], [92, 84], [88, 48]][i]} gap={10} d={1.7 + i * 0.35} />
        </g>
      ))}
      <Mark x={350} y={22} kind="tick" d={2.8} />
    </>
  );
}

function Scope() {
  return (
    <>
      <Box x={96} y={6} w={200} h={218} r={10} tone="tint" d={0} />
      <Box x={88} y={12} w={200} h={220} r={10} tone="tint" d={0.12} />
      <Box x={80} y={18} w={200} h={222} r={10} d={0.24} />
      <Text x={92} y={38} d={0.4}>Scope</Text>
      <Box x={194} y={27} w={24} h={16} r={5} label="v1" tone="tint" d={0.5} />
      <Box x={221} y={27} w={24} h={16} r={5} label="v2" tone="tint" d={0.62} />
      <Box x={248} y={27} w={24} h={16} r={5} label="v3" tone="ink" d={0.74} />
      <path className={cx(k.ln, k.fade)} d="M80 50H280" style={at(0.4)} />
      <Mono x={92} y={68} d={0.9}>IN SCOPE</Mono>
      {[120, 96, 132].map((w, i) => (
        <g key={w}>
          <Mark x={97} y={81 + i * 14} kind="tick" r={5} d={1 + i * 0.15} />
          <Bars x={108} y={79.5 + i * 14} widths={[w]} d={1 + i * 0.15} />
        </g>
      ))}
      <Mono x={92} y={134} d={1.5}>NOT IN SCOPE</Mono>
      <Bars x={92} y={142} widths={[110]} d={1.6} />
      <g className={k.pop} style={at(1.8)}>
        <rect className={k.boxMint} x={92} y={156} width={176} height={22} rx={5} />
        <text className={k.tMint} x={100} y={171}>+ change order, priced</text>
      </g>
      <Mono x={92} y={198} d={2.1}>SIGNED BEFORE ANY CODE</Mono>
      <path className={cx(k.ln, k.fade)} d="M92 226H192" style={at(2.1)} />
      <Line tone="blue" thick d="M96 222c6-16 12-16 13-3s7 8 12-6 9 10 16 3 11-11 20-1 12 4 22-2" at={2.3} t={1} />
      <Box x={204} y={206} w={64} h={22} r={5} label="Fixed price" tone="blue" d={3} />
      <g className={k.pop} style={at(0.9)}>
        <rect className={k.box} x={28} y={30} width={28} height={22} rx={5} />
        <path className={k.ln} d="M35 30v-5a7 7 0 0114 0v5" />
        <circle className={k.fBlue} cx={42} cy={41} r={2.5} />
      </g>
      <Mono x={42} y={68} anchor="middle" d={0.9}>LOCKED</Mono>
      <Line dash d="M56 41H80" at={1} />
    </>
  );
}

/* The first slice runs for two weeks (ladder.ts), so the scene shows two weekly updates. */
function Build() {
  const weeks = 2;
  const xs = [30, 62, 94, 126, 158, 202, 234, 266, 298, 330];
  return (
    <>
      {Array.from({ length: weeks }, (_, i) => (
        <Mono key={i} x={14 + i * 180} y={24} d={0.1 + i * 0.6}>{`WEEK ${i + 1}`}</Mono>
      ))}
      <Line dash d="M180 14V60" at={0.6} />
      <Line tone="blue" thick d="M14 44H346" at={0.1} t={1.6} />
      {xs.map((x, i) => (
        <g key={x} className={k.pop} style={at(0.2 + i * 0.14)}>
          <circle className={k.boxBlue} cx={x} cy={44} r={4} />
        </g>
      ))}
      {[0, 1].map((n) => {
        const x = 14 + n * 180;
        const d = 1 + n * 0.8;
        return (
          <g key={n}>
            <Line d={`M${x + 144} 49V76`} at={d} t={0.3} />
            <Box x={x} y={76} w={152} h={96} r={10} d={d + 0.1} />
            <Text x={x + 12} y={96} d={d + 0.2}>{`Update ${n + 1}`}</Text>
            <path className={cx(k.ln, k.fade)} d={`M${x} 106H${x + 152}`} style={at(d + 0.2)} />
            <Bars x={x + 12} y={121} widths={[70]} d={d + 0.3} />
            <Box x={x + 96} y={113} w={46} h={18} r={5} label="Closed" tone="mint" d={d + 0.35} />
            <Bars x={x + 12} y={147} widths={[n ? 44 : 56]} d={d + 0.45} />
            {n === 0 ? (
              <Box x={x + 102} y={139} w={40} h={18} r={5} label="Open" tone="blue" d={d + 0.5} />
            ) : (
              <Box x={x + 86} y={139} w={56} h={18} r={5} label="Deferred" tone="tint" d={d + 0.5} />
            )}
          </g>
        );
      })}
      <Mono x={14} y={214} d={2.5}>ENVIRONMENT</Mono>
      <Box x={110} y={199} w={70} h={24} label="Staging" d={2.6} />
      <Line tone="blue" thick d="M180 211H231" at={2.7} t={0.3} />
      <Head x={232} y={211} tone="blue" d={2.9} />
      <Box x={234} y={199} w={88} h={24} label="Production" tone="mint" d={2.9} />
      <Mark x={322} y={199} kind="tick" r={5.5} d={3.1} />
    </>
  );
}

function Handover() {
  const items = ["Runbook", "Credentials", "Training"];
  return (
    <>
      <Box x={14} y={22} w={128} h={206} r={10} tone="tint" />
      <Mono x={26} y={44}>STUDIO</Mono>
      <Box x={218} y={22} w={128} h={206} r={10} tone="blue" d={0.1} />
      <Mono x={230} y={44} d={0.1}>YOU</Mono>
      {items.map((item, i) => (
        <g key={item}>
          <Box x={26} y={56 + i * 36} w={104} h={26} tone="ghost" d={0.2} />
          <Line dash d={`M130 ${69 + i * 36}H226`} at={0.5 + i * 0.5} />
          <Head x={227} y={69 + i * 36} d={0.5 + i * 0.5} />
          <g className={s.slide} style={at(0.5 + i * 0.5)}>
            <rect className={k.box} x={230} y={56 + i * 36} width={104} height={26} rx={6} />
            <text x={242} y={73 + i * 36}>{item}</text>
          </g>
          <Mark x={322} y={69 + i * 36} kind="tick" r={5.5} d={1.3 + i * 0.5} />
        </g>
      ))}
      <Box x={26} y={176} w={104} h={28} label="Our access" tone="ghostCoral" d={2.3} />
      <Line tone="coral" thick d="M34 190H122" at={2.7} t={0.5} />
      <Mono x={230} y={186} d={3}>ACCESS REVOKED,</Mono>
      <Mono x={230} y={198} d={3}>DATED LOG</Mono>
    </>
  );
}

export function FlowScene({ step }: { step: FlowStep }) {
  const scenes: Record<FlowStep["id"], ReactNode> = {
    brief: <Brief meter={step.takes} />,
    scope: <Scope />,
    build: <Build />,
    handover: <Handover />,
  };
  return (
    <svg className={k.svg} viewBox="0 0 360 250" aria-hidden="true" focusable="false">
      {scenes[step.id]}
    </svg>
  );
}
